/**
 * Volume fictif (E64, 0.11.6) : scripts/volume-fictif.js.
 * Partie A, sans base : les garde-fous refusent la production, un autre moteur que PostgreSQL et toute base dont le nom ne finit pas par
 * « _volume ». Partie B, contre un vrai PostgreSQL (TEST_PG_URL, par défaut le port d'essai 54329) : une base « …_volume » neuve est créée,
 * remplie de 800 courriers par le script, contrôlée, mesurée, puis supprimée. Ignorée, en le disant, si PostgreSQL ne répond pas ou si le
 * compte d'essai ne peut pas créer de base (droit CREATEDB).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { garde } = require('../scripts/volume-fictif');

const URL_PG = process.env.TEST_PG_URL || 'postgres://courrier:test@127.0.0.1:54329/courrier_test';
const SCRIPT = path.join(__dirname, '..', 'scripts', 'volume-fictif.js');

// ---------------------------------------------------------------- A. garde-fous

test('garde-fous : la production, un autre moteur et une base qui ne finit pas par _volume sont refusés', () => {
  const pg = 'postgres://u:p@127.0.0.1:5432/courrier_volume';
  const g = (env) => garde(env, 'remplir');
  assert.equal(g({ DB_ENGINE: 'postgres', DATABASE_URL: pg }), null);
  assert.equal(garde({ DB_ENGINE: 'postgres', DATABASE_URL: pg }, 'mesurer'), null);
  assert.match(garde({ DB_ENGINE: 'postgres', DATABASE_URL: pg }, 'vider'), /remplir ou mesurer/);
  assert.match(g({ DB_ENGINE: 'postgres', DATABASE_URL: pg, NODE_ENV: 'production' }), /production/);
  assert.match(g({ DB_ENGINE: 'postgres', DATABASE_URL: pg, APP_ENVIRONMENT: 'production' }), /production/);
  assert.match(g({ DATABASE_URL: pg }), /DB_ENGINE=postgres/);
  assert.match(g({ DB_ENGINE: 'postgres', DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/courrier' }), /_volume/);
  assert.match(g({ DB_ENGINE: 'postgres', DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/courrier_volume_ancien' }), /_volume/);
  assert.match(g({ DB_ENGINE: 'postgres' }), /DATABASE_URL/);
});

test('garde-fous : le script refuse de démarrer sur la base d’une instance, sans rien lire ni écrire', () => {
  const r = spawnSync(process.execPath, [SCRIPT, 'remplir', '800'], {
    env: { ...process.env, DB_ENGINE: 'postgres', DATABASE_URL: 'postgres://u:p@127.0.0.1:1/courrier', APP_TEST_MODE: '' }, encoding: 'utf8',
  });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /Refusé : la base « courrier » ne finit pas par _volume/);
});

// ---------------------------------------------------------------- B. contre PostgreSQL

let up = false;
let base = null;
let urlVolume = null;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'volume-essai-'));

const admin = async (sql) => {
  const { Client } = require('pg');
  const c = new Client({ connectionString: URL_PG, connectionTimeoutMillis: 2000 });
  await c.connect();
  try { return await c.query(sql); } finally { await c.end(); }
};

before(async () => {
  try { await admin('SELECT 1'); } catch (_) { console.log('# PostgreSQL injoignable : les essais du volume sur PostgreSQL sont ignorés'); return; }
  base = `courrier_t${crypto.randomBytes(5).toString('hex')}_volume`;
  try { await admin(`CREATE DATABASE ${base}`); } catch (e) {
    console.log(`# Création d'une base refusée (${e.message}) : les essais du volume sur PostgreSQL sont ignorés`);
    base = null;
    return;
  }
  const u = new URL(URL_PG);
  u.pathname = `/${base}`;
  urlVolume = u.toString();
  up = true;
});

after(async () => {
  if (base) await admin(`DROP DATABASE IF EXISTS ${base} WITH (FORCE)`).catch(() => {});
  fs.rmSync(dir, { recursive: true, force: true });
});

const run = (args, extra = {}) => spawnSync(process.execPath, [SCRIPT, ...args], {
  env: { ...process.env, DB_ENGINE: 'postgres', DATABASE_URL: urlVolume, VOLUME_DIR: dir, VOLUME_MODELES: '40', APP_TEST_MODE: '', PG_SCHEMA: '', ...extra },
  encoding: 'utf8', timeout: 240000,
});

const pgTest = (name, fn) => test(`volume sur PostgreSQL : ${name}`, (t) => { if (!up) return t.skip('PostgreSQL injoignable ou création de base refusée'); return fn(t); });

pgTest('le script remplit une base à part : numéros suivis, compteurs, lignes liées, fichiers des pièces', async () => {
  const r = run(['remplir', '800']);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.match(r.stdout, /40 modèles passés par l'API/);
  assert.match(r.stdout, /800 courriers/);
  const { Client } = require('pg');
  const c = new Client({ connectionString: urlVolume });
  await c.connect();
  try {
    const one = async (sql) => (await c.query(sql)).rows[0];
    assert.equal(Number((await one('SELECT count(*) AS n FROM mails')).n), 800);
    assert.equal(Number((await one('SELECT count(DISTINCT year) AS n FROM mails')).n), 7);
    // Numéros : préfixe, année et rang à six chiffres ; aucun trou dans un registre une année donnée.
    assert.equal(Number((await one(`SELECT count(*) AS n FROM mails m JOIN registers r ON r.id = m.register_id
      WHERE m.number <> r.prefix || '-' || m.year || '-' || lpad(m.seq::text, r.digits, '0')`)).n), 0);
    assert.equal(Number((await one('SELECT count(*) AS n FROM (SELECT register_id, year FROM mails GROUP BY register_id, year HAVING max(seq) <> count(*)) x')).n), 0);
    // Le prochain numéro suit le plus grand de chaque registre et de chaque année.
    assert.equal(Number((await one(`SELECT count(*) AS n FROM (SELECT register_id, year, max(seq) AS s FROM mails GROUP BY register_id, year) x
      LEFT JOIN register_counters k USING (register_id, year) WHERE k.last_number IS DISTINCT FROM x.s`)).n), 0);
    // Lignes liées recopiées : attributions, historique, pièces ; aucune notification ni favori recopié.
    assert.ok(Number((await one('SELECT count(*) AS n FROM mail_attributions')).n) > 400);
    assert.ok(Number((await one('SELECT count(*) AS n FROM mail_events')).n) > 200);
    assert.equal(Number((await one('SELECT count(*) AS n FROM notifications WHERE mail_id > 40')).n), 0);
    assert.equal(Number((await one('SELECT count(*) AS n FROM contacts')).n) >= 5000, true);
    // Chaque pièce rattachée a son fichier, au contenu attendu.
    const pieces = (await c.query("SELECT storage_name, sha256 FROM pieces WHERE status = 'rattachee'")).rows;
    assert.ok(pieces.length > 200);
    for (const p of pieces) {
      const f = path.join(dir, 'pieces', p.storage_name);
      assert.ok(fs.existsSync(f), f);
      assert.equal(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), p.sha256);
    }
  } finally { await c.end(); }
});

pgTest('« remplir » refuse une base qui contient déjà du courrier', () => {
  const r = run(['remplir', '800']);
  assert.equal(r.status, 2, r.stderr + r.stdout);
  assert.match(r.stderr, /contient déjà 800 courriers/);
});

pgTest('« mesurer » lit le volume par l’application : registre, recherche, fiche, pièce, bannettes ; rapport écrit', () => {
  const rapport = path.join(dir, 'rapport.txt');
  const r = run(['mesurer', rapport], { VOLUME_FILTRE: 'Registre, 200 premières|numéro exact|Fiche du courrier le plus ancien|Ouverture|Mon service|Compteurs' });
  assert.equal(r.status, 0, r.stderr + r.stdout);
  const txt = fs.readFileSync(rapport, 'utf8');
  assert.match(txt, /800 courriers/);
  assert.match(txt, /Registre, numéro exact \| Secrétariat \| 200 \| 1\/1 \|/);
  assert.match(txt, /Ouverture d’une pièce \(PDF\) \| Secrétariat \| 200 \|/);
  assert.match(txt, /Bilan : 7 conformes sur 7/);
});
