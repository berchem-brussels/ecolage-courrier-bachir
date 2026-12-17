/**
 * Volume fictif (E64, CN-005) : remplit une base PostgreSQL À PART de 100 000 courriers fictifs, puis mesure les écrans sur ce volume.
 *
 *   DB_ENGINE=postgres DATABASE_URL=postgres://…/courrier_volume node scripts/volume-fictif.js remplir [nombre]
 *   DB_ENGINE=postgres DATABASE_URL=postgres://…/courrier_volume node scripts/volume-fictif.js mesurer [fichier-rapport]
 *
 * Garde-fous : refusé en production (NODE_ENV ou APP_ENVIRONMENT), refusé hors PostgreSQL, refusé si le nom de la base ne finit pas
 * par « _volume » (la base d'acceptance n'est jamais visée), « remplir » refusé si la base contient déjà un courrier.
 * Le script lance l'application elle-même dans ce processus, sur 127.0.0.1 et un port libre, avec la limite de débit des essais ;
 * les fichiers des pièces vont dans VOLUME_DIR (par défaut un dossier temporaire). Aucun secret n'est écrit : les comptes fictifs
 * reçoivent un mot de passe aléatoire gardé en mémoire le temps du script.
 *
 * « remplir » : 1. des courriers modèles passent par l'API, comme à l'écran (enregistrement avec pièce, attribution, copies, prise en
 *   charge, commentaire, clôture), avec 16 services, 10 types, 40 contacts et 18 comptes fictifs ; 2. PostgreSQL les recopie jusqu'au
 *   nombre demandé, sur sept années, avec leurs lignes liées (attributions, copies, historique, commentaires, pièces, consultations…),
 *   des numéros suivis par registre et par année, 5 000 contacts ; 3. les fichiers des pièces recopiées sont des liens vers ceux des
 *   modèles ; 4. les compteurs des registres suivent, puis ANALYZE.
 * « mesurer » : 7 essais par requête (médiane et maximum), pour le secrétariat de l'AC et pour un agent ; rapport texte.
 */
const os = require('os');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MODE = process.argv[2];
const SEUIL_BANNETTE = 1000;
const SEUIL_PIECE = 2000;

function refuse(msg) { console.error(`[VOLUME] Refusé : ${msg}`); process.exit(2); }

/** Contrôles avant tout chargement de l'application : la base visée doit être une base à part, jamais celle d'une instance. */
function garde(env = process.env, mode = MODE) {
  if (!['remplir', 'mesurer'].includes(mode)) return 'commande attendue : remplir ou mesurer';
  if (env.NODE_ENV === 'production' || env.APP_ENVIRONMENT === 'production') return 'instance de production';
  if (env.DB_ENGINE !== 'postgres') return 'DB_ENGINE=postgres attendu (le volume se mesure sur PostgreSQL)';
  let url;
  try { url = new URL(env.DATABASE_URL || ''); } catch (e) { return 'DATABASE_URL absente ou illisible'; }
  const base = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (!/_volume$/.test(base)) return `la base « ${base} » ne finit pas par _volume : seule une base à part peut recevoir le volume`;
  return null;
}

if (require.main === module) {
  const err = garde();
  if (err) refuse(err);
  const dir = process.env.VOLUME_DIR || fs.mkdtempSync(path.join(os.tmpdir(), 'courrier-volume-'));
  fs.mkdirSync(dir, { recursive: true });
  process.env.DB_PATH = path.join(dir, 'volume.db');
  process.env.APP_TEST_MODE = '1';
  main(dir).then(() => process.exit(process.exitCode || 0), (e) => { console.error('[VOLUME]', e.stack || e.message); process.exit(1); });
}

const ms = (t) => Number(process.hrtime.bigint() - t) / 1e6;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

