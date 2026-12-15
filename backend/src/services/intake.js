/**
 * Relève du courrier électronique et des copieurs (CDC CE-022 à CE-027, CE-030, CG-012, CI-002), version 0.7.0, étape 12.
 * - Boîtes partagées Microsoft 365 par l'API Graph (appels fetch, standard 4.2), avec une inscription d'application Entra en flux
 *   « client credentials » limitée aux boîtes réglées (stratégie d'accès d'application Exchange, à poser par le service informatique).
 *   Chaque courriel non lu entre dans la file « À enregistrer » de l'entité de sa boîte : son texte devient une pièce PDF (expéditeur, date,
 *   objet, corps), chaque pièce jointe acceptée devient une pièce ; une pièce jointe refusée reste notée avec sa raison (CE-030). Le courriel
 *   est marqué lu ; à l'enregistrement ou au rejet, il est rangé dans le dossier réglé de la boîte, jamais supprimé (CE-023).
 * - Boîte « transfert » (CE-026) : l'agent qui transfère depuis Outlook est reconnu par son adresse ; l'expéditeur d'origine est lu dans le
 *   transfert (« De : », « From: », « Van: »).
 * - Copieurs (CE-024) : dossier de dépôt DEPOT_DIR/<code de l'entité>/ (volume ou dossier réseau monté) ; chaque PDF ou image entre dans
 *   la file de l'entité, puis le fichier est rangé dans « traites/ ». Un copieur qui envoie par courriel passe par une boîte partagée.
 * - Doublon probable (CE-027) : même pièce (empreinte) ou même expéditeur et même objet dans la période réglée ; signalé, jamais bloquant.
 * - Purge (CG-012) : la file et les rejets plus vieux que la durée réglée (31 jours par défaut) perdent leur contenu ; la trace reste.
 * Tout est éteint tant que l'administrateur n'a pas réglé et allumé la relève. Le secret n'est jamais rendu par l'API.
 */
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { getSetting, setSetting, isSet } = require('../settings');
const { DEPOT_DIR } = require('../config');
const pieces = require('./pieces');

const GRAPH = () => (process.env.GRAPH_BASE_URL || 'https://graph.microsoft.com').replace(/\/$/, '');
const LOGIN = () => (process.env.GRAPH_LOGIN_URL || 'https://login.microsoftonline.com').replace(/\/$/, '');
const KINDS = ['courrier', 'transfert', 'copieur'];
// Adresse de boîte : contrôle sans expression régulière à retours arrière (alerte CodeQL js/polynomial-redos de la 0.7.0).
function isEmail(v) {
  const s = String(v || '');
  if (s.length < 5 || s.length > 200 || /\s/.test(s)) return false;
  const at = s.indexOf('@');
  if (at < 1 || at !== s.lastIndexOf('@')) return false;
  const domain = s.slice(at + 1);
  const dot = domain.lastIndexOf('.');
  return dot > 0 && dot < domain.length - 1;
}
let token = null;

// ---------------------------------------------------------------- réglages

