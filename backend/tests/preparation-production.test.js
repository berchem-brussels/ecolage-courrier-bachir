/**
 * Version 0.9.0, préparation de la mise en production : adresse annoncée au connecteur MCP sur un port non standard (E109), note de version à
 * la première connexion après une mise à jour (E18), conservation étendue au courrier sortant, au journal et aux tickets (E37, E103), export
 * et import de la configuration en un fichier (CP-005, E62). Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const { VERSION } = require('../src/config');
const pieces = require('../src/services/pieces');
const retention = require('../src/services/retention');
const transfer = require('../src/services/config-transfer');
const settingsStore = require('../src/settings');

const AC = 1;
const CPAS = 2;
const PDF = Buffer.from('%PDF-1.4\n% document final fictif\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n');
let srv; let admin; let secAC; let agentA; let svcA; let tAC; let sender;
const parse = (r) => JSON.parse(r.body.result.content[0].text);
const audits = (action) => getDb().prepare('SELECT * FROM audit_log WHERE action = ? ORDER BY id').all(action);
const one = (sql, ...p) => getDb().prepare(sql).get(...p);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
const mail = async (extra = {}) => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: sender, type_id: tAC, subject: 'Objet fictif 0.9.0', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
/** Courrier sortant envoyé par la poste (brouillon, validation, envoi), avec les champs voulus. */
async function sentOutgoing(extra = {}) {
  const d = await secAC.post('/api/outgoing', { entity_id: AC, recipient_contact_id: sender, subject: 'Réponse fictive', body: 'Texte fictif de la réponse.', your_reference: 'REF-FICTIVE', signer: 'Signataire Fictif', ...extra });
  assert.equal(d.status, 201, JSON.stringify(d.body));
  const id = d.body.data.id;
  await toSent(id);
  return id;
}
/** Soumission (validée d'office sans circuit de validation, sinon validée par le registre), puis envoi par la poste. */
async function toSent(id) {
  const sub = await secAC.post(`/api/outgoing/${id}/submit`, {});
  assert.equal(sub.status, 200, JSON.stringify(sub.body));
  if (sub.body.data.status === 'en_validation') assert.equal((await secAC.post(`/api/outgoing/${id}/validate`, {})).status, 200);
  const s = await secAC.post(`/api/outgoing/${id}/send`, { mode: 'poste' });
  assert.equal(s.status, 200, JSON.stringify(s.body));
}
async function deposit(c, id) {
  const fd = new FormData();
  fd.append('file', new Blob([PDF], { type: 'application/pdf' }), 'lettre signée.pdf');
  const res = await fetch(`${srv.base}/api/outgoing/${id}/document`, { method: 'POST', headers: { Cookie: c.cookie, 'X-CSRF-Token': c.csrf }, body: fd });
  return { status: res.status, body: await res.json() };
}
const rawGet = async (url, headers = {}) => {
  const res = await fetch(srv.base + url, { headers });
  return { status: res.status, headers: res.headers, text: await res.text() };
};

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', name_nl: 'Dienst A', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  tAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande fictive', label_nl: 'Aanvraag' })).body.data.id;
  sender = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Expéditeur', first_name: 'Fictif', lang: 'fr', email: 'expediteur@exemple.test' })).body.data.id;
});
after(() => srv.stop());

// ---------------------------------------------------------------- E109 : adresse annoncée au connecteur MCP

test('E109 : sans adresse publique réglée, les adresses OAuth gardent le port transmis par le proxy (X-Forwarded-Host)', async () => {
  const fwd = { 'X-Forwarded-Host': '10.0.0.5:8450', 'X-Forwarded-Proto': 'https' };
  const res = JSON.parse((await rawGet('/.well-known/oauth-protected-resource', fwd)).text);
  assert.equal(res.resource, 'https://10.0.0.5:8450/api/mcp');
  assert.deepEqual(res.authorization_servers, ['https://10.0.0.5:8450']);
  const meta = JSON.parse((await rawGet('/.well-known/oauth-authorization-server', fwd)).text);
  assert.equal(meta.issuer, 'https://10.0.0.5:8450');
  assert.ok(meta.token_endpoint.startsWith('https://10.0.0.5:8450/'), meta.token_endpoint);
  // Le 401 du connecteur indique la même adresse à l'assistant.
  const r = await fetch(`${srv.base}/api/mcp`, { method: 'POST', headers: { ...fwd, 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 401);
  assert.equal(r.headers.get('www-authenticate'), 'Bearer resource_metadata="https://10.0.0.5:8450/.well-known/oauth-protected-resource"');
  // Un nom d'hôte et une adresse IPv6 avec port passent aussi.
  assert.equal(JSON.parse((await rawGet('/.well-known/oauth-protected-resource', { 'X-Forwarded-Host': 'courrier.exemple.test' })).text).resource, 'http://courrier.exemple.test/api/mcp');
  assert.equal(JSON.parse((await rawGet('/.well-known/oauth-protected-resource', { 'X-Forwarded-Host': '[::1]:8450' })).text).resource, 'http://[::1]:8450/api/mcp');
});

test('E109 : un X-Forwarded-Host mal formé est ignoré ; l’adresse publique réglée l’emporte toujours', async () => {
  const own = new URL(srv.base).host;
  for (const bad of ['evil.test" x="1', 'a b', 'h:99999', 'h:0', 'h/chemin', 'h:80:80', '-h', 'utilisateur@h', '']) {
    const res = JSON.parse((await rawGet('/.well-known/oauth-protected-resource', { 'X-Forwarded-Host': bad })).text);
    assert.equal(res.resource, `http://${own}/api/mcp`, `valeur refusée : ${bad}`);
  }
  await admin.put('/api/settings/auth', { public_url: 'https://courrier.exemple.test' });
  const res = JSON.parse((await rawGet('/.well-known/oauth-protected-resource', { 'X-Forwarded-Host': '10.0.0.5:8450', 'X-Forwarded-Proto': 'https' })).text);
  assert.equal(res.resource, 'https://courrier.exemple.test/api/mcp');
  await admin.put('/api/settings/auth', { public_url: '' });
});

test('E109 : nginx transmet l’hôte demandé avec son port dans chaque bloc relayé vers l’API', () => {
  const conf = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'nginx.conf'), 'utf8');
  const blocks = conf.split(/\n\s*location /).slice(1).filter((b) => b.includes('proxy_pass'));
  assert.ok(blocks.length >= 6, `blocs relayés : ${blocks.length}`);
  for (const b of blocks) assert.ok(b.includes('proxy_set_header X-Forwarded-Host $http_host;'), `bloc sans X-Forwarded-Host : ${b.split('{')[0]}`);
  assert.match(conf, /location \/api\/config-transfer\/ \{[^}]*client_max_body_size 2m;/);
});

// ---------------------------------------------------------------- E18 : note de version

