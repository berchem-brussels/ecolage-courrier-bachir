/**
 * Rappels et escalades des échéances, version 0.6.0 (CDC CE-076, CE-077, CE-140, CR-008, CR-021).
 * Rappel avant l'échéance, second rappel le jour même, escalade au responsable puis au secrétariat ; une seule fois par courrier et par
 * nature ; prolonger remet à zéro ; jamais pour un courrier clos, annulé ou sans échéance ; réglages propres à chaque entité ;
 * la cloche ne montre pas un courrier que la personne ne lit pas. Les dates sont fixées par le test : aucun test ne dépend du jour.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const reminders = require('../src/services/reminders');
const deadlines = require('../src/services/deadlines');

const AC = 1;
const CPAS = 2;
const DUE = '2026-09-10';
const day = (n) => deadlines.addCal(DUE, n);
let srv;
let admin; let secAC; let gestAC; let secCPAS; let gestCPAS; let chefA; let agentA; let agentA2; let agentB;
let svcA; let svcB; let svcCPAS; let contact; let contactCPAS; let typeAC; let typeCPAS;
const parse = (r) => JSON.parse(r.body.result.content[0].text).data;

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
/** Courrier de l'AC dont l'échéance est fixée à la date voulue, éventuellement attribué à un service. */
async function mail({ service, agent, due = DUE, extra = {} } = {}) {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: contact, type_id: typeAC, subject: 'Objet secret fictif', received_date: '2026-06-01', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const m = r.body.data;
  getDb().prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(due, due, m.id);
  if (service) assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: service, agent_id: agent || null })).status, 200);
  return m;
}
const notified = (mailId, kind) => getDb().prepare('SELECT user_id FROM notifications WHERE mail_id = ? AND kind = ? ORDER BY user_id').all(mailId, kind).map((r) => r.user_id);
const ids = (...cs) => cs.map((c) => c.userId).sort((a, b) => a - b);
/** Chaque test repart de zéro : réglages par défaut, aucune échéance héritée des tests précédents, aucun envoi déjà fait. */
const reset = () => {
  const db = getDb();
  db.prepare('DELETE FROM reminder_log').run();
  db.prepare('DELETE FROM entity_deadline_settings').run();
  db.prepare('UPDATE mails SET due_date = NULL, due_original = NULL').run();
  db.prepare("DELETE FROM notifications WHERE kind IN ('rappel', 'echeance', 'escalade', 'escalade_secretariat')").run();
};

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  svcCPAS = (await admin.post('/api/services', { name_fr: 'Service CPAS fictif', entity_ids: [CPAS] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  gestCPAS = await create([{ entity_id: CPAS, role: 'gestionnaire' }], 'gestcpas');
  chefA = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcA] }], 'chefa');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentA2 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta2');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  typeAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande' })).body.data.id;
  typeCPAS = (await admin.post('/api/mail-types', { entity_id: CPAS, label_fr: 'Demande CPAS' })).body.data.id;
  contact = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Exemple' })).body.data.id;
  contactCPAS = (await secCPAS.post('/api/contacts', { kind: 'personne', name: 'Exemple CPAS' })).body.data.id;
});
after(() => srv.stop());

test('rappel : à partir de « jours avant l’échéance », à l’agent nommé et au service traitant seulement, une seule fois', async () => {
  reset();
  const m = await mail({ service: svcA, agent: agentA.userId });
  assert.equal(reminders.run(day(-4)).rappel, 0, 'trop tôt');
  assert.equal(reminders.run(day(-3)).rappel, 1);
  assert.deepEqual(notified(m.id, 'rappel'), ids(chefA, agentA, agentA2), 'l’agent nommé et son service ; ni le service B, ni le registre');
  assert.equal(reminders.run(day(-3)).rappel, 0, 'rejouable sans doublon');
  assert.equal(reminders.run(day(-2)).rappel, 0, 'déjà envoyé');
});

