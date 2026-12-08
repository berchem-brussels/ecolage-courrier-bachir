/**
 * Tableau de bord par rôle, version 0.6.0 (CDC CE-125, CR-008, CR-021) : le registre compte l'entité entière, un agent ne compte que son
 * service et ses propres courriers ; en retard et échéances de la semaine aux bornes exactes ; ni clos ni annulé ; un courrier restreint
 * ou un pli n'apparaît que pour qui le lit ; une entité à la fois. Les dates se fixent par rapport au jour de l'instance.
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
let admin; let secAC; let multi; let agentA; let agentA2; let agentB; let aud; let secCPAS; let chefA;
let svcA; let svcB; let svcC; let contact; let type;
const parse = (r) => JSON.parse(r.body.result.content[0].text).data;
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
/** Courrier de l'AC, échéance fixée par le test, attribué à un service (agent nommé et copies facultatifs). */
async function mail({ due, service, agent, copies, subject = 'Objet fictif', extra = {} } = {}) {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: contact, type_id: type, subject, received_date: '2026-06-01', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const m = r.body.data;
  getDb().prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(due || null, due || null, m.id);
  if (service) assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: service, agent_id: agent || null, copy_service_ids: copies || [] })).status, 200);
  return m;
}
const dash = async (c, q = '') => { const r = await c.get(`/api/dashboard${q}`); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.data; };
const nums = (rows) => rows.map((x) => x.number);

before(async () => {
  srv = await startServer();
  TODAY = todayInInstance();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  svcC = (await admin.post('/api/services', { name_fr: 'Service C fictif', entity_ids: [CPAS] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  multi = await create([{ entity_id: AC, role: 'secretariat' }, { entity_id: CPAS, role: 'agent', service_ids: [svcC] }], 'multi');
  chefA = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcA] }], 'chefa');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentA2 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta2');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  type = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande' })).body.data.id;
  contact = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Exemple' })).body.data.id;
});
after(() => srv.stop());

test('le registre : l’entité entière, avec la file « À enregistrer » et les courriers sans service', async () => {
  const before0 = await dash(secAC);
  assert.equal(before0.view, 'registre');
  assert.deepEqual([before0.counts.a_traiter, before0.counts.en_retard, before0.counts.echeances_semaine, before0.counts.sans_service, before0.counts.a_enregistrer], [0, 0, 0, 0, 0]);
  getDb().prepare("INSERT INTO pieces (entity_id, status, storage_name, original_name, mime, size_bytes, sha256) VALUES (?, 'a_enregistrer', 'tableau-test', 'scan.pdf', 'application/pdf', 10, ?)").run(AC, 'a'.repeat(64));
  const orphan = await mail({ due: add(3) });
  const a = await mail({ due: add(-2), service: svcA });
  await mail({ due: null, service: svcB });
  const d = await dash(secAC);
  assert.equal(d.counts.a_enregistrer, 1);
  assert.equal(d.counts.sans_service, 1, 'le courrier non attribué');
  assert.equal(d.counts.a_traiter, 3);
  assert.equal(d.counts.en_retard, 1);
  assert.equal(d.counts.echeances_semaine, 1);
  assert.deepEqual(nums(d.late), [a.number]);
  assert.deepEqual(nums(d.due_week), [orphan.number]);
  assert.equal(d.recent.length, 3);
  assert.deepEqual([d.entity.code, d.entities.length], ['AC', 1]);
});

