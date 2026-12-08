/**
 * Copie sql.js vers PostgreSQL, version 0.6.0 (écart E85) : une vraie base de la maquette, remplie par l'application elle-même, est copiée ;
 * l'application redémarrée sur PostgreSQL connaît les mêmes comptes (connexion avec le même mot de passe), les mêmes courriers et numéros,
 * et ses nouvelles insertions ne heurtent aucune clé copiée. Refus : cible déjà remplie, source pas à jour. Ignoré si PostgreSQL ne répond pas.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const URL = process.env.TEST_PG_URL || 'postgres://courrier:test@127.0.0.1:54329/courrier_test';
const SCHEMA = `c_${crypto.randomBytes(5).toString('hex')}`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'copie-'));
let up = false;
let seed = null;

const node = (code, env) => {
  const f = path.join(dir, `s-${crypto.randomBytes(4).toString('hex')}.js`);
  fs.writeFileSync(f, code);
  return spawnSync(process.execPath, [f], { cwd: ROOT, env: { ...process.env, ...env }, encoding: 'utf8', timeout: 120000 });
};
const pgEnv = (extra = {}) => ({ DB_ENGINE: 'postgres', DATABASE_URL: URL, PG_SCHEMA: SCHEMA, DB_PATH: path.join(dir, 'pg-files', 'x.db'), NODE_ENV: 'test', APP_TEST_MODE: '1', ...extra });
const copy = (file, env = {}) => spawnSync(process.execPath, ['scripts/sqlite-vers-postgres.js', file], { cwd: ROOT, env: { ...process.env, ...pgEnv(env) }, encoding: 'utf8', timeout: 120000 });

before(async () => {
  const { Client } = require('pg');
  const c = new Client({ connectionString: URL, connectionTimeoutMillis: 2000 });
  try { await c.connect(); await c.end(); up = true; } catch (_) { up = false; }
  if (!up) return;
  // Base source : remplie par l'application elle-même, sur sql.js.
  const r = node(`
    const H = require(${JSON.stringify(path.join(ROOT, 'tests', 'helpers.js'))});
    (async () => {
      const srv = await H.startServer();
      const admin = H.client(srv.base);
      await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
      const u = (await admin.post('/api/users', { email: 'sec@exemple.test', first_name: 'Sec', last_name: 'Fictif', entity_roles: [{ entity_id: 1, role: 'secretariat' }] })).body.data;
      const sec = H.client(srv.base);
      await sec.post('/api/auth/login', { email: 'sec@exemple.test', password: u.generated_password });
      const type = (await admin.post('/api/mail-types', { entity_id: 1, label_fr: 'Demande copiée' })).body.data.id;
      const ct = (await sec.post('/api/contacts', { kind: 'personne', name: 'Copiée', first_name: 'Élise', email: 'elise@exemple.test' })).body.data.id;
      const numbers = [];
      for (const s of ['Premier courrier copié', 'Deuxième courrier copié']) numbers.push((await sec.post('/api/mails', { entity_id: 1, channel: 'courrier', sender_contact_id: ct, type_id: type, subject: s, received_date: '2026-06-01' })).body.data.number);
      const o = (await sec.post('/api/outgoing', { entity_id: 1, recipient_contact_id: ct, subject: 'Sortant copié', body: 'Texte' })).body.data;
      const out = (await sec.post('/api/outgoing/' + o.id + '/submit', {})).body.data.number;
      require(${JSON.stringify(path.join(ROOT, 'src', 'database.js'))}).closeDb();
      console.log('@@' + JSON.stringify({ db: process.env.DB_PATH, pwd: u.generated_password, numbers, out }));
      process.exit(0);
    })().catch((e) => { console.error(e); process.exit(1); });`, { DB_ENGINE: '', PG_SCHEMA: '' });
  assert.equal(r.status, 0, r.stderr);
  seed = JSON.parse(r.stdout.split('@@')[1]);
});

after(async () => {
  if (!up) return;
  const { Client } = require('pg');
  const c = new Client({ connectionString: URL });
  await c.connect();
  await c.query(`DROP SCHEMA IF EXISTS "${SCHEMA}" CASCADE`);
  await c.end();
});

const pgOnly = (name, fn) => test(name, (t) => (up ? fn(t) : t.skip('PostgreSQL injoignable')));

pgOnly('une source pas à jour est refusée, sans rien écrire', () => {
  const initSqlJs = require('sql.js');
  return initSqlJs().then((SQL) => {
    const old = new SQL.Database(fs.readFileSync(seed.db));
    old.run("DELETE FROM schema_migrations WHERE name = '015_sortant'");
    const f = path.join(dir, 'ancienne.db');
    fs.writeFileSync(f, Buffer.from(old.export()));
    const r = copy(f, { PG_SCHEMA: `${SCHEMA}_old` });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /pas à jour.*015_sortant/);
  });
});

pgOnly('la copie réussit, compte et vérifie chaque table', () => {
  const r = copy(seed.db);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /tables, \d+ lignes copiées et vérifiées \(comptes : 2, courriers : 2, contacts : 1\)/);
});

pgOnly('une seconde copie est refusée : rien n’est jamais écrasé', () => {
  const r = copy(seed.db);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /contient déjà des données/);
});

pgOnly('l’application redémarrée sur PostgreSQL : même compte, même mot de passe, mêmes numéros ; les nouvelles insertions continuent', () => {
  const r = node(`
    (async () => {
      const { initDb, closeDb } = require(${JSON.stringify(path.join(ROOT, 'src', 'database.js'))});
      const { buildApp } = require(${JSON.stringify(path.join(ROOT, 'src', 'app.js'))});
      await initDb();
      const server = await new Promise((res) => { const s = buildApp().listen(0, '127.0.0.1', () => res(s)); });
      const base = 'http://127.0.0.1:' + server.address().port;
      const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'SEC@exemple.test', password: ${JSON.stringify('PWD')} }) });
      const body = await login.json();
      const h = { Cookie: login.headers.get('set-cookie').split(';')[0], 'X-CSRF-Token': body.data.csrf_token, 'Content-Type': 'application/json' };
      const mails = (await (await fetch(base + '/api/mails?entity_id=1&limit=10', { headers: h })).json()).data.map((m) => m.number).sort();
      const outs = (await (await fetch(base + '/api/outgoing', { headers: h })).json()).data.map((o) => o.number);
      const c = await fetch(base + '/api/contacts', { method: 'POST', headers: h, body: JSON.stringify({ kind: 'personne', name: 'Nouveau après copie' }) });
      const type = (await (await fetch(base + '/api/mail-types?entity_id=1', { headers: h })).json()).data.find((t) => t.label_fr === 'Demande copiée').id;
      const contact = (await c.json()).data.id;
      const m = await fetch(base + '/api/mails', { method: 'POST', headers: h, body: JSON.stringify({ entity_id: 1, channel: 'courrier', sender_contact_id: contact, type_id: type, subject: 'Après la copie', received_date: '2026-06-02' }) });
      console.log('@@' + JSON.stringify({ login: login.status, mails, outs, contact: c.status, contactId: contact, mail: m.status, number: (await m.json()).data.number }));
      server.close(); closeDb(); process.exit(0);
    })().catch((e) => { console.error(e); process.exit(1); });`.replace('"PWD"', JSON.stringify(seed.pwd)), pgEnv());
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout.split('@@')[1]);
  assert.equal(out.login, 200, 'le mot de passe haché a été copié tel quel ; l’e-mail reste insensible à la casse');
  assert.deepEqual(out.mails, [...seed.numbers].sort());
  assert.deepEqual(out.outs, [seed.out]);
  assert.equal(out.contact, 201);
  assert.ok(out.contactId > 1, 'le compteur de clés repart après la plus grande clé copiée');
  assert.equal(out.mail, 201);
  const seq = (n) => Number(n.split('-').pop());
  assert.equal(seq(out.number), Math.max(...seed.numbers.map(seq)) + 1, 'la numérotation continue sans trou ni doublon');
});
