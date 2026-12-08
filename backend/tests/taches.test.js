/**
 * Tâches liées à un courrier et mentions dans les commentaires, version 0.6.0 (CDC CE-072, CE-140, CR-008, CR-021).
 * Une tâche se confie seulement à une personne qui lit le courrier ; elle se lit, se termine et s'annule selon le rôle ; la cloche prévient
 * le destinataire puis l'auteur ; un courrier restreint reste fermé aux personnes non désignées ; un pli confidentiel n'a pas de tâche.
 * Une mention ne vise que des personnes qui liront le commentaire. Aucun texte de consigne ou de commentaire au journal d'audit.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const deadlines = require('../src/services/deadlines');
const { todayInInstance } = require('../src/instance');

const AC = 1;
const CPAS = 2;
let srv;
let admin; let secAC; let chefA; let agentA; let agentA2; let agentB; let agentCPAS; let aud;
let svcA; let svcB; let contact; let type;
let TODAY; // la date du jour de l'instance se lit une fois la base ouverte
const parse = (r) => JSON.parse(r.body.result.content[0].text).data;
const ids = (...cs) => cs.map((c) => c.userId).sort((a, b) => a - b);
const peopleIds = async (c, mailId, q = '') => (await c.get(`/api/mails/${mailId}/people${q}`)).body.data.map((p) => p.id).sort((a, b) => a - b);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
/** Courrier de l'AC attribué à un service (agent nommé et copies facultatifs). */
async function mail({ service = svcA, agent, copies, extra = {} } = {}) {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: contact, type_id: type, subject: 'Objet fictif', received_date: '2026-06-01', ...extra });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  if (service) assert.equal((await secAC.put(`/api/mails/${r.body.data.id}/attribution`, { service_id: service, agent_id: agent || null, copy_service_ids: copies || [] })).status, 200);
  return r.body.data;
}
const task = (c, mailId, body) => c.post(`/api/mails/${mailId}/tasks`, { instruction: 'Vérifier le dossier', ...body });
const notifs = (userId, kind) => getDb().prepare('SELECT mail_id, author_id FROM notifications WHERE user_id = ? AND kind = ? ORDER BY id').all(userId, kind);

before(async () => {
  srv = await startServer();
  TODAY = todayInInstance();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  chefA = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcA] }], 'chefa');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentA2 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta2');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  agentCPAS = await create([{ entity_id: CPAS, role: 'agent', service_ids: [] }], 'agentcpas');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  type = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande' })).body.data.id;
  contact = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Exemple' })).body.data.id;
});
after(() => srv.stop());

// ---------------------------------------------------------------- à qui confier une tâche

test('personnes qui lisent un courrier : le registre, l’agent nommé, le service traitant et les services en copie ; jamais l’auditeur ni l’administrateur', async () => {
  const m = await mail({ agent: agentA.userId });
  assert.deepEqual(await peopleIds(secAC, m.id), ids(secAC, chefA, agentA, agentA2));
  const c = await mail({ copies: [svcB] });
  assert.deepEqual(await peopleIds(secAC, c.id), ids(secAC, chefA, agentA, agentA2, agentB), 'le service en copie lit aussi');
  assert.deepEqual(await peopleIds(secAC, c.id, '?scope=service'), ids(secAC, chefA, agentA, agentA2), 'un commentaire du service ne se lit pas en copie');
  assert.equal((await agentCPAS.get(`/api/mails/${m.id}/people`)).status, 403);
  assert.equal((await aud.get(`/api/mails/${m.id}/people`)).status, 403);
  assert.equal((await agentB.get(`/api/mails/${m.id}/people`)).status, 403, 'le service B ne lit pas ce courrier');
  assert.equal((await secAC.get(`/api/mails/${m.id}/people?scope=autre`)).status, 400);
});

test('courrier restreint : seuls le registre et les personnes désignées ; une personne désactivée disparaît de la liste', async () => {
  const r = await mail({ extra: { confidentiality: 'restreint', designee_ids: [agentA.userId] } });
  assert.deepEqual(await peopleIds(secAC, r.id), ids(secAC, agentA));
  const tmp = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenttmp');
  const n = await mail({ agent: tmp.userId });
  assert.ok((await peopleIds(secAC, n.id)).includes(tmp.userId));
  assert.equal((await admin.put(`/api/users/${tmp.userId}`, { is_active: 0 })).status, 200);
  assert.ok(!(await peopleIds(secAC, n.id)).includes(tmp.userId), 'une personne désactivée n’est plus proposée');
});