function client(base) {
  let cookie = null;
  let csrf = null;
  const call = async (method, url, body, form) => {
    const h = {};
    if (cookie) h.Cookie = cookie;
    if (csrf && method !== 'GET') h['X-CSRF-Token'] = csrf;
    if (body !== undefined) h['Content-Type'] = 'application/json';
    const res = await fetch(base + url, { method, headers: h, body: form || (body === undefined ? undefined : JSON.stringify(body)) });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const buf = Buffer.from(await res.arrayBuffer());
    let json = null;
    try { json = JSON.parse(buf.toString('utf8')); } catch (e) { json = null; }
    if (json && json.data && json.data.csrf_token) csrf = json.data.csrf_token;
    return { status: res.status, body: json, bytes: buf.length };
  };
  return { get: (u) => call('GET', u), post: (u, b) => call('POST', u, b), put: (u, b) => call('PUT', u, b), form: (u, f) => call('POST', u, undefined, f) };
}

async function must(p, what, code = [200, 201]) {
  const r = await p;
  if (!code.includes(r.status)) throw new Error(`${what} : ${r.status} ${JSON.stringify(r.body).slice(0, 300)}`);
  return r.body ? r.body.data : null;
}

/** Petit PDF fictif valide (une page, un texte), différent pour chaque modèle. */
function pdfFictif(n) {
  const txt = `Courrier fictif ${n}`;
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const stream = `BT /F1 18 Tf 72 760 Td (${txt}) Tj ET`;
  objs[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let out = '%PDF-1.4\n';
  const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

async function demarrer() {
  const { initDb } = require('../src/database');
  const { buildApp } = require('../src/app');
  await initDb();
  const app = buildApp();
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  return { base: `http://127.0.0.1:${server.address().port}`, stop: () => new Promise((r) => server.close(r)) };
}

const AC = 1;
const CPAS = 2;
const MOTS = ['permis d’urbanisme', 'demande de subside', 'réclamation voirie', 'facture', 'invitation', 'plainte bruit', 'candidature',
  'dossier social', 'demande d’allocation', 'recours', 'attestation', 'abonnement', 'stationnement', 'propreté', 'école', 'crèche'];

/** Étape 1 : modèles passés par l'API. Rend le nombre de modèles. */
async function modeles(base, nModeles) {
  const admin = client(base);
  const pw = crypto.randomBytes(18).toString('base64url');
  await must(admin.post('/api/install', { email: 'volume-admin@exemple.test', first_name: 'Volume', last_name: 'Fictif', password: pw }), 'installation');
  await must(admin.post('/api/auth/login', { email: 'volume-admin@exemple.test', password: pw }), 'connexion');
  const me = await must(admin.get('/api/auth/me'), 'profil');
  await must(admin.put(`/api/users/${me.id}`, { entity_roles: [{ entity_id: AC, role: 'secretariat' }, { entity_id: CPAS, role: 'secretariat' }] }), 'rôles');
  const svc = { [AC]: [], [CPAS]: [] };
  for (let i = 0; i < 12; i++) svc[AC].push((await must(admin.post('/api/services', { name_fr: `Service fictif AC ${i + 1}`, entity_ids: [AC] }), 'service')).id);
  for (let i = 0; i < 4; i++) svc[CPAS].push((await must(admin.post('/api/services', { name_fr: `Service fictif CPAS ${i + 1}`, entity_ids: [CPAS] }), 'service')).id);
  const types = { [AC]: [], [CPAS]: [] };
  for (let i = 0; i < 6; i++) types[AC].push((await must(admin.post('/api/mail-types', { entity_id: AC, label_fr: `Type fictif AC ${i + 1}`, deadline_days: [15, 30, 45, 60, 20, 10][i], deadline_kind: 'calendrier' }), 'type')).id);
  for (let i = 0; i < 4; i++) types[CPAS].push((await must(admin.post('/api/mail-types', { entity_id: CPAS, label_fr: `Type fictif CPAS ${i + 1}`, deadline_days: [30, 45, 60, 20][i], deadline_kind: 'calendrier' }), 'type')).id);
  const contacts = [];
  for (let i = 0; i < 40; i++) {
    contacts.push((await must(admin.post('/api/contacts', { kind: i % 2 ? 'personne' : 'organisation', name: `Contact fictif ${i + 1}` }), 'contact')).id);
  }
  const agents = { [AC]: [], [CPAS]: [] };
  const compte = async (email, roles) => {
    const u = await must(admin.post('/api/users', { email, first_name: 'Volume', last_name: email.split('@')[0], entity_roles: roles }), 'compte');
    const c = client(base);
    await must(c.post('/api/auth/login', { email, password: u.generated_password }), 'connexion compte');
    c.id = u.id;
    return c;
  };
  for (let i = 0; i < 12; i++) agents[AC].push(await compte(`volume-agent-ac-${i + 1}@exemple.test`, [{ entity_id: AC, role: 'agent', service_ids: [svc[AC][i]] }]));
  for (let i = 0; i < 4; i++) agents[CPAS].push(await compte(`volume-agent-cpas-${i + 1}@exemple.test`, [{ entity_id: CPAS, role: 'agent', service_ids: [svc[CPAS][i]] }]));
  await compte('volume-chef-ac-1@exemple.test', [{ entity_id: AC, role: 'chef_service', service_ids: [svc[AC][0]] }]);
  await compte('volume-auditeur-ac@exemple.test', [{ entity_id: AC, role: 'auditeur' }]);
  const motifs = {};
  for (const e of [AC, CPAS]) motifs[e] = (await must(admin.get(`/api/close-reasons?entity_id=${e}`), 'motifs'))[0].id;

  for (let i = 0; i < nModeles; i++) {
    const e = i % 5 === 4 ? CPAS : AC;
    const k = Math.floor(i / 6) % svc[e].length;
    const body = { entity_id: e, channel: ['courrier', 'recommande', 'guichet', 'courrier', 'colis'][i % 5], sender_contact_id: contacts[i % contacts.length],
      type_id: types[e][i % types[e].length], subject: `Courrier fictif ${i + 1} : ${MOTS[i % MOTS.length]}`, lang: i % 4 === 3 ? 'nl' : 'fr',
      urgency: i % 10 === 0 ? 'urgente' : 'normale', sender_reference: `REF-${1000 + i}` };
    if (i % 3 === 0) {
      const f = new FormData();
      f.append('entity_id', String(e));
      f.append('file', new Blob([pdfFictif(i + 1)], { type: 'application/pdf' }), `courrier-fictif-${i + 1}.pdf`);
      body.piece_ids = [(await must(admin.form('/api/pieces', f), 'pièce')).id];
    }
    const id = (await must(admin.post('/api/mails', body), 'courrier')).id;
    const etat = i % 6;
    if (etat === 0) continue;
    const ag = agents[e][k];
    const attr = { service_id: svc[e][k] };
    if (etat >= 2) attr.agent_id = ag.id;
    if (etat === 5) attr.copy_service_ids = [svc[e][(k + 1) % svc[e].length], svc[e][(k + 2) % svc[e].length]];
    await must(admin.put(`/api/mails/${id}/attribution`, attr), 'attribution');
    if (etat === 3 || etat === 4) {
      await must(ag.post(`/api/mails/${id}/take`, {}), 'prise en charge');
      await must(ag.post(`/api/mails/${id}/comments`, { body: `Commentaire fictif sur le courrier ${i + 1}.`, scope: 'service' }), 'commentaire');
    }
    if (etat === 4) await must(ag.post(`/api/mails/${id}/close`, { close_reason_id: motifs[e], note: 'Clôture fictive.' }), 'clôture');
    if (i % 7 === 0) await must(ag.get(`/api/mails/${id}`), 'consultation');
  }
  return nModeles;
}

/** Tables liées par mail_id que la recopie laisse de côté : l'usage d'une personne (cloche, favoris) et les courriels relevés (identifiant unique de la boîte). */
const SANS_COPIE = new Set(['notifications', 'mail_favorites', 'inbound_emails']);

/** Étapes 2 à 4 : recopie dans PostgreSQL, liens des fichiers, compteurs. */
async function recopier(total, filesDir) {
  const { Client } = require('pg');
  const pg = new Client({ connectionString: process.env.DATABASE_URL });
  await pg.connect();
  const schema = process.env.PG_SCHEMA || 'public';
  await pg.query(`SET search_path TO ${pg.escapeIdentifier(schema)}`);
  const q = (sql, p) => pg.query(sql, p);
  const cols = async (t) => (await q(`SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`, [schema, t])).rows;
  const id = (c) => pg.escapeIdentifier(c);
  // Décalage d'une date texte (AAAA-MM-JJ ou AAAA-MM-JJ HH:MM:SS) d'un nombre d'années ; autre texte rendu tel quel.
  await q(`CREATE FUNCTION pg_temp.recule(v text, ans int) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT CASE WHEN v IS NULL OR ans = 0 THEN v
      WHEN v ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN to_char(v::date - make_interval(years => ans), 'YYYY-MM-DD')
      WHEN v ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[ T][0-9]{2}:[0-9]{2}:[0-9]{2}' THEN to_char(substr(v, 1, 19)::timestamp - make_interval(years => ans), 'YYYY-MM-DD HH24:MI:SS')
      ELSE v END $$`);
  const dated = (c) => c.data_type === 'text' && /(_at|_date|_on)$/.test(c.column_name);

  const modeles = Number((await q('SELECT count(*) AS n FROM mails')).rows[0].n);
  const anneeModeles = Number((await q('SELECT max(year) AS y FROM mails')).rows[0].y);
  const fois = Math.ceil((total - modeles) / modeles);
  await q('BEGIN');
  // Contacts : 5 000 au total, recopiés des 40 contacts fictifs.
  const cc = (await cols('contacts')).filter((c) => c.column_name !== 'id');
  const nContacts = Number((await q('SELECT count(*) AS n FROM contacts')).rows[0].n);
  const kc = Math.ceil((5000 - nContacts) / nContacts);
  await q(`INSERT INTO contacts (${cc.map((c) => id(c.column_name)).join(', ')})
    SELECT ${cc.map((c) => (c.column_name === 'name' ? `c.name || ' ' || k` : ['bce', 'email'].includes(c.column_name) ? 'NULL' : `c.${id(c.column_name)}`)).join(', ')}
    FROM contacts c CROSS JOIN generate_series(1, ${kc}) k ORDER BY k, c.id`);
  await q('CREATE TEMP TABLE pool AS SELECT row_number() OVER (ORDER BY id) - 1 AS rn, id FROM contacts');
  const nPool = Number((await q('SELECT count(*) AS n FROM pool')).rows[0].n);

  // Courriers : copie k de chaque modèle, année des modèles moins (k mod 7) ; numéros suivis par registre et par année.
  await q('ALTER TABLE mails ADD COLUMN vol_src integer, ADD COLUMN vol_k integer');
  const mc = (await cols('mails')).filter((c) => !['id', 'vol_src', 'vol_k'].includes(c.column_name));
  const NUL = new Set(['transferred_from', 'transferred_to', 'answered_by']);
  const expr = (c) => {
    const n = c.column_name;
    if (NUL.has(n)) return 'NULL';
    if (n === 'year') return 's.y';
    if (n === 'seq') return 's.seq';
    if (n === 'number') return `r.prefix || '-' || s.y || '-' || lpad(s.seq::text, r.digits, '0')`;
    if (n === 'subject') return `m.subject || ' · ' || s.k`;
    if (n === 'sender_contact_id') return `(SELECT id FROM pool WHERE rn = (m.id * 7919 + s.k * 104729) % ${nPool})`;
    if (dated(c)) return `pg_temp.recule(m.${id(n)}, ${anneeModeles} - s.y)`;
    return `m.${id(n)}`;
  };
  await q(`INSERT INTO mails (${mc.map((c) => id(c.column_name)).join(', ')}, vol_src, vol_k)
    SELECT ${mc.map(expr).join(', ')}, m.id, s.k
    FROM (SELECT m.id, k, ${anneeModeles} - (k % 7) AS y,
            COALESCE((SELECT max(seq) FROM mails x WHERE x.register_id = m.register_id AND x.year = ${anneeModeles} - (k % 7)), 0)
              + row_number() OVER (PARTITION BY m.register_id, k % 7 ORDER BY k, m.id) AS seq
          FROM mails m CROSS JOIN generate_series(1, ${fois}) k) s
    JOIN mails m ON m.id = s.id JOIN registers r ON r.id = m.register_id
    ORDER BY s.k, m.id LIMIT ${total - modeles}`);
  await q('CREATE TEMP TABLE carte AS SELECT vol_src AS old_id, id AS new_id, vol_k AS k, year FROM mails WHERE vol_src IS NOT NULL');
  await q('CREATE INDEX ON carte (old_id)');

  // Lignes liées : toute table qui porte mail_id, hormis l'usage personnel ; dates reculées comme le courrier.
  const liees = (await q(`SELECT table_name FROM information_schema.columns WHERE table_schema = $1 AND column_name = 'mail_id' AND table_name <> 'mails' ORDER BY table_name`, [schema])).rows.map((r) => r.table_name);
  const bilan = {};
  for (const t of liees) {
    if (SANS_COPIE.has(t)) continue;
    const tc = (await cols(t)).filter((c) => c.column_name !== 'id');
    const e = (c) => {
      const n = c.column_name;
      if (n === 'mail_id') return 'carte.new_id';
      if (t === 'pieces' && n === 'storage_name') return `split_part(o.storage_name, '/', 1) || '/' || md5(o.storage_name || ':' || carte.new_id) || '.' || split_part(o.storage_name, '.', 2)`;
      if (dated(c)) return `pg_temp.recule(o.${id(n)}, ${anneeModeles} - carte.year)`;
      return `o.${id(n)}`;
    };
    const r = await q(`INSERT INTO ${id(t)} (${tc.map((c) => id(c.column_name)).join(', ')}) SELECT ${tc.map(e).join(', ')} FROM ${id(t)} o JOIN carte ON carte.old_id = o.mail_id`);
    bilan[t] = r.rowCount;
  }
  // Compteurs des registres : le prochain numéro suit le plus grand de chaque année.
  await q(`INSERT INTO register_counters (register_id, year, last_number) SELECT register_id, year, max(seq) FROM mails GROUP BY register_id, year
    ON CONFLICT (register_id, year) DO UPDATE SET last_number = excluded.last_number`);
  const liens = (await q(`SELECT o.storage_name AS src, n.storage_name AS dst FROM pieces n JOIN carte ON carte.new_id = n.mail_id
    JOIN pieces o ON o.mail_id = carte.old_id AND o.position = n.position`)).rows;
  await q('ALTER TABLE mails DROP COLUMN vol_src, DROP COLUMN vol_k');
  await q('COMMIT');
  for (const l of liens) {
    const dst = path.join(filesDir, l.dst);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (!fs.existsSync(dst)) fs.linkSync(path.join(filesDir, l.src), dst);
  }
  await q('ANALYZE');
  const n = (await q('SELECT count(*) AS n FROM mails')).rows[0].n;
  const ans = (await q('SELECT year, count(*) AS n FROM mails GROUP BY year ORDER BY year')).rows.map((r) => `${r.year} : ${r.n}`).join(', ');
  await pg.end();
  return { mails: Number(n), ans, contacts: 5000, bilan, fichiers: liens.length };
}

/** Mesure : 7 essais par requête, médiane et maximum, après un premier appel non compté. */
async function mesurer(base, rapportPath) {
  const { getDb } = require('../src/database');
  const bcrypt = require('bcryptjs');
  const db = getDb();
  const pw = crypto.randomBytes(18).toString('base64url');
  const hash = bcrypt.hashSync(pw, 10);
  for (const email of ['volume-admin@exemple.test', 'volume-agent-ac-1@exemple.test']) {
    db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE email = ?').run(hash, email);
  }
  const sec = client(base);
  const agent = client(base);
  await must(sec.post('/api/auth/login', { email: 'volume-admin@exemple.test', password: pw }), 'connexion secrétariat');
  await must(agent.post('/api/auth/login', { email: 'volume-agent-ac-1@exemple.test', password: pw }), 'connexion agent');
  const total = db.prepare('SELECT count(*) AS n FROM mails').get().n;
  const recent = db.prepare('SELECT id FROM mails WHERE entity_id = ? ORDER BY id DESC LIMIT 1').get(AC).id;
  const ancien = db.prepare('SELECT id FROM mails WHERE entity_id = ? ORDER BY year, seq LIMIT 1').get(AC).id;
  const piece = db.prepare("SELECT p.id FROM pieces p JOIN mails m ON m.id = p.mail_id WHERE m.entity_id = ? AND p.status = 'rattachee' ORDER BY p.id DESC LIMIT 1").get(AC).id;
  const contact = db.prepare('SELECT sender_contact_id AS id, count(*) AS n FROM mails GROUP BY sender_contact_id ORDER BY n DESC LIMIT 1').get();
  const anneeMin = db.prepare('SELECT min(year) AS y FROM mails').get().y;
  const numero = db.prepare('SELECT number FROM mails WHERE entity_id = ? AND year = ? ORDER BY seq DESC LIMIT 1').get(AC, anneeMin).number;
  const lignes = [
    ['Secrétariat', 'Compteurs des bannettes', sec, '/api/mails/counts', SEUIL_BANNETTE],
    ['Secrétariat', 'Bannette « À attribuer »', sec, `/api/mails?box=a_attribuer&entity_id=${AC}`, SEUIL_BANNETTE],
    ['Secrétariat', 'Registre, 200 premières lignes', sec, `/api/mails?entity_id=${AC}&limit=200`, SEUIL_BANNETTE],
    ['Secrétariat', 'Registre, 200 lignes à la 50 000e', sec, `/api/mails?entity_id=${AC}&limit=200&offset=50000`, SEUIL_BANNETTE],
    ['Secrétariat', 'Registre filtré sur une année', sec, `/api/mails?entity_id=${AC}&year=${anneeMin}&limit=200`, SEUIL_BANNETTE],
    ['Secrétariat', 'Registre trié par expéditeur', sec, `/api/mails?entity_id=${AC}&limit=200&sort=sender&order=asc`, SEUIL_BANNETTE],
    ['Secrétariat', 'Registre, recherche « subside »', sec, `/api/mails?entity_id=${AC}&q=subside&limit=50`, SEUIL_BANNETTE],
    ['Secrétariat', 'Registre, numéro exact', sec, `/api/mails?entity_id=${AC}&q=${numero}`, SEUIL_BANNETTE],
    ['Secrétariat', 'Recherche globale « subside »', sec, '/api/search?q=subside', SEUIL_BANNETTE],
    ['Secrétariat', 'Courriers en retard', sec, `/api/mails?entity_id=${AC}&late=1&limit=50`, SEUIL_BANNETTE],
    ['Secrétariat', 'Tableau de bord', sec, '/api/dashboard', SEUIL_BANNETTE],
    ['Secrétariat', 'Statistiques de l’année par service', sec, `/api/stats?entity_id=${AC}&from=${anneeMin + 6}-01-01&to=${anneeMin + 6}-12-31&group=service`, SEUIL_BANNETTE],
    ['Secrétariat', 'Statistiques de sept ans par mois', sec, `/api/stats?entity_id=${AC}&from=${anneeMin}-01-01&to=${anneeMin + 6}-12-31&group=month`, 5000],
    ['Secrétariat', 'Fiche du courrier le plus récent', sec, `/api/mails/${recent}`, SEUIL_BANNETTE],
    ['Secrétariat', 'Fiche du courrier le plus ancien', sec, `/api/mails/${ancien}`, SEUIL_BANNETTE],
    ['Secrétariat', 'Ouverture d’une pièce (PDF)', sec, `/api/pieces/${piece}/contenu`, SEUIL_PIECE],
    ['Secrétariat', 'Contacts, recherche « fictif 12 »', sec, '/api/contacts?q=fictif%2012', SEUIL_BANNETTE],
    ['Secrétariat', `Historique du contact le plus chargé (${contact.n} courriers)`, sec, `/api/contacts/${contact.id}/history`, SEUIL_BANNETTE],
    ['Secrétariat', 'Export Excel d’une année du registre', sec, `/api/mails/export?format=xlsx&entity_id=${AC}&year=${anneeMin}`, 10000],
    ['Agent', 'Compteurs des bannettes', agent, '/api/mails/counts', SEUIL_BANNETTE],
    ['Agent', 'Bannette « Mon service »', agent, '/api/mails?box=mon_service', SEUIL_BANNETTE],
    ['Agent', 'Bannette « Moi »', agent, '/api/mails?box=moi', SEUIL_BANNETTE],
    ['Agent', 'Bannette « En copie »', agent, '/api/mails?box=en_copie', SEUIL_BANNETTE],
    ['Agent', 'Bannette « Clos »', agent, '/api/mails?box=clos', SEUIL_BANNETTE],
    ['Agent', 'Recherche globale « subside »', agent, '/api/search?q=subside', SEUIL_BANNETTE],
    ['Agent', 'Tableau de bord', agent, '/api/dashboard', SEUIL_BANNETTE],
  ];
  const out = [];
  out.push(`Mesure sur volume fictif · application ${require('../package.json').version} · ${new Date().toISOString().slice(0, 19)} · ${total} courriers`);
  out.push('Requête | Profil | Statut | Lignes | Médiane | Maximum | Seuil | Résultat');
  let ko = 0;
  const filtre = process.env.VOLUME_FILTRE ? new RegExp(process.env.VOLUME_FILTRE, 'i') : null;
  for (const [profil, label, c, url, seuil] of lignes.filter((l) => !filtre || filtre.test(l[1]))) {
    const first = await c.get(url);
    const t = [];
    let r = first;
    for (let i = 0; i < 7; i++) { const t0 = process.hrtime.bigint(); r = await c.get(url); t.push(ms(t0)); }
    const rows = r.body && Array.isArray(r.body.data) ? r.body.data.length : (r.body && r.body.pagination ? r.body.pagination.total : (r.body ? '-' : `${r.bytes} o`));
    const tot = r.body && r.body.pagination ? `${rows}/${r.body.pagination.total}` : rows;
    const m = median(t);
    const ok = r.status === 200 && Math.max(...t) < seuil;
    if (!ok) ko += 1;
    out.push(`${label} | ${profil} | ${r.status} | ${tot} | ${m.toFixed(0)} ms | ${Math.max(...t).toFixed(0)} ms | ${seuil} ms | ${ok ? 'conforme' : 'ÉCHEC'}`);
  }
  const n = filtre ? lignes.filter((l) => filtre.test(l[1])).length : lignes.length;
  out.push(`Bilan : ${n - ko} conformes sur ${n}`);
  const texte = `${out.join('\n')}\n`;
  if (rapportPath) fs.writeFileSync(rapportPath, texte);
  console.log(texte);
  return ko;
}

async function main(dir) {
  const srv = await demarrer();
  const { getDb, closeDb } = require('../src/database');
  try {
    if (MODE === 'remplir') {
      const deja = getDb().prepare('SELECT count(*) AS n FROM mails').get().n;
      if (deja > 0) refuse(`la base contient déjà ${deja} courriers : « remplir » demande une base neuve`);
      const total = Number(process.argv[3] || 100000);
      if (!Number.isInteger(total) || total < 600 || total > 1000000) refuse('nombre de courriers entre 600 et 1 000 000');
      const nModeles = Number(process.env.VOLUME_MODELES || 300);
      let t = process.hrtime.bigint();
      await modeles(srv.base, nModeles);
      console.log(`[VOLUME] ${nModeles} modèles passés par l'API en ${(ms(t) / 1000).toFixed(1)} s`);
      t = process.hrtime.bigint();
      const { FILES_DIR } = require('../src/config');
      const r = await recopier(total, FILES_DIR);
      console.log(`[VOLUME] Recopie en ${(ms(t) / 1000).toFixed(1)} s : ${r.mails} courriers (${r.ans}), ${r.contacts} contacts, ${r.fichiers} fichiers liés`);
      console.log(`[VOLUME] Lignes liées : ${Object.entries(r.bilan).map(([k, v]) => `${k} ${v}`).join(', ')}`);
      console.log(`[VOLUME] Fichiers des pièces : ${dir}`);
    } else {
      const ko = await mesurer(srv.base, process.argv[3]);
      process.exitCode = ko ? 3 : 0;
    }
  } finally {
    await srv.stop();
    closeDb();
  }
}

module.exports = { garde };
