/**
 * Demande d'enregistrement complet d'un pli confidentiel, version 0.6.2 (CDC CR-006, E60). Le destinataire nommé d'un pli déjà remis
 * demande au registre de l'enregistrer complètement ; le registre est notifié et répond en changeant le niveau. Droits, états refusés,
 * cloisonnement, notification, journal d'audit sans la note, outil MCP et protection de l'assistant, migration 016. Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');

const AC = 1;
const CPAS = 2;
let srv; let admin; let secAC; let secCPAS; let gestAC; let agentA1; let agentA2; let aud; let svcA; let contactId; let typeAC;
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
async function pli(to = agentA1) {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: contactId, subject: 'Objet ignoré', type_id: typeAC, confidentiality: 'confidentiel', designee_ids: [to.userId] });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
}
const handover = async (m) => assert.equal((await secAC.post(`/api/mails/${m.id}/handover`, {})).status, 200);
const req = (c, m, body = {}) => c.post(`/api/mails/${m.id}/full-request`, body);

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  agentA1 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta1');
  agentA2 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta2');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  typeAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande' })).body.data.id;
  contactId = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Exemple' })).body.data.id;
});
after(() => srv.stop());

test('migration 016 : colonnes de la demande et nature de notification', () => {
  // Lecture des trois colonnes : échoue si l'une manque, sur sql.js comme sur PostgreSQL.
  assert.doesNotThrow(() => getDb().prepare('SELECT full_request_at, full_request_by, full_request_note FROM mails WHERE id = 0').all());
  assert.ok(getDb().prepare("SELECT 1 FROM schema_migrations WHERE name = '016_demande_enregistrement'").get());
});

test('avant la remise : pas de demande possible ; le droit n’est pas annoncé', async () => {
  const m = await pli();
  assert.equal((await agentA1.get(`/api/mails/${m.id}`)).body.data.rights.full_request, false);
  const r = await req(agentA1, m);
  assert.equal(r.status, 409);
  assert.equal(r.body.code, 'NOT_HANDED');
});

test('après la remise : seul le destinataire nommé demande ; une seule demande en cours', async () => {
  const m = await pli();
  await handover(m);
  assert.equal((await agentA1.get(`/api/mails/${m.id}`)).body.data.rights.full_request, true);
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.rights.full_request, false, 'le registre ne se demande rien à lui-même');
  for (const c of [secAC, gestAC, agentA2, aud, admin, secCPAS]) assert.equal((await req(c, m)).status, 403);
  const r = await req(agentA1, m, { note: 'Ouvert : demande de subside fictive, à enregistrer au service A.' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(r.body.data.full_request_at);
  assert.equal(r.body.data.full_request_by, agentA1.userId);
  assert.equal(r.body.data.rights.full_request, false);
  const again = await req(agentA1, m);
  assert.equal(again.status, 409);
  assert.equal(again.body.code, 'REQUEST_PENDING');
  const seen = (await secAC.get(`/api/mails/${m.id}`)).body.data;
  assert.equal(seen.full_request_note, 'Ouvert : demande de subside fictive, à enregistrer au service A.');
  assert.equal(seen.full_request_by_last_name, 'Fictif');
});

test('le registre de l’entité est notifié (secrétariat et gestionnaire), personne d’autre', async () => {
  const m = await pli();
  await handover(m);
  await req(agentA1, m);
  const kinds = async (c) => (await c.get('/api/notifications')).body.data.filter((n) => n.mail_id === m.id).map((n) => n.kind);
  assert.deepEqual(await kinds(secAC), ['demande_enregistrement']);
  assert.deepEqual(await kinds(gestAC), ['demande_enregistrement']);
  for (const c of [agentA1, agentA2, secCPAS]) assert.deepEqual(await kinds(c), []);
});

test('journal d’audit : la demande est notée, jamais le texte de la note', async () => {
  const m = await pli();
  await handover(m);
  await req(agentA1, m, { note: 'Texte confidentiel fictif' });
  const row = getDb().prepare("SELECT details_json AS details FROM audit_log WHERE action = 'mail.full_request' AND entity_id = ? ORDER BY id DESC").get(m.id);
  assert.ok(row);
  assert.ok(!String(row.details).includes('Texte confidentiel fictif'));
});

test('le registre répond en changeant le niveau ; un courrier qui n’est plus confidentiel ne se redemande pas', async () => {
  const m = await pli();
  await handover(m);
  await req(agentA1, m);
  const s = await secAC.put(`/api/mails/${m.id}/confidentiality`, { level: 'restreint', designee_ids: [agentA1.userId], reason: 'Enregistrement complet demandé par le destinataire' });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  const r = await req(agentA1, m);
  assert.equal(r.status, 409);
  assert.equal(r.body.code, 'NOT_CONFIDENTIAL');
});

test('courrier annulé : demande refusée', async () => {
  const m = await pli();
  await handover(m);
  assert.equal((await secAC.del(`/api/mails/${m.id}`, { reason: 'Erreur fictive' })).status, 200);
  assert.equal((await req(agentA1, m)).status, 409);
});

test('note trop longue refusée (1000 caractères au plus)', async () => {
  const m = await pli();
  await handover(m);
  assert.equal((await req(agentA1, m, { note: 'x'.repeat(1001) })).status, 400);
});

test('MCP : même règle, et l’assistant ne lit jamais la note d’un pli confidentiel', async () => {
  const m = await pli();
  await handover(m);
  const deny = await secAC.post('/api/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'request_full_registration', arguments: { id: m.id } } });
  assert.ok(deny.body.result.isError || deny.body.error, 'refusé au registre');
  const ok = await agentA1.post('/api/mcp', { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'request_full_registration', arguments: { id: m.id, note: 'Note fictive' } } });
  assert.ok(!ok.body.result.isError, JSON.stringify(ok.body));
  const out = parse(ok);
  assert.ok(out.full_request_at);
  assert.equal(out.full_request_note, null);
  const got = await secAC.post('/api/mcp', { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_mail', arguments: { id: m.id } } });
  assert.equal(parse(got).full_request_note, null);
});