// ---------------------------------------------------------------- création

test('création : le registre et ceux qui traitent le courrier ; l’auteur et le destinataire sont notés ; le destinataire est prévenu', async () => {
  const m = await mail({ agent: agentA.userId });
  const r = await task(secAC, m.id, { assignee_id: agentA.userId, due_date: deadlines.addCal(TODAY, 3) });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.deepEqual([r.body.data.status, r.body.data.assignee_id, r.body.data.late, r.body.data.can_done, r.body.data.can_cancel], ['ouverte', agentA.userId, false, true, true]);
  assert.deepEqual(notifs(agentA.userId, 'tache'), [{ mail_id: m.id, author_id: secAC.userId }]);
  assert.equal((await task(agentA, m.id, { assignee_id: agentA2.userId })).status, 201, 'l’agent nommé crée aussi');
  assert.equal((await task(agentA2, m.id, { assignee_id: chefA.userId })).status, 201, 'un membre du service aussi');
  assert.equal((await task(chefA, m.id, { assignee_id: chefA.userId })).status, 201);
  assert.equal(notifs(chefA.userId, 'tache').length, 1, 'une tâche pour soi-même ne prévient personne : seule celle d’agentA2 compte');
});

test('création refusée : personne qui ne lit pas le courrier, consigne vide, date passée, agent d’un autre service, auditeur, courrier annulé, pli confidentiel', async () => {
  const m = await mail({ agent: agentA.userId });
  assert.equal((await task(secAC, m.id, { assignee_id: agentB.userId })).status, 409, 'le service B ne lit pas ce courrier');
  assert.equal((await task(secAC, m.id, { assignee_id: agentA.userId, instruction: '   ' })).status, 400);
  assert.equal((await task(secAC, m.id, { assignee_id: agentA.userId, instruction: 'x'.repeat(1001) })).status, 400);
  assert.equal((await task(secAC, m.id, { assignee_id: agentA.userId, due_date: deadlines.addCal(TODAY, -1) })).status, 400);
  assert.equal((await task(secAC, m.id, { assignee_id: agentA.userId, due_date: TODAY })).status, 201, 'aujourd’hui est permis');
  assert.equal((await task(agentB, m.id, { assignee_id: agentA.userId })).status, 403);
  assert.equal((await task(aud, m.id, { assignee_id: agentA.userId })).status, 403);
  assert.equal((await task(secAC, m.id, { assignee_id: 999999 })).status, 409);
  assert.equal((await secAC.post(`/api/mails/${m.id}/tasks`, { assignee_id: agentA.userId })).status, 400, 'consigne obligatoire');
  assert.equal((await secAC.post(`/api/mails/${m.id}/tasks`, { assignee_id: agentA.userId, instruction: 'a', inconnu: 1 })).status, 400);
  const c = await mail({ copies: [svcB] });
  assert.equal((await task(agentB, c.id, { assignee_id: agentB.userId })).status, 403, 'le service en copie lit mais ne crée pas');
  const x = await mail({});
  assert.equal((await secAC.del(`/api/mails/${x.id}`, { reason: 'Essai' })).status, 200);
  assert.equal((await task(secAC, x.id, { assignee_id: agentA.userId })).status, 409, 'courrier annulé');
  const p = await mail({ service: null, extra: { confidentiality: 'confidentiel', designee_ids: [agentA.userId] } });
  assert.equal((await task(secAC, p.id, { assignee_id: agentA.userId })).status, 403, 'un pli confidentiel ne se traite pas');
});

test('le droit « tâche » n’est annoncé qu’à qui peut vraiment en créer', async () => {
  const c = await mail({ copies: [svcB] });
  const right = async (cl, id) => (await cl.get(`/api/mails/${id}`)).body.data.rights.task;
  assert.equal(await right(secAC, c.id), true);
  assert.equal(await right(agentA, c.id), true);
  assert.equal(await right(agentB, c.id), false, 'en copie : lecture seule');
  const p = await mail({ service: null, extra: { confidentiality: 'confidentiel', designee_ids: [agentA.userId] } });
  assert.equal(await right(secAC, p.id), false);
});

// ---------------------------------------------------------------- lecture