test('note de version : livrée pour la version en service, en français et en néerlandais, avec les mêmes lignes', () => {
  const notes = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'notes-version.json'), 'utf8'));
  assert.equal(notes[0].version, VERSION, 'la première note est celle de la version en service');
  for (const n of notes) {
    assert.match(n.version, /^\d+\.\d+\.\d+$/);
    assert.match(n.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(n.fr.title && n.nl.title);
    assert.ok(n.fr.items.length >= 1 && n.fr.items.length === n.nl.items.length, 'même nombre de lignes dans les deux langues');
    n.fr.items.forEach((i, k) => { assert.ok(i.text.length > 10 && n.nl.items[k].text.length > 10); assert.equal(!!i.admin, !!n.nl.items[k].admin, 'même public dans les deux langues'); });
    assert.ok(n.fr.items.some((i) => !i.admin), 'au moins une ligne pour tout le monde');
  }
});

test('note de version : montrée une fois après une mise à jour, jamais à un compte neuf ; lignes d’administration réservées', async () => {
  assert.equal((await client(srv.base).get('/api/auth/release-notes')).status, 401);
  // Compte créé sous cette version : rien à lire.
  assert.equal((await agentA.get('/api/auth/me')).body.data.release_note_pending, false);
  // Compte qui existait avant la mise à jour (la migration laisse la colonne vide, ou une version plus ancienne y figure).
  getDb().prepare('UPDATE users SET last_seen_version = NULL WHERE id = ?').run(agentA.userId);
  getDb().prepare("UPDATE users SET last_seen_version = '0.8.0' WHERE id = (SELECT id FROM users WHERE email = 'admin@exemple.test')").run();
  assert.equal((await agentA.get('/api/auth/me')).body.data.release_note_pending, true);
  assert.equal((await admin.get('/api/auth/me')).body.data.release_note_pending, true);
  const forAgent = (await agentA.get('/api/auth/release-notes')).body.data;
  const forAdmin = (await admin.get('/api/auth/release-notes')).body.data;
  assert.equal(forAgent.current, VERSION);
  assert.equal(forAgent.pending, true);
  assert.ok(forAdmin.notes[0].fr.items.length > forAgent.notes[0].fr.items.length, 'l’agent ne reçoit pas les lignes d’administration');
  assert.ok(forAgent.notes[0].fr.items.every((t) => typeof t === 'string'));
  assert.equal(forAgent.notes[0].fr.items.length, forAgent.notes[0].nl.items.length);
  // « Lue » : jeton anti-CSRF exigé ; ensuite plus rien n'est montré à cette personne, les autres ne changent pas.
  assert.equal((await agentA.post('/api/auth/release-notes/seen', {}, { csrf: false })).status, 403);
  assert.equal((await agentA.post('/api/auth/release-notes/seen', {})).body.data.pending, false);
  assert.equal((await agentA.get('/api/auth/me')).body.data.release_note_pending, false);
  assert.equal((await admin.get('/api/auth/me')).body.data.release_note_pending, true);
  assert.equal(one('SELECT last_seen_version AS v FROM users WHERE id = ?', agentA.userId).v, VERSION);
  await admin.post('/api/auth/release-notes/seen', {});
  // La connexion rend aussi l'état, pour que l'écran sache dès l'entrée.
  const c = client(srv.base);
  const u = await admin.post('/api/users', { email: 'neuf@exemple.test', first_name: 'Neuf', last_name: 'Fictif' });
  const login = await c.post('/api/auth/login', { email: 'neuf@exemple.test', password: u.body.data.generated_password });
  assert.equal(login.body.data.user.release_note_pending, false);
});

// ---------------------------------------------------------------- E37, E103 : conservation étendue

test('conservation : sans durée générale rien de plus n’est échu ; les durées se règlent par l’administrateur seul, bornées', async () => {
  const pv = (await admin.get('/api/gdpr/retention-run/preview')).body.data;
  assert.deepEqual([pv.outgoing, pv.journal, pv.tickets], [0, 0, 0]);
  assert.deepEqual(pv.general, { outgoing_years: null, journal_years: null, tickets_years: null });
  const g = (await admin.get('/api/gdpr')).body.data;
  assert.deepEqual([g.retention_outgoing_years, g.retention_journal_years, g.retention_tickets_years], [null, null, null]);
  assert.equal((await secAC.put('/api/gdpr', { retention_outgoing_years: 5 })).status, 403);
  assert.equal(retention.generalYears('outgoing'), null, 'le refus n’a rien écrit');
  for (const bad of [0, 101, -1, 'dix', 2.5]) assert.equal((await admin.put('/api/gdpr', { retention_journal_years: bad })).status, 400, `refusé : ${bad}`);
  assert.equal((await admin.put('/api/gdpr', { retention_inconnue_years: 5 })).status, 400);
  const up = await admin.put('/api/gdpr', { retention_outgoing_years: 10, retention_journal_years: 7, retention_tickets_years: 3 });
  assert.deepEqual([up.body.data.retention_outgoing_years, up.body.data.retention_journal_years, up.body.data.retention_tickets_years], [10, 7, 3]);
  const a = JSON.parse(audits('gdpr.update').pop().details_json);
  assert.deepEqual(a.years.retention_journal_years, { from: null, to: 7 });
  // Remise à vide : plus rien n'est touché.
  const back = await admin.put('/api/gdpr', { retention_outgoing_years: null, retention_journal_years: null, retention_tickets_years: null });
  assert.equal(back.body.data.retention_journal_years, null);
  assert.equal(retention.generalYears('journal'), null);
});

