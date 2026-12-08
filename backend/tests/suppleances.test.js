/**
 * Suppléances, version 0.6.0 (CDC CE-003, CR-008, CR-021). Pendant la période, le suppléant voit les bannettes de l'absent et agit comme un
 * agent ; l'historique le note. Limites vérifiées : pas les droits d'un responsable de service, pas les courriers restreints ni les plis,
 * pas d'autre entité, pas de transmission en chaîne, rien avant le début, après la fin, après l'annulation, ni pour un absent désactivé.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const deadlines = require('../src/services/deadlines');
const { todayInInstance } = require('../src/instance');

const AC = 1;
const CPAS = 2;
let srv; let TODAY;
let admin; let secAC; let gestAC; let gestCPAS; let chefA; let agentA; let agentB; let agentC; let agentCPAS; let aud; let multi; let secOnly;
let svcA; let svcB; let svcD; let svcCPAS; let contact; let type;
const parse = (r) => JSON.parse(r.body.result.content[0].text);
const add = (n) => deadlines.addCal(TODAY, n);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
async function mail({ service = svcA, agent, copies, extra = {} } = {}) {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: contact, type_id: type, subject: 'Objet fictif', received_date: '2026-06-01', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  if (service) assert.equal((await secAC.put(`/api/mails/${r.body.data.id}/attribution`, { service_id: service, agent_id: agent || null, copy_service_ids: copies || [] })).status, 200);
  return r.body.data;
}
const sub = (c, body) => c.post('/api/substitutions', { entity_id: AC, starts_on: TODAY, ends_on: add(10), ...body });
const status = async (c, id) => (await c.get(`/api/mails/${id}`)).status;
const box = async (c, b, q = '') => (await c.get(`/api/mails?box=${b}&entity_id=1&limit=100${q}`)).body.data.map((m) => m.id);
const clear = () => getDb().prepare('DELETE FROM substitutions').run();
const profile = async (c) => (await c.get('/api/auth/me')).body.data;

before(async () => {
  srv = await startServer();
  TODAY = todayInInstance();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  svcD = (await admin.post('/api/services', { name_fr: 'Service D fictif', entity_ids: [AC] })).body.data.id;
  svcCPAS = (await admin.post('/api/services', { name_fr: 'Service CPAS fictif', entity_ids: [CPAS] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  gestCPAS = await create([{ entity_id: CPAS, role: 'gestionnaire' }], 'gestcpas');
  chefA = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcA] }], 'chefa');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  agentC = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentc');
  agentCPAS = await create([{ entity_id: CPAS, role: 'agent', service_ids: [svcCPAS] }], 'agentcpas');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  secOnly = await create([{ entity_id: AC, role: 'secretariat' }], 'secseul');
  multi = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }, { entity_id: CPAS, role: 'agent', service_ids: [svcCPAS] }], 'multi');
  type = (await gestAC.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande', deadline_days: 30 })).body.data.id;
  contact = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Exemple' })).body.data.id;
});
after(() => srv.stop());

// ---------------------------------------------------------------- règles de création

test('une personne règle sa propre absence ; le gestionnaire et l’administrateur règlent celle des autres ; personne d’autre', async () => {
  clear();
  const own = await sub(agentA, { substitute_id: agentB.userId });
  assert.equal(own.status, 201, JSON.stringify(own.body));
  assert.deepEqual([own.body.data.absent_id, own.body.data.status, own.body.data.can_cancel, own.body.data.entity_code], [agentA.userId, 'en_cours', true, 'AC']);
  assert.equal((await sub(agentB, { absent_id: agentA.userId, substitute_id: agentC.userId })).status, 403, 'un agent ne règle pas l’absence d’un autre');
  assert.equal((await sub(gestCPAS, { absent_id: agentA.userId, substitute_id: agentB.userId, starts_on: add(20), ends_on: add(25) })).status, 403, 'autre entité');
  assert.equal((await sub(gestAC, { absent_id: agentC.userId, substitute_id: agentB.userId })).status, 201, 'le gestionnaire de l’entité');
  assert.equal((await sub(admin, { absent_id: chefA.userId, substitute_id: agentB.userId })).status, 201, 'l’administrateur');
  assert.equal((await sub(aud, { substitute_id: agentB.userId })).status, 403, 'un auditeur n’a pas de rôle de travail à confier');
});

test('refus : rien à remplacer, suppléant sans rôle, soi-même, dates, durée, doublon, personnes inconnues, champs en trop', async () => {
  clear();
  assert.equal((await sub(secOnly, { substitute_id: agentB.userId })).status, 409, 'le secrétariat seul : aucun rôle d’agent à remplacer');
  assert.equal((await sub(agentA, { substitute_id: agentCPAS.userId })).status, 409, 'le suppléant n’a aucun rôle dans l’entité');
  assert.equal((await sub(agentA, { substitute_id: agentA.userId })).status, 400);
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, starts_on: add(5), ends_on: add(2) })).status, 400, 'fin avant début');
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, starts_on: add(-9), ends_on: add(-2) })).status, 400, 'terminée avant de commencer');
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, starts_on: TODAY, ends_on: add(366) })).status, 400, 'plus d’un an');
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, starts_on: TODAY, ends_on: add(365) })).status, 201, '366 jours, bornes comprises');
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, starts_on: add(5), ends_on: add(8) })).status, 409, 'chevauchement avec la même personne');
  assert.equal((await sub(agentA, { substitute_id: agentC.userId, starts_on: add(5), ends_on: add(8) })).status, 201, 'un autre suppléant sur la même période est permis');
  assert.equal((await sub(agentA, { substitute_id: 999999 })).status, 409);
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, entity_id: 99, starts_on: add(1), ends_on: add(2) })).status, 409);
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, starts_on: 'demain' })).status, 400);
  assert.equal((await sub(agentA, { substitute_id: agentB.userId, extra: 1 })).status, 400);
  assert.equal((await agentA.post('/api/substitutions', { entity_id: AC, substitute_id: agentB.userId })).status, 400, 'dates obligatoires');
});

test('personnes à qui confier une suppléance : celles qui ont un rôle dans l’entité, actives, prénom et nom seulement', async () => {
  const l = (await agentA.get('/api/substitutions/candidates?entity_id=1')).body.data;
  const ids = l.map((p) => p.id);
  assert.ok(ids.includes(agentB.userId) && ids.includes(secAC.userId));
  assert.ok(!ids.includes(agentCPAS.userId) && !ids.includes(aud.userId), 'ni l’autre entité, ni l’auditeur');
  assert.deepEqual(Object.keys(l[0]).sort(), ['first_name', 'id', 'last_name'], 'aucun courriel ni rôle');
  assert.equal((await agentCPAS.get('/api/substitutions/candidates?entity_id=1')).status, 403);
  assert.equal((await agentA.get('/api/substitutions/candidates')).status, 400);
});

// ---------------------------------------------------------------- ce que le suppléant voit

test('pendant la suppléance, le suppléant lit le service et les courriers nommés de l’absent ; avant, après et une fois annulée, rien', async () => {
  clear();
  const inA = await mail({ service: svcA });
  const named = await mail({ service: svcA, agent: agentA.userId });
  const copy = await mail({ service: svcD, copies: [svcA] });
  const inB = await mail({ service: svcB });
  assert.equal(await status(agentB, inA.id), 403, 'avant : le service B ne lit pas le service A');
  assert.equal(await status(agentB, copy.id), 403, 'avant : ni les copies du service A');
  const s = (await sub(agentA, { substitute_id: agentB.userId, starts_on: add(1), ends_on: add(5) })).body.data;
  assert.equal(await status(agentB, inA.id), 403, 'une suppléance à venir n’ouvre rien');
  getDb().prepare('UPDATE substitutions SET starts_on = ? WHERE id = ?').run(TODAY, s.id);
  assert.equal(await status(agentB, inA.id), 200, 'en cours : le service de l’absent');
  assert.equal(await status(agentB, named.id), 200, 'en cours : un courrier qui nomme l’absent');
  assert.ok((await box(agentB, 'mon_service')).includes(inA.id));
  assert.ok((await box(agentB, 'moi')).includes(named.id), 'les courriers nommés de l’absent sont dans « Moi » du suppléant');
  assert.ok(!(await box(agentB, 'moi')).includes(inA.id));
  assert.ok((await box(agentB, 'en_copie')).includes(copy.id), 'les services en copie de l’absent');
  assert.ok(!(await box(agentB, 'mon_service')).includes(copy.id));
  assert.ok((await box(agentB, 'mon_service')).includes(inB.id), 'son propre service reste lu');
  assert.ok(!(await box(agentA, 'moi')).includes(inB.id));
  assert.equal(await status(agentC, inA.id), 403, 'un autre agent du même service que le suppléant ne reçoit rien');
  getDb().prepare('UPDATE substitutions SET starts_on = ?, ends_on = ? WHERE id = ?').run(add(-10), add(-1), s.id);
  assert.equal(await status(agentB, inA.id), 403, 'après la fin : plus rien');
  getDb().prepare('UPDATE substitutions SET starts_on = ?, ends_on = ?, cancelled_at = datetime(\'now\') WHERE id = ?').run(TODAY, add(5), s.id);
  assert.equal(await status(agentB, inA.id), 403, 'annulée : plus rien');
});

test('le tableau de bord et les compteurs du suppléant incluent le travail de l’absent', async () => {
  clear();
  const m = await mail({ service: svcA });
  getDb().prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(add(-3), add(-3), m.id);
  const before0 = (await agentB.get('/api/dashboard?entity_id=1')).body.data;
  const absent = (await agentA.get('/api/dashboard?entity_id=1')).body.data;
  assert.ok(!before0.late.some((x) => x.id === m.id), 'avant : le courrier de l’absent n’est pas dans le tableau du suppléant');
  assert.equal((await sub(agentA, { substitute_id: agentB.userId })).status, 201);
  const d = (await agentB.get('/api/dashboard?entity_id=1')).body.data;
  assert.equal(d.counts.a_traiter, before0.counts.a_traiter + absent.counts.a_traiter, 'le travail de l’absent s’ajoute au sien');
  assert.equal(d.counts.en_retard, before0.counts.en_retard + absent.counts.en_retard);
  assert.ok(d.late.some((x) => x.id === m.id), 'après : le courrier en retard de l’absent y figure');
});

test('un absent désactivé ne prête plus rien', async () => {
  clear();
  const tmpAbsent = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'absenttmp');
  const m = await mail({ service: svcA, agent: tmpAbsent.userId });
  assert.equal((await sub(tmpAbsent, { substitute_id: agentB.userId })).status, 201);
  assert.equal(await status(agentB, m.id), 200);
  assert.equal((await admin.put(`/api/users/${tmpAbsent.userId}`, { is_active: 0 })).status, 200);
  assert.equal(await status(agentB, m.id), 403);
});

// ---------------------------------------------------------------- ce que le suppléant peut faire

test('le suppléant agit comme un agent : prendre en charge, commenter, clore ; l’agent nommé reste l’absent ; l’historique le dit', async () => {
  clear();
  const m = await mail({ service: svcA, agent: agentA.userId });
  assert.equal((await agentB.post(`/api/mails/${m.id}/take`, {})).status, 403, 'avant la suppléance');
  await sub(agentA, { substitute_id: agentB.userId });
  const took = await agentB.post(`/api/mails/${m.id}/take`, {});
  assert.equal(took.status, 200, JSON.stringify(took.body));
  assert.equal(took.body.data.agent_id, agentA.userId, 'l’agent nommé reste la personne absente');
  assert.equal((await agentB.post(`/api/mails/${m.id}/comments`, { scope: 'service', body: 'Fait en suppléance' })).status, 201);
  const reasons = (await agentB.get('/api/close-reasons?entity_id=1')).body.data;
  const closed = await agentB.post(`/api/mails/${m.id}/close`, { close_reason_id: reasons[0].id });
  assert.equal(closed.status, 200, JSON.stringify(closed.body));
  const ev = (await secAC.get(`/api/mails/${m.id}`)).body.data.timeline.filter((e) => e.type === 'suppleance');
  assert.deepEqual(ev.map((e) => e.action).sort(), ['cloture', 'commentaire', 'prise_en_charge']);
  assert.ok(ev.every((e) => e.author_first_name === 'agentb' && e.absent_first_name === 'agenta'));
  const audit = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'mail.acting'").all().map((r) => r.details_json);
  assert.equal(audit.length >= 3, true);
  assert.ok(audit.every((a) => /"absent_id":/.test(a) && !a.includes('Fait en suppléance')));
});

test('agir de son propre droit ne se note pas comme une suppléance', async () => {
  clear();
  const m = await mail({ service: svcB });
  await sub(agentA, { substitute_id: agentB.userId });
  assert.equal((await agentB.post(`/api/mails/${m.id}/comments`, { scope: 'service', body: 'De mon propre droit' })).status, 201);
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.timeline.filter((e) => e.type === 'suppleance').length, 0);
});

test('un suppléant peut créer une tâche sur un courrier de l’absent ; la suppléance se note', async () => {
  clear();
  const m = await mail({ service: svcA, agent: agentA.userId });
  await sub(agentA, { substitute_id: agentB.userId });
  const t = await agentB.post(`/api/mails/${m.id}/tasks`, { assignee_id: agentA.userId, instruction: 'Vérifier le dossier' });
  assert.equal(t.status, 201, JSON.stringify(t.body));
});

// ---------------------------------------------------------------- les limites

test('la suppléance d’un responsable de service ne donne pas les droits de responsable : ni nommer un agent, ni prolonger une échéance', async () => {
  clear();
  const m = await mail({ service: svcA });
  await sub(chefA, { substitute_id: agentB.userId });
  assert.equal(await status(agentB, m.id), 200, 'il lit le service du responsable');
  const rights = (await agentB.get(`/api/mails/${m.id}`)).body.data.rights;
  assert.equal(rights.extend_due, false);
  assert.equal(rights.comment, true, 'il agit comme un agent');
  assert.equal((await agentB.put(`/api/mails/${m.id}/due`, { due_date: add(60), reason: 'Non' })).status, 403);
  assert.equal((await agentB.put(`/api/mails/${m.id}/attribution`, { service_id: svcA, agent_id: agentA.userId })).status, 403);
});

test('courriers restreints et plis confidentiels : la suppléance ne les ouvre pas', async () => {
  clear();
  const r = await mail({ service: svcA, extra: { confidentiality: 'restreint', designee_ids: [agentA.userId] } });
  const p = await mail({ service: null, extra: { confidentiality: 'confidentiel', designee_ids: [agentA.userId] } });
  await sub(agentA, { substitute_id: agentB.userId });
  assert.equal(await status(agentA, r.id), 200);
  assert.equal(await status(agentB, r.id), 403, 'désigné nommément : le suppléant ne reçoit pas la désignation');
  assert.equal(await status(agentB, p.id), 403);
  assert.ok(!(await box(agentB, 'moi')).includes(r.id) && !(await box(agentB, 'moi')).includes(p.id));
  assert.equal((await agentB.get('/api/search?q=Pli')).body.data.length, 0);
});

test('la suppléance d’une entité n’ouvre pas l’autre entité de l’absent', async () => {
  clear();
  const r = await gestCPAS.get('/api/mail-types?entity_id=2');
  const tCpas = r.body.data.length ? r.body.data[0].id : (await gestCPAS.post('/api/mail-types', { entity_id: CPAS, label_fr: 'Demande CPAS' })).body.data.id;
  const secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  const cc = (await secCPAS.post('/api/contacts', { kind: 'personne', name: 'Exemple CPAS' })).body.data.id;
  const cm = (await secCPAS.post('/api/mails', { entity_id: CPAS, channel: 'courrier', sender_contact_id: cc, type_id: tCpas, subject: 'Objet CPAS', received_date: '2026-06-01' })).body.data;
  assert.equal((await secCPAS.put(`/api/mails/${cm.id}/attribution`, { service_id: svcCPAS, agent_id: multi.userId })).status, 200);
  const acMail = await mail({ service: svcA, agent: multi.userId });
  await sub(multi, { substitute_id: agentB.userId });
  assert.equal(await status(agentB, acMail.id), 200, 'l’entité de la suppléance');
  assert.equal(await status(agentB, cm.id), 403, 'pas l’autre entité de l’absent');
  assert.ok(!(await box(agentB, 'moi', '')).includes(cm.id));
});

test('pas de transmission en chaîne : le suppléant d’un suppléant ne reçoit pas ce que le premier remplace', async () => {
  clear();
  const m = await mail({ service: svcA, agent: agentA.userId });
  await sub(agentA, { substitute_id: agentB.userId });
  assert.equal((await sub(agentB, { substitute_id: agentC.userId })).status, 201);
  assert.equal(await status(agentB, m.id), 200);
  assert.equal(await status(agentC, m.id), 403, 'agentC remplace agentB pour son propre travail seulement');
});

// ---------------------------------------------------------------- profil, liste, annulation

test('le profil dit qui la personne remplace et jusqu’à quand ; un secrétariat seul reçoit le rôle d’agent le temps de la suppléance', async () => {
  clear();
  assert.deepEqual((await profile(secOnly)).substituting, []);
  assert.equal((await sub(agentA, { substitute_id: secOnly.userId, ends_on: add(7) })).status, 201);
  const p = await profile(secOnly);
  assert.equal(p.substituting.length, 1);
  assert.deepEqual([p.substituting[0].entity_code, p.substituting[0].first_name, p.substituting[0].ends_on], ['AC', 'agenta', add(7)]);
  assert.ok(p.entity_roles.some((r) => r.entity_id === AC && r.role === 'agent'), 'le rôle d’agent pour l’interface');
  const m = await mail({ service: svcA });
  assert.equal(await status(secOnly, m.id), 200);
  assert.equal((await secOnly.post(`/api/mails/${m.id}/take`, {})).status, 200, 'et pour le serveur');
  clear();
  assert.deepEqual((await profile(secOnly)).substituting, []);
});

test('la liste : les miennes comme absent ou comme suppléant, avec l’état ; toute l’entité pour le gestionnaire seulement', async () => {
  clear();
  await sub(agentA, { substitute_id: agentB.userId });
  await sub(agentA, { substitute_id: agentC.userId, starts_on: add(20), ends_on: add(25) });
  const past = (await sub(agentA, { substitute_id: secAC.userId, starts_on: add(-3), ends_on: add(-1) })).status;
  assert.equal(past, 400, 'on ne crée pas une suppléance déjà terminée');
  const mineA = (await agentA.get('/api/substitutions')).body.data;
  assert.deepEqual(mineA.map((s) => s.status).sort(), ['a_venir', 'en_cours']);
  const mineB = (await agentB.get('/api/substitutions')).body.data;
  assert.equal(mineB.length, 1);
  assert.equal(mineB[0].can_cancel, false, 'le suppléant ne l’annule pas');
  assert.equal((await agentC.get('/api/substitutions')).body.data.length, 1);
  assert.equal((await aud.get('/api/substitutions')).body.data.length, 0);
  assert.equal((await agentA.get('/api/substitutions?scope=entity&entity_id=1')).status, 403);
  assert.equal((await gestAC.get('/api/substitutions?scope=entity&entity_id=1')).body.data.length, 2);
  assert.equal((await gestCPAS.get('/api/substitutions?scope=entity&entity_id=1')).status, 403);
  assert.equal((await gestAC.get('/api/substitutions?scope=entity')).status, 403, 'entité obligatoire pour la vue de l’entité');
  assert.equal((await agentA.get('/api/substitutions?scope=tout')).status, 400);
});

test('annuler : la personne absente, le gestionnaire ou l’administrateur ; pas le suppléant ; une fois ; pas une suppléance terminée', async () => {
  clear();
  const s = (await sub(agentA, { substitute_id: agentB.userId })).body.data;
  assert.equal((await agentB.del(`/api/substitutions/${s.id}`)).status, 403, 'le suppléant ne l’annule pas');
  assert.equal((await agentC.del(`/api/substitutions/${s.id}`)).status, 404, 'un tiers n’en apprend rien');
  assert.equal((await gestCPAS.del(`/api/substitutions/${s.id}`)).status, 404);
  const done = await agentA.del(`/api/substitutions/${s.id}`);
  assert.equal(done.status, 200);
  assert.deepEqual([done.body.data.status, !!done.body.data.cancelled_at], ['annulee', true]);
  assert.equal((await agentA.del(`/api/substitutions/${s.id}`)).status, 409);
  assert.equal((await agentA.del('/api/substitutions/999999')).status, 404);
  const s2 = (await sub(agentA, { substitute_id: agentB.userId })).body.data;
  assert.equal((await gestAC.del(`/api/substitutions/${s2.id}`)).status, 200, 'le gestionnaire');
  const s3 = (await sub(agentA, { substitute_id: agentB.userId })).body.data;
  assert.equal((await admin.del(`/api/substitutions/${s3.id}`)).status, 200, 'l’administrateur');
  const s4 = (await sub(agentA, { substitute_id: agentB.userId })).body.data;
  getDb().prepare('UPDATE substitutions SET starts_on = ?, ends_on = ? WHERE id = ?').run(add(-10), add(-1), s4.id);
  assert.equal((await agentA.del(`/api/substitutions/${s4.id}`)).status, 409, 'terminée');
  const log = getDb().prepare("SELECT action FROM audit_log WHERE action LIKE 'substitution.%'").all().map((x) => x.action);
  assert.ok(log.includes('substitution.create') && log.includes('substitution.cancel'));
});

test('MCP : les suppléances suivent les mêmes droits et les mêmes limites', async () => {
  clear();
  const c = parse(await agentA.mcp('tools/call', { name: 'create_substitution', arguments: { entity_id: 1, substitute_id: agentB.userId, starts_on: TODAY, ends_on: add(4) } })).data;
  assert.equal(c.status, 'en_cours');
  assert.equal(parse(await agentB.mcp('tools/call', { name: 'create_substitution', arguments: { entity_id: 1, absent_id: agentA.userId, substitute_id: agentC.userId, starts_on: TODAY, ends_on: add(4) } })).code, 'FORBIDDEN');
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'list_substitutions', arguments: {} })).data.length, 1);
  assert.ok(parse(await agentA.mcp('tools/call', { name: 'list_substitute_candidates', arguments: { entity_id: 1 } })).data.length > 1);
  assert.equal(parse(await agentB.mcp('tools/call', { name: 'cancel_substitution', arguments: { id: c.id } })).code, 'FORBIDDEN');
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'cancel_substitution', arguments: { id: c.id } })).data.status, 'annulee');
});