test('une tâche se lit de son auteur, de son destinataire, du registre et du service qui traite ; pas du service en copie', async () => {
  const m = await mail({ copies: [svcB] });
  const t = (await task(secAC, m.id, { assignee_id: agentA.userId, instruction: 'Consigne confidentielle fictive' })).body.data;
  const seen = async (cl) => (await cl.get(`/api/mails/${m.id}/tasks`)).body.data.map((x) => x.id);
  assert.deepEqual(await seen(secAC), [t.id]);
  assert.deepEqual(await seen(agentA), [t.id]);
  assert.deepEqual(await seen(agentA2), [t.id], 'même service : lit');
  assert.deepEqual(await seen(chefA), [t.id]);
  assert.deepEqual(await seen(agentB), [], 'en copie : lit le courrier, pas la consigne');
  assert.equal((await aud.get(`/api/mails/${m.id}/tasks`)).status, 403);
  assert.equal((await agentCPAS.get(`/api/mails/${m.id}/tasks`)).status, 403);
});

test('« Mes tâches » : mes tâches ouvertes, celles que j’ai créées, filtrées par statut ; retard signalé', async () => {
  const m = await mail({ agent: agentA.userId });
  const t = (await task(secAC, m.id, { assignee_id: agentA.userId, due_date: TODAY })).body.data;
  getDb().prepare('UPDATE mail_tasks SET due_date = ? WHERE id = ?').run(deadlines.addCal(TODAY, -2), t.id);
  const mine = (await agentA.get('/api/tasks')).body.data;
  const row = mine.find((x) => x.id === t.id);
  assert.ok(row);
  assert.deepEqual([row.late, row.mail_number, row.entity_code, row.status], [true, m.number, 'AC', 'ouverte']);
  assert.ok(!('service_id' in row) && !('processing' in row), 'rien de technique ne sort');
  assert.ok(!(await agentA2.get('/api/tasks')).body.data.some((x) => x.id === t.id), 'pas dans les tâches d’un autre');
  assert.ok((await secAC.get('/api/tasks?scope=created')).body.data.some((x) => x.id === t.id));
  assert.equal((await agentA.get('/api/tasks?status=faite')).body.data.some((x) => x.id === t.id), false);
  assert.equal((await agentA.get('/api/tasks?status=inconnu')).status, 400);
  assert.equal((await agentA.get('/api/tasks?scope=tout')).status, 400);
  assert.equal((await agentA.put(`/api/tasks/${t.id}/done`, {})).status, 200);
  assert.ok((await agentA.get('/api/tasks?status=faite')).body.data.some((x) => x.id === t.id));
  assert.equal((await agentA.get('/api/tasks?status=toutes')).body.data.some((x) => x.id === t.id), true);
  assert.equal((await agentA.get('/api/tasks')).body.data.some((x) => x.id === t.id), false, 'plus ouverte');
});

test('une tâche d’un courrier que je ne lis plus disparaît de mes tâches (restreint, désignation retirée)', async () => {
  const r = await mail({ extra: { confidentiality: 'restreint', designee_ids: [agentA.userId] } });
  const t = (await task(secAC, r.id, { assignee_id: agentA.userId })).body.data;
  assert.ok((await agentA.get('/api/tasks')).body.data.some((x) => x.id === t.id));
  getDb().prepare('DELETE FROM mail_designees WHERE mail_id = ? AND user_id = ?').run(r.id, agentA.userId);
  assert.ok(!(await agentA.get('/api/tasks')).body.data.some((x) => x.id === t.id));
  assert.equal((await agentA.get(`/api/mails/${r.id}/tasks`)).status, 403);
  assert.equal((await agentA.put(`/api/tasks/${t.id}/done`, {})).status, 404, 'on ne révèle pas son existence');
});

// ---------------------------------------------------------------- terminer, annuler

test('terminer : le destinataire, l’auteur ou le registre ; un autre membre du service non ; l’auteur est prévenu ; une seule fois', async () => {
  const m = await mail({ agent: agentA.userId });
  const t = (await task(agentA2, m.id, { assignee_id: agentA.userId })).body.data;
  assert.equal((await chefA.put(`/api/tasks/${t.id}/done`, {})).status, 403, 'il la lit mais ne la termine pas');
  assert.equal((await agentB.put(`/api/tasks/${t.id}/done`, {})).status, 404);
  assert.equal((await aud.put(`/api/tasks/${t.id}/done`, {})).status, 404);
  const done = await agentA.put(`/api/tasks/${t.id}/done`, {});
  assert.equal(done.status, 200);
  assert.deepEqual([done.body.data.status, done.body.data.done_by], ['faite', agentA.userId]);
  assert.deepEqual(notifs(agentA2.userId, 'tache_faite'), [{ mail_id: m.id, author_id: agentA.userId }]);
  assert.equal((await agentA.put(`/api/tasks/${t.id}/done`, {})).status, 409);
  const t2 = (await task(secAC, m.id, { assignee_id: agentA.userId })).body.data;
  assert.equal((await secAC.put(`/api/tasks/${t2.id}/done`, {})).status, 200, 'l’auteur');
  const t3 = (await task(agentA, m.id, { assignee_id: agentA2.userId })).body.data;
  assert.equal((await secAC.put(`/api/tasks/${t3.id}/done`, {})).status, 200, 'le registre');
  assert.equal((await agentA.put('/api/tasks/999999/done', {})).status, 404);
});