test('conservation : la réponse à un courrier anonymisé est anonymisée dans le même passage, document final effacé ; un brouillon n’est jamais touché', async () => {
  const c = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Ancien', first_name: 'Correspondant', lang: 'fr', email: 'ancien@exemple.test' })).body.data.id;
  const t2 = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Type à durée fictif' })).body.data.id;
  const old = (await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: c, type_id: t2, subject: 'Vieille demande fictive', received_date: '2019-02-01' })).body.data;
  // Deux réponses : une envoyée avec un document final déposé, une restée en brouillon.
  const draftSent = await secAC.post('/api/outgoing', { in_reply_to: old.id, subject: 'Réponse à la vieille demande', body: 'Texte fictif.', your_reference: 'REF-1', signer: 'Signataire Fictif' });
  assert.equal(draftSent.status, 201, JSON.stringify(draftSent.body));
  const idSent = draftSent.body.data.id;
  assert.equal((await deposit(secAC, idSent)).status, 201);
  await toSent(idSent);
  const doc = one('SELECT storage_name FROM outgoing_documents WHERE outgoing_id = ?', idSent);
  assert.ok(fs.existsSync(pieces.absolutePath(doc.storage_name)));
  const idDraft = (await secAC.post('/api/outgoing', { in_reply_to: old.id, subject: 'Brouillon de réponse', body: 'Texte en cours.' })).body.data.id;
  await admin.put(`/api/gdpr/retention/${t2}`, { retention_years: 5 });
  const pv = (await admin.get('/api/gdpr/retention-run/preview')).body.data;
  assert.equal(pv.mails, 1);
  assert.equal(pv.outgoing, 1, 'la simulation compte la réponse envoyée, pas le brouillon');
  assert.equal(pv.contacts, 0, 'le contact garde un courrier sortant vivant (le brouillon)');
  const run = (await admin.post('/api/gdpr/retention-run/run', {})).body.data;
  assert.deepEqual([run.mails, run.outgoing, run.contacts], [1, 1, 0]);
  const o = one('SELECT number, subject, body, your_reference, signer, tracking_number, status, sent_at, send_mode, anonymised_at FROM outgoing_mails WHERE id = ?', idSent);
  assert.equal(o.subject, '[Anonymisé]');
  assert.equal(o.body, '');
  assert.equal(o.your_reference, null);
  assert.equal(o.signer, null);
  assert.ok(o.anonymised_at && o.number && o.sent_at && o.status === 'envoye' && o.send_mode === 'poste', 'le numéro de départ, les dates et le mode restent');
  const d2 = one('SELECT original_name, is_current, purged_at FROM outgoing_documents WHERE outgoing_id = ?', idSent);
  assert.ok(d2.purged_at && d2.original_name === 'fichier anonymisé' && Number(d2.is_current) === 0);
  assert.equal(fs.existsSync(pieces.absolutePath(doc.storage_name)), false, 'document final effacé du disque');
  assert.equal((await secAC.get(`/api/outgoing/${idSent}`)).body.data.document, null);
  assert.equal((await fetch(`${srv.base}/api/outgoing/${idSent}/document`, { headers: { Cookie: secAC.cookie } })).status, 404);
  assert.ok(getDb().prepare('SELECT note FROM outgoing_events WHERE outgoing_id = ?').all(idSent).every((e) => e.note === null));
  const dr = one('SELECT subject, body, anonymised_at FROM outgoing_mails WHERE id = ?', idDraft);
  assert.equal(dr.subject, 'Brouillon de réponse');
  assert.equal(dr.anonymised_at, null);
  assert.equal(one('SELECT anonymised_at FROM contacts WHERE id = ?', c).anonymised_at, null);
  // Le brouillon abandonné suit au passage suivant ; le contact n'a alors plus aucun courrier vivant.
  assert.equal((await secAC.post(`/api/outgoing/${idDraft}/abandon`, { reason: 'Sans suite, motif fictif' })).status, 200);
  const run2 = (await admin.post('/api/gdpr/retention-run/run', {})).body.data;
  assert.deepEqual([run2.mails, run2.outgoing, run2.contacts], [0, 1, 1]);
  assert.equal(one('SELECT abandon_reason FROM outgoing_mails WHERE id = ?', idDraft).abandon_reason, '[Anonymisé]');
  assert.equal(one('SELECT name FROM contacts WHERE id = ?', c).name, '[Anonymisé]');
  const h = (await admin.get('/api/gdpr')).body.data.anonymisations;
  assert.equal(h[0].outgoing, 1);
  assert.ok(!JSON.stringify(audits('retention.run')).includes('vieille demande'), 'journal sans contenu');
});

test('conservation : la durée générale du courrier sortant part de la date d’envoi ; un contact qui garde un courrier vivant reste', async () => {
  const idOld = await sentOutgoing({ subject: 'Lettre spontanée ancienne' });
  const idNew = await sentOutgoing({ subject: 'Lettre spontanée récente' });
  getDb().prepare("UPDATE outgoing_mails SET sent_at = '2015-01-10 09:00:00' WHERE id = ?").run(idOld);
  assert.equal((await admin.get('/api/gdpr/retention-run/preview')).body.data.outgoing, 0, 'sans durée générale, rien');
  await admin.put('/api/gdpr', { retention_outgoing_years: 10 });
  assert.equal((await admin.get('/api/gdpr/retention-run/preview')).body.data.outgoing, 1);
  const run = (await admin.post('/api/gdpr/retention-run/run', {})).body.data;
  assert.equal(run.outgoing, 1);
  assert.equal(one('SELECT subject FROM outgoing_mails WHERE id = ?', idOld).subject, '[Anonymisé]');
  assert.equal(one('SELECT subject FROM outgoing_mails WHERE id = ?', idNew).subject, 'Lettre spontanée récente');
  assert.equal(one('SELECT anonymised_at FROM contacts WHERE id = ?', sender).anonymised_at, null, 'le destinataire a encore un courrier vivant');
  assert.equal((await admin.post('/api/gdpr/retention-run/run', {})).body.data.outgoing, 0, 'un courrier sortant n’est anonymisé qu’une fois');
  await admin.put('/api/gdpr', { retention_outgoing_years: null });
});

test('conservation : le journal échu est effacé (audit, consultations, appels des applications, alertes de sécurité), le reste est gardé', async () => {
  const db = getDb();
  const m = await mail();
  const before = Number(one('SELECT COUNT(*) AS n FROM audit_log').n);
  db.prepare("INSERT INTO audit_log (user_id, action, entity_type, entity_id, channel, created_at) VALUES (NULL, 'ancienne.action', 'mail', ?, 'api', '2010-05-05 10:00:00')").run(m.id);
  db.prepare("INSERT INTO audit_log (user_id, action, entity_type, entity_id, channel, created_at) VALUES (NULL, 'ancienne.action', 'mail', ?, 'api', '2011-05-05 10:00:00')").run(m.id);
  db.prepare("INSERT INTO consultations (user_id, entity_id, mail_id, action, channel, created_at) VALUES (NULL, ?, ?, 'fiche', 'api', '2010-05-05 10:00:00')").run(AC, m.id);
  // 0.10.0 : une alerte de sécurité ancienne et une récente ; seule l'ancienne part.
  db.prepare("INSERT INTO security_alerts (kind, summary, sent_count, created_at) VALUES ('essai', 'Alerte ancienne fictive', 0, '2010-05-05 10:00:00')").run();
  db.prepare("INSERT INTO security_alerts (kind, summary, sent_count) VALUES ('essai', 'Alerte récente fictive', 0)").run();
  await secAC.get(`/api/mails/${m.id}`);
  const recentConsult = Number(one("SELECT COUNT(*) AS n FROM consultations WHERE created_at > '2020-01-01'").n);
  assert.ok(recentConsult >= 1);
  assert.equal((await admin.get('/api/gdpr/retention-run/preview')).body.data.journal, 0, 'sans durée, rien');
  await admin.put('/api/gdpr', { retention_journal_years: 7 });
  assert.equal((await admin.get('/api/gdpr/retention-run/preview')).body.data.journal, 4);
  const run = (await admin.post('/api/gdpr/retention-run/run', {})).body.data;
  assert.equal(run.journal, 4);
  assert.deepEqual(getDb().prepare('SELECT summary FROM security_alerts WHERE summary LIKE ?').all('%fictive').map((x) => x.summary), ['Alerte récente fictive']);
  assert.equal(Number(one("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'ancienne.action'").n), 0);
  assert.equal(Number(one("SELECT COUNT(*) AS n FROM consultations WHERE created_at < '2012-01-01'").n), 0);
  assert.equal(Number(one("SELECT COUNT(*) AS n FROM consultations WHERE created_at > '2020-01-01'").n), recentConsult, 'les consultations récentes restent');
  assert.ok(Number(one('SELECT COUNT(*) AS n FROM audit_log').n) > before, 'le journal récent reste, et le passage y est inscrit');
  assert.equal((await admin.get('/api/gdpr')).body.data.anonymisations[0].journal, 4);
  await admin.put('/api/gdpr', { retention_journal_years: null });
});

