/**
 * Version 0.10.0 : transfert d'un courrier vers le registre d'une autre entité (étape 13, CE-063) et sécurité (E115 points 1 et 2) :
 * webhooks refusés vers le réseau interne sauf exception, résolution de nom gardée à l'envoi, alertes de sécurité par courriel.
 * Données fictives ; un faux serveur SMTP reçoit les alertes.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const fakeSmtp = require('./fake-smtp');
const alerts = require('../src/services/security-alerts');
const webhooks = require('../src/services/webhooks');
const pieces = require('../src/services/pieces');

const AC = 1; const CPAS = 2;
let srv; let smtp; let admin; let secAC; let secCPAS; let gesCPAS; let agentA; let both; let svcA; let tAC; let tAC2; let tCPAS; let tCPASsame; let sender;
const parse = (r) => JSON.parse(r.body.result.content[0].text);
const audits = (action) => getDb().prepare('SELECT details_json, entity_id, user_id FROM audit_log WHERE action = ? ORDER BY id').all(action);

async function create(entityRoles, name, extra = {}) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles, ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
const mail = async (data = {}) => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: sender, type_id: tAC, subject: 'Courrier fictif adressé à la mauvaise entité', received_date: '2026-12-01', ...data });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
async function upload(c, mailId) {
  const fd = new FormData();
  fd.append('mail_id', String(mailId));
  fd.append('file', new Blob([pdf], { type: 'application/pdf' }), 'lettre fictive.pdf');
  const res = await fetch(`${srv.base}/api/pieces`, { method: 'POST', headers: { Cookie: c.cookie, 'X-CSRF-Token': c.csrf }, body: fd });
  return { status: res.status, body: await res.json() };
}

before(async () => {
  smtp = await fakeSmtp.start();
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', name_nl: 'Dienst A', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  gesCPAS = await create([{ entity_id: CPAS, role: 'gestionnaire' }], 'gescpas');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  both = await create([{ entity_id: AC, role: 'secretariat' }, { entity_id: CPAS, role: 'secretariat' }], 'deuxentites');
  tAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande fictive', label_nl: 'Fictieve aanvraag' })).body.data.id;
  tAC2 = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Facture fictive', label_nl: 'Fictieve factuur' })).body.data.id;
  tCPAS = (await admin.post('/api/mail-types', { entity_id: CPAS, label_fr: 'Aide sociale fictive', label_nl: 'Fictieve sociale hulp' })).body.data.id;
  tCPASsame = (await admin.post('/api/mail-types', { entity_id: CPAS, label_fr: 'Demande fictive', label_nl: 'Fictieve aanvraag', deadline_days: 30 })).body.data.id;
  sender = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Expéditeur', first_name: 'Fictif', lang: 'fr', email: 'expediteur@exemple.test' })).body.data.id;
});
after(async () => { await srv.stop(); await smtp.close(); });

// ---------------------------------------------------------------- transfert entre entités (CE-063)
test('transfert : choix offerts au registre d’origine, type proposé quand le libellé est le même ; refusé aux autres', async () => {
  const m = await mail();
  const o = await secAC.get(`/api/mails/${m.id}/transfer`);
  assert.equal(o.status, 200, JSON.stringify(o.body));
  assert.deepEqual(o.body.data.targets.map((t) => t.id), [CPAS], 'l’autre entité seulement');
  const cp = o.body.data.targets[0];
  assert.equal(cp.proposed_type_id, tCPASsame);
  assert.ok(cp.types.some((t) => t.id === tCPAS));
  assert.deepEqual(Object.keys(cp.types[0]).sort(), ['id', 'label_fr', 'label_nl'], 'libellés seulement');
  for (const c of [agentA, secCPAS]) assert.equal((await c.get(`/api/mails/${m.id}/transfer`)).status, 403);
  assert.equal((await secAC.post(`/api/mails/${m.id}/transfer`, { entity_id: AC, type_id: tAC })).body.code, 'TRANSFER_TARGET', 'pas vers sa propre entité');
  assert.equal((await secAC.post(`/api/mails/${m.id}/transfer`, { entity_id: CPAS, type_id: tAC })).body.code, 'TRANSFER_TARGET', 'type de l’autre entité seulement');
  assert.equal((await secAC.post(`/api/mails/${m.id}/transfer`, { entity_id: CPAS, type_id: tCPAS, inconnu: 1 })).status, 400);
  assert.equal(getDb().prepare('SELECT status FROM mails WHERE id = ?').get(m.id).status, 'enregistre', 'rien n’a changé');
});

test('transfert : nouveau numéro au CPAS, origine annulée « transféré », lien gardé, pièces recopiées, notes internes non transmises', async () => {
  const m = await mail({ notes: 'Remarque interne de l’AC à ne pas transmettre', sender_reference: 'REF-FICTIVE-1' });
  // Une pièce rattachée, puis le courrier attribué à un service de l'AC.
  const up = await upload(secAC, m.id);
  assert.equal(up.status, 201, JSON.stringify(up.body));
  assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcA })).status, 200);
  const before = getDb().prepare("SELECT last_number FROM register_counters rc JOIN registers r ON r.id = rc.register_id WHERE r.entity_id = ? AND r.direction = 'entree' AND rc.year = 2026").get(CPAS);
  const r = await secAC.post(`/api/mails/${m.id}/transfer`, { entity_id: CPAS, type_id: tCPASsame, note: 'Concerne une aide du CPAS' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const to = r.body.data.to;
  assert.match(to.number, /^CPAS-2026-\d{6}$/);
  assert.equal(to.entity_code, 'CPAS');
  assert.equal(to.pieces, 1);
  assert.equal(Number(to.number.slice(-6)), ((before && before.last_number) || 0) + 1, 'numéro suivant du registre du CPAS, sans trou');
  // Origine : annulée avec le motif « transféré » et le lien ; la personne qui transfère lit encore l'origine, pas la destination.
  const og = r.body.data.mail;
  assert.equal(og.status, 'annule');
  assert.match(og.cancel_reason, /^Transféré \/ Overgedragen : CPAS-2026-/);
  assert.equal(og.transferred_to, to.id);
  assert.equal(og.transferred_to_number, to.number);
  assert.equal(og.rights.transfer, false);
  assert.equal(og.rights.message, true, 'l’origine peut encore prévenir l’expéditeur');
  assert.ok(og.timeline.some((i) => i.type === 'transfert_envoye' && i.number === to.number));
  assert.equal((await secAC.get(`/api/mails/${to.id}`)).status, 403, 'l’AC ne lit pas le courrier du CPAS');
  // Destination : non attribuée, type et échéance du CPAS, pièce recopiée dans un autre fichier, aucune note interne de l'AC.
  const d = (await secCPAS.get(`/api/mails/${to.id}`)).body.data;
  assert.equal(d.entity_id, CPAS);
  assert.equal(d.service_id, null);
  assert.equal(d.type_id, tCPASsame);
  assert.ok(d.due_date, 'échéance du type du CPAS');
  assert.equal(d.subject, m.subject);
  assert.equal(d.sender_reference, 'REF-FICTIVE-1');
  assert.equal(d.notes, null, 'notes internes non transmises');
  assert.equal(d.transfer_note, 'Concerne une aide du CPAS');
  assert.equal(d.transferred_from_number, m.number);
  assert.ok(d.timeline.some((i) => i.type === 'transfert_recu' && i.number === m.number));
  assert.equal(d.pieces.length, 1);
  const [p0] = getDb().prepare('SELECT storage_name, sha256 FROM pieces WHERE mail_id = ?').all(m.id);
  const [p1] = getDb().prepare('SELECT storage_name, sha256, entity_id FROM pieces WHERE mail_id = ?').all(to.id);
  assert.equal(p1.sha256, p0.sha256);
  assert.notEqual(p1.storage_name, p0.storage_name, 'fichier distinct');
  assert.equal(p1.entity_id, CPAS);
  assert.ok(fs.existsSync(pieces.absolutePath(p1.storage_name)));
  // Dans « À attribuer » du CPAS ; les tenants du registre du CPAS sont notifiés, pas l'AC.
  assert.ok((await secCPAS.get(`/api/mails?box=a_attribuer&entity_id=${CPAS}`)).body.data.some((x) => x.id === to.id));
  for (const c of [secCPAS, gesCPAS]) assert.ok((await c.get('/api/notifications')).body.data.some((n) => n.mail_id === to.id && n.kind === 'transfere'));
  assert.equal(getDb().prepare("SELECT COUNT(*) AS n FROM notifications WHERE mail_id = ? AND user_id = ?").get(to.id, secAC.userId).n, 0);
  // Journal : transfert sur l'origine, enregistrement sur la destination, sans objet.
  const t = JSON.parse(audits('mail.transfer').pop().details_json);
  assert.deepEqual(t, { number: m.number, to_number: to.number, to_entity_id: CPAS });
  const reg = JSON.parse(audits('mail.register').pop().details_json);
  assert.equal(reg.transferred_from, m.number);
  assert.equal(JSON.stringify(audits('mail.transfer')).includes(m.subject), false);
  // Un second transfert de l'origine est refusé (annulée) ; la destination se transfère de nouveau par le CPAS seulement.
  assert.equal((await secAC.post(`/api/mails/${m.id}/transfer`, { entity_id: CPAS, type_id: tCPAS })).body.code, 'CANCELLED');
  const back = await secCPAS.get(`/api/mails/${to.id}/transfer`);
  assert.equal(back.body.data.targets[0].id, AC);
  // Une personne qui tient les deux registres lit les deux, et le lien dans les deux sens.
  assert.equal((await both.get(`/api/mails/${to.id}`)).body.data.transferred_from, m.id);
});

test('transfert : pli confidentiel refusé ; courrier restreint transféré sans personne désignée ; courrier clos refusé', async () => {
  const conf = await mail({ confidentiality: 'confidentiel', designee_ids: [agentA.userId], subject: 'x' });
  assert.equal((await secAC.post(`/api/mails/${conf.id}/transfer`, { entity_id: CPAS, type_id: tCPAS })).body.code, 'TRANSFER_CONFIDENTIAL');
  const restr = await mail({ confidentiality: 'restreint', designee_ids: [agentA.userId] });
  const r = await secAC.post(`/api/mails/${restr.id}/transfer`, { entity_id: CPAS, type_id: tCPAS });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const d = (await secCPAS.get(`/api/mails/${r.body.data.to.id}`)).body.data;
  assert.equal(d.confidentiality, 'restreint');
  assert.deepEqual(d.designees, [], 'personne désignée de l’AC non reprise');
  // Clos : refusé.
  const c = await mail();
  await secAC.put(`/api/mails/${c.id}/attribution`, { service_id: svcA });
  await agentA.post(`/api/mails/${c.id}/take`, {});
  const reason = (await secAC.get('/api/close-reasons?limit=200')).body.data.find((x) => x.entity_id === AC && x.is_active).id;
  assert.equal((await agentA.post(`/api/mails/${c.id}/close`, { close_reason_id: reason })).status, 200);
  assert.equal((await secAC.post(`/api/mails/${c.id}/transfer`, { entity_id: CPAS, type_id: tCPAS })).body.code, 'CLOSED');
});

test('transfert par un assistant : deux appels, résumé sans écriture puis transfert ; message « transmission » encore offert sur l’origine', async () => {
  const m = await mail();
  const prep = await secAC.mcp('tools/call', { name: 'prepare_transfer_mail', arguments: { id: m.id, entity_id: CPAS, type_id: tCPAS } });
  const p = parse(prep).data;
  assert.equal(p.to_entity, 'CPAS');
  assert.equal(getDb().prepare('SELECT status FROM mails WHERE id = ?').get(m.id).status, 'enregistre', 'rien d’écrit avant la confirmation');
  const done = parse(await secAC.mcp('tools/call', { name: 'confirm_transfer_mail', arguments: { confirmation_token: p.confirmation_token } })).data;
  assert.match(done.to.number, /^CPAS-/);
  assert.equal(audits('mail.transfer').pop().user_id, secAC.userId);
  const msg = await secAC.get(`/api/mails/${m.id}/message?code=transmission&administration=CPAS`);
  assert.equal(msg.status, 200, JSON.stringify(msg.body));
  assert.match(msg.body.data.body, /CPAS/);
});

// ---------------------------------------------------------------- webhooks : réseau interne (E115, point 1)
test('webhooks : https vers une adresse publique ; réseau interne et http refusés sauf hôte des exceptions', async () => {
  const post = (url) => admin.post('/api/webhooks', { name: 'Application fictive', url, events: ['mail.created'] });
  assert.equal((await post('https://application-fictive.exemple.test/recoit')).status, 201);
  for (const url of ['https://192.168.1.10/x', 'https://172.20.0.1/x', 'https://100.64.0.1/x', 'https://[fd00::1]/x', 'https://[fe80::1]/x', 'https://0.0.0.0/x', 'https://sous.localhost/x']) {
    assert.equal((await post(url)).body.code, 'WEBHOOK_INTERNAL', url);
  }
  assert.equal((await post('http://application-fictive.exemple.test/x')).body.code, 'WEBHOOK_URL');
  assert.equal((await admin.put('/api/settings/security', { webhook_allowed_hosts: 'interne.exemple.test, 192.168.1.10' })).status, 200);
  assert.equal((await post('https://192.168.1.10/x')).status, 201, 'hôte des exceptions admis');
  assert.equal((await post('http://interne.exemple.test/x')).status, 201, 'http admis pour un hôte des exceptions');
  assert.equal((await post('https://192.168.1.11/x')).body.code, 'WEBHOOK_INTERNAL', 'l’exception vaut pour l’hôte nommé seulement');
  assert.equal((await admin.put('/api/settings/security', { webhook_allowed_hosts: 'http://x/y' })).status, 400, 'un hôte, pas une adresse');
  assert.equal((await secAC.put('/api/settings/security', { webhook_allowed_hosts: '' })).status, 403);
  await admin.put('/api/settings/security', { webhook_allowed_hosts: '' });
});

test('webhooks : à l’envoi, un nom qui se résout vers le réseau interne est refusé (résolution gardée)', async () => {
  const fake = (addrs) => (host, opts, cb) => cb(null, addrs);
  const call = (guard, all) => new Promise((resolve) => guard('application.exemple.test', { all }, (err, a, f) => resolve({ err, a, f })));
  const internal = await call(webhooks.lookupGuard(false, fake([{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.7', family: 4 }])), true);
  assert.equal(internal.err.code, 'EINTERNAL', 'une seule adresse interne suffit à refuser');
  const mapped = await call(webhooks.lookupGuard(false, fake([{ address: '::ffff:127.0.0.1', family: 6 }])), false);
  assert.equal(mapped.err.code, 'EINTERNAL');
  const pub = await call(webhooks.lookupGuard(false, fake([{ address: '93.184.216.34', family: 4 }])), false);
  assert.deepEqual([pub.err, pub.a, pub.f], [null, '93.184.216.34', 4]);
  const pubAll = await call(webhooks.lookupGuard(false, fake([{ address: '93.184.216.34', family: 4 }])), true);
  assert.deepEqual(pubAll.a, [{ address: '93.184.216.34', family: 4 }]);
  const allowed = await call(webhooks.lookupGuard(true, fake([{ address: '10.0.0.7', family: 4 }])), false);
  assert.equal(allowed.a, '10.0.0.7', 'hôte des exceptions : adresse interne admise');
  // Une adresse devenue interne entre l'enregistrement et l'envoi (réglage retiré) n'est pas appelée.
  await admin.put('/api/settings/security', { webhook_allowed_hosts: '127.0.0.1' });
  const h = (await admin.post('/api/webhooks', { name: 'Interne fictif', url: 'http://127.0.0.1:9/recoit', events: ['mail.created'] })).body.data;
  await admin.put('/api/settings/security', { webhook_allowed_hosts: '' });
  const t = await admin.post(`/api/webhooks/${h.id}/test`, {});
  assert.deepEqual([t.body.data.ok, t.body.data.error], [false, 'adresse refusée']);
});

// ---------------------------------------------------------------- alertes de sécurité (E115, point 2)
test('alertes : réglages réservés à l’administrateur ; rien ne part sans adresse ni messagerie ; essai par courriel', async () => {
  assert.equal((await secAC.get('/api/settings/security')).status, 403);
  assert.equal((await admin.put('/api/settings/security', { alert_emails: 'pas-une-adresse' })).status, 400);
  assert.equal((await admin.put('/api/settings/security', { login_fail_threshold: 2 })).status, 400);
  assert.equal((await admin.post('/api/settings/security/test', {})).body.code, 'ALERT_NO_RECIPIENT');
  // Sans messagerie réglée : l'alerte est notée non envoyée.
  await admin.put('/api/settings/security', { alert_emails: 'securite@exemple.test' });
  await alerts.drain();
  const last = getDb().prepare('SELECT * FROM security_alerts ORDER BY id DESC LIMIT 1').get();
  assert.deepEqual([last.kind, last.sent_count, last.error], ['reglage_securite', 0, 'messagerie non réglée']);
  assert.equal((await admin.post('/api/settings/security/test', {})).body.code, 'MAIL_NOT_CONFIGURED');
  await admin.put('/api/settings/mail', { transport: 'smtp', smtp_host: '127.0.0.1', smtp_port: smtp.port, smtp_secure: 'aucun', from_address: 'courrier@exemple.test', from_name: 'Courrier fictif' });
  smtp.messages.length = 0;
  const t = await admin.post('/api/settings/security/test', {});
  assert.deepEqual([t.status, t.body.data.sent], [200, 1]);
  assert.equal(smtp.messages.length, 1);
  assert.match(smtp.messages[0].subject, /Alerte d’essai/);
  // Lecture : le journal ne garde pas les adresses.
  assert.equal(JSON.stringify(audits('settings.security')).includes('securite@exemple.test'), false);
  const v = (await admin.get('/api/settings/security')).body.data;
  assert.deepEqual([v.recipients, v.mail_ready, v.login_fail_threshold], [1, true, 10]);
});

test('alertes : administrateur créé ou promu, accès de secours, réglage de connexion, jeton, webhook : un courriel, sans secret', async () => {
  smtp.messages.length = 0;
  const r = await admin.post('/api/users', { email: 'nouvel-admin@exemple.test', first_name: 'N', last_name: 'A', user_role: 'admin' });
  assert.equal(r.status, 201);
  await alerts.drain();
  assert.equal(smtp.messages.length, 1);
  assert.match(smtp.messages[0].subject, /Droit d’administrateur donné/);
  assert.match(smtp.messages[0].text, /nouvel-admin@exemple\.test/);
  assert.match(smtp.messages[0].text, /admin@exemple\.test/, 'compte qui a agi');
  assert.equal(smtp.messages[0].text.includes(r.body.data.generated_password), false, 'jamais le mot de passe');
  // Modifier un agent sans le promouvoir ne déclenche rien ; le promouvoir, oui.
  smtp.messages.length = 0;
  await admin.put(`/api/users/${agentA.userId}`, { first_name: 'Agent' });
  await alerts.drain();
  assert.equal(smtp.messages.length, 0);
  await admin.put(`/api/users/${agentA.userId}`, { user_role: 'admin' });
  await alerts.drain();
  assert.equal(smtp.messages.length, 1);
  await admin.put(`/api/users/${agentA.userId}`, { user_role: 'agent' });
  // Réglage de connexion : le secret n'apparaît jamais.
  smtp.messages.length = 0;
  await admin.put('/api/settings/auth', { tenant: 'tenant-fictif', client_id: 'client-fictif', client_secret: 'SECRET-ENTRA-FICTIF-123' });
  await admin.post('/api/api-tokens', { name: 'Application fictive', entity_id: AC, scopes: ['mails:read'] });
  await admin.post('/api/webhooks', { name: 'Application fictive', url: 'https://application-fictive.exemple.test/hook', events: ['mail.created'] });
  await alerts.drain();
  assert.deepEqual(smtp.messages.map((m) => /Réglage de sécurité|Jeton d’application|Webhook/.exec(m.subject)[0]), ['Réglage de sécurité', 'Jeton d’application', 'Webhook']);
  assert.equal(JSON.stringify(smtp.messages).includes('SECRET-ENTRA-FICTIF-123'), false);
  assert.equal(JSON.stringify(smtp.messages).includes('crt_'), false, 'jamais le jeton');
});

test('alertes : rafale de refus de connexion au seuil réglé, une alerte par heure ; retirer les adresses prévient les adresses d’avant', async () => {
  await admin.put('/api/settings/security', { login_fail_threshold: 3 });
  await alerts.drain();
  getDb().prepare("DELETE FROM audit_log WHERE action = 'login.failure'").run();
  smtp.messages.length = 0;
  for (let i = 0; i < 2; i += 1) await client(srv.base).post('/api/auth/login', { email: 'inconnu@exemple.test', password: 'mauvais-mot-de-passe' });
  await alerts.drain();
  assert.equal(smtp.messages.length, 0, 'sous le seuil');
  for (let i = 0; i < 3; i += 1) await client(srv.base).post('/api/auth/login', { email: 'secac@exemple.test', password: 'mauvais-mot-de-passe' });
  await alerts.drain();
  assert.equal(smtp.messages.length, 1, 'une alerte, pas une par refus');
  assert.match(smtp.messages[0].subject, /Rafale de refus de connexion/);
  assert.equal(smtp.messages[0].text.includes('mauvais-mot-de-passe'), false);
  assert.equal(smtp.messages[0].text.includes('secac@exemple.test'), false, 'pas les comptes visés : seulement le nombre');
  // Retirer toutes les adresses : les adresses d'avant reçoivent l'alerte de ce changement.
  smtp.messages.length = 0;
  await admin.put('/api/settings/security', { alert_emails: '' });
  await alerts.drain();
  assert.equal(smtp.messages.length, 1);
  assert.ok(smtp.messages[0].to.includes('securite@exemple.test'));
  // Le journal des alertes n'est pas lui-même surveillé (pas de boucle) et ne contient aucune adresse.
  assert.equal(JSON.stringify(audits('security.alert')).includes('@'), false);
});