test('annuler : l’auteur ou le registre ; le destinataire seul non ; plus rien après', async () => {
  const m = await mail({ agent: agentA.userId });
  const t = (await task(secAC, m.id, { assignee_id: agentA.userId })).body.data;
  assert.equal((await agentA.del(`/api/tasks/${t.id}`)).status, 403, 'le destinataire termine, il n’annule pas');
  assert.equal((await chefA.del(`/api/tasks/${t.id}`)).status, 403);
  const c = await secAC.del(`/api/tasks/${t.id}`);
  assert.equal(c.status, 200);
  assert.equal(c.body.data.status, 'annulee');
  assert.equal((await secAC.del(`/api/tasks/${t.id}`)).status, 409);
  assert.equal((await agentA.put(`/api/tasks/${t.id}/done`, {})).status, 409);
  const t2 = (await task(agentA2, m.id, { assignee_id: agentA.userId })).body.data;
  assert.equal((await agentA2.del(`/api/tasks/${t2.id}`)).status, 200, 'l’auteur annule la sienne');
});

test('les droits annoncés sur chaque tâche suivent le rôle', async () => {
  const m = await mail({ agent: agentA.userId });
  await task(agentA2, m.id, { assignee_id: agentA.userId });
  const rights = async (c) => { const t = (await c.get(`/api/mails/${m.id}/tasks`)).body.data[0]; return [t.can_done, t.can_cancel]; };
  assert.deepEqual(await rights(agentA), [true, false], 'destinataire');
  assert.deepEqual(await rights(agentA2), [true, true], 'auteur');
  assert.deepEqual(await rights(secAC), [true, true], 'registre');
  assert.deepEqual(await rights(chefA), [false, false], 'simple lecteur');
});

test('journal d’audit : numéros et personnes, jamais la consigne', async () => {
  const m = await mail({ agent: agentA.userId });
  const t = (await task(secAC, m.id, { assignee_id: agentA.userId, instruction: 'Texte secret de consigne' })).body.data;
  await agentA.put(`/api/tasks/${t.id}/done`, {});
  const rows = getDb().prepare("SELECT action, details_json FROM audit_log WHERE action IN ('task.create', 'task.done', 'task.cancel')").all();
  assert.ok(rows.some((r) => r.action === 'task.create') && rows.some((r) => r.action === 'task.done'));
  assert.ok(!rows.map((r) => r.details_json).join(' ').includes('secret'));
});

// ---------------------------------------------------------------- mentions

test('mention : seulement des personnes qui liront le commentaire ; elles reçoivent « mention », pas « commente » ; une fois chacune', async () => {
  const m = await mail({ agent: agentA.userId, copies: [svcB] });
  const ok = await secAC.post(`/api/mails/${m.id}/comments`, { scope: 'entity', body: 'Merci de regarder ce dossier', mention_ids: [agentA.userId, agentA2.userId] });
  assert.equal(ok.status, 201, JSON.stringify(ok.body));
  assert.deepEqual(notifs(agentA.userId, 'mention'), [{ mail_id: m.id, author_id: secAC.userId }]);
  assert.equal(notifs(agentA2.userId, 'mention').length, 1);
  assert.equal(notifs(agentA.userId, 'commente').length, 0, 'l’agent nommé mentionné reçoit la mention seulement');
  assert.equal((await secAC.post(`/api/mails/${m.id}/comments`, { scope: 'entity', body: 'Sans mention' })).status, 201);
  assert.equal(notifs(agentA.userId, 'commente').length, 1, 'sans mention : la notification habituelle');
  assert.equal((await secAC.post(`/api/mails/${m.id}/comments`, { scope: 'entity', body: 'Doublon', mention_ids: [agentA2.userId, agentA2.userId] })).status, 400, 'liste sans doublon');
  assert.equal((await agentA.post(`/api/mails/${m.id}/comments`, { scope: 'entity', body: 'Pour le service en copie', mention_ids: [agentB.userId] })).status, 201, 'le service en copie lit un commentaire « entité »');
  assert.equal(notifs(agentB.userId, 'mention').length, 1);
});