test('conservation : un ticket terminé et échu perd ses textes, sa capture et ses messages ; un ticket ouvert ou récent reste', async () => {
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const mk = async (title) => {
    const r = await secAC.post('/api/tickets', { type: 'bug', title, description: 'Description fictive avec un nom', expected: 'Attendu fictif', actual: 'Constaté fictif', screen: 'tickets', screenshot: PNG, context: { path: '/tickets' } });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    return r.body.data.id;
  };
  const tOld = await mk('Ancien ticket fictif');
  const tRecent = await mk('Ticket récent fictif');
  const tOpen = await mk('Ticket ouvert fictif');
  for (const id of [tOld, tRecent]) {
    await secAC.post(`/api/tickets/${id}/messages`, { body: 'Message fictif du demandeur' });
    assert.equal((await admin.post(`/api/tickets/${id}/status`, { to: 'resolved', reason: 'Corrigé, détail fictif' })).status, 200);
    assert.equal((await secAC.post(`/api/tickets/${id}/status`, { to: 'closed' })).status, 200);
  }
  getDb().prepare("UPDATE tickets SET closed_at = '2018-03-03 10:00:00', resolved_at = '2018-03-02 10:00:00' WHERE id = ?").run(tOld);
  getDb().prepare("UPDATE tickets SET updated_at = '2010-01-01 10:00:00' WHERE id = ?").run(tOpen);
  assert.equal((await admin.get('/api/gdpr/retention-run/preview')).body.data.tickets, 0, 'sans durée, rien');
  await admin.put('/api/gdpr', { retention_tickets_years: 3 });
  assert.equal((await admin.get('/api/gdpr/retention-run/preview')).body.data.tickets, 1);
  assert.equal((await admin.post('/api/gdpr/retention-run/run', {})).body.data.tickets, 1);
  const t = one('SELECT reference, type, priority, status, title, description, expected, actual, context_json, screenshot, resolution, status_reason, closed_at, anonymised_at FROM tickets WHERE id = ?', tOld);
  assert.equal(t.title, '[Anonymisé]');
  assert.deepEqual([t.description, t.expected, t.actual, t.context_json, t.screenshot], [null, null, null, null, null]);
  assert.ok(t.anonymised_at && t.reference && t.type === 'bug' && t.status === 'closed' && t.closed_at, 'référence, type, état et dates gardés');
  assert.ok(![t.resolution, t.status_reason].some((x) => x && x.includes('fictif')));
  assert.ok(getDb().prepare("SELECT body FROM ticket_messages WHERE ticket_id = ? AND kind = 'message'").all(tOld).every((x) => x.body === '[Anonymisé]'));
  assert.ok(getDb().prepare("SELECT body FROM ticket_messages WHERE ticket_id = ? AND kind = 'event'").all(tOld).every((x) => x.body !== '[Anonymisé]'), 'les événements gardent leur code');
  assert.equal(one('SELECT title FROM tickets WHERE id = ?', tRecent).title, 'Ticket récent fictif');
  assert.equal(one('SELECT title FROM tickets WHERE id = ?', tOpen).title, 'Ticket ouvert fictif', 'un ticket ouvert n’est jamais touché, même ancien');
  assert.equal((await secAC.get(`/api/tickets/${tOld}`)).body.data.title, '[Anonymisé]');
  assert.equal((await admin.post('/api/gdpr/retention-run/run', {})).body.data.tickets, 0);
  await admin.put('/api/gdpr', { retention_tickets_years: null });
});

test('conservation par un assistant : durées, simulation et passage en deux temps', async () => {
  const up = parse(await admin.mcp('tools/call', { name: 'update_gdpr', arguments: { retention_tickets_years: 4 } }));
  assert.equal(up.data.retention_tickets_years, 4);
  assert.equal(audits('gdpr.update').pop().channel, 'mcp');
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'update_gdpr', arguments: { retention_tickets_years: 4 } })).code, 'FORBIDDEN');
  const pv = parse(await admin.mcp('tools/call', { name: 'preview_retention', arguments: {} }));
  assert.equal(pv.data.general.tickets_years, 4);
  const prep = parse(await admin.mcp('tools/call', { name: 'prepare_run_retention', arguments: {} }));
  assert.ok('outgoing' in prep.data && 'journal' in prep.data && 'tickets' in prep.data);
  const run = parse(await admin.mcp('tools/call', { name: 'confirm_run_retention', arguments: { confirmation_token: prep.data.confirmation_token } }));
  assert.deepEqual([run.data.outgoing, run.data.journal, run.data.tickets], [0, 0, 0]);
  await admin.put('/api/gdpr', { retention_tickets_years: null });
});

// ---------------------------------------------------------------- CP-005 : export et import de la configuration

const SECRET_SMTP = 'mot-de-passe-smtp-fictif-9a7';
const SECRET_ENTRA = 'secret-entra-fictif-4c2';
let exported;

async function exportFile(c = admin) {
  const r = await rawGet('/api/config-transfer/export', { Cookie: c.cookie });
  return r;
}

