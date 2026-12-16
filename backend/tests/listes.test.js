/**
 * Listes, recherche et exports du courrier entrant, version A (CDC CE-121, CE-122, CE-127, CR-008, CR-023).
 * Filtres et tri de toute liste ; recherche de texte jusque dans les commentaires lisibles ; recherche globale limitée aux courriers lisibles ;
 * exports CSV et Excel avec les mêmes droits et les mêmes filtres que la liste, journalisés. Données fictives fabriquées ici.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readWorkbook } = require('./xlsx-lecteur');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');

const AC = 1;
const CPAS = 2;
let srv;
let admin; let secAC; let agentA; let agentB; let multi; let aud;
let svcA; let svcB; let typeX; let typeY; let c1; let c2; let m = {};
const parse = (r) => JSON.parse(r.body.result.content[0].text).data;
const numbers = (r) => (r.body.data.rows || r.body.data).map((x) => x.number);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
const reg = async (o) => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: c1, type_id: typeX, subject: 'Objet', ...o });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  // Registre de l'AC et agent au CPAS : deux entités, deux manières de lire.
  multi = await create([{ entity_id: AC, role: 'secretariat' }, { entity_id: CPAS, role: 'agent', service_ids: [] }], 'multi');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  typeX = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Facture', label_nl: 'Factuur' })).body.data.id;
  typeY = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Plainte' })).body.data.id;
  c1 = (await secAC.post('/api/contacts', { kind: 'organisation', name: 'Zèbre SA' })).body.data.id;
  c2 = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Abel', first_name: 'Anne' })).body.data.id;
  m.a = await reg({ subject: 'Facture electricité', received_date: '2026-03-10', urgency: 'normale' });
  m.b = await reg({ subject: 'Plainte voirie', received_date: '2026-05-20', type_id: typeY, urgency: 'urgente', sender_contact_id: c2 });
  m.c = await reg({ subject: '=SUM(A1) piège', received_date: '2026-07-01', sender_contact_id: c2 });
  m.d = await reg({ subject: '100% officiel_', received_date: '2026-09-15' });
  assert.equal((await secAC.put(`/api/mails/${m.a.id}/attribution`, { service_id: svcA, copy_service_ids: [svcB] })).status, 200);
  assert.equal((await secAC.put(`/api/mails/${m.b.id}/attribution`, { service_id: svcB })).status, 200);
  assert.equal((await agentA.post(`/api/mails/${m.a.id}/comments`, { scope: 'service', body: 'secretservice interne A' })).status, 201);
  assert.equal((await agentA.post(`/api/mails/${m.a.id}/comments`, { scope: 'entity', body: 'visibleentite pour tous' })).status, 201);
});
after(() => srv.stop());

// ---------------------------------------------------------------- filtres (CE-121)

test('filtres : période, type, urgence, expéditeur, service, combinés', async () => {
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&date_from=2026-05-01&date_to=2026-07-31')).sort(), [m.b.number, m.c.number].sort());
  assert.deepEqual(numbers(await secAC.get(`/api/mails?entity_id=1&type_id=${typeY}`)), [m.b.number]);
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&urgency=urgente')), [m.b.number]);
  assert.deepEqual(numbers(await secAC.get(`/api/mails?entity_id=1&sender_contact_id=${c2}`)).sort(), [m.b.number, m.c.number].sort());
  assert.deepEqual(numbers(await secAC.get(`/api/mails?entity_id=1&service_id=${svcA}`)), [m.a.number]);
  assert.deepEqual(numbers(await secAC.get(`/api/mails?entity_id=1&sender_contact_id=${c2}&urgency=urgente&date_from=2026-05-01`)), [m.b.number]);
  assert.equal(numbers(await secAC.get('/api/mails?entity_id=1&confidentiality=restreint')).length, 0);
});

test('filtres : valeurs hors liste refusées (400), aucune injection par le tri', async () => {
  assert.equal((await secAC.get('/api/mails?sort=subject;DROP TABLE mails')).status, 400);
  assert.equal((await secAC.get('/api/mails?sort=password_hash')).status, 400);
  assert.equal((await secAC.get('/api/mails?order=sideways')).status, 400);
  assert.equal((await secAC.get('/api/mails?date_from=hier')).status, 400);
  assert.ok(getDb().prepare('SELECT COUNT(*) AS n FROM mails').get().n >= 4);
});

// ---------------------------------------------------------------- tri (CE-121)

test('tri : par défaut le plus récent d’abord ; par objet, expéditeur, date de réception, dans les deux sens', async () => {
  const def = numbers(await secAC.get('/api/mails?entity_id=1'));
  assert.deepEqual(def, [m.d.number, m.c.number, m.b.number, m.a.number]);
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&sort=number&order=asc')), [m.a.number, m.b.number, m.c.number, m.d.number]);
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&sort=received_date&order=asc')), [m.a.number, m.b.number, m.c.number, m.d.number]);
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&sort=subject&order=asc'))[0], m.d.number);
  const bySender = numbers(await secAC.get('/api/mails?entity_id=1&sort=sender&order=asc'));
  assert.deepEqual(bySender.slice(0, 2).sort(), [m.b.number, m.c.number].sort(), 'Abel avant Zèbre');
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&sort=status&order=asc&limit=1')).length, 1);
});

// ---------------------------------------------------------------- recherche de texte (CE-122)

test('recherche : numéro, objet, expéditeur ; les jokers % et _ saisis sont littéraux', async () => {
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&q=voirie')), [m.b.number]);
  assert.deepEqual(numbers(await secAC.get(`/api/mails?entity_id=1&q=${m.a.number}`)), [m.a.number]);
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&q=Abel')).sort(), [m.b.number, m.c.number].sort());
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&q=%25')), [m.d.number], 'le % de « 100% officiel » seul est trouvé');
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&q=_')), [m.d.number]);
});

test('recherche dans les commentaires : le registre les lit tous, un service en copie ne lit que ceux de l’entité', async () => {
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&q=secretservice')), [m.a.number]);
  assert.deepEqual(numbers(await secAC.get('/api/mails?entity_id=1&q=visibleentite')), [m.a.number]);
  // Le service B est en copie : il lit le courrier A, les commentaires « entité », pas ceux du service A.
  assert.deepEqual(numbers(await agentB.get('/api/mails?box=en_copie&entity_id=1&q=visibleentite')), [m.a.number]);
  assert.equal(numbers(await agentB.get('/api/mails?box=en_copie&entity_id=1&q=secretservice')).length, 0);
  assert.deepEqual(numbers(await agentA.get('/api/mails?box=mon_service&entity_id=1&q=secretservice')), [m.a.number]);
});

// ---------------------------------------------------------------- recherche globale (CE-122, CR-008)

test('recherche globale : chacun ne trouve que ce qu’il lit ; auditeur et administrateur rien', async () => {
  const q = (c, text) => c.get(`/api/search?q=${encodeURIComponent(text)}`).then((r) => { assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.data.map((x) => x.number); });
  assert.deepEqual(await q(secAC, 'voirie'), [m.b.number]);
  assert.deepEqual(await q(agentA, 'Facture'), [m.a.number]);
  assert.deepEqual(await q(agentA, 'voirie'), [], 'le courrier du service B reste invisible du service A');
  assert.deepEqual(await q(agentB, 'Facture'), [m.a.number], 'en copie : lisible');
  assert.deepEqual(await q(agentB, 'visibleentite'), [m.a.number], 'commentaire de portée « entité » : lu par le service en copie');
  assert.deepEqual(await q(agentB, 'secretservice'), [], 'commentaire du service A : jamais lu par le service en copie, même en recherche globale');
  assert.deepEqual(await q(agentA, 'secretservice'), [m.a.number]);
  assert.deepEqual(await q(aud, 'Facture'), []);
  assert.deepEqual(await q(admin, 'Facture'), []);
  assert.deepEqual(await q(multi, 'Facture'), [m.a.number], 'registre de l’AC ; rien au CPAS');
});

test('recherche globale : courrier restreint et pli confidentiel seulement aux personnes désignées et au registre', async () => {
  const r = await reg({ subject: 'Dossier restreint fictif', confidentiality: 'restreint', designee_ids: [agentA.userId] });
  const p = await reg({ subject: 'Zorglubsecret', confidentiality: 'confidentiel', designee_ids: [agentA.userId] });
  assert.equal((await secAC.put(`/api/mails/${r.id}/attribution`, { service_id: svcA })).status, 200);
  const nums = async (c, t) => (await c.get(`/api/search?q=${encodeURIComponent(t)}`)).body.data.map((x) => x.number);
  assert.deepEqual(await nums(secAC, 'restreint'), [r.number]);
  assert.deepEqual(await nums(agentA, 'restreint'), [r.number], 'désigné');
  assert.deepEqual(await nums(agentB, 'restreint'), [], 'non désigné, même service en copie ou non');
  assert.deepEqual(await nums(secAC, 'Pli confidentiel'), [p.number], 'objet fixe, jamais l’objet écrit');
  assert.deepEqual(await nums(secAC, 'Zorglubsecret'), [], 'l’objet écrit d’un pli n’est ni stocké ni cherchable');
  assert.deepEqual(await nums(agentA, 'Pli confidentiel'), [p.number]);
  assert.deepEqual(await nums(agentB, 'Pli confidentiel'), []);
  const hit = (await agentA.get('/api/search?q=Pli%20confidentiel')).body.data[0];
  assert.equal(hit.subject, 'Pli confidentiel remis fermé');
  assert.equal(hit.confidentiality, 'confidentiel');
});

test('recherche globale : paramètre obligatoire, plafond respecté, courrier annulé marqué', async () => {
  assert.equal((await secAC.get('/api/search')).status, 400);
  assert.equal((await secAC.get('/api/search?q=AC-2026&limit=1')).body.data.length, 1);
  const x = await reg({ subject: 'À annuler fictif' });
  assert.equal((await secAC.del(`/api/mails/${x.id}`, { reason: 'Essai' })).status, 200);
  const hit = (await secAC.get('/api/search?q=%C3%80%20annuler')).body.data[0];
  assert.equal(hit.status, 'annule');
});

// ---------------------------------------------------------------- exports (CE-127, CR-023)

test('export CSV : BOM, séparateur « ; », en-têtes français, filtres et tri de la liste, formules neutralisées', async () => {
  const r = await secAC.get('/api/mails/export?format=csv&entity_id=1&sort=number&order=asc&date_to=2026-07-31');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/csv/);
  assert.match(r.headers.get('content-disposition'), /attachment; filename="registre-\d{4}-\d{2}-\d{2}\.csv"/);
  const text = r.raw || r.body;
  const csv = typeof text === 'string' ? text : String(text);
  assert.ok(csv.startsWith('\uFEFF'), 'BOM UTF-8');
  const lines = csv.replace(/^\uFEFF/, '').trim().split('\r\n');
  assert.equal(lines[0], '"Numéro";"Reçu le";"Enregistré le";"Expéditeur";"Objet";"Type";"Arrivé par";"Urgence";"Statut";"Échéance";"En retard";"Service traitant";"Agent nommé";"Confidentialité"');
  assert.equal(lines.length, 4, 'trois courriers de la période et l’en-tête');
  assert.ok(lines[1].startsWith(`"${m.a.number}"`));
  assert.ok(lines.some((l) => l.includes("\"'=SUM(A1) piège\"")), 'une cellule qui commence par = est préfixée');
  assert.ok(!lines.some((l) => l.includes(';"=SUM')), 'aucune formule brute');
});

test('export CSV en néerlandais ; Excel lisible avec ses en-têtes, son filtre et ses lignes', async () => {
  const nl = String((await secAC.get('/api/mails/export?format=csv&lang=nl&entity_id=1')).raw || '');
  assert.ok(nl.includes('"Nummer";"Ontvangen op"'));
  const x = await secAC.get('/api/mails/export?format=xlsx&entity_id=1');
  assert.equal(x.status, 200);
  assert.match(x.headers.get('content-type'), /spreadsheetml/);
  const wb = readWorkbook(x.buffer);
  assert.equal(wb.rows[0][0], 'Numéro');
  assert.ok(wb.rows.length >= 5);
  assert.equal(wb.autoFilter && wb.autoFilter.startsWith('A1:'), true);
  const subjects = wb.rows.map((r) => r[4]).filter(Boolean).map(String);
  assert.ok(subjects.includes('=SUM(A1) piège'), 'texte conservé tel quel dans la cellule, jamais évalué');
  assert.equal(wb.formulas, 0);
});

test('export : mêmes droits que la liste, un pli confidentiel sort sans objet, un agent n’exporte que sa bannette', async () => {
  const csv = String((await secAC.get('/api/mails/export?format=csv&entity_id=1&confidentiality=confidentiel')).raw || '');
  assert.ok(csv.includes('Pli confidentiel remis fermé'));
  assert.ok(!csv.includes('Zorglub'));
  const own = String((await agentA.get('/api/mails/export?format=csv&box=mon_service&entity_id=1')).raw || '');
  assert.ok(own.includes(m.a.number) && !own.includes(m.b.number));
  const reg0 = String((await agentA.get('/api/mails/export?format=csv&entity_id=1')).raw || '');
  assert.equal(reg0.replace(/^\uFEFF/, '').trim().split('\r\n').length, 1, 'sans registre, un agent n’exporte aucune ligne hors bannette');
  assert.equal((await aud.get('/api/mails/export?format=csv&entity_id=1')).status, 403);
  assert.equal((await secAC.get('/api/mails/export?format=csv&entity_id=2')).status, 403);
  assert.equal((await secAC.get('/api/mails/export?format=pdf')).status, 400);
});

test('export : journalisé sans contenu (nombre de lignes et noms des filtres)', async () => {
  await secAC.get('/api/mails/export?format=csv&entity_id=1&q=voirie');
  const rows = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'mail.export'").all().map((x) => x.details_json);
  assert.ok(rows.length >= 1);
  const last = rows[rows.length - 1];
  assert.match(last, /"count":1/);
  assert.match(last, /"filters":\["q","entity_id"\]|"filters":\["entity_id","q"\]/);
  assert.ok(!last.includes('voirie'), 'le texte cherché ne s’écrit pas au journal');
});

// ---------------------------------------------------------------- assistants (CA-005)

test('MCP : search_mails et export_mails suivent les mêmes droits, un pli confidentiel reste sans objet', async () => {
  const s = parse(await agentA.mcp('tools/call', { name: 'search_mails', arguments: { q: 'Pli confidentiel' } }));
  assert.ok(s.length >= 1 && s.every((h) => h.subject === 'Pli confidentiel remis fermé'));
  assert.deepEqual(parse(await agentB.mcp('tools/call', { name: 'search_mails', arguments: { q: 'voirie' } })).map((h) => h.number), [m.b.number]);
  assert.deepEqual(parse(await agentA.mcp('tools/call', { name: 'search_mails', arguments: { q: 'voirie' } })), []);
  const e = parse(await secAC.mcp('tools/call', { name: 'export_mails', arguments: { entity_id: 1, q: 'voirie' } }));
  assert.equal(e.rows, 1);
  assert.ok(e.content.includes(m.b.number) && e.filename.endsWith('.csv'));
});