test('un agent ne voit que son service et ses propres courriers : ni l’autre service, ni le service en copie, ni l’absence de service', async () => {
  const mine = await mail({ due: add(-1), service: svcA });
  const named = await mail({ due: add(2), service: svcA, agent: agentA.userId });
  const other = await mail({ due: add(-5), service: svcB });
  const copy = await mail({ due: add(-3), service: svcB, copies: [svcA] });
  const free = await mail({ due: add(-4) });
  const d = await dash(agentA);
  assert.equal(d.view, 'service');
  assert.ok(!('a_enregistrer' in d.counts) && !('sans_service' in d.counts), 'la file et les courriers sans service ne concernent que le registre');
  assert.deepEqual(nums(d.late).filter((n) => [mine, other, copy, free].map((m) => m.number).includes(n)), [mine.number], 'mon service seulement, pas la copie');
  assert.ok(nums(d.due_week).includes(named.number));
  assert.ok(!nums(d.recent).includes(free.number), 'sans service : invisible d’un agent');
  const d2 = await dash(agentA2);
  assert.ok(nums(d2.late).includes(mine.number), 'un collègue du même service le voit');
  const b = await dash(agentB);
  assert.ok(nums(b.late).includes(other.number) && !nums(b.late).includes(mine.number));
  assert.equal((await dash(agentB, '')).counts.a_traiter >= 1, true);
});

test('en retard et échéances de la semaine : bornes exactes, jamais un courrier clos ou annulé', async () => {
  const base = await dash(chefA);
  const yesterday = await mail({ due: add(-1), service: svcA });
  const todayM = await mail({ due: add(0), service: svcA });
  const in7 = await mail({ due: add(7), service: svcA });
  const in8 = await mail({ due: add(8), service: svcA });
  const closed = await mail({ due: add(-9), service: svcA });
  const cancelled = await mail({ due: add(-9), service: svcA });
  getDb().prepare("UPDATE mails SET processing = 'clos' WHERE id = ?").run(closed.id);
  await secAC.del(`/api/mails/${cancelled.id}`, { reason: 'Essai' });
  const d = await dash(chefA);
  assert.equal(d.counts.en_retard - base.counts.en_retard, 1, 'seul « hier » est en retard : l’échéance du jour ne l’est pas encore');
  assert.equal(d.counts.echeances_semaine - base.counts.echeances_semaine, 2, 'aujourd’hui et dans 7 jours ; pas dans 8 jours');
  const late = nums(d.late); const week = nums(d.due_week);
  assert.ok(late.includes(yesterday.number) && !late.includes(todayM.number));
  assert.ok(week.includes(todayM.number) && week.includes(in7.number) && !week.includes(in8.number) && !week.includes(yesterday.number));
  assert.ok(![closed.number, cancelled.number].some((n) => late.includes(n)), 'ni clos ni annulé');
  assert.equal(d.counts.a_traiter - base.counts.a_traiter, 4, 'quatre courriers ouverts de plus');
});

test('vue du registre : un courrier clos ou annulé ne compte jamais, même avec l’échéance la plus ancienne', async () => {
  const base = await dash(secAC);
  const closed = await mail({ due: add(-400), service: svcA });
  const cancelled = await mail({ due: add(-401), service: svcA });
  const orphanCancelled = await mail({ due: add(-402) });
  getDb().prepare("UPDATE mails SET processing = 'clos' WHERE id = ?").run(closed.id);
  await secAC.del(`/api/mails/${cancelled.id}`, { reason: 'Essai' });
  await secAC.del(`/api/mails/${orphanCancelled.id}`, { reason: 'Essai' });
  const d = await dash(secAC);
  assert.deepEqual([d.counts.a_traiter, d.counts.en_retard, d.counts.sans_service], [base.counts.a_traiter, base.counts.en_retard, base.counts.sans_service]);
  assert.ok(![closed.number, cancelled.number, orphanCancelled.number].some((n) => nums(d.late).includes(n)), 'les plus anciennes échéances, mais ni clos ni annulés');
});

test('les listes sont limitées à huit lignes, les plus anciennes échéances d’abord', async () => {
  for (let i = 0; i < 10; i++) await mail({ due: add(-20 - i), service: svcB });
  const d = await dash(agentB);
  assert.equal(d.late.length, 8);
  const dates = d.late.map((m) => m.due_date);
  assert.deepEqual(dates, [...dates].sort());
  assert.ok(d.counts.en_retard >= 10, 'le compteur dit le total, la liste en montre huit');
});