function mailboxes() {
  try { const v = JSON.parse(getSetting('intake.mailboxes') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

function view(user) {
  assertAdmin(user);
  return {
    enabled: getSetting('intake.enabled') === '1', tenant_id: getSetting('intake.tenant_id'), client_id: getSetting('intake.client_id'),
    secret_set: isSet('intake.client_secret'), mailboxes: mailboxes(), depot_enabled: getSetting('intake.depot_enabled') === '1', depot_dir: DEPOT_DIR,
    dedup_days: Number(getSetting('intake.dedup_days')) || 30, purge_days: Number(getSetting('intake.purge_days')) || 31,
    queue: getDb().prepare("SELECT source, status, COUNT(*) AS n FROM inbound_emails GROUP BY source, status").all(),
  };
}

function update(user, data, channel = 'api') {
  assertAdmin(user);
  const db = getDb();
  if (data.mailboxes !== undefined) {
    const seen = new Set();
    for (const b of data.mailboxes) {
      if (!isEmail(String(b.address || '')) || !KINDS.includes(b.kind) || seen.has(b.address.toLowerCase())) throw new AppError(400, 'VALIDATION', ['mailboxes']);
      seen.add(b.address.toLowerCase());
      if (!db.prepare('SELECT 1 AS x FROM entities WHERE id = ? AND is_active = 1').get(b.entity_id)) throw new AppError(409, 'REFERENCE_INVALID', ['mailboxes.entity_id']);
    }
  }
  const changed = [];
  const put = (field, key, v) => { if (v !== undefined) { setSetting(key, v); changed.push(field); } };
  put('enabled', 'intake.enabled', data.enabled === undefined ? undefined : (data.enabled ? '1' : '0'));
  put('tenant_id', 'intake.tenant_id', data.tenant_id === undefined ? undefined : String(data.tenant_id).trim());
  put('client_id', 'intake.client_id', data.client_id === undefined ? undefined : String(data.client_id).trim());
  if (data.client_secret) { setSetting('intake.client_secret', String(data.client_secret)); changed.push('client_secret'); }
  put('mailboxes', 'intake.mailboxes', data.mailboxes === undefined ? undefined : JSON.stringify(data.mailboxes.map((b) => ({ address: b.address.trim().toLowerCase(), entity_id: b.entity_id, kind: b.kind, folder: (b.folder || 'Courrier enregistré').trim() }))));
  put('depot_enabled', 'intake.depot_enabled', data.depot_enabled === undefined ? undefined : (data.depot_enabled ? '1' : '0'));
  put('dedup_days', 'intake.dedup_days', data.dedup_days === undefined ? undefined : String(data.dedup_days));
  put('purge_days', 'intake.purge_days', data.purge_days === undefined ? undefined : String(data.purge_days));
  token = null;
  // Le journal note les champs changés, jamais le secret.
  if (changed.length) logAudit(user.id, 'intake.settings', 'settings', null, { fields: changed }, channel);
  return view(user);
}

const graphReady = () => !!(getSetting('intake.tenant_id') && getSetting('intake.client_id') && isSet('intake.client_secret'));

// ---------------------------------------------------------------- Graph

async function getToken() {
  if (token && token.exp > Date.now() + 60000) return token.value;
  const body = new URLSearchParams({ client_id: getSetting('intake.client_id'), client_secret: getSetting('intake.client_secret'), grant_type: 'client_credentials', scope: 'https://graph.microsoft.com/.default' });
  const r = await fetch(`${LOGIN()}/${encodeURIComponent(getSetting('intake.tenant_id'))}/oauth2/v2.0/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  if (!r.ok) throw new AppError(502, 'GRAPH_AUTH', [`HTTP ${r.status}`]);
  const j = await r.json();
  token = { value: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return token.value;
}

async function graph(method, url, body) {
  const t = await getToken();
  const r = await fetch(`${GRAPH()}/v1.0${url}`, { method, headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw new AppError(502, 'GRAPH_ERROR', [`${method} ${url.split('?')[0]} : HTTP ${r.status}`]);
  return r.status === 204 ? null : r.json();
}

/** Essai de connexion (bouton « Tester ») : jeton, puis lecture du nombre de courriels non lus de chaque boîte. */
async function test(user) {
  assertAdmin(user);
  if (!graphReady()) throw new AppError(409, 'INTAKE_NOT_CONFIGURED');
  token = null;
  const out = [];
  await getToken();
  for (const b of mailboxes().filter((x) => x.kind !== 'copieur' || x.address)) {
    try {
      const j = await graph('GET', `/users/${encodeURIComponent(b.address)}/mailFolders/inbox?$select=unreadItemCount,totalItemCount`);
      out.push({ address: b.address, ok: true, unread: j.unreadItemCount, total: j.totalItemCount });
    } catch (e) { out.push({ address: b.address, ok: false, error: e.details ? e.details.join(' ') : e.message }); }
  }
  logAudit(user.id, 'intake.test', 'settings', null, { mailboxes: out.length, ok: out.filter((x) => x.ok).length }, 'api');
  return { ok: out.every((x) => x.ok), mailboxes: out };
}

// ---------------------------------------------------------------- texte du courriel en PDF

// Texte brut du corps HTML, pour le PDF (jamais réaffiché en HTML) : lecture caractère par caractère, sans nettoyage par expressions
// régulières (alertes CodeQL js/incomplete-multi-character-sanitization de la 0.7.0) ; entités décodées en un seul passage.
const BLOCK_END = new Set(['p', 'div', 'tr', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const ENTITIES = { nbsp: ' ', lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' };
function htmlToText(html) {
  const s = String(html || '');
  const low = s.toLowerCase();
  let out = '';
  let i = 0;
  while (i < s.length) {
    if (s[i] !== '<') { out += s[i]; i += 1; continue; }
    const end = s.indexOf('>', i);
    if (end === -1) break;
    const tag = low.slice(i + 1, end).trim();
    const closing = tag.startsWith('/');
    const name = (closing ? tag.slice(1) : tag).split(/[\s/]/)[0];
    if (!closing && (name === 'script' || name === 'style')) {
      const close = low.indexOf(`</${name}`, end);
      const closeEnd = close === -1 ? -1 : s.indexOf('>', close);
      i = closeEnd === -1 ? s.length : closeEnd + 1;
      continue;
    }
    if (name === 'br' || (closing && BLOCK_END.has(name))) out += '\n';
    i = end + 1;
  }
  return out.replace(/&(nbsp|lt|gt|quot|#39|amp);/g, (m, e) => ENTITIES[e])
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function emailPdf({ from, to, date, subject, body, refused }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: 56, bottom: 56, left: 56, right: 56 }, info: { Title: 'Courriel' } });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const line = (k, v) => { doc.font('Helvetica-Bold').fontSize(10).text(`${k} `, { continued: true }); doc.font('Helvetica').text(v || '-'); };
    line('De :', from); line('À :', to); line('Date :', date); line('Objet :', subject);
    if (refused && refused.length) line('Pièces jointes refusées :', refused.map((r) => `${r.name} (${r.reason})`).join(', '));
    doc.moveDown().moveTo(56, doc.y).lineTo(539, doc.y).stroke().moveDown();
    doc.font('Helvetica').fontSize(10).text(String(body || '').slice(0, 200000) || '(courriel sans texte)');
    doc.end();
  });
}

// ---------------------------------------------------------------- transfert depuis Outlook (CE-026)

const stripPrefix = (s) => String(s || '').replace(/^\s*((tr|fw|fwd|wg)\s*:\s*)+/i, '').trim();

function parseForward(text) {
  const m = /^(?:De|From|Van)\s*:\s*(.*?)\s*<([^>\s]+@[^>\s]+)>/mi.exec(text) || /^(?:De|From|Van)\s*:\s*()([^\s<>]+@[^\s<>]+)/mi.exec(text);
  return m ? { name: m[1].replace(/["']/g, '').trim() || null, address: m[2].toLowerCase() } : null;
}

// ---------------------------------------------------------------- relève d'une boîte

async function intakeMessage(b, msg) {
  const db = getDb();
  if (db.prepare('SELECT 1 AS x FROM inbound_emails WHERE mailbox = ? AND external_id = ?').get(b.address, msg.id)) return null;
  const dedup = Number(getSetting('intake.dedup_days')) || 30;
  const body = msg.body && msg.body.contentType === 'html' ? htmlToText(msg.body.content) : String((msg.body && msg.body.content) || '');
  let fromAddr = String((msg.from && msg.from.emailAddress && msg.from.emailAddress.address) || '').toLowerCase();
  let fromName = (msg.from && msg.from.emailAddress && msg.from.emailAddress.name) || null;
  let forwardedBy = null;
  let subject = String(msg.subject || '').slice(0, 500);
  if (b.kind === 'transfert') {
    const agent = db.prepare('SELECT id FROM users WHERE lower(email) = ? AND is_active = 1').get(fromAddr);
    forwardedBy = agent ? agent.id : null;
    const orig = parseForward(body);
    if (orig) { fromAddr = orig.address; fromName = orig.name; }
    subject = stripPrefix(subject);
  }
  const attachments = [];
  if (msg.hasAttachments) {
    const j = await graph('GET', `/users/${encodeURIComponent(b.address)}/messages/${encodeURIComponent(msg.id)}/attachments`);
    for (const a of (j && j.value) || []) {
      if (a['@odata.type'] === '#microsoft.graph.fileAttachment' && !a.isInline) attachments.push({ name: a.name || 'piece-jointe', buffer: Buffer.from(a.contentBytes || '', 'base64') });
    }
  }
  const twin = db.prepare(`SELECT ie.id, m.number FROM inbound_emails ie LEFT JOIN mails m ON m.id = ie.mail_id WHERE ie.entity_id = ? AND ie.from_address = ? AND ie.subject = ?
    AND ie.created_at >= datetime('now', ?) ORDER BY ie.id LIMIT 1`).get(b.entity_id, fromAddr, subject, `-${dedup} days`);
  const r = db.prepare(`INSERT INTO inbound_emails (entity_id, source, mailbox, external_id, from_address, from_name, forwarded_by, subject, received_at, body_text, duplicate_hint)
    VALUES (?, 'graph', ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(b.entity_id, b.address, msg.id, fromAddr || null, fromName, forwardedBy, subject, msg.receivedDateTime || null, body.slice(0, 200000),
    twin ? (twin.number || `courriel:${twin.id}`) : null);
  const inboundId = Number(r.lastInsertRowid);
  // Contrôle des pièces jointes avant tout dépôt, pour que le texte du courriel (première pièce) liste les refus.
  const { maxBytes } = pieces.limits();
  const refused = [];
  const accepted = [];
  for (const a of attachments) {
    const type = pieces.detectType(a.buffer.subarray(0, 16));
    const reason = a.buffer.length === 0 ? 'FILE_EMPTY' : (a.buffer.length > maxBytes ? 'FILE_TOO_LARGE' : (type === 'tiff' ? 'FILE_TIFF' : (!type ? 'FILE_TYPE' : null)));
    if (reason) refused.push({ name: a.name, reason }); else accepted.push(a);
  }
  const pdf = await emailPdf({ from: fromName ? `${fromName} <${fromAddr}>` : fromAddr, to: b.address, date: msg.receivedDateTime, subject, body, refused });
  pieces.storeSystem(b.entity_id, pdf, `courriel-${(msg.receivedDateTime || '').slice(0, 10) || 'sans-date'}.pdf`, { source: 'courriel', inbound_email_id: inboundId, dedupDays: dedup });
  const stored = [];
  for (const a of accepted) {
    const res = pieces.storeSystem(b.entity_id, a.buffer, a.name, { source: 'courriel', inbound_email_id: inboundId, dedupDays: dedup });
    if (res.refused) refused.push({ name: a.name, reason: res.refused }); else stored.push(res.id);
  }
  if (refused.length) db.prepare('UPDATE inbound_emails SET refused_json = ? WHERE id = ?').run(JSON.stringify(refused), inboundId);
  await graph('PATCH', `/users/${encodeURIComponent(b.address)}/messages/${encodeURIComponent(msg.id)}`, { isRead: true });
  logAudit(null, 'intake.email', 'inbound_email', inboundId, { entity_id: b.entity_id, mailbox: b.address, pieces: stored.length + 1, refused: refused.length, forwarded: !!forwardedBy, duplicate: !!twin }, 'job');
  return inboundId;
}

async function pollMailbox(b) {
  const j = await graph('GET', `/users/${encodeURIComponent(b.address)}/mailFolders/inbox/messages?$filter=isRead eq false&$top=25&$orderby=receivedDateTime&$select=id,subject,from,receivedDateTime,body,hasAttachments`);
  let n = 0;
  for (const msg of (j && j.value) || []) if (await intakeMessage(b, msg)) n += 1;
  return n;
}

/** Range dans le dossier réglé les courriels enregistrés ou rejetés (CE-023) ; crée le dossier s'il n'existe pas. */
async function fileDone() {
  const db = getDb();
  const rows = db.prepare("SELECT id, mailbox, external_id FROM inbound_emails WHERE source = 'graph' AND status IN ('enregistre', 'rejete') AND filed_at IS NULL ORDER BY id LIMIT 50").all();
  const folders = {};
  let n = 0;
  for (const row of rows) {
    const b = mailboxes().find((x) => x.address === row.mailbox);
    if (!b) continue;
    const key = `${b.address}|${b.folder}`;
    if (!folders[key]) {
      const name = b.folder || 'Courrier enregistré';
      const list = await graph('GET', `/users/${encodeURIComponent(b.address)}/mailFolders/inbox/childFolders?$filter=displayName eq '${name.replace(/'/g, "''")}'`);
      folders[key] = list && list.value && list.value[0] ? list.value[0].id
        : (await graph('POST', `/users/${encodeURIComponent(b.address)}/mailFolders/inbox/childFolders`, { displayName: name })).id;
    }
    await graph('POST', `/users/${encodeURIComponent(b.address)}/messages/${encodeURIComponent(row.external_id)}/move`, { destinationId: folders[key] });
    db.prepare("UPDATE inbound_emails SET filed_at = datetime('now') WHERE id = ?").run(row.id);
    n += 1;
  }
  return n;
}

// ---------------------------------------------------------------- copieurs (dossier de dépôt)

function scanDepot() {
  if (getSetting('intake.depot_enabled') !== '1') return 0;
  const db = getDb();
  const dedup = Number(getSetting('intake.dedup_days')) || 30;
  let n = 0;
  for (const e of db.prepare('SELECT id, code FROM entities WHERE is_active = 1').all()) {
    const dir = path.join(DEPOT_DIR, e.code);
    if (!fs.existsSync(dir)) continue;
    const done = path.join(dir, 'traites');
    for (const f of fs.readdirSync(dir)) {
      const full = path.join(dir, f);
      // Seuls les fichiers ordinaires posés directement dans le dossier de l'entité (ni sous-dossier ni lien symbolique), terminés depuis au moins une minute.
      let st;
      try { st = fs.lstatSync(full); } catch { continue; }
      if (!st.isFile() || f.startsWith('.') || Date.now() - st.mtimeMs < 60000) continue;
      const res = pieces.storeSystem(e.id, fs.readFileSync(full), f, { source: 'copieur', dedupDays: dedup });
      fs.mkdirSync(done, { recursive: true });
      const target = path.join(done, `${new Date().toISOString().replace(/[:.]/g, '-')}-${res.refused ? 'refuse-' : ''}${path.basename(f)}`);
      fs.renameSync(full, target);
      if (res.refused) logAudit(null, 'intake.depot_refused', 'entity', e.id, { reason: res.refused }, 'job'); else n += 1;
    }
  }
  return n;
}

// ---------------------------------------------------------------- enregistrement, purge

/** Après l'enregistrement d'un courrier : origine (courriel, copieur) et courriel marqué « enregistré » pour être rangé. */
function afterRegister(mailId, pieceIds) {
  if (!pieceIds || !pieceIds.length) return;
  const db = getDb();
  const clause = pieceIds.map(() => '?').join(', ');
  const rows = db.prepare(`SELECT DISTINCT source, inbound_email_id FROM pieces WHERE id IN (${clause})`).all(...pieceIds);
  const origin = rows.some((r) => r.source === 'courriel') ? 'courriel' : (rows.some((r) => r.source === 'copieur') ? 'copieur' : null);
  if (origin) db.prepare('UPDATE mails SET origin = ? WHERE id = ?').run(origin, mailId);
  for (const r of rows.filter((x) => x.inbound_email_id)) {
    db.prepare("UPDATE inbound_emails SET status = 'enregistre', mail_id = ?, updated_at = datetime('now') WHERE id = ? AND status = 'a_enregistrer'").run(mailId, r.inbound_email_id);
  }
}

/** Purge de la file (CG-012) : fichiers effacés, nom remplacé, trace gardée ; courriels vidés de leur contenu. */
function purge({ force = false } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  if (!force && getSetting('intake.last_purge') === today) return null;
  const days = Number(getSetting('intake.purge_days')) || 31;
  const db = getDb();
  const old = db.prepare(`SELECT id, storage_name, status FROM pieces WHERE status IN ('a_enregistrer', 'rejetee') AND purged_at IS NULL AND created_at < datetime('now', ?)`).all(`-${days} days`);
  for (const p of old) {
    fs.rmSync(pieces.absolutePath(p.storage_name), { force: true });
    db.prepare(`UPDATE pieces SET status = 'rejetee', reject_reason = CASE WHEN status = 'a_enregistrer' THEN ? ELSE reject_reason END, original_name = 'fichier purgé', purged_at = datetime('now') WHERE id = ?`)
      .run(`Purge automatique après ${days} jours dans la file`, p.id);
  }
  const mails = db.prepare(`UPDATE inbound_emails SET status = 'purge', subject = NULL, body_text = NULL, from_address = NULL, from_name = NULL, refused_json = NULL, updated_at = datetime('now')
    WHERE status IN ('a_enregistrer', 'rejete') AND created_at < datetime('now', ?)`).run(`-${days} days`).changes;
  setSetting('intake.last_purge', today);
  if (old.length || mails) logAudit(null, 'intake.purge', 'pieces', null, { pieces: old.length, emails: mails, days }, 'job');
  return { pieces: old.length, emails: mails };
}

/** Passage de la tâche planifiée : relève des boîtes, rangement, copieurs, purge quotidienne. Une boîte en erreur n'arrête pas les autres. */
async function run() {
  const out = { emails: 0, filed: 0, depot: 0, errors: [] };
  if (getSetting('intake.enabled') === '1' && graphReady()) {
    for (const b of mailboxes()) {
      try { out.emails += await pollMailbox(b); } catch (e) { out.errors.push(`${b.address} : ${e.details ? e.details.join(' ') : e.message}`); }
    }
    try { out.filed = await fileDone(); } catch (e) { out.errors.push(`rangement : ${e.details ? e.details.join(' ') : e.message}`); }
  }
  try { out.depot = scanDepot(); } catch (e) { out.errors.push(`dépôt : ${e.message}`); }
  out.purge = purge();
  if (out.errors.length) console.error('[RELEVE]', out.errors.join(' | '));
  return out;
}

/** Relève à la demande (bouton « Relever maintenant »), administrateur. */
async function runNow(user) {
  assertAdmin(user);
  const out = await run();
  logAudit(user.id, 'intake.run', 'settings', null, { emails: out.emails, filed: out.filed, depot: out.depot, errors: out.errors.length }, 'api');
  return out;
}

module.exports = { view, update, test, run, runNow, afterRegister, purge, scanDepot, parseForward, htmlToText, stripPrefix, KINDS };
