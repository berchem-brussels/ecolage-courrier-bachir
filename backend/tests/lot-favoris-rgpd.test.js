/**
 * Version 0.6.7, fin de l'étape 15 : traitement en lot (CE-154), favoris et filtres enregistrés (CE-155), écran RGPD (CG-014).
 * Chaque courrier d'un lot est contrôlé comme une action unitaire ; un refus n'arrête pas le lot et ne révèle pas le numéro d'un courrier
 * invisible. Les favoris suivent les droits du jour. Les filtres sont propres à chaque personne. L'écran RGPD est lisible par l'administrateur
 * et l'auditeur, modifiable par l'administrateur seul. Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');

const AC = 1; const CPAS = 2;
let srv; let admin; let secAC; let secCPAS; let agentA; let agentB; let aud; let svcA; let svcB; let tAC; let tCPAS; let sender; let reasonAC;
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
const mail = async (entity = AC, subject = 'Objet fictif du lot') => {
  const c = entity === AC ? secAC : secCPAS;
  const r = await c.post('/api/mails', { entity_id: entity, channel: 'courrier', sender_contact_id: sender, type_id: entity === AC ? tAC : tCPAS, subject, received_date: '2026-12-01' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const audits = (action) => getDb().prepare('SELECT details_json, entity_id FROM audit_log WHERE action = ? ORDER BY id').all(action);

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', name_nl: 'Dienst A', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', name_nl: 'Dienst B', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'auditeur');
  tAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Type AC', label_nl: 'Type AC' })).body.data.id;
  tCPAS = (await admin.post('/api/mail-types', { entity_id: CPAS, label_fr: 'Type CPAS', label_nl: 'Type OCMW' })).body.data.id;
  sender = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Expéditeur', first_name: 'Fictif', lang: 'fr' })).body.data.id;
  reasonAC = (await secAC.get('/api/close-reasons?limit=200')).body.data.find((r) => r.entity_id === AC && r.is_active).id;
});
after(async () => { await srv.stop(); });

test('lot : attribution par le registre ; un courrier d’une autre entité est refusé sans révéler son numéro', async () => {
  const [a, b, c] = [await mail(), await mail(), await mail()];
  const other = await mail(CPAS);
  const r = await secAC.post('/api/mails/batch', { action: 'attribute', ids: [a.id, b.id, c.id, other.id], service_id: svcA });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.data.done, 3);
  assert.equal(r.body.data.failed, 1);
  const refused = r.body.data.results.find((x) => x.id === other.id);
  assert.equal(refused.ok, false);
  assert.equal(refused.code, 'FORBIDDEN');
  assert.equal(refused.number, null, 'numéro d’un courrier invisible caché');
  assert.equal(r.body.data.results.find((x) => x.id === a.id).number, a.number);
  for (const m of [a, b, c]) assert.equal(getDb().prepare('SELECT service_id FROM mails WHERE id = ?').get(m.id).service_id, svcA);
  assert.equal(getDb().prepare('SELECT service_id FROM mails WHERE id = ?').get(other.id).service_id, null, 'courrier du CPAS inchangé');
  // Une attribution par courrier au journal, plus un bilan chiffré sans objet.
  assert.ok(audits('mail.attribute').length >= 3);
  const sum = JSON.parse(audits('mail.batch').pop().details_json);
  assert.deepEqual(sum, { action: 'attribute', count: 4, done: 3, failed: 1 });
  // Changer de service demande un motif, courrier par courrier.
  const noReason = await secAC.post('/api/mails/batch', { action: 'attribute', ids: [a.id, b.id], service_id: svcB });
  assert.deepEqual(noReason.body.data.results.map((x) => x.code), ['REASON_REQUIRED', 'REASON_REQUIRED']);
  const withReason = await secAC.post('/api/mails/batch', { action: 'attribute', ids: [a.id], service_id: svcB, reason: 'Réorientation fictive' });
  assert.equal(withReason.body.data.done, 1);
  // Un agent n'attribue pas : refus, mais il lit le courrier de son service et en voit le numéro.
  const byAgent = await agentA.post('/api/mails/batch', { action: 'attribute', ids: [b.id], service_id: svcA });
  assert.equal(byAgent.body.data.results[0].code, 'FORBIDDEN');
  assert.equal(byAgent.body.data.results[0].number, b.number);
});

test('lot : paramètres contrôlés (action, nombre, service ou motif de clôture)', async () => {
  const m = await mail();
  assert.equal((await secAC.post('/api/mails/batch', { action: 'attribute', ids: [m.id] })).body.code, 'BATCH_PARAMS');
  assert.equal((await secAC.post('/api/mails/batch', { action: 'close', ids: [m.id] })).body.code, 'BATCH_PARAMS');
  assert.equal((await secAC.post('/api/mails/batch', { action: 'cancel', ids: [m.id] })).status, 400);
  assert.equal((await secAC.post('/api/mails/batch', { action: 'take', ids: [] })).status, 400);
  assert.equal((await secAC.post('/api/mails/batch', { action: 'take', ids: Array.from({ length: 101 }, (_, i) => i + 1) })).status, 400);
  const unknown = await secAC.post('/api/mails/batch', { action: 'take', ids: [999999] });
  assert.equal(unknown.body.data.results[0].code, 'NOT_FOUND');
  assert.equal(unknown.body.data.results[0].number, null);
});

test('lot : prise en charge puis clôture par l’agent ; le registre ne clôt pas', async () => {
  const [a, b] = [await mail(), await mail()];
  await secAC.post('/api/mails/batch', { action: 'attribute', ids: [a.id, b.id], service_id: svcA });
  assert.equal((await agentB.post('/api/mails/batch', { action: 'take', ids: [a.id] })).body.data.results[0].code, 'FORBIDDEN');
  const take = await agentA.post('/api/mails/batch', { action: 'take', ids: [a.id, b.id] });
  assert.equal(take.body.data.done, 2, JSON.stringify(take.body));
  const bySec = await secAC.post('/api/mails/batch', { action: 'close', ids: [a.id], close_reason_id: reasonAC });
  assert.equal(bySec.body.data.results[0].code, 'FORBIDDEN');
  const close = await agentA.post('/api/mails/batch', { action: 'close', ids: [a.id, b.id], close_reason_id: reasonAC, note: 'Clôture fictive en lot' });
  assert.equal(close.body.data.done, 2, JSON.stringify(close.body));
  assert.equal((await agentA.get(`/api/mails/${a.id}`)).body.data.status, 'clos');
  // Deuxième passage : transition refusée, rien n'est écrit deux fois.
  assert.equal((await agentA.post('/api/mails/batch', { action: 'close', ids: [a.id], close_reason_id: reasonAC })).body.data.results[0].code, 'TRANSITION');
});

test('export d’une sélection : les droits de la liste restent ; identifiants contrôlés', async () => {
  const [a, b] = [await mail(AC, 'Sélection fictive 1'), await mail(AC, 'Sélection fictive 2')];
  const other = await mail(CPAS, 'Hors entité fictive');
  const r = await secAC.get(`/api/mails/export?entity_id=${AC}&year=2026&ids=${a.id},${b.id},${other.id}`);
  assert.equal(r.status, 200);
  const lines = r.raw.trim().split('\n');
  assert.equal(lines.length, 3, 'en-tête et deux lignes');
  assert.ok(r.raw.includes(a.number) && r.raw.includes(b.number));
  assert.ok(!r.raw.includes(other.number), 'courrier du CPAS absent');
  assert.equal((await secAC.get(`/api/mails/export?entity_id=${AC}&ids=1;DROP`)).status, 400);
  assert.equal((await secAC.get(`/api/mails/export?entity_id=${AC}&ids=0`)).status, 400);
});

test('favoris : étoile sur un courrier lisible, bannette « favoris » avec les droits du jour', async () => {
  const m = await mail(AC, 'Favori fictif');
  await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcA });
  const star = await agentA.put(`/api/mails/${m.id}/favorite`, { favorite: true });
  assert.equal(star.status, 200, JSON.stringify(star.body));
  assert.equal((await agentA.put(`/api/mails/${m.id}/favorite`, { favorite: true })).status, 200, 'idempotent');
  let box = await agentA.get('/api/mails?box=favoris');
  assert.deepEqual(box.body.data.map((x) => x.id), [m.id]);
  assert.equal(box.body.data[0].favorite, true);
  assert.equal((await agentA.get('/api/mails/counts')).body.data.favoris, 1);
  assert.equal((await agentA.get(`/api/mails/${m.id}`)).body.data.favorite, true);
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.favorite, false, 'l’étoile est propre à la personne');
  assert.equal((await agentB.put(`/api/mails/${m.id}/favorite`, { favorite: true })).status, 403, 'courrier d’un autre service');
  assert.equal((await secCPAS.put(`/api/mails/${m.id}/favorite`, { favorite: true })).status, 403, 'autre entité');
  assert.equal((await agentA.put('/api/mails/999999/favorite', { favorite: true })).status, 404);
  // Réattribué hors de sa portée : le courrier quitte ses favoris, l'étoile reste en base.
  await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcB, reason: 'Réattribution fictive' });
  box = await agentA.get('/api/mails?box=favoris');
  assert.equal(box.body.data.length, 0);
  assert.equal((await agentA.get('/api/mails/counts')).body.data.favoris, 0);
  assert.ok(getDb().prepare('SELECT 1 AS x FROM mail_favorites WHERE user_id = ? AND mail_id = ?').get(agentA.userId, m.id));
  // Le registre voit ses favoris de toute l'entité ; retirer l'étoile.
  await secAC.put(`/api/mails/${m.id}/favorite`, { favorite: true });
  assert.equal((await secAC.get('/api/mails?box=favoris')).body.data.length, 1);
  await secAC.put(`/api/mails/${m.id}/favorite`, { favorite: false });
  assert.equal((await secAC.get('/api/mails?box=favoris')).body.data.length, 0);
  assert.ok(audits('mail.favorite').length >= 2 && audits('mail.unfavorite').length === 1);
});

test('filtres enregistrés : propres à chaque personne, nom unique par écran, page retirée', async () => {
  const r = await secAC.post('/api/saved-filters', { screen: 'registre', name: 'Clos de décembre', query: '?statut=clos&du=2026-12-01&page=3&courrier=5' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.data.query, 'statut=clos&du=2026-12-01');
  assert.equal((await secAC.post('/api/saved-filters', { screen: 'registre', name: 'CLOS de décembre', query: '' })).body.code, 'FILTER_NAME_TAKEN', 'majuscules sans accent : même nom');
  assert.equal((await secAC.post('/api/saved-filters', { screen: 'registre', name: 'Clos de décembre', query: '' })).body.code, 'FILTER_NAME_TAKEN');
  assert.equal((await secAC.post('/api/saved-filters', { screen: 'bannettes', name: 'Clos de décembre', query: 'onglet=clos' })).status, 201, 'même nom sur un autre écran');
  assert.equal((await secAC.post('/api/saved-filters', { screen: 'tout', name: 'X', query: '' })).status, 400);
  assert.equal((await secAC.get('/api/saved-filters?screen=registre')).body.data.length, 1);
  assert.equal((await secAC.get('/api/saved-filters')).body.data.length, 2);
  assert.equal((await agentA.get('/api/saved-filters')).body.data.length, 0, 'filtres d’une autre personne invisibles');
  assert.equal((await agentA.del(`/api/saved-filters/${r.body.data.id}`)).status, 404);
  assert.equal((await secAC.del(`/api/saved-filters/${r.body.data.id}`)).status, 200);
  assert.equal((await secAC.del(`/api/saved-filters/${r.body.data.id}`)).status, 404);
  for (let i = 0; i < 29; i += 1) await agentA.post('/api/saved-filters', { screen: 'sortant', name: `Filtre ${i}`, query: `q=${i}` });
  assert.equal((await agentA.post('/api/saved-filters', { screen: 'sortant', name: 'Filtre 29', query: '' })).status, 201);
  assert.equal((await agentA.post('/api/saved-filters', { screen: 'sortant', name: 'Filtre 30', query: '' })).body.code, 'FILTERS_MAX');
});

test('écran RGPD : lecture par l’administrateur et l’auditeur, écriture par l’administrateur seul', async () => {
  const g = await admin.get('/api/gdpr');
  assert.equal(g.status, 200, JSON.stringify(g.body));
  assert.equal(g.body.data.can_edit, true);
  assert.deepEqual(g.body.data.recipients.map((r) => r.key), ['smtp', 'graph', 'entra', 'mcp']);
  assert.equal(g.body.data.recipients.find((r) => r.key === 'smtp').active, false, 'messagerie non réglée');
  assert.ok(g.body.data.retention.some((t) => t.id === tAC && t.retention_years === null));
  assert.equal(g.body.data.aipd_status, 'a_faire');
  const byAud = await aud.get('/api/gdpr');
  assert.equal(byAud.status, 200);
  assert.equal(byAud.body.data.can_edit, false);
  for (const c of [secAC, agentA]) assert.equal((await c.get('/api/gdpr')).status, 403);
  for (const c of [aud, secAC]) {
    assert.equal((await c.put('/api/gdpr', { dpo_contact: 'x' })).status, 403);
    assert.equal((await c.put(`/api/gdpr/retention/${tAC}`, { retention_years: 5 })).status, 403);
  }
  const up = await admin.put('/api/gdpr', { register_fr: 'Registre fictif FR', register_nl: 'Fictief register NL', dpo_contact: 'dpo@exemple.test', aipd_status: 'en_cours', aipd_ref: 'AIPD fictive 1' });
  assert.equal(up.status, 200, JSON.stringify(up.body));
  assert.equal(up.body.data.register_nl, 'Fictief register NL');
  assert.equal((await aud.get('/api/gdpr')).body.data.dpo_contact, 'dpo@exemple.test');
  assert.equal((await admin.put('/api/gdpr', { aipd_status: 'faite' })).status, 400);
  const det = JSON.parse(audits('gdpr.update').pop().details_json);
  assert.deepEqual(det.fields.sort(), ['aipd_ref', 'aipd_status', 'dpo_contact', 'register_fr', 'register_nl']);
  assert.ok(!JSON.stringify(det).includes('Registre fictif'), 'textes absents du journal');
  const ret = await admin.put(`/api/gdpr/retention/${tAC}`, { retention_years: 10, retention_ref: 'Tableau de tri fictif, rubrique 1' });
  assert.equal(ret.status, 200, JSON.stringify(ret.body));
  assert.equal(ret.body.data.retention_years, 10);
  assert.equal((await admin.put(`/api/gdpr/retention/${tAC}`, { retention_years: 101 })).status, 400);
  assert.equal((await admin.put('/api/gdpr/retention/999999', { retention_years: 1 })).status, 404);
  assert.equal((await admin.put(`/api/gdpr/retention/${tAC}`, { retention_years: null })).body.data.retention_years, null);
});

test('MCP : lot en deux temps, étoile, écran RGPD fermé au registre', async () => {
  const m = await mail();
  const direct = await secAC.mcp('tools/call', { name: 'batch_mails', arguments: { action: 'attribute', ids: [m.id], service_id: svcA } });
  assert.ok(direct.body.error || direct.body.result.isError, 'pas d’appel direct pour un outil à confirmer');
  const p = parse(await secAC.mcp('tools/call', { name: 'prepare_batch_mails', arguments: { action: 'attribute', ids: [m.id], service_id: svcA } }));
  assert.equal(p.data.count, 1);
  const c = parse(await secAC.mcp('tools/call', { name: 'confirm_batch_mails', arguments: { confirmation_token: p.data.confirmation_token } }));
  assert.equal(c.data.done, 1, JSON.stringify(c));
  const fav = parse(await secAC.mcp('tools/call', { name: 'set_mail_favorite', arguments: { id: m.id, favorite: true } }));
  assert.equal(fav.data.favorite, true);
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'get_gdpr', arguments: {} })).code, 'FORBIDDEN');
  assert.ok(parse(await admin.mcp('tools/call', { name: 'get_gdpr', arguments: {} })).data.recipients);
});