test('export : administrateur seul ; toutes les sections, désignées par des noms ; jamais un secret, un compte, un contact ni un courrier', async () => {
  // De quoi remplir le fichier, et des secrets à ne jamais y trouver.
  await admin.put('/api/settings/mail', { transport: 'smtp', smtp_host: 'smtp.exemple.test', smtp_port: 587, smtp_secure: 'starttls', smtp_user: 'compte-fictif', smtp_password: SECRET_SMTP, from_address: 'courrier@exemple.test', from_name: 'Courrier' });
  await admin.put('/api/settings/auth', { tenant: '11111111-2222-3333-4444-555555555555', client_id: '66666666-7777-8888-9999-000000000000', client_secret: SECRET_ENTRA });
  const hook = (await admin.post('/api/webhooks', { name: 'Application fictive', url: 'https://application-fictive.exemple.test/recevoir', entity_id: AC, events: ['mail.created'] })).body.data;
  const token = (await admin.post('/api/api-tokens', { name: 'Métier fictif', entity_id: AC, scopes: ['mails:read'] })).body.data;
  const circuit = await admin.post('/api/circuits', { entity_id: AC, name_fr: 'Circuit fictif', type_id: tAC, steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'Visa du secrétariat' }, { kind: 'connaissance', actor: 'user', actor_user_id: agentA.userId, label_fr: 'Lecture par l’agent' }] });
  assert.equal(circuit.status, 201, JSON.stringify(circuit.body));
  assert.equal((await admin.post('/api/proposal-rules', { entity_id: AC, match_kind: 'subject', match_value: 'permis', type_id: tAC })).status, 201);
  assert.equal((await admin.post('/api/proposal-rules', { entity_id: AC, match_kind: 'sender', sender_contact_id: sender, type_id: tAC })).status, 201);
  assert.equal((await admin.post('/api/faq', { question_fr: 'Question fictive ?', question_nl: 'Fictieve vraag?', answer_fr: 'Réponse fictive.', answer_nl: 'Fictief antwoord.' })).status, 201);
  await mail({ subject: 'Objet de courrier à ne jamais exporter' });

  assert.equal((await exportFile(client(srv.base))).status, 401);
  assert.equal((await exportFile(secAC)).status, 403);
  const r = await exportFile();
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /^attachment; filename="courrier-configuration-\d{4}-\d{2}-\d{2}\.json"$/);
  exported = JSON.parse(r.text);
  assert.equal(exported.format, 'courrier-configuration');
  assert.equal(exported.format_version, 1);
  assert.equal(exported.app_version, VERSION);
  for (const s of transfer.SECTIONS) assert.ok(exported[s] !== undefined, `section absente : ${s}`);
  assert.deepEqual(exported.entities.map((e) => e.code), ['AC', 'CPAS']);
  assert.equal(exported.registers.length, 4);
  assert.ok(exported.services.some((s) => s.name_fr === 'Service A fictif' && s.entities.join() === 'AC'));
  assert.ok(exported.mail_types.some((t) => t.entity === 'AC' && t.label_fr === 'Demande fictive'));
  assert.equal(exported.close_reasons.length, 8);
  const c = exported.circuits.find((x) => x.name_fr === 'Circuit fictif');
  assert.equal(c.type, 'Demande fictive');
  assert.deepEqual(c.steps.map((s) => s.actor_email), [null, 'agenta@exemple.test']);
  assert.equal(exported.proposal_rules.length, 1, 'la règle sur un expéditeur ne voyage pas');
  assert.equal(exported.omitted.sender_rules, 1);
  assert.equal(exported.faq.length, 1);
  // Aucun identifiant de base, aucun secret, aucun compte, aucun contact, aucun courrier.
  assert.ok(!/"(id|[a-z_]+_id)"\s*:/.test(r.text.replace(/"topic_id"/g, '"topic"')), 'aucun identifiant de base dans le fichier');
  for (const forbidden of [SECRET_SMTP, SECRET_ENTRA, hook.secret, token.token, 'smtp.exemple.test', '11111111-2222', 'Expéditeur', 'expediteur@exemple.test', 'à ne jamais exporter', 'admin@exemple.test', 'secac@exemple.test', 'password_hash']) {
    assert.ok(forbidden && !r.text.includes(forbidden), `le fichier ne doit pas contenir : ${forbidden}`);
  }
  for (const key of Object.keys(exported.settings)) assert.ok(!/secret|password|token|^auth\.|^mail\.|mailboxes|client_id|tenant/.test(key), `paramètre qui ne doit pas voyager : ${key}`);
  // La liste fermée des paramètres ne croise jamais celle des secrets.
  const secrets = ['auth.client_secret', 'mail.smtp_password', 'intake.client_secret'];
  for (const s of secrets) assert.ok(!(s in transfer.TRANSFERABLE));
  for (const key of Object.keys(transfer.TRANSFERABLE)) assert.ok(key in settingsStore.DEFAULTS || key.startsWith('pieces.'), `paramètre inconnu de l’application : ${key}`);
  // Journal : l'empreinte et des nombres.
  const a = JSON.parse(audits('config.export').pop().details_json);
  assert.match(a.sha256, /^[0-9a-f]{64}$/);
  assert.equal(a.sha256, r.headers.get('x-content-sha256'));
  assert.equal(a.counts.entities, 2);
});

test('import : le fichier exporté rejoué sur la même base ne change rien ; la simulation n’écrit rien', async () => {
  const count = () => JSON.stringify(['entities', 'registers', 'org_services', 'mail_types', 'close_reasons', 'holidays', 'circuits', 'circuit_steps', 'proposal_rules', 'help_faq', 'app_settings', 'audit_log', 'config_transfers']
    .map((t) => Number(one(`SELECT COUNT(*) AS n FROM ${t}`).n)));
  const before = count();
  assert.equal((await secAC.post('/api/config-transfer/simulate', { config: exported })).status, 403);
  const sim = await admin.post('/api/config-transfer/simulate', { config: exported });
  assert.equal(sim.status, 200, JSON.stringify(sim.body));
  assert.equal(sim.body.data.simulate, true);
  assert.deepEqual([sim.body.data.totals.created, sim.body.data.totals.updated, sim.body.data.totals.skipped], [0, 0, 0], JSON.stringify(sim.body.data.sections.filter((s) => s.details.length)));
  assert.equal(sim.body.data.totals.unchanged, sim.body.data.totals.total);
  assert.equal(count(), before, 'la simulation n’a rien écrit, pas même au journal');
});