test('mention refusée : commentaire de service et personne en copie ; personne qui ne lit pas ; trop de mentions ; auto-mention sans notification', async () => {
  const m = await mail({ agent: agentA.userId, copies: [svcB] });
  const before0 = notifs(agentB.userId, 'mention').length;
  assert.equal((await secAC.post(`/api/mails/${m.id}/comments`, { scope: 'service', body: 'Interne', mention_ids: [agentB.userId] })).status, 409);
  assert.equal(notifs(agentB.userId, 'mention').length, before0, 'rien d’envoyé, rien d’écrit');
  const n = await mail({});
  assert.equal((await secAC.post(`/api/mails/${n.id}/comments`, { scope: 'entity', body: 'Hors service', mention_ids: [agentB.userId] })).status, 409);
  assert.equal((await secAC.post(`/api/mails/${n.id}/comments`, { scope: 'entity', body: 'Inconnu', mention_ids: [999999] })).status, 409);
  assert.equal((await secAC.post(`/api/mails/${n.id}/comments`, { scope: 'entity', body: 'Trop', mention_ids: Array.from({ length: 11 }, (_, i) => i + 1) })).status, 400);
  const count = notifs(secAC.userId, 'mention').length;
  assert.equal((await secAC.post(`/api/mails/${n.id}/comments`, { scope: 'entity', body: 'Moi-même', mention_ids: [secAC.userId] })).status, 201);
  assert.equal(notifs(secAC.userId, 'mention').length, count, 'on ne se notifie pas soi-même');
});

test('mention dans un courrier restreint : seulement le registre et les personnes désignées', async () => {
  const r = await mail({ extra: { confidentiality: 'restreint', designee_ids: [agentA.userId] } });
  assert.equal((await secAC.post(`/api/mails/${r.id}/comments`, { scope: 'entity', body: 'Pour toi', mention_ids: [agentA2.userId] })).status, 409);
  assert.equal((await secAC.post(`/api/mails/${r.id}/comments`, { scope: 'entity', body: 'Pour toi', mention_ids: [agentA.userId] })).status, 201);
});

test('le journal d’audit d’un commentaire compte les mentions sans écrire le texte', async () => {
  const m = await mail({ agent: agentA.userId });
  await secAC.post(`/api/mails/${m.id}/comments`, { scope: 'entity', body: 'Texte secret de commentaire', mention_ids: [agentA.userId] });
  const row = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'mail.comment' ORDER BY id DESC LIMIT 1").get();
  assert.match(row.details_json, /"mentions":1/);
  assert.ok(!row.details_json.includes('secret'));
});

// ---------------------------------------------------------------- assistants

test('MCP : tâches et personnes suivent les mêmes droits', async () => {
  const m = await mail({ agent: agentA.userId });
  const people = parse(await secAC.mcp('tools/call', { name: 'list_mail_people', arguments: { id: m.id } }));
  assert.ok(people.some((p) => p.id === agentA.userId));
  const t = parse(await secAC.mcp('tools/call', { name: 'create_mail_task', arguments: { id: m.id, assignee_id: agentA.userId, instruction: 'Par assistant' } }));
  assert.equal(t.status, 'ouverte');
  assert.ok(parse(await agentA.mcp('tools/call', { name: 'list_mail_tasks', arguments: { id: m.id } })).some((x) => x.id === t.id));
  assert.ok(parse(await agentA.mcp('tools/call', { name: 'list_my_tasks', arguments: {} })).rows.some((x) => x.id === t.id));
  assert.match(JSON.stringify((await agentB.mcp('tools/call', { name: 'list_mail_tasks', arguments: { id: m.id } })).body), /FORBIDDEN|interdit|autoris/i);
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'complete_task', arguments: { id: t.id } })).status, 'faite');
  const t2 = parse(await secAC.mcp('tools/call', { name: 'create_mail_task', arguments: { id: m.id, assignee_id: agentA.userId, instruction: 'À annuler' } }));
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'cancel_task', arguments: { id: t2.id } })).status, 'annulee');
  const cm = (await agentA.mcp('tools/call', { name: 'add_mail_comment', arguments: { id: m.id, scope: 'entity', body: 'Mention par assistant', mention_ids: [agentA2.userId] } })).body;
  assert.ok(!cm.error, JSON.stringify(cm));
  assert.ok(notifs(agentA2.userId, 'mention').some((n) => n.mail_id === m.id));
});
