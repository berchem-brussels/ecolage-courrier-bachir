/**
 * Nombre de requêtes SQL par route (0.11.3, E128). Sur PostgreSQL, chaque requête SQL fait un aller-retour par le pont : une route qui relit
 * dix fois les mêmes lignes devient lente sans être fausse. Constaté sur NIXUS le 17/12/2026 : la fiche d'un courrier lançait 69 requêtes,
 * dont 48 pour relire douze fois la session, les rôles, les suppléances et les réglages (un contrôle de session par routeur traversé).
 * Depuis la 0.11.3, la session, les rôles et les suppléances sont lus une fois par requête (auth.js), les réglages aussi (instance.js).
 * Ces tests comptent les requêtes réellement exécutées par l'application, sur sql.js comme sur PostgreSQL, et fixent un plafond par route.
 * Données fictives fabriquées ici.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');

const AC = 1;
let srv;
let admin; let secAC; let agentA;
let svcA; let typeX; let c1; let mail;

/** Requêtes SQL exécutées pendant `fn` (texte de chaque requête), comptées sur l'objet de base que l'application emploie. */
async function sqlDuring(fn) {
  const db = getDb();
  const prepare = db.prepare;
  const seen = [];
  db.prepare = function counted(sql) {
    const st = prepare.call(this, sql);
    const wrap = (name) => (...args) => { seen.push(String(sql).replace(/\s+/g, ' ').trim()); return st[name](...args); };
    return { ...st, run: wrap('run'), get: wrap('get'), all: wrap('all') };
  };
  try { await fn(); } finally { db.prepare = prepare; }
  return seen;
}
const count = (seen, re) => seen.filter((s) => re.test(s)).length;
const SESSION = /FROM sessions s JOIN users u ON u\.id = s\.user_id/;
const ROLES = /^SELECT entity_id, role FROM user_roles WHERE user_id = \?$/;
const SUBSTITUTIONS = /JOIN entities e ON e\.id = s\.entity_id WHERE s\.substitute_id = \? AND s\.cancelled_at IS NULL/;
const SETTINGS = /^SELECT key, value FROM app_settings$/;

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  return c;
}

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  typeX = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Facture fictive' })).body.data.id;
  c1 = (await secAC.post('/api/contacts', { kind: 'organisation', name: 'Expéditeur fictif SA' })).body.data.id;
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: c1, type_id: typeX, subject: 'Courrier fictif' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  mail = r.body.data;
  assert.equal((await secAC.put(`/api/mails/${mail.id}/attribution`, { service_id: svcA })).status, 200);
});
after(() => srv.stop());

test('une requête ne relit qu’une fois la session, les rôles, les suppléances et les réglages de la personne (E128)', async () => {
  for (const [who, c, url] of [['secrétariat', secAC, `/api/mails/${mail.id}`], ['agent', agentA, `/api/mails/${mail.id}`],
    ['agent', agentA, '/api/mails?box=mon_service'], ['secrétariat', secAC, '/api/mails/counts'], ['secrétariat', secAC, '/api/pieces?status=a_enregistrer']]) {
    let status = 0;
    const seen = await sqlDuring(async () => { status = (await c.get(url)).status; });
    assert.equal(status, 200, `${who} ${url}`);
    assert.equal(count(seen, SESSION), 1, `${who} ${url} : session relue ${count(seen, SESSION)} fois`);
    assert.equal(count(seen, ROLES), 1, `${who} ${url} : rôles relus ${count(seen, ROLES)} fois`);
    assert.equal(count(seen, SUBSTITUTIONS), 1, `${who} ${url} : suppléances relues ${count(seen, SUBSTITUTIONS)} fois`);
    assert.ok(count(seen, SETTINGS) <= 1, `${who} ${url} : réglages relus ${count(seen, SETTINGS)} fois`);
  }
});