test('import : simulation obligatoire du même fichier, par la même personne ; ajoute et met à jour, tout ou rien, rejouable', async () => {
  const file = JSON.parse(JSON.stringify(exported));
  file.entities[0].contact = 'Accueil fictif, 02 000 00 00';
  file.services.push({ name_fr: 'Service importé fictif', name_nl: 'Geïmporteerde dienst', parent: 'Service A fictif', entities: ['AC', 'CPAS'] });
  file.services.find((s) => s.name_fr === 'Service A fictif').name_nl = 'Dienst A gewijzigd';
  file.mail_types.push({ entity: 'CPAS', label_fr: 'Type importé fictif', label_nl: 'Geïmporteerd type', deadline_days: 30, deadline_kind: 'ouvrable', ack_required: true, retention_years: 10, retention_ref: 'Tableau fictif' });
  file.close_reasons.push({ entity: 'AC', label_fr: 'Motif importé fictif', label_nl: 'Geïmporteerde reden', sort_order: 9 });
  file.holidays.push({ entity: 'AC', day: '2027-05-07', label_fr: 'Pont fictif', label_nl: 'Brugdag', kind: 'fermeture' });
  file.holiday_years.push({ entity: 'AC', year: 2027 });
  file.deadline_settings = [{ entity: 'AC', reminder_days: 5, escalation_days: 1, escalation2_days: 0, rollover: true }];
  file.message_templates = [{ entity: 'AC', code: 'accuse', lang: 'fr', subject: 'Accusé fictif ({{numero}})', body: 'Bien reçu le {{date_reception}}.' }];
  file.letter_templates = [{ entity: 'AC', lang: 'fr', header: 'En-tête fictif', footer: 'Pied fictif', closing: 'Salutations fictives', signature: 'Le Secrétariat fictif' }];
  file.outgoing_settings = [{ entity: 'AC', validation_required: true }];
  file.circuits.push({ entity: 'AC', name_fr: 'Circuit importé fictif', service: 'Service importé fictif', steps: [{ kind: 'visa', actor: 'chef_service', label_fr: 'Visa du responsable' }] });
  file.proposal_rules.push({ entity: 'CPAS', match_kind: 'mailbox', match_value: 'accueil@exemple.test', type: 'Type importé fictif' });
  file.faq.push({ topic_id: 'register', question_fr: 'Question importée ?', question_nl: 'Geïmporteerde vraag?', answer_fr: 'Réponse importée.', answer_nl: 'Geïmporteerd antwoord.' });
  file.settings['tickets.reopen_days'] = '21';
  file.settings['retention.tickets_years'] = '6';

  const sim = (await admin.post('/api/config-transfer/simulate', { config: file })).body.data;
  const bySection = Object.fromEntries(sim.sections.map((s) => [s.section, s]));
  assert.equal(sim.totals.skipped, 0, JSON.stringify(sim.sections.flatMap((s) => s.details.filter((d) => d.action === 'skipped'))));
  assert.deepEqual([bySection.entities.updated, bySection.services.created, bySection.services.updated, bySection.mail_types.created, bySection.close_reasons.created, bySection.holidays.created], [1, 1, 1, 1, 1, 1]);
  assert.deepEqual([bySection.circuits.created, bySection.proposal_rules.created, bySection.faq.created, bySection.settings.updated], [1, 1, 1, 2]);
  assert.equal(one("SELECT COUNT(*) AS n FROM org_services WHERE name_fr = 'Service importé fictif'").n == 0, true, 'la simulation n’a rien créé');
  assert.ok(sim.simulation_token && sim.expires_in_seconds === 900);

  // Sans jeton, avec un jeton inventé, avec le jeton d'un autre fichier, par une autre personne : refusé.
  assert.equal((await admin.post('/api/config-transfer/import', { config: file })).status, 400);
  assert.equal((await admin.post('/api/config-transfer/import', { config: file, simulation_token: 'jeton-invente-0000' })).body.code, 'CONFIG_SIMULATION');
  const other = JSON.parse(JSON.stringify(file));
  other.settings['tickets.reopen_days'] = '22';
  assert.equal((await admin.post('/api/config-transfer/import', { config: other, simulation_token: sim.simulation_token })).body.code, 'CONFIG_SIMULATION', 'le jeton ne vaut que pour le fichier simulé');
  const sim2 = (await admin.post('/api/config-transfer/simulate', { config: file })).body.data;
  const admin2 = await create([], 'admin2');
  getDb().prepare("UPDATE users SET user_role = 'admin' WHERE id = ?").run(admin2.userId);
  assert.equal((await admin2.post('/api/config-transfer/import', { config: file, simulation_token: sim2.simulation_token })).body.code, 'CONFIG_SIMULATION', 'le jeton ne vaut que pour la personne qui a simulé');
  assert.equal((await secAC.post('/api/config-transfer/import', { config: file, simulation_token: sim2.simulation_token })).status, 403);

  const imp = await admin.post('/api/config-transfer/import', { config: file, simulation_token: sim2.simulation_token });
  assert.equal(imp.status, 200, JSON.stringify(imp.body));
  assert.equal(imp.body.data.simulate, false);
  assert.deepEqual(imp.body.data.totals, sim.totals, 'l’import fait ce que la simulation a annoncé');
  assert.equal((await admin.post('/api/config-transfer/import', { config: file, simulation_token: sim2.simulation_token })).body.code, 'CONFIG_SIMULATION', 'un jeton ne sert qu’une fois');

  const svc = one("SELECT id, parent_id, name_nl FROM org_services WHERE name_fr = 'Service importé fictif'");
  assert.equal(svc.parent_id, svcA);
  assert.deepEqual(getDb().prepare('SELECT entity_id FROM org_service_entities WHERE service_id = ? ORDER BY entity_id').all(svc.id).map((x) => x.entity_id), [AC, CPAS]);
  assert.equal(one('SELECT name_nl FROM org_services WHERE id = ?', svcA).name_nl, 'Dienst A gewijzigd');
  const t = one("SELECT entity_id, deadline_days, deadline_kind, ack_required, retention_years FROM mail_types WHERE label_fr = 'Type importé fictif'");
  assert.deepEqual([t.entity_id, t.deadline_days, t.deadline_kind, Number(t.ack_required), t.retention_years], [CPAS, 30, 'ouvrable', 1, 10]);
  assert.equal(one("SELECT contact FROM entities WHERE code = 'AC'").contact, 'Accueil fictif, 02 000 00 00');
  assert.equal(one("SELECT kind FROM holidays WHERE entity_id = ? AND day = '2027-05-07'", AC).kind, 'fermeture');
  assert.ok(one('SELECT 1 AS x FROM holiday_years WHERE entity_id = ? AND year = 2027', AC));
  assert.equal(one('SELECT reminder_days FROM entity_deadline_settings WHERE entity_id = ?', AC).reminder_days, 5);
  assert.equal(one("SELECT subject FROM message_templates WHERE entity_id = ? AND code = 'accuse' AND lang = 'fr'", AC).subject, 'Accusé fictif ({{numero}})');
  assert.equal(one("SELECT signature FROM letter_templates WHERE entity_id = ? AND lang = 'fr'", AC).signature, 'Le Secrétariat fictif');
  assert.equal(Number(one('SELECT validation_required FROM outgoing_settings WHERE entity_id = ?', AC).validation_required), 1);
  const ci = one("SELECT id, service_id, type_id FROM circuits WHERE name_fr = 'Circuit importé fictif'");
  assert.deepEqual([ci.service_id, ci.type_id], [svc.id, null]);
  assert.equal(one('SELECT actor FROM circuit_steps WHERE circuit_id = ?', ci.id).actor, 'chef_service');
  assert.equal(one("SELECT match_value FROM proposal_rules WHERE entity_id = ? AND match_kind = 'mailbox'", CPAS).match_value, 'accueil@exemple.test');
  assert.equal(settingsStore.getSetting('tickets.reopen_days'), '21');
  assert.equal(retention.generalYears('tickets'), 6);
  // Journal : empreinte et nombres, jamais le contenu du fichier.
  const a = audits('config.import').pop();
  const details = JSON.parse(a.details_json);
  assert.equal(details.sha256, imp.body.data.sha256);
  assert.equal(details.totals.created, sim.totals.created);
  assert.ok(!a.details_json.includes('Service importé fictif') && !a.details_json.includes('Accueil fictif'));
  const hist = (await admin.get('/api/config-transfer')).body.data;
  assert.equal(hist[0].direction, 'import');
  assert.equal(hist[0].summary.totals.created, sim.totals.created);
  assert.ok(hist.some((h) => h.direction === 'export'));
  assert.equal((await secAC.get('/api/config-transfer')).status, 403);
  // Rejoué : plus rien à faire.
  const again = (await admin.post('/api/config-transfer/simulate', { config: file })).body.data;
  assert.deepEqual([again.totals.created, again.totals.updated, again.totals.skipped], [0, 0, 0], JSON.stringify(again.sections.filter((s) => s.details.length)));
  await admin.put('/api/gdpr', { retention_tickets_years: null });
});

