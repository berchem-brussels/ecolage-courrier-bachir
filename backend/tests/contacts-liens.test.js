/**
 * Contacts, version 0.6.6 : numéro BCE contrôlé (CE-132, E59), personne reliée à une organisation (CE-130, E57), historique des
 * courriers limité à ce que la personne voit (CE-133, E58), fusion de deux fiches en doublon (CE-131). Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const { normalizeBce } = require('../src/services/contacts');

const AC = 1; const CPAS = 2;
let srv; let admin; let secAC; let secCPAS; let agentA; let tAC; let tCPAS; let svcA;
const parse = (r) => JSON.parse(r.body.result.content[0].text);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  return c;
}
const contact = async (body, c = secAC) => { const r = await c.post('/api/contacts', body); assert.equal(r.status, 201, JSON.stringify(r.body)); return r.body.data; };
const mail = async (c, entity, type, sender, subject = 'Objet fictif') => {
  const r = await c.post('/api/mails', { entity_id: entity, channel: 'courrier', sender_contact_id: sender, type_id: type, subject, received_date: '2026-12-01' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', name_nl: 'Dienst A', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  tAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Type AC', label_nl: 'Type AC' })).body.data.id;
  tCPAS = (await admin.post('/api/mail-types', { entity_id: CPAS, label_fr: 'Type CPAS', label_nl: 'Type OCMW' })).body.data.id;
});
after(async () => { await srv.stop(); });

test('numéro BCE : forme et chiffre de contrôle, mise en forme 0123.456.789', async () => {
  assert.equal(normalizeBce('0123456749'), '0123.456.749');
  assert.equal(normalizeBce('BE 0123.456.749'), '0123.456.749');
  assert.equal(normalizeBce('be0123-456-749'), '0123.456.749');
  assert.equal(normalizeBce('123456749'), '0123.456.749', 'ancien format à neuf chiffres');
  for (const bad of ['0123.456.748', '2123.456.749', '2123.456.791', '12345', 'ABCDEFGHIJ', '01234567490']) assert.equal(normalizeBce(bad), null, bad);
  const org = await contact({ kind: 'organisation', name: 'Société fictive', company_number: 'BE0123456749' });
  assert.equal(org.company_number, '0123.456.749');
  const bad = await secAC.post('/api/contacts', { kind: 'organisation', name: 'Autre fictive', company_number: '0123.456.748' });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.code, 'BCE_INVALID');
  assert.equal((await secAC.put(`/api/contacts/${org.id}`, { company_number: '0123.456.789' })).status, 400);
  assert.equal((await secAC.put(`/api/contacts/${org.id}`, { company_number: '' })).status, 200, 'un numéro vide s’efface');
});

test('une personne se relie à une organisation active de la liste ; la recherche la trouve par le nom de l’organisation', async () => {
  const org = await contact({ kind: 'organisation', name: 'Asbl Lien fictive' });
  const p = await contact({ kind: 'personne', name: 'Dupont', first_name: 'Anne', organisation_id: org.id });
  assert.equal(p.organisation_id, org.id);
  assert.equal(p.organisation_name, 'Asbl Lien fictive');
  const found = (await secAC.get('/api/contacts?q=Lien%20fictive')).body.data.map((c) => c.id);
  assert.ok(found.includes(p.id) && found.includes(org.id));
  const orgs = (await secAC.get('/api/contacts?kind=organisation&q=Lien')).body.data;
  assert.deepEqual(orgs.map((c) => c.id), [org.id]);
  // Refus : une personne comme organisation, l'organisation reliée à une organisation, une organisation désactivée.
  const other = await contact({ kind: 'personne', name: 'Martin' });
  assert.equal((await secAC.put(`/api/contacts/${p.id}`, { organisation_id: other.id })).body.code, 'ORG_INVALID');
  assert.equal((await secAC.post('/api/contacts', { kind: 'organisation', name: 'X fictive', organisation_id: org.id })).status, 409);
  const gone = await contact({ kind: 'organisation', name: 'Dissoute fictive' });
  await secAC.del(`/api/contacts/${gone.id}`, { reason: 'Dissoute' });
  assert.equal((await secAC.put(`/api/contacts/${p.id}`, { organisation_id: gone.id })).status, 409);
  assert.equal((await secAC.put(`/api/contacts/${org.id}`, { organisation_id: org.id })).status, 409);
  // Le lien se retire ; une personne devenue organisation le perd.
  assert.equal((await secAC.put(`/api/contacts/${p.id}`, { organisation_id: null })).body.data.organisation_id, null);
  await secAC.put(`/api/contacts/${p.id}`, { organisation_id: org.id });
  const turned = (await secAC.put(`/api/contacts/${p.id}`, { kind: 'organisation' })).body.data;
  assert.equal(turned.organisation_id, null);
});

test('historique : courriers entrants et sortants que la personne voit, personnes reliées ; réservé au registre', async () => {
  const org = await contact({ kind: 'organisation', name: 'Commune voisine fictive' });
  const member = await contact({ kind: 'personne', name: 'Lambert', organisation_id: org.id });
  const mAC = await mail(secAC, AC, tAC, org.id, 'Objet AC fictif');
  const mCPAS = await mail(secCPAS, CPAS, tCPAS, org.id, 'Objet CPAS fictif');
  const out = (await secAC.post('/api/outgoing', { entity_id: AC, recipient_contact_id: org.id, subject: 'Réponse fictive', body: 'Texte.' })).body.data;
  const h = (await secAC.get(`/api/contacts/${org.id}/history`)).body.data;
  assert.deepEqual(h.incoming.rows.map((m) => m.id), [mAC.id], 'le courrier du CPAS reste invisible au secrétariat de l’AC');
  assert.equal(h.incoming.total, 1);
  assert.deepEqual(h.outgoing.rows.map((o) => o.id), [out.id]);
  assert.deepEqual(h.members.map((m) => m.id), [member.id]);
  const hc = (await secCPAS.get(`/api/contacts/${org.id}/history`)).body.data;
  assert.deepEqual(hc.incoming.rows.map((m) => m.id), [mCPAS.id]);
  assert.equal(hc.outgoing.total, 0);
  assert.equal((await agentA.get(`/api/contacts/${org.id}/history`)).status, 403);
  assert.equal((await admin.get(`/api/contacts/${org.id}/history`)).status, 403);
  assert.equal((await secAC.get('/api/contacts/99999/history')).status, 404);
});

test('fusion : courriers des deux entités, sortants et personnes reportés ; doublon désactivé ; au journal sans coordonnées', async () => {
  const keep = await contact({ kind: 'organisation', name: 'Fournisseur fictif' });
  const dup = await contact({ kind: 'organisation', name: 'Fournisseur fictif (doublon)', email: 'doublon@exemple.test' });
  const member = await contact({ kind: 'personne', name: 'Renard', organisation_id: dup.id });
  const m1 = await mail(secAC, AC, tAC, dup.id);
  const m2 = await mail(secCPAS, CPAS, tCPAS, dup.id);
  const out = (await secAC.post('/api/outgoing', { entity_id: AC, recipient_contact_id: dup.id, subject: 'Lettre fictive', body: 'Texte.' })).body.data;
  const r = await secAC.post(`/api/contacts/${dup.id}/merge`, { into_id: keep.id, reason: 'Doublon fictif' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.data.moved, { mails: 2, outgoing: 1, members: 1 });
  const db = getDb();
  assert.equal(db.prepare('SELECT sender_contact_id AS s FROM mails WHERE id = ?').get(m1.id).s, keep.id);
  assert.equal(db.prepare('SELECT sender_contact_id AS s FROM mails WHERE id = ?').get(m2.id).s, keep.id, 'courrier du CPAS reporté aussi');
  assert.equal(db.prepare('SELECT recipient_contact_id AS r FROM outgoing_mails WHERE id = ?').get(out.id).r, keep.id);
  assert.equal(db.prepare('SELECT organisation_id AS o FROM contacts WHERE id = ?').get(member.id).o, keep.id);
  const d = (await secAC.get(`/api/contacts/${dup.id}`)).body.data;
  assert.equal(d.is_active, 0);
  assert.equal(d.merged_into, keep.id);
  assert.equal(d.cancel_reason, 'Doublon fictif');
  const audit = db.prepare("SELECT details_json FROM audit_log WHERE action = 'contact.merge' AND entity_id = ?").get(dup.id);
  assert.deepEqual(JSON.parse(audit.details_json), { into: keep.id, mails: 2, outgoing: 1, members: 1 });
  assert.ok(!audit.details_json.includes('@') && !audit.details_json.includes('Fournisseur'));
  // Refus.
  assert.equal((await secAC.post(`/api/contacts/${dup.id}/merge`, { into_id: keep.id, reason: 'Encore' })).body.code, 'CANCELLED');
  assert.equal((await secAC.post(`/api/contacts/${keep.id}/merge`, { into_id: keep.id, reason: 'Soi' })).body.code, 'MERGE_SAME');
  const person = await contact({ kind: 'personne', name: 'Personne fictive' });
  assert.equal((await secAC.post(`/api/contacts/${person.id}/merge`, { into_id: keep.id, reason: 'Nature' })).body.code, 'MERGE_KIND');
  assert.equal((await secAC.post(`/api/contacts/${person.id}/merge`, { into_id: keep.id })).status, 400, 'motif obligatoire');
  assert.equal((await agentA.post(`/api/contacts/${person.id}/merge`, { into_id: keep.id, reason: 'x' })).status, 403);
  assert.equal((await admin.post(`/api/contacts/${person.id}/merge`, { into_id: keep.id, reason: 'x' })).status, 403);
});

test('MCP : historique en lecture, fusion en deux appels seulement', async () => {
  const a = await contact({ kind: 'personne', name: 'Mcp', first_name: 'Un' });
  const b = await contact({ kind: 'personne', name: 'Mcp', first_name: 'Deux' });
  const h = parse(await secAC.mcp('tools/call', { name: 'get_contact_history', arguments: { id: a.id } }));
  assert.equal(h.data.contact.id, a.id);
  const direct = await secAC.mcp('tools/call', { name: 'merge_contacts', arguments: { id: b.id, into_id: a.id, reason: 'Doublon' } });
  assert.equal(direct.body.result.isError, true);
  const p = parse(await secAC.mcp('tools/call', { name: 'prepare_merge_contacts', arguments: { id: b.id, into_id: a.id, reason: 'Doublon' } }));
  assert.equal(p.data.into.id, a.id);
  const c = parse(await secAC.mcp('tools/call', { name: 'confirm_merge_contacts', arguments: { confirmation_token: p.data.confirmation_token } }));
  assert.equal(c.data.merged.merged_into, a.id);
});
