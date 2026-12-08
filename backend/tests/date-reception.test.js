/**
 * Correction de la date de réception, version 0.6.0 (CDC CE-044, CE-042, CR-024). Motif obligatoire, registre de l'entité seulement, jamais
 * dans le futur, jamais hors de l'année du numéro (le numéro ne change jamais), échéance recalculée tant qu'elle n'est pas prolongée,
 * historique et journal. La date d'enregistrement posée par le serveur ne bouge jamais. Dates de 2026 vérifiées au calendrier.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');

const AC = 1;
const CPAS = 2;
let srv;
let admin; let secAC; let gestAC; let secCPAS; let agentA; let aud;
let svcA; let tCal; let contact;
const parse = (r) => JSON.parse(r.body.result.content[0].text);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
const reg = async (o = {}) => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: contact, type_id: tCal, subject: 'Objet fictif', received_date: '2026-06-01', ...o });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const fix = (c, id, body) => c.put(`/api/mails/${id}/received-date`, body);
const get = async (c, id) => (await c.get(`/api/mails/${id}`)).body.data;

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  tCal = (await gestAC.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande 30 jours', deadline_days: 30, deadline_kind: 'calendrier' })).body.data.id;
  contact = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Exemple' })).body.data.id;
});
after(() => srv.stop());

test('le registre corrige la date de réception avec un motif : la date, l’historique et le journal le disent', async () => {
  const m = await reg({ received_date: '2026-06-01' });
  assert.equal(m.due_date, '2026-07-01');
  const registeredAt = (await get(secAC, m.id)).registered_at;
  const r = await fix(secAC, m.id, { received_date: '2026-05-04', reason: 'Date du cachet de la poste' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.data.received_date, r.body.data.due_date, r.body.data.due_original, r.body.data.due_kept], ['2026-05-04', '2026-06-03', '2026-06-03', false]);
  const g = await get(secAC, m.id);
  assert.equal(g.received_date, '2026-05-04');
  assert.equal(g.registered_at, registeredAt, 'la date d’enregistrement posée par le serveur ne bouge jamais');
  assert.equal(g.number, m.number, 'le numéro ne change jamais');
  const ev = g.timeline.filter((e) => e.type === 'date_reception');
  assert.equal(ev.length, 1);
  assert.deepEqual([ev[0].from_date, ev[0].to_date, ev[0].reason], ['2026-06-01', '2026-05-04', 'Date du cachet de la poste']);
  const audit = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'mail.received_date' ORDER BY id DESC LIMIT 1").get().details_json;
  assert.match(audit, /"from":"2026-06-01","to":"2026-05-04"/);
  assert.ok(!audit.includes('cachet'), 'le motif ne s’écrit pas au journal');
  assert.equal((await fix(gestAC, m.id, { received_date: '2026-05-05', reason: 'Seconde correction' })).status, 200, 'le gestionnaire aussi, plusieurs fois');
  assert.equal((await get(secAC, m.id)).timeline.filter((e) => e.type === 'date_reception').length, 2);
});

test('refus : sans motif, motif d’espaces, même date, date future, autre année que celle du numéro, format invalide', async () => {
  const m = await reg({ received_date: '2026-06-01' });
  assert.equal((await fix(secAC, m.id, { received_date: '2026-05-04' })).status, 400, 'motif obligatoire');
  assert.equal((await fix(secAC, m.id, { received_date: '2026-05-04', reason: '   ' })).status, 400);
  assert.equal((await fix(secAC, m.id, { reason: 'Sans date' })).status, 400);
  assert.equal((await fix(secAC, m.id, { received_date: 'hier', reason: 'Format' })).status, 400);
  assert.equal((await fix(secAC, m.id, { received_date: '2026-05-04', reason: 'x', autre: 1 })).status, 400);
  assert.equal((await fix(secAC, m.id, { received_date: '2026-06-01', reason: 'Identique' })).status, 409);
  assert.equal((await fix(secAC, m.id, { received_date: '2999-01-01', reason: 'Futur' })).status, 400);
  const other = await fix(secAC, m.id, { received_date: '2025-12-30', reason: 'Année précédente' });
  assert.equal(other.status, 409);
  assert.equal(other.body.code, 'YEAR_MISMATCH');
  assert.equal((await get(secAC, m.id)).received_date, '2026-06-01', 'aucun refus ne change rien');
  assert.equal(getDb().prepare('SELECT COUNT(*) AS n FROM mail_date_changes WHERE mail_id = ?').get(m.id).n, 0);
});

test('droits : registre de l’entité seulement ; agent, auditeur, autre entité, administrateur sans rôle de registre refusés', async () => {
  const m = await reg();
  for (const c of [agentA, aud, secCPAS, admin]) assert.equal((await fix(c, m.id, { received_date: '2026-05-04', reason: 'Essai' })).status, 403);
  assert.equal((await fix(secAC, 999999, { received_date: '2026-05-04', reason: 'Essai' })).status, 404);
  const right = async (c, id) => (await c.get(`/api/mails/${id}`)).body.data.rights.correct_date;
  assert.equal(await right(secAC, m.id), true);
  assert.equal(await right(gestAC, m.id), true);
});

test('l’échéance se recalcule tant qu’elle n’est pas prolongée ; une prolongation décidée reste', async () => {
  const m = await reg({ received_date: '2026-06-01' });
  getDb().prepare("INSERT INTO reminder_log (mail_id, kind, day) VALUES (?, 'rappel', '2026-06-28')").run(m.id);
  const r = await fix(secAC, m.id, { received_date: '2026-06-15', reason: 'Date exacte' });
  assert.equal(r.body.data.due_date, '2026-07-15');
  assert.equal(getDb().prepare('SELECT COUNT(*) AS n FROM reminder_log WHERE mail_id = ?').get(m.id).n, 0, 'les rappels repartent pour la nouvelle échéance');
  const p = await reg({ received_date: '2026-06-01' });
  assert.equal((await secAC.put(`/api/mails/${p.id}/due`, { due_date: '2026-09-01', reason: 'Dossier complexe' })).status, 200);
  const q = await fix(secAC, p.id, { received_date: '2026-05-04', reason: 'Date exacte' });
  assert.deepEqual([q.body.data.due_date, q.body.data.due_original, q.body.data.due_kept], ['2026-09-01', '2026-07-01', true], 'la prolongation décidée reste');
});

test('un courrier annulé ne se corrige pas ; un courrier clos oui', async () => {
  const x = await reg();
  assert.equal((await secAC.del(`/api/mails/${x.id}`, { reason: 'Essai' })).status, 200);
  assert.equal((await fix(secAC, x.id, { received_date: '2026-05-04', reason: 'Annulé' })).status, 409);
  const c = await reg();
  getDb().prepare("UPDATE mails SET processing = 'clos' WHERE id = ?").run(c.id);
  assert.equal((await fix(secAC, c.id, { received_date: '2026-05-04', reason: 'Clos' })).status, 200);
});

test('la correction se lit de qui lit le courrier ; un courrier restreint reste fermé aux non-désignés', async () => {
  const m = await reg({ confidentiality: 'restreint', designee_ids: [agentA.userId] });
  assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcA })).status, 200);
  await fix(secAC, m.id, { received_date: '2026-05-04', reason: 'Motif lisible du service' });
  const seen = (await agentA.get(`/api/mails/${m.id}`)).body.data.timeline.filter((e) => e.type === 'date_reception');
  assert.equal(seen.length, 1, 'la personne désignée la lit');
  assert.equal(seen[0].reason, 'Motif lisible du service');
});

test('MCP : correct_received_date suit les mêmes droits et les mêmes refus', async () => {
  const m = await reg();
  const ok = parse(await secAC.mcp('tools/call', { name: 'correct_received_date', arguments: { id: m.id, received_date: '2026-05-04', reason: 'Par assistant' } })).data;
  assert.equal(ok.received_date, '2026-05-04');
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'correct_received_date', arguments: { id: m.id, received_date: '2026-05-05', reason: 'Non' } })).code, 'FORBIDDEN');
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'correct_received_date', arguments: { id: m.id, received_date: '2025-01-05', reason: 'Année' } })).code, 'YEAR_MISMATCH');
});