test('échéance : le jour même, pas avant, une fois ; un courrier vu pour la première fois après l’échéance n’a plus de rappel', async () => {
  reset();
  const m = await mail({ service: svcA });
  const early = reminders.run(day(-1));
  assert.equal(early.echeance, 0, 'pas avant le jour de l’échéance');
  assert.equal(early.rappel, 1, 'le rappel, lui, est dû à 1 jour');
  const r = reminders.run(DUE);
  assert.equal(r.echeance, 1);
  assert.equal(r.rappel, 0, 'pas de second rappel');
  assert.deepEqual(notified(m.id, 'echeance'), ids(chefA, agentA, agentA2));
  assert.equal(reminders.run(DUE).echeance, 0, 'une seule fois');
  const late = await mail({ service: svcA });
  const after = reminders.run(day(1));
  assert.equal(after.rappel, 0, 'une fois l’échéance passée, un rappel n’a plus de sens');
  assert.equal(after.echeance, 1);
  assert.deepEqual(notified(late.id, 'rappel'), []);
});

test('escalade : le responsable du service seulement, après le délai réglé ; le secrétariat seulement si l’entité le règle', async () => {
  reset();
  const m = await mail({ service: svcA, agent: agentA.userId });
  assert.equal(reminders.run(day(1)).escalade, 0, 'avant le délai d’escalade (2 jours)');
  assert.equal(reminders.run(day(2)).escalade, 1);
  assert.deepEqual(notified(m.id, 'escalade'), ids(chefA), 'les agents ne reçoivent pas l’escalade');
  assert.deepEqual(notified(m.id, 'escalade_secretariat'), [], 'désactivée par défaut');
  assert.equal(reminders.run(day(30)).escalade, 0, 'une seule fois');
  assert.equal((await gestAC.put('/api/deadline-settings/1', { escalation2_days: 5 })).status, 200);
  assert.equal(reminders.run(day(4)).escalade_secretariat, 0);
  assert.equal(reminders.run(day(5)).escalade_secretariat, 1);
  assert.deepEqual(notified(m.id, 'escalade_secretariat'), ids(secAC, gestAC), 'les personnes du registre');
  await gestAC.put('/api/deadline-settings/1', { escalation2_days: 0 });
});

test('réglages à zéro : plus de rappel, plus d’escalade', async () => {
  reset();
  assert.equal((await gestAC.put('/api/deadline-settings/1', { reminder_days: 0, escalation_days: 0 })).status, 200);
  const m = await mail({ service: svcA });
  assert.equal(reminders.run(day(-3)).rappel, 0);
  const late = reminders.run(day(10));
  assert.equal(late.escalade, 0);
  assert.equal(late.echeance, 1, 'l’échéance reste signalée');
  assert.deepEqual(notified(m.id, 'escalade'), []);
  await gestAC.put('/api/deadline-settings/1', { reminder_days: 3, escalation_days: 2 });
});

test('jamais pour un courrier clos, annulé ou sans échéance', async () => {
  reset();
  const closed = await mail({ service: svcA });
  const cancelled = await mail({ service: svcA });
  const none = await mail({ service: svcA });
  getDb().prepare("UPDATE mails SET processing = 'clos' WHERE id = ?").run(closed.id);
  assert.equal((await secAC.del(`/api/mails/${cancelled.id}`, { reason: 'Essai' })).status, 200);
  getDb().prepare('UPDATE mails SET due_date = NULL, due_original = NULL WHERE id = ?').run(none.id);
  const r = reminders.run(day(30));
  const total = getDb().prepare("SELECT COUNT(*) AS n FROM notifications WHERE mail_id IN (?, ?, ?) AND kind IN ('rappel', 'echeance', 'escalade', 'escalade_secretariat')").get(closed.id, cancelled.id, none.id).n;
  assert.equal(total, 0, JSON.stringify(r));
});

test('un courrier sans service est signalé au registre, pour le rappel comme pour l’escalade', async () => {
  reset();
  const m = await mail();
  reminders.run(day(-3));
  assert.deepEqual(notified(m.id, 'rappel'), ids(secAC, gestAC));
  reminders.run(day(2));
  assert.deepEqual(notified(m.id, 'escalade'), ids(secAC, gestAC), 'sans responsable, le registre');
});

test('un service sans responsable : l’escalade va au registre', async () => {
  reset();
  const m = await mail({ service: svcB });
  reminders.run(day(2));
  assert.deepEqual(notified(m.id, 'escalade'), ids(secAC, gestAC));
  assert.deepEqual(notified(m.id, 'echeance'), ids(agentB));
});