test('un réglage écrit dans une requête est relu à jour dans la même requête, puis dans la suivante (E128)', async () => {
  // Les réglages lus avant l'écriture sont gardés pour la requête ; dès l'écriture, la requête relit la table (instance.js).
  const before = (await admin.get('/api/settings')).body.data.pieces_max_mb;
  const wanted = before === 12 ? 13 : 12;
  const put = await admin.put('/api/settings', { pieces_max_mb: wanted });
  assert.equal(put.status, 200, JSON.stringify(put.body));
  assert.equal(put.body.data.pieces_max_mb, wanted, 'la réponse de l’écriture montre la valeur écrite');
  assert.equal((await admin.get('/api/settings')).body.data.pieces_max_mb, wanted);
  assert.equal((await admin.put('/api/settings', { pieces_max_mb: before })).body.data.pieces_max_mb, before);
});

test('une écriture refusée sans jeton anti-CSRF reste refusée, même après un premier contrôle réussi dans un autre routeur (E128)', async () => {
  // Le contrôle gardé sur la requête ne vaut que pour la requête qui l'a passé : une autre requête refait tout.
  const r = await secAC.put(`/api/mails/${mail.id}`, { subject: 'Sans jeton' }, { csrf: false });
  assert.equal(r.status, 403);
  assert.equal(r.body.code, 'CSRF');
  const ok = await secAC.put(`/api/mails/${mail.id}`, { subject: 'Courrier fictif' });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
});

test('plafond de requêtes SQL des routes principales (E128)', async () => {
  // Plafonds : mesure du 17/12/2026 après la correction (fiche 24 et 26, bannette 8, compteurs 12, registre 7, pièces 6), plus une marge
  // d'un quart environ ; avant la correction, la même fiche en demandait 69 sur NIXUS.
  const PLAFONDS = [
    ['fiche d’un courrier (secrétariat)', secAC, `/api/mails/${mail.id}`, 30],
    ['fiche d’un courrier (agent)', agentA, `/api/mails/${mail.id}`, 33],
    ['bannette « Mon service » (agent)', agentA, '/api/mails?box=mon_service', 10],
    ['compteurs des bannettes (secrétariat)', secAC, '/api/mails/counts', 15],
    ['registre, 50 lignes (secrétariat)', secAC, '/api/mails?limit=50', 9],
    ['pièces à enregistrer (secrétariat)', secAC, '/api/pieces?status=a_enregistrer', 8],
  ];
  const lines = [];
  for (const [name, c, url, max] of PLAFONDS) {
    let status = 0;
    const seen = await sqlDuring(async () => { status = (await c.get(url)).status; });
    assert.equal(status, 200, name);
    lines.push(`${name} : ${seen.length} requêtes (plafond ${max}) ; réglages lus ${count(seen, SETTINGS)} fois`);
    assert.ok(seen.length <= max, `${name} : ${seen.length} requêtes SQL, plafond ${max}\n${seen.join('\n')}`);
  }
  if (process.env.REQUETES_DETAIL === '1') console.log(lines.join('\n'));
});

test('une bannette qui ne concerne pas la personne répond vide sans lire le courrier (action 91)', async () => {
  // Constaté sur NIXUS le 17/12/2026 : « Mon service », « Moi », « En copie » et « Clos » répondaient en 100 ms au secrétariat, qui n'y a
  // aucune entité ; la liste et le compte partaient quand même vers PostgreSQL avec la condition « 0 = 1 », planifiée comme une vraie liste.
  const COURRIER = /\bFROM mails m\b/;
  for (const box of ['mon_service', 'moi', 'en_copie', 'clos']) {
    let r = null;
    const seen = await sqlDuring(async () => { r = await secAC.get(`/api/mails?box=${box}`); });
    assert.equal(r.status, 200, box);
    assert.deepEqual(r.body.data, [], box);
    assert.equal(r.body.pagination.total, 0, box);
    assert.equal(count(seen, COURRIER), 0, `${box} : ${count(seen, COURRIER)} requête(s) sur le courrier\n${seen.join('\n')}`);
  }
  // Contre-épreuve : la bannette qui concerne la personne lit toujours le courrier, et l'agent voit toujours le sien.
  let mine = null;
  const seen = await sqlDuring(async () => { mine = await agentA.get('/api/mails?box=mon_service'); });
  assert.equal(mine.status, 200);
  assert.ok(count(seen, COURRIER) >= 1, 'la bannette de l’agent lit le courrier');
  assert.deepEqual(mine.body.data.map((m) => m.id), [mail.id]);
});

