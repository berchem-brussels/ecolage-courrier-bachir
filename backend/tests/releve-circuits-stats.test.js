/**
 * Version 0.7.0, étapes 12, 14 et 20 réunies. Données fictives ; Microsoft Graph est simulé par un petit serveur local.
 * - Relève : courriel et pièce jointe dans la file, pièce jointe refusée notée, transfert reconnu, doublon signalé, rangement après
 *   enregistrement ou rejet, secret jamais rendu, dossier des copieurs, purge.
 * - Circuits : démarrage à l'enregistrement et à l'attribution, bannette « À viser », lecture par l'acteur, visa, remarque, réorientation,
 *   refus ; règles de proposition sans IA.
 * - Statistiques, rapport, conservation appliquée avec historique, export des données d'un contact.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');

const AC = 1; const CPAS = 2;
let srv; let admin; let secAC; let agentA; let agentB; let chefA; let aud; let svcA; let svcB; let tAC; let tAC2; let sender; let reasonAC; let graphSrv;
const parse = (r) => JSON.parse(r.body.result.content[0].text);
const audits = (action) => getDb().prepare('SELECT details_json FROM audit_log WHERE action = ? ORDER BY id').all(action);
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

// ---------------------------------------------------------------- faux Microsoft Graph
const graph = { calls: [], messages: {}, folders: {} };
function startGraph() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        graph.calls.push(`${req.method} ${decodeURIComponent(req.url.split('?')[0])}`);
        const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(obj ? JSON.stringify(obj) : ''); };
        if (req.url.includes('/oauth2/v2.0/token')) return body.includes('client_secret=secret-fictif') ? send(200, { access_token: 'jeton-fictif', expires_in: 3600 }) : send(401, { error: 'invalid_client' });
        if (req.headers.authorization !== 'Bearer jeton-fictif') return send(401, {});
        const m = /\/v1\.0\/users\/([^/]+)\/(.*)$/.exec(req.url.split('?')[0]);
        if (!m) return send(404, {});
        const box = decodeURIComponent(m[1]);
        const rest = m[2];
        const list = graph.messages[box] || [];
        if (rest === 'mailFolders/inbox') return send(200, { unreadItemCount: list.filter((x) => !x.isRead).length, totalItemCount: list.length });
        if (rest === 'mailFolders/inbox/messages') return send(200, { value: list.filter((x) => !x.isRead) });
        if (rest === 'mailFolders/inbox/childFolders' && req.method === 'GET') return send(200, { value: graph.folders[box] ? [{ id: graph.folders[box] }] : [] });
        if (rest === 'mailFolders/inbox/childFolders' && req.method === 'POST') { graph.folders[box] = `dossier-${box}`; return send(201, { id: graph.folders[box] }); }
        const mm = /^messages\/([^/]+)(\/attachments|\/move)?$/.exec(rest);
        if (!mm) return send(404, {});
        const msg = list.find((x) => x.id === decodeURIComponent(mm[1]));
        if (!msg) return send(404, {});
        if (mm[2] === '/attachments') return send(200, { value: msg.attachments || [] });
        if (mm[2] === '/move') { msg.movedTo = JSON.parse(body).destinationId; return send(201, { id: msg.id }); }
        if (req.method === 'PATCH') { Object.assign(msg, JSON.parse(body)); return send(200, msg); }
        return send(404, {});
      });
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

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
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: sender, type_id: tAC, subject: 'Objet fictif 0.7.0', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};

before(async () => {
  graphSrv = await startGraph();
  const g = `http://127.0.0.1:${graphSrv.address().port}`;
  process.env.GRAPH_BASE_URL = g;
  process.env.GRAPH_LOGIN_URL = g;
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', name_nl: 'Dienst A', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', name_nl: 'Dienst B', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  chefA = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcA] }], 'chefa');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'auditeur');
  tAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Type à viser', label_nl: 'Type' })).body.data.id;
  tAC2 = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Permis', label_nl: 'Vergunning' })).body.data.id;
  sender = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Expéditeur', first_name: 'Fictif', lang: 'fr', email: 'expediteur@exemple.test' })).body.data.id;
  reasonAC = (await secAC.get('/api/close-reasons?limit=200')).body.data.find((r) => r.entity_id === AC && r.is_active).id;
});
after(async () => { await srv.stop(); graphSrv.close(); });

// ---------------------------------------------------------------- étape 14

test('circuits : paramétrage contrôlé (cible, acteur, doublon, droits)', async () => {
  const steps = [{ kind: 'visa', actor: 'user', actor_user_id: agentB.userId, label_fr: 'Visa de B' }];
  assert.equal((await admin.post('/api/circuits', { entity_id: AC, name_fr: 'Sans cible', steps })).body.code, 'CIRCUIT_TARGET');
  assert.equal((await admin.post('/api/circuits', { entity_id: AC, name_fr: 'Acteur sans rôle', type_id: tAC, steps: [{ kind: 'visa', actor: 'user', actor_user_id: aud.userId + 99, label_fr: 'X' }] })).body.code, 'CIRCUIT_ACTOR');
  assert.equal((await secAC.post('/api/circuits', { entity_id: AC, name_fr: 'Registre', type_id: tAC, steps })).status, 403, 'le secrétariat ne paramètre pas');
  assert.equal((await admin.post('/api/circuits', { entity_id: AC, name_fr: 'Vide', type_id: tAC, steps: [] })).status, 400);
});

test('circuit du type : démarre à l’enregistrement ; l’acteur lit, vise ; remarque obligatoire ; fin du circuit', async () => {
  const c = await admin.post('/api/circuits', { entity_id: AC, name_fr: 'Visa du type', type_id: tAC, steps: [
    { kind: 'visa', actor: 'user', actor_user_id: agentB.userId, label_fr: 'Visa de B' },
    { kind: 'connaissance', actor: 'secretariat', label_fr: 'Prise de connaissance du secrétariat' }] });
  assert.equal(c.status, 201, JSON.stringify(c.body));
  assert.equal((await admin.post('/api/circuits', { entity_id: AC, name_fr: 'Doublon', type_id: tAC, steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'X' }] })).body.code, 'CIRCUIT_DUPLICATE');
  const m = await mail();
  let v = await agentB.get(`/api/mails/${m.id}`);
  assert.equal(v.status, 200, 'l’acteur de l’étape lit le courrier hors de son service');
  assert.equal(v.body.data.circuit.status, 'en_cours');
  assert.equal(v.body.data.circuit.can_act, true);
  assert.ok((await agentB.get('/api/mails?box=a_viser')).body.data.some((x) => x.id === m.id));
  assert.equal((await agentB.get('/api/mails/counts')).body.data.a_viser >= 1, true);
  assert.ok(getDb().prepare("SELECT 1 AS x FROM notifications WHERE user_id = ? AND mail_id = ? AND kind = 'visa'").get(agentB.userId, m.id));
  assert.equal((await agentA.post(`/api/mails/${m.id}/circuit`, { action: 'vise' })).status, 403, 'pas l’acteur');
  assert.equal((await secAC.post(`/api/mails/${m.id}/circuit`, { action: 'vise' })).status, 403, 'le secrétariat attend son étape');
  assert.equal((await agentB.post(`/api/mails/${m.id}/circuit`, { action: 'vise_remarque' })).body.code, 'REMARK_REQUIRED');
  v = await agentB.post(`/api/mails/${m.id}/circuit`, { action: 'vise' });
  assert.equal(v.status, 200, JSON.stringify(v.body));
  assert.equal(v.body.data.position, 2);
  assert.equal((await agentB.get(`/api/mails/${m.id}`)).status, 403, 'son étape faite, B ne lit plus le courrier');
  assert.equal((await agentB.post(`/api/mails/${m.id}/circuit`, { action: 'vise' })).status, 403);
  v = await secAC.post(`/api/mails/${m.id}/circuit`, { action: 'vise_remarque', remark: 'Vu, remarque fictive' });
  assert.equal(v.body.data.status, 'termine');
  assert.equal(v.body.data.steps[1].remark, 'Vu, remarque fictive');
  assert.equal((await secAC.post(`/api/mails/${m.id}/circuit`, { action: 'vise' })).body.code, 'CIRCUIT_NONE');
  // Les étapes d'un circuit en cours ne changent pas.
  const m2 = await mail();
  assert.equal((await admin.put(`/api/circuits/${c.body.data.id}`, { steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'Y' }] })).body.code, 'CIRCUIT_IN_USE');
  // Réorienter : remarque obligatoire, circuit interrompu, registre prévenu.
  assert.equal((await agentB.post(`/api/mails/${m2.id}/circuit`, { action: 'reoriente' })).body.code, 'REMARK_REQUIRED');
  v = await agentB.post(`/api/mails/${m2.id}/circuit`, { action: 'reoriente', remark: 'Pas pour moi, fictif' });
  assert.equal(v.body.data.status, 'interrompu');
  assert.ok(getDb().prepare("SELECT 1 AS x FROM notifications WHERE user_id = ? AND mail_id = ? AND kind = 'visa_reoriente'").get(secAC.userId, m2.id));
  // Un pli confidentiel n'entre jamais dans un circuit.
  const conf = await mail({ confidentiality: 'confidentiel', designee_ids: [agentA.userId] });
  assert.equal((await secAC.get(`/api/mails/${conf.id}`)).body.data.circuit, null);
  assert.equal((await admin.del(`/api/circuits/${c.body.data.id}`, { reason: 'Fin de l’essai' })).status, 200);
  assert.ok(audits('circuit.vise').length >= 1 && audits('circuit.reoriente').length === 1);
});

test('circuit du service : démarre à l’attribution ; le responsable du service vise', async () => {
  const c = await admin.post('/api/circuits', { entity_id: AC, name_fr: 'Visa du chef', service_id: svcA, steps: [{ kind: 'validation', actor: 'chef_service', label_fr: 'Validation du responsable' }] });
  assert.equal(c.status, 201, JSON.stringify(c.body));
  const m = await mail({ type_id: tAC2 });
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.circuit, null, 'pas encore de service');
  await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcA });
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.circuit.status, 'en_cours');
  assert.ok((await chefA.get('/api/mails?box=a_viser')).body.data.some((x) => x.id === m.id));
  assert.equal((await agentA.post(`/api/mails/${m.id}/circuit`, { action: 'vise' })).status, 403, 'un agent du service n’est pas le responsable');
  assert.equal((await chefA.post(`/api/mails/${m.id}/circuit`, { action: 'vise' })).body.data.status, 'termine');
  await admin.del(`/api/circuits/${c.body.data.id}`, { reason: 'Fin de l’essai' });
});

test('règles de proposition : expéditeur, mot de l’objet sans accents, boîte ; droits', async () => {
  assert.equal((await admin.post('/api/proposal-rules', { entity_id: AC, match_kind: 'subject', match_value: 'permis' })).body.code, 'RULE_TARGET');
  const r1 = await admin.post('/api/proposal-rules', { entity_id: AC, position: 1, match_kind: 'subject', match_value: 'Permis', type_id: tAC2 });
  assert.equal(r1.status, 201, JSON.stringify(r1.body));
  await admin.post('/api/proposal-rules', { entity_id: AC, position: 2, match_kind: 'sender', sender_contact_id: sender, service_id: svcB });
  await admin.post('/api/proposal-rules', { entity_id: AC, position: 3, match_kind: 'mailbox', match_value: 'urbanisme@exemple.test', service_id: svcA });
  let p = (await secAC.get(`/api/mails/proposal?entity_id=${AC}&subject=${encodeURIComponent('Demande de PÉRMIS de bâtir')}&sender_contact_id=${sender}`)).body.data;
  assert.equal(p.type_id, tAC2);
  assert.equal(p.service_id, svcB);
  p = (await secAC.get(`/api/mails/proposal?entity_id=${AC}&subject=Autre&mailbox=Urbanisme@exemple.test`)).body.data;
  assert.deepEqual([p.type_id, p.service_id], [null, svcA]);
  assert.equal((await agentA.get(`/api/mails/proposal?entity_id=${AC}&subject=x`)).status, 403);
  assert.equal((await secAC.post('/api/proposal-rules', { entity_id: AC, match_kind: 'subject', match_value: 'x', type_id: tAC })).status, 403);
  assert.equal((await admin.del(`/api/proposal-rules/${r1.body.data.id}`)).status, 200);
  assert.equal((await secAC.get(`/api/mails/proposal?entity_id=${AC}&subject=permis`)).body.data.type_id, null);
});

// ---------------------------------------------------------------- étape 12

test('relève : réglage par l’administrateur, secret jamais rendu, essai de connexion', async () => {
  assert.equal((await secAC.get('/api/intake')).status, 403);
  assert.equal((await admin.post('/api/intake/test', {})).body.code, 'INTAKE_NOT_CONFIGURED');
  assert.equal((await admin.put('/api/intake', { mailboxes: [{ address: 'pas-une-adresse', entity_id: AC, kind: 'courrier' }] })).status, 400);
  const r = await admin.put('/api/intake', { enabled: true, tenant_id: 'locataire-fictif', client_id: 'appli-fictive', client_secret: 'secret-fictif', dedup_days: 30, purge_days: 31,
    mailboxes: [{ address: 'courrier@exemple.test', entity_id: AC, kind: 'courrier', folder: 'Enregistré' }, { address: 'transfert@exemple.test', entity_id: AC, kind: 'transfert' }] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.data.secret_set, true);
  assert.ok(!JSON.stringify(r.body).includes('secret-fictif'), 'secret jamais rendu');
  assert.ok(!JSON.stringify(audits('intake.settings')).includes('secret-fictif'), 'secret jamais au journal');
  assert.ok(getDb().prepare("SELECT value FROM app_settings WHERE key = 'intake.client_secret'").get().value.startsWith('enc:'), 'secret chiffré en base');
  graph.messages['courrier@exemple.test'] = []; graph.messages['transfert@exemple.test'] = [];
  const t = await admin.post('/api/intake/test', {});
  assert.equal(t.body.data.ok, true, JSON.stringify(t.body));
});

test('relève : courriels dans la file, pièce jointe refusée, transfert, doublon ; enregistrement et rangement', async () => {
  graph.messages['courrier@exemple.test'] = [
    { id: 'm1', subject: 'Demande fictive', isRead: false, hasAttachments: true, receivedDateTime: '2026-12-15T08:00:00Z', from: { emailAddress: { address: 'Citoyen@Exemple.test', name: 'Citoyen Fictif' } },
      body: { contentType: 'html', content: '<p>Bonjour,<br>texte fictif.</p>' },
      attachments: [{ '@odata.type': '#microsoft.graph.fileAttachment', name: 'plan.pdf', contentBytes: PDF.toString('base64') }, { '@odata.type': '#microsoft.graph.fileAttachment', name: 'outil.exe', contentBytes: Buffer.from('MZ fictif').toString('base64') }] },
    { id: 'm3', subject: 'Demande fictive', isRead: false, hasAttachments: false, receivedDateTime: '2026-12-15T09:00:00Z', from: { emailAddress: { address: 'citoyen@exemple.test' } }, body: { contentType: 'text', content: 'Relance fictive' } }];
  graph.messages['transfert@exemple.test'] = [
    { id: 'm2', subject: 'TR: Plainte fictive', isRead: false, hasAttachments: false, receivedDateTime: '2026-12-15T10:00:00Z', from: { emailAddress: { address: 'agenta@exemple.test', name: 'Agent A' } },
      body: { contentType: 'text', content: 'Pour enregistrement.\n\nDe : Jean Fictif <jean@exemple.test>\nEnvoyé : lundi\nObjet : Plainte fictive\n\nTexte.' } }];
  const run = await admin.post('/api/intake/run', {});
  assert.equal(run.status, 200, JSON.stringify(run.body));
  assert.equal(run.body.data.emails, 3, JSON.stringify(run.body.data));
  const q = (await secAC.get(`/api/pieces?entity_id=${AC}&limit=200`)).body.data.filter((p) => p.source === 'courriel');
  const e1 = q.filter((p) => p.email_subject === 'Demande fictive' && p.email_from === 'citoyen@exemple.test');
  assert.equal(new Set(e1.map((p) => p.inbound_email_id)).size, 2, 'deux courriels du même expéditeur et objet');
  const first = e1.filter((p) => p.inbound_email_id === Math.min(...e1.map((x) => x.inbound_email_id)));
  assert.equal(first.length, 2, 'texte du courriel en PDF et plan.pdf ; outil.exe refusé');
  assert.ok(first.some((p) => p.original_name.startsWith('courriel-')) && first.some((p) => p.original_name === 'plan.pdf'));
  const row1 = getDb().prepare('SELECT * FROM inbound_emails WHERE id = ?').get(first[0].inbound_email_id);
  assert.deepEqual(JSON.parse(row1.refused_json).map((x) => x.reason), ['FILE_TYPE']);
  const dup = e1.find((p) => p.inbound_email_id !== first[0].inbound_email_id);
  assert.ok(getDb().prepare('SELECT duplicate_hint FROM inbound_emails WHERE id = ?').get(dup.inbound_email_id).duplicate_hint, 'doublon probable signalé');
  const fwd = q.find((p) => p.email_mailbox === 'transfert@exemple.test');
  assert.equal(fwd.email_from, 'jean@exemple.test', 'expéditeur d’origine lu dans le transfert');
  assert.equal(fwd.email_subject, 'Plainte fictive', 'préfixe TR: retiré');
  assert.equal(fwd.forwarded_by_first_name, 'agenta', 'agent qui a transféré');
  assert.ok(graph.messages['courrier@exemple.test'].every((x) => x.isRead), 'courriels marqués lus');
  assert.equal((await admin.post('/api/intake/run', {})).body.data.emails, 0, 'pas de seconde relève');
  // Enregistrement avec les pièces du courriel : origine « courriel », courriel rangé au passage suivant.
  const m = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: sender, type_id: tAC2, subject: 'Demande fictive', piece_ids: first.map((p) => p.id) });
  assert.equal(m.status, 201, JSON.stringify(m.body));
  assert.equal(getDb().prepare('SELECT origin FROM mails WHERE id = ?').get(m.body.data.id).origin, 'courriel');
  assert.equal(getDb().prepare('SELECT status, mail_id FROM inbound_emails WHERE id = ?').get(first[0].inbound_email_id).status, 'enregistre');
  // Rejet d'une pièce d'un courriel : tout le courriel est rejeté.
  const r = await secAC.del(`/api/pieces/${fwd.id}`, { reason: 'Hors sujet fictif' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(getDb().prepare('SELECT status FROM inbound_emails WHERE id = ?').get(fwd.inbound_email_id).status, 'rejete');
  await admin.post('/api/intake/run', {});
  assert.equal(graph.messages['courrier@exemple.test'].find((x) => x.id === 'm1').movedTo, 'dossier-courrier@exemple.test', 'rangé dans le dossier réglé');
  assert.equal(graph.messages['transfert@exemple.test'][0].movedTo, 'dossier-transfert@exemple.test', 'courriel rejeté rangé aussi');
  assert.equal(graph.messages['courrier@exemple.test'].find((x) => x.id === 'm3').movedTo, undefined, 'courriel encore dans la file : pas rangé');
  assert.ok(!graph.calls.some((c) => c.startsWith('DELETE')), 'jamais de suppression dans la boîte');
});

test('relève : dossier des copieurs, puis purge de la file (trace sans contenu)', async () => {
  const { DEPOT_DIR } = require('../src/config');
  const dir = path.join(DEPOT_DIR, 'AC');
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, 'scan-fictif.pdf');
  fs.writeFileSync(f, PDF);
  const old = new Date(Date.now() - 5 * 60000);
  fs.utimesSync(f, old, old);
  fs.writeFileSync(path.join(dir, 'en-cours.pdf'), PDF);
  assert.equal((await admin.post('/api/intake/run', {})).body.data.depot, 0, 'dépôt éteint');
  await admin.put('/api/intake', { depot_enabled: true });
  const run = await admin.post('/api/intake/run', {});
  assert.equal(run.body.data.depot, 1, 'seul le fichier terminé depuis une minute entre');
  assert.ok(!fs.existsSync(f) && fs.readdirSync(path.join(dir, 'traites')).length === 1, 'fichier rangé dans traites/');
  assert.ok(fs.existsSync(path.join(dir, 'en-cours.pdf')));
  const scan = (await secAC.get(`/api/pieces?entity_id=${AC}&limit=200`)).body.data.find((p) => p.source === 'copieur');
  assert.equal(scan.original_name, 'scan-fictif.pdf');
  // Purge : la pièce, vieillie au-delà de la durée, perd son fichier et son nom ; la ligne reste.
  getDb().prepare("UPDATE pieces SET created_at = datetime('now', '-40 days') WHERE id = ?").run(scan.id);
  const storage = getDb().prepare('SELECT storage_name FROM pieces WHERE id = ?').get(scan.id).storage_name;
  const out = require('../src/services/intake').purge({ force: true });
  assert.ok(out.pieces >= 1, JSON.stringify(out));
  const row = getDb().prepare('SELECT status, original_name, purged_at, reject_reason FROM pieces WHERE id = ?').get(scan.id);
  assert.equal(row.status, 'rejetee');
  assert.equal(row.original_name, 'fichier purgé');
  assert.ok(row.purged_at && /Purge automatique/.test(row.reject_reason));
  assert.ok(!fs.existsSync(require('../src/services/pieces').absolutePath(storage)), 'fichier effacé');
});

// ---------------------------------------------------------------- étape 20

test('statistiques : nombres par service et par langue, droits, export Excel ; rapport éteint par défaut', async () => {
  const m = await mail({ type_id: tAC2, lang: 'nl' });
  await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcB });
  await agentB.post(`/api/mails/${m.id}/take`, {});
  await agentB.post(`/api/mails/${m.id}/close`, { close_reason_id: reasonAC });
  const s = await secAC.get(`/api/stats?entity_id=${AC}&group=service`);
  assert.equal(s.status, 200, JSON.stringify(s.body));
  assert.ok(s.body.data.totals.received >= 1 && s.body.data.totals.closed >= 1);
  assert.ok(s.body.data.rows.find((r) => r.key === `s${svcB}`).closed >= 1);
  assert.ok(!JSON.stringify(s.body).includes('Objet fictif'), 'aucun objet dans les statistiques');
  const l = await aud.get(`/api/stats?entity_id=${AC}&group=lang`);
  assert.equal(l.status, 200);
  assert.ok(l.body.data.rows.some((r) => r.key === 'lnl'), 'langue des courriers (CL-007)');
  assert.equal((await agentA.get(`/api/stats?entity_id=${AC}`)).status, 403);
  assert.equal((await secAC.get(`/api/stats?entity_id=${AC}&group=x`)).status, 400);
  const x = await secAC.get(`/api/stats/export?entity_id=${AC}&group=type`);
  assert.equal(x.status, 200);
  assert.equal(x.buffer.subarray(0, 2).toString(), 'PK');
  const rep = await admin.get('/api/stats/report');
  assert.equal(rep.body.data.enabled, false);
  assert.equal((await secAC.get('/api/stats/report')).status, 403);
  assert.equal((await admin.put('/api/stats/report', { enabled: true })).body.data.enabled, true);
  const sent = await require('../src/services/stats').sendQuarterly({});
  assert.equal(sent.skipped, 'mail_not_ready', 'rien ne part sans messagerie');
});

test('conservation : simulation, passage, courrier et contact anonymisés, fichiers effacés, historique ; droits', async () => {
  const c = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Ancien', first_name: 'Correspondant', lang: 'fr', email: 'ancien@exemple.test', street: 'Rue Fictive 9' })).body.data.id;
  const pid = require('../src/services/pieces').storeSystem(AC, PDF, 'ancien-fictif.pdf', {}).id;
  const storage = getDb().prepare('SELECT storage_name FROM pieces WHERE id = ?').get(pid).storage_name;
  const old = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: c, type_id: tAC2, subject: 'Vieille demande fictive', received_date: '2020-03-01', notes: 'Note fictive', piece_ids: [pid] });
  assert.equal(old.status, 201, JSON.stringify(old.body));
  await secAC.post(`/api/mails/${old.body.data.id}/comments`, { body: 'Commentaire fictif', scope: 'entity' });
  const recent = await mail({ type_id: tAC2 });
  assert.equal((await secAC.get('/api/gdpr/retention-run/preview')).status, 403);
  assert.equal((await admin.get('/api/gdpr/retention-run/preview')).body.data.mails, 0, 'aucune durée : rien d’échu');
  await admin.put(`/api/gdpr/retention/${tAC2}`, { retention_years: 5, retention_ref: 'Tableau fictif' });
  const pv = (await admin.get('/api/gdpr/retention-run/preview')).body.data;
  assert.equal(pv.mails, 1, JSON.stringify(pv));
  assert.equal(pv.by_type[0].type_id, tAC2);
  const run = await admin.post('/api/gdpr/retention-run/run', {});
  assert.equal(run.status, 200, JSON.stringify(run.body));
  assert.equal(run.body.data.mails, 1);
  const m = getDb().prepare('SELECT subject, notes, number, anonymised_at, type_id, received_date FROM mails WHERE id = ?').get(old.body.data.id);
  assert.equal(m.subject, '[Anonymisé]');
  assert.equal(m.notes, null);
  assert.ok(m.anonymised_at && m.number && m.received_date === '2020-03-01', 'la ligne du registre reste');
  assert.equal(getDb().prepare('SELECT subject FROM mails WHERE id = ?').get(recent.id).subject, 'Objet fictif 0.7.0', 'courrier récent intact');
  const pc = getDb().prepare('SELECT original_name, purged_at FROM pieces WHERE id = ?').get(pid);
  assert.ok(pc.purged_at && pc.original_name === 'fichier anonymisé', 'pièce marquée');
  assert.ok(!fs.existsSync(require('../src/services/pieces').absolutePath(storage)), 'fichier effacé du disque');
  assert.equal((await secAC.get(`/api/pieces/${pid}/contenu`)).status, 410, 'contenu disparu, ligne gardée');
  assert.ok(getDb().prepare('SELECT body FROM mail_comments WHERE mail_id = ?').all(old.body.data.id).every((x) => x.body === '[Anonymisé]'), 'commentaires anonymisés');
  const ct = getDb().prepare('SELECT name, email, street, anonymised_at FROM contacts WHERE id = ?').get(c);
  assert.deepEqual([ct.name, ct.email, ct.street], ['[Anonymisé]', null, null]);
  assert.equal(getDb().prepare('SELECT anonymised_at FROM contacts WHERE id = ?').get(sender).anonymised_at, null, 'contact qui a des courriers vivants gardé');
  const g = await admin.get('/api/gdpr');
  assert.equal(g.body.data.anonymisations[0].mails, 1);
  assert.equal(g.body.data.anonymisations[0].mode, 'manuel');
  assert.ok(!JSON.stringify(audits('retention.run')).includes('Vieille demande'), 'journal sans contenu');
  assert.equal((await admin.post('/api/gdpr/retention-run/run', {})).body.data.mails, 0, 'un courrier n’est anonymisé qu’une fois');
  assert.equal((await secAC.post('/api/gdpr/retention-run/run', {})).status, 403);
});

test('export des données d’un contact : fichier Excel, journal ; refusé à l’agent', async () => {
  const r = await secAC.get(`/api/contacts/${sender}/export`);
  assert.equal(r.status, 200);
  assert.equal(r.buffer.subarray(0, 2).toString(), 'PK');
  assert.match(r.headers.get('content-disposition'), /contact-\d+-donnees\.xlsx/);
  const det = JSON.parse(audits('contact.export').pop().details_json);
  assert.ok(det.incoming >= 1);
  assert.equal((await agentA.get(`/api/contacts/${sender}/export`)).status, 403);
});

test('MCP : visa, proposition, statistiques ; conservation en deux temps', async () => {
  const p = parse(await secAC.mcp('tools/call', { name: 'propose_type_service', arguments: { entity_id: AC, sender_contact_id: sender } }));
  assert.equal(p.data.service_id, svcB);
  assert.ok(parse(await aud.mcp('tools/call', { name: 'get_stats', arguments: { entity_id: AC, group: 'month' } })).data.rows);
  const prep = parse(await admin.mcp('tools/call', { name: 'prepare_run_retention', arguments: {} }));
  assert.ok(prep.data.confirmation_token);
  assert.equal(parse(await admin.mcp('tools/call', { name: 'confirm_run_retention', arguments: { confirmation_token: prep.data.confirmation_token } })).data.mails, 0);
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'get_intake_settings', arguments: {} })).code, 'FORBIDDEN');
});

test('relève : texte d’un courriel HTML sans balise ni script, entités décodées une fois ; adresse de boîte contrôlée', async () => {
  const { htmlToText } = require('../src/services/intake');
  assert.equal(htmlToText('<p>Bonjour&nbsp;<b>Marie</b></p><script>alert(1)</script><STYLE>x{}</STYLE>Ligne<br/>2 &amp;lt;i&amp;gt; &lt;b&gt;'), 'Bonjour Marie\nLigne\n2 &lt;i&gt; <b>');
  assert.ok(!htmlToText('<scr<script>ipt>alert(1)</script>fin').includes('<'), 'balise imbriquée : aucun « < » ne reste');
  for (const address of ['sans-arobase.exemple.test', 'a@b', '@exemple.test', 'a@@exemple.test', 'a b@exemple.test', `${'!@!.'.repeat(5000)}`]) {
    assert.equal((await admin.put('/api/intake', { mailboxes: [{ address, entity_id: AC, kind: 'courrier' }] })).status, 400, address.slice(0, 30));
  }
});