test('import : chaque refus est nommé et n’empêche pas le reste ; rien n’est jamais désactivé ni renuméroté', async () => {
  // Un numéro a été attribué dans le registre des entrées de l'AC : sa numérotation ne change plus.
  assert.ok(Number(one("SELECT COALESCE(SUM(c.last_number), 0) AS n FROM register_counters c JOIN registers r ON r.id = c.register_id WHERE r.entity_id = ? AND r.direction = 'entree'", AC).n) > 0);
  const file = { format: 'courrier-configuration', format_version: 1, app_version: VERSION,
    registers: [{ entity: 'AC', direction: 'entree', prefix: 'NOUVEAU', digits: 4 }, { entity: 'CPAS', direction: 'depart', prefix: 'AC', digits: 6 }],
    services: [{ name_fr: 'Service A fictif', is_active: false, entities: ['AC'], parent: 'Service importé fictif' }, { name_fr: 'Service sans entité fictif', entities: [] }, { name_fr: 'Service d’ailleurs fictif', entities: ['XX'] }],
    mail_types: [{ entity: 'XX', label_fr: 'Type d’une entité inconnue' }, { entity: 'AC', label_fr: 'Demande fictive', is_active: false }],
    message_templates: [{ entity: 'AC', code: 'accuse', lang: 'nl', subject: 'Onderwerp {{champ_inconnu}}', body: 'Tekst' }],
    circuits: [{ entity: 'AC', name_fr: 'Circuit à acteur inconnu', type: 'Demande fictive', steps: [{ kind: 'visa', actor: 'user', actor_email: 'personne@exemple.test', label_fr: 'Visa' }] },
      { entity: 'AC', name_fr: 'Circuit sans cible', steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'Visa' }] },
      { entity: 'AC', name_fr: 'Circuit en doublon de cible', type: 'Demande fictive', steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'Visa' }] },
      { entity: 'AC', name_fr: 'Circuit au type inconnu', type: 'Type qui n’existe pas', steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'Visa' }] }],
    proposal_rules: [{ entity: 'AC', match_kind: 'mailbox', match_value: 'pas une adresse', type: 'Demande fictive' }, { entity: 'AC', match_kind: 'subject', match_value: 'sans cible' }],
    settings: { 'mail.smtp_password': 'secret-importé', 'auth.public_url': 'https://ailleurs.exemple.test', 'cle.inconnue': 'x', 'tickets.reopen_days': '9999', 'gdpr.aipd_status': 'inventé', 'stats.quarterly_report': '1' } };
  const sim = (await admin.post('/api/config-transfer/simulate', { config: file })).body.data;
  const reasons = Object.fromEntries(sim.sections.flatMap((s) => s.details.map((d) => [`${s.section}|${d.key}`, d.reason || d.action])));
  assert.equal(reasons['registers|AC · entree'], 'REGISTER_IN_USE');
  assert.equal(reasons['registers|CPAS · depart'], 'CODE_USED');
  assert.equal(reasons['services|Service A fictif'], 'PARENT_INVALID', 'pas de boucle entre un service et son propre enfant');
  assert.equal(reasons['services|Service sans entité fictif'], 'SERVICE_ENTITY_REQUIRED');
  assert.equal(reasons['services|Service d’ailleurs fictif'], 'ENTITY_UNKNOWN');
  assert.equal(reasons['mail_types|XX · Type d’une entité inconnue'], 'ENTITY_UNKNOWN');
  assert.equal(reasons['message_templates|AC · accuse · nl'], 'TEMPLATE_FIELD');
  assert.equal(reasons['circuits|AC · Circuit à acteur inconnu'], 'CIRCUIT_ACTOR');
  assert.equal(reasons['circuits|AC · Circuit sans cible'], 'CIRCUIT_TARGET');
  assert.equal(reasons['circuits|AC · Circuit en doublon de cible'], 'CIRCUIT_DUPLICATE');
  assert.equal(reasons['circuits|AC · Circuit au type inconnu'], 'REFERENCE_INVALID');
  assert.equal(reasons['proposal_rules|AC · mailbox · pas une adresse'], 'VALIDATION');
  assert.equal(reasons['proposal_rules|AC · subject · sans cible'], 'RULE_TARGET');
  assert.equal(reasons['settings|mail.smtp_password'], 'SETTING_NOT_TRANSFERABLE');
  assert.equal(reasons['settings|auth.public_url'], 'SETTING_NOT_TRANSFERABLE');
  assert.equal(reasons['settings|cle.inconnue'], 'SETTING_NOT_TRANSFERABLE');
  assert.equal(reasons['settings|tickets.reopen_days'], 'VALIDATION');
  assert.equal(reasons['settings|gdpr.aipd_status'], 'VALIDATION');
  assert.equal(reasons['settings|stats.quarterly_report'], 'updated');
  const imp = await admin.post('/api/config-transfer/import', { config: file, simulation_token: sim.simulation_token });
  assert.equal(imp.status, 200, JSON.stringify(imp.body));
  assert.equal(imp.body.data.totals.skipped, sim.totals.skipped);
  // Rien de désactivé, rien de renuméroté, aucun secret ni réglage d'instance écrit.
  assert.equal(Number(one('SELECT is_active FROM org_services WHERE id = ?', svcA).is_active), 1);
  assert.equal(Number(one('SELECT is_active FROM mail_types WHERE id = ?', tAC).is_active), 1);
  assert.equal(one("SELECT prefix FROM registers WHERE entity_id = ? AND direction = 'entree'", AC).prefix, 'AC');
  assert.equal(settingsStore.getSetting('mail.smtp_password'), SECRET_SMTP);
  assert.equal(settingsStore.getSetting('auth.public_url'), '');
  assert.equal(one("SELECT COUNT(*) AS n FROM app_settings WHERE key = 'cle.inconnue'").n == 0, true);
  assert.equal(settingsStore.getSetting('stats.quarterly_report'), '1');
  await admin.put('/api/stats/report', { enabled: false }).catch(() => {});
});

test('import : fichier d’un autre format ou mal formé refusé ; une ligne que la base refuse annule tout l’import', async () => {
  assert.equal((await admin.post('/api/config-transfer/simulate', { config: { format: 'autre-chose', format_version: 1 } })).body.code, 'CONFIG_FORMAT');
  assert.equal((await admin.post('/api/config-transfer/simulate', { config: { format: 'courrier-configuration', format_version: 2 } })).body.code, 'CONFIG_FORMAT');
  assert.equal((await admin.post('/api/config-transfer/simulate', { config: { format: 'courrier-configuration', format_version: 1, users: [] } })).status, 400, 'section inconnue');
  assert.equal((await admin.post('/api/config-transfer/simulate', { config: { format: 'courrier-configuration', format_version: 1, entities: [{ code: 'ZZ', name_fr: 'Z', name_nl: 'Z', password: 'x' }] } })).status, 400, 'champ inconnu');
  assert.equal((await admin.post('/api/config-transfer/simulate', { config: { format: 'courrier-configuration', format_version: 1, mail_types: [{ entity: 'AC', label_fr: 'X', deadline_days: 0 }] } })).status, 400, 'valeur hors bornes');
  assert.equal((await admin.post('/api/config-transfer/simulate', {})).status, 400);
  // Appel direct du service avec une ligne que le schéma aurait refusée : la base la refuse, tout est annulé, la ligne est nommée.
  const user = { id: one("SELECT id FROM users WHERE email = 'admin@exemple.test'").id, role: 'admin', roles: [] };
  const bad = { format: 'courrier-configuration', format_version: 1, entities: [{ code: 'ZZ', name_fr: 'Entité fictive valide', name_nl: 'Geldige entiteit' }, { code: 'YY', name_fr: 'x'.repeat(300), name_nl: 'Y' }] };
  assert.throws(() => transfer.importConfirmed(user, bad), (e) => e.code === 'CONFIG_ITEM' && /entities : YY/.test(e.details[0]) && !e.details[0].includes('xxxx'));
  assert.equal(one("SELECT COUNT(*) AS n FROM entities WHERE code IN ('ZZ', 'YY')").n == 0, true, 'tout ou rien : la première entité n’est pas restée');
  assert.throws(() => transfer.importConfirmed({ id: secAC.userId, role: 'agent', roles: [{ entity_id: AC, role: 'secretariat' }] }, bad), (e) => e.code === 'FORBIDDEN');
});