test('le registre a un index dans l’ordre de son tri par défaut : année, numéro, clé (action 91)', () => {
  // Mesuré à l'atelier sur 51 520 courriers fictifs (PostgreSQL 16) : « À attribuer » passait de 125 ms à 1 ms d'exécution, le registre
  // de 200 lignes de 406 ms à 3 ms ; sans index, chaque liste triait toutes les lignes retenues avant d'en garder 50.
  const db = getDb();
  const ix = process.env.DB_ENGINE === 'postgres'
    ? db.prepare("SELECT indexdef AS d FROM pg_indexes WHERE schemaname = current_schema() AND indexname = 'idx_mails_number_order'").get()
    : db.prepare("SELECT sql AS d FROM sqlite_master WHERE type = 'index' AND name = 'idx_mails_number_order'").get();
  assert.ok(ix, 'index idx_mails_number_order absent');
  assert.match(ix.d, /\(year, seq, id\)/);
});

test('le registre choisit sa page sur les seuls identifiants, puis lit ses lignes, dans le même ordre (E64, 0.11.6)', async () => {
  // Mesuré à l'atelier sur 100 000 courriers fictifs (PostgreSQL 16) : la page qui commence à la 50 000e ligne du registre prenait 1,5 s,
  // parce que chaque ligne sautée calculait ses colonnes (nombre de pièces, transferts) ; en deux temps, 0,1 s.
  for (let i = 0; i < 6; i++) {
    assert.equal((await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: c1, type_id: typeX, subject: `Page fictive ${i}` })).status, 201);
  }
  let page = null;
  const seen = await sqlDuring(async () => { page = await secAC.get('/api/mails?limit=3&offset=2&sort=subject&order=asc'); });
  assert.equal(page.status, 200);
  const choix = seen.filter((s) => /^SELECT m\.id FROM mails m .* LIMIT \? OFFSET \?$/.test(s));
  assert.equal(choix.length, 1, `page choisie sur les identifiants :\n${seen.join('\n')}`);
  const lignes = seen.filter((s) => /^SELECT m\.id, m\.number, .* WHERE m\.id IN \(\?, \?, \?\)$/.test(s));
  assert.equal(lignes.length, 1, `lignes lues par leurs identifiants :\n${seen.join('\n')}`);
  assert.equal(count(seen, /OFFSET/), 1, 'une seule requête saute des lignes');
  // Même ordre que la liste entière.
  const all = (await secAC.get('/api/mails?limit=200&sort=subject&order=asc')).body.data.map((m) => m.id);
  assert.deepEqual(page.body.data.map((m) => m.id), all.slice(2, 5));
  assert.equal(page.body.pagination.total, all.length);
  assert.ok(page.body.data.every((m) => m.number && m.sender_name && 'files_count' in m), 'lignes complètes');
});

test('la recherche par texte lit l’expéditeur dans les contacts par une sous-requête (E64, 0.11.6)', async () => {
  // Mesuré à l'atelier sur 100 000 courriers fictifs : un numéro exact prenait 11,6 s, PostgreSQL relisant les 5 000 contacts pour chaque
  // courrier parce que la recherche portait sur les colonnes du contact joint ; avec la sous-requête, 0,3 s.
  let r = null;
  const seen = await sqlDuring(async () => { r = await secAC.get('/api/mails?q=fictif%20SA'); });
  assert.equal(r.status, 200);
  assert.ok(r.body.data.some((m) => m.id === mail.id), 'recherche sur le nom de l’expéditeur');
  const texte = seen.filter((s) => /m\.subject LIKE \?/.test(s));
  assert.ok(texte.length >= 2, seen.join('\n'));
  for (const s of texte) {
    assert.match(s, /m\.sender_contact_id IN \(SELECT ct\.id FROM contacts ct WHERE ct\.name LIKE \?/);
    assert.doesNotMatch(s, /\bc\.(name|organisation|first_name) LIKE/);
  }
  const g = await secAC.get('/api/search?q=fictif%20SA');
  assert.equal(g.status, 200);
  assert.ok(g.body.data.some((m) => m.id === mail.id), 'recherche globale sur le nom de l’expéditeur');
});