test('prolonger l’échéance remet les rappels à zéro : ils repartent pour la nouvelle date', async () => {
  reset();
  const m = await mail({ service: svcA });
  reminders.run(DUE);
  assert.equal(notified(m.id, 'echeance').length, 3);
  assert.equal((await secAC.put(`/api/mails/${m.id}/due`, { due_date: day(20), reason: 'Délai accordé' })).status, 200);
  assert.equal(getDb().prepare('SELECT COUNT(*) AS n FROM reminder_log WHERE mail_id = ?').get(m.id).n, 0);
  assert.equal(reminders.run(day(10)).echeance, 0, 'avant la nouvelle échéance');
  assert.equal(reminders.run(day(17)).rappel, 1, 'le rappel de la nouvelle échéance');
  assert.equal(reminders.run(day(20)).echeance, 1);
});

test('chaque entité a ses réglages : un rappel plus tôt à l’AC ne change rien au CPAS', async () => {
  reset();
  assert.equal((await gestAC.put('/api/deadline-settings/1', { reminder_days: 10 })).status, 200);
  const ac = await mail({ service: svcA });
  const r = await secCPAS.post('/api/mails', { entity_id: CPAS, channel: 'courrier', sender_contact_id: contactCPAS, type_id: typeCPAS, subject: 'Objet CPAS', received_date: '2026-06-01' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  getDb().prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(DUE, DUE, r.body.data.id);
  assert.equal((await secCPAS.put(`/api/mails/${r.body.data.id}/attribution`, { service_id: svcCPAS })).status, 200);
  const res = reminders.run(day(-8));
  assert.equal(res.rappel, 1);
  assert.deepEqual(notified(ac.id, 'rappel').length > 0, true);
  assert.deepEqual(notified(r.body.data.id, 'rappel'), [], 'le CPAS garde ses 3 jours');
  await gestAC.put('/api/deadline-settings/1', { reminder_days: 3 });
});

test('la cloche ne montre ni l’objet, ni un courrier restreint à une personne non désignée', async () => {
  reset();
  const m = await mail({ service: svcA, extra: { confidentiality: 'restreint', designee_ids: [agentA.userId] } });
  reminders.run(DUE);
  assert.ok(notified(m.id, 'echeance').includes(agentA2.userId), 'la notification existe pour le service');
  const mine = (await agentA.get('/api/notifications')).body.data;
  const hit = mine.find((n) => n.mail_id === m.id && n.kind === 'echeance');
  assert.ok(hit, 'la personne désignée la voit');
  assert.ok(!('subject' in hit) && !JSON.stringify(hit).includes('secret'), 'le numéro et la nature seulement');
  const other = (await agentA2.get('/api/notifications')).body.data;
  assert.ok(!other.some((n) => n.mail_id === m.id), 'non désignée : rien, même si elle est du service');
  assert.ok(!(await chefA.get('/api/notifications')).body.data.some((n) => n.mail_id === m.id));
});

test('une exécution par jour : la seconde du même jour ne fait rien, le lendemain reprend ; le journal ne garde que des nombres', async () => {
  reset();
  getDb().prepare("DELETE FROM app_settings WHERE key = 'jobs.reminders.last_day'").run();
  const first = reminders.runOncePerDay('2026-10-01');
  assert.ok(first && first.day === '2026-10-01');
  assert.equal(reminders.runOncePerDay('2026-10-01'), null);
  assert.ok(reminders.runOncePerDay('2026-10-02'));
  const log = getDb().prepare("SELECT details_json, user_id, channel FROM audit_log WHERE action = 'job.reminders' ORDER BY id DESC LIMIT 1").get();
  assert.equal(log.user_id, null);
  assert.equal(log.channel, 'job');
  assert.deepEqual(Object.keys(JSON.parse(log.details_json)).sort(), ['day', 'echeance', 'escalade', 'escalade_secretariat', 'rappel']);
});

test('exécution immédiate : l’administrateur seulement, par l’API et par l’assistant', async () => {
  reset();
  assert.equal((await secAC.post('/api/jobs/reminders', {})).status, 403);
  assert.equal((await gestAC.post('/api/jobs/reminders', {})).status, 403);
  const r = await admin.post('/api/jobs/reminders', {});
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(Object.keys(r.body.data).sort(), ['day', 'echeance', 'escalade', 'escalade_secretariat', 'rappel']);
  const mcp = parse(await admin.mcp('tools/call', { name: 'run_reminders', arguments: {} }));
  assert.ok('rappel' in mcp);
  assert.match(JSON.stringify((await secAC.mcp('tools/call', { name: 'run_reminders', arguments: {} })).body), /FORBIDDEN|interdit|autoris/i);
});