test('configuration par un assistant : export, simulation, import en deux temps ; réservé à l’administrateur', async () => {
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'export_configuration', arguments: {} })).code, 'FORBIDDEN');
  const ex = parse(await admin.mcp('tools/call', { name: 'export_configuration', arguments: {} }));
  assert.equal(ex.data.config.format, 'courrier-configuration');
  assert.ok(!JSON.stringify(ex.data).includes(SECRET_SMTP));
  assert.equal(audits('config.export').pop().channel, 'mcp');
  const file = { format: 'courrier-configuration', format_version: 1, faq: [{ question_fr: 'Question par assistant ?', question_nl: 'Vraag via assistent?', answer_fr: 'Réponse.', answer_nl: 'Antwoord.' }] };
  const sim = parse(await admin.mcp('tools/call', { name: 'simulate_configuration_import', arguments: { config: file } }));
  assert.equal(sim.data.totals.created, 1);
  assert.equal(sim.data.simulation_token, undefined, 'le jeton de l’écran n’est pas rendu à un assistant');
  assert.equal(parse(await admin.mcp('tools/call', { name: 'import_configuration', arguments: { config: file } })).code, 'NOT_FOUND', 'jamais en un seul appel');
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'prepare_import_configuration', arguments: { config: file } })).code, 'FORBIDDEN');
  const prep = parse(await admin.mcp('tools/call', { name: 'prepare_import_configuration', arguments: { config: file } }));
  assert.equal(prep.data.totals.created, 1);
  assert.equal(one("SELECT COUNT(*) AS n FROM help_faq WHERE question_fr = 'Question par assistant ?'").n == 0, true);
  const done = parse(await admin.mcp('tools/call', { name: 'confirm_import_configuration', arguments: { confirmation_token: prep.data.confirmation_token } }));
  assert.equal(done.data.totals.created, 1);
  assert.equal(one("SELECT COUNT(*) AS n FROM help_faq WHERE question_fr = 'Question par assistant ?'").n == 1, true);
  assert.equal(audits('config.import').pop().channel, 'mcp');
  const list = parse(await admin.mcp('tools/call', { name: 'list_configuration_transfers', arguments: {} }));
  assert.equal(list.data[0].channel, 'mcp');
});

test('import (0.9.1, E113) : un texte en place qui ne diffère du fichier que par des espaces de bord ou des fins de ligne Windows n’est ni compté modifié ni réécrit', async () => {
  const db = getDb();
  // Des textes enregistrés avec des espaces de bord, comme un écran de saisie peut en laisser (constat de la recette de la 0.9.0 sur la FAQ).
  const faq = one("SELECT id, question_nl, answer_fr, answer_nl FROM help_faq WHERE question_fr = 'Question importée ?'");
  const tpl = one("SELECT id, subject, body FROM message_templates WHERE entity_id = ? AND code = 'accuse' AND lang = 'fr'", AC);
  const day = one("SELECT id, label_fr FROM holidays WHERE label_fr = 'Pont fictif'");
  const stepRow = one("SELECT id, label_fr FROM circuit_steps WHERE label_fr = 'Visa du responsable'");
  const ent = one('SELECT id, name_nl FROM entities WHERE id = ?', AC);
  for (const row of [faq, tpl, day, stepRow, ent]) assert.ok(row, 'ligne de départ présente');
  db.prepare('UPDATE help_faq SET question_nl = ?, answer_fr = ?, answer_nl = ? WHERE id = ?').run(` ${faq.question_nl} `, `${faq.answer_fr}\n`, `\t${faq.answer_nl}\r\n`, faq.id);
  db.prepare('UPDATE message_templates SET subject = ?, body = ? WHERE id = ?').run(`${tpl.subject} `, `${tpl.body}\r\nSeconde ligne fictive.\r\n`, tpl.id);
  db.prepare('UPDATE holidays SET label_fr = ? WHERE id = ?').run(` ${day.label_fr}`, day.id);
  db.prepare('UPDATE circuit_steps SET label_fr = ? WHERE id = ?').run(`${stepRow.label_fr} `, stepRow.id);
  db.prepare('UPDATE entities SET name_nl = ? WHERE id = ?').run(`${ent.name_nl} `, ent.id);
  const state = () => JSON.stringify([one('SELECT question_nl, answer_fr, answer_nl, updated_at FROM help_faq WHERE id = ?', faq.id), one('SELECT subject, body, updated_at FROM message_templates WHERE id = ?', tpl.id),
    one('SELECT label_fr FROM holidays WHERE id = ?', day.id), one('SELECT label_fr FROM circuit_steps WHERE id = ?', stepRow.id), one('SELECT name_nl, updated_at FROM entities WHERE id = ?', ent.id)]);
  const before = state();
  try {
    const file = JSON.parse((await exportFile()).text);
    assert.equal(file.faq.find((f) => f.question_fr === 'Question importée ?').answer_nl, `\t${faq.answer_nl}\r\n`, 'le fichier porte le texte tel qu’il est enregistré');
    const sim = await admin.post('/api/config-transfer/simulate', { config: file });
    assert.equal(sim.status, 200, JSON.stringify(sim.body));
    assert.deepEqual([sim.body.data.totals.created, sim.body.data.totals.updated, sim.body.data.totals.skipped], [0, 0, 0], JSON.stringify(sim.body.data.sections.filter((s) => s.details.length)));
    const done = await admin.post('/api/config-transfer/import', { config: file, simulation_token: sim.body.data.simulation_token });
    assert.equal(done.status, 200, JSON.stringify(done.body));
    assert.deepEqual([done.body.data.totals.created, done.body.data.totals.updated, done.body.data.totals.skipped], [0, 0, 0]);
    assert.equal(state(), before, 'l’import du fichier exporté n’a réécrit aucun de ces textes');
    // Une vraie différence reste vue et appliquée.
    file.faq.find((f) => f.question_fr === 'Question importée ?').answer_fr = 'Réponse réellement changée.';
    const sim2 = await admin.post('/api/config-transfer/simulate', { config: file });
    assert.equal(sim2.body.data.totals.updated, 1, JSON.stringify(sim2.body.data.totals));
  } finally {
    db.prepare('UPDATE help_faq SET question_nl = ?, answer_fr = ?, answer_nl = ? WHERE id = ?').run(faq.question_nl, faq.answer_fr, faq.answer_nl, faq.id);
    db.prepare('UPDATE message_templates SET subject = ?, body = ? WHERE id = ?').run(tpl.subject, tpl.body, tpl.id);
    db.prepare('UPDATE holidays SET label_fr = ? WHERE id = ?').run(day.label_fr, day.id);
    db.prepare('UPDATE circuit_steps SET label_fr = ? WHERE id = ?').run(stepRow.label_fr, stepRow.id);
    db.prepare('UPDATE entities SET name_nl = ? WHERE id = ?').run(ent.name_nl, ent.id);
  }
});