test('courrier restreint et pli confidentiel : seulement les personnes désignées et le registre ; le pli garde son objet fixe', async () => {
  const r = await mail({ due: add(-1), service: svcA, subject: 'Objet restreint fictif', extra: { confidentiality: 'restreint', designee_ids: [agentA.userId] } });
  const p = await mail({ extra: { confidentiality: 'confidentiel', designee_ids: [agentA.userId] }, subject: 'Secret fictif' });
  const mineR = await dash(agentA);
  assert.ok(nums(mineR.late).includes(r.number), 'la personne désignée le voit en retard');
  assert.ok(nums(mineR.recent).includes(p.number));
  assert.equal(mineR.recent.find((m) => m.number === p.number).subject, 'Pli confidentiel remis fermé');
  const colleague = await dash(agentA2);
  assert.ok(!nums(colleague.late).includes(r.number) && !nums(colleague.recent).includes(r.number) && !nums(colleague.recent).includes(p.number), 'un collègue du service non désigné ne voit rien');
  const reg = await dash(secAC);
  assert.ok(nums(reg.recent).includes(r.number));
  assert.ok(!JSON.stringify(reg).includes('Secret fictif'));
  assert.ok(!JSON.stringify(colleague).includes('Objet restreint fictif'));
});

test('plusieurs entités : une à la fois, choisie par la personne ; une entité sans rôle est refusée ; auditeur et administrateur sans rôle de travail aussi', async () => {
  const d = await dash(multi);
  assert.deepEqual([d.entity.code, d.view], ['AC', 'registre'], 'le registre d’abord');
  assert.deepEqual(d.entities.map((e) => e.code), ['AC', 'CPAS']);
  const c = await dash(multi, `?entity_id=${CPAS}`);
  assert.deepEqual([c.entity.code, c.view], ['CPAS', 'service']);
  assert.equal(c.counts.a_traiter, 0, 'rien au CPAS pour cet agent : les courriers de l’AC ne comptent pas');
  assert.equal((await secAC.get(`/api/dashboard?entity_id=${CPAS}`)).status, 403);
  assert.equal((await secCPAS.get(`/api/dashboard?entity_id=${AC}`)).status, 403);
  assert.equal((await aud.get('/api/dashboard')).status, 403);
  assert.equal((await admin.get('/api/dashboard')).status, 403);
  assert.equal((await secAC.get('/api/dashboard?entity_id=abc')).status, 400);
  assert.equal((await secAC.get('/api/dashboard?inconnu=1')).status, 400);
});

test('mes tâches : ouvertes et en retard, quelle que soit l’entité choisie', async () => {
  const m = await mail({ service: svcA, agent: agentA.userId });
  const t = (await secAC.post(`/api/mails/${m.id}/tasks`, { assignee_id: agentA.userId, instruction: 'À faire', due_date: TODAY })).body.data;
  const before0 = await dash(agentA);
  assert.ok(before0.counts.taches_ouvertes >= 1);
  getDb().prepare('UPDATE mail_tasks SET due_date = ? WHERE id = ?').run(add(-3), t.id);
  const d = await dash(agentA);
  assert.equal(d.counts.taches_en_retard, before0.counts.taches_en_retard + 1);
  await agentA.put(`/api/tasks/${t.id}/done`, {});
  assert.equal((await dash(agentA)).counts.taches_ouvertes, before0.counts.taches_ouvertes - 1);
});

test('MCP : get_dashboard suit les mêmes droits', async () => {
  const d = parse(await secAC.mcp('tools/call', { name: 'get_dashboard', arguments: {} }));
  assert.equal(d.view, 'registre');
  const a = parse(await agentA.mcp('tools/call', { name: 'get_dashboard', arguments: { entity_id: AC } }));
  assert.equal(a.view, 'service');
  assert.match(JSON.stringify((await aud.mcp('tools/call', { name: 'get_dashboard', arguments: {} })).body), /FORBIDDEN|interdit|autoris/i);
});
