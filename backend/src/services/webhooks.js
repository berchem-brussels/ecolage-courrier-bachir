/**
 * Webhooks sortants (CDC CI-024, standard 13.4 et 17.6), version 0.8.0, étape 19.
 * L'administrateur abonne l'adresse d'une application métier à des événements du courrier entrant : création, modification, attribution,
 * réponse, clôture, annulation. Chaque envoi est un POST JSON signé (en-tête X-Courrier-Signature : sha256=HMAC-SHA256 du corps avec le
 * secret de l'abonnement). Le secret est montré une seule fois, à la création, et gardé chiffré.
 * Contenu : jamais d'objet, d'expéditeur, de note ni de pièce. Un courrier normal donne son numéro, son statut, son type et son service ;
 * un courrier restreint ou confidentiel ne donne que son numéro (CI-024). L'application abonnée relit le reste par l'API, avec son jeton.
 * Garde-fous : http ou https seulement, sans identifiants dans l'adresse ; aucune redirection suivie ; 5 secondes au plus ; la réponse de
 * l'application n'est jamais gardée ni rendue (seul son code HTTP l'est) ; cinq essais espacés, puis l'envoi est marqué en échec.
 */
const crypto = require('crypto');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { encrypt, decrypt } = require('../crypto-util');
const { STATUS_SQL } = require('./access');

const EVENTS = ['mail.created', 'mail.updated', 'mail.attributed', 'mail.answered', 'mail.closed', 'mail.cancelled'];
const FROM_AUDIT = { 'mail.register': 'mail.created', 'mail.update': 'mail.updated', 'mail.attribute': 'mail.attributed', 'mail.close': 'mail.closed', 'mail.cancel': 'mail.cancelled' };
const BACKOFF_MIN = [1, 5, 30, 120];
const MAX_ATTEMPTS = 5;
const TIMEOUT_MS = 5000;
const COLUMNS = 'w.id, w.name, w.url, w.events_json, w.entity_id, e.code AS entity_code, w.is_active, w.last_status, w.last_at, w.created_at, w.updated_at';

function checkUrl(value) {
  let u;
  try { u = new URL(String(value)); } catch { throw new AppError(400, 'WEBHOOK_URL'); }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || !u.hostname) throw new AppError(400, 'WEBHOOK_URL');
  return u.toString();
}

function checkEvents(events) {
  const list = [...new Set(events || [])];
  if (list.length === 0 || list.some((e) => !EVENTS.includes(e))) throw new AppError(400, 'VALIDATION', ['events']);
  return list;
}

function checkEntity(entityId) {
  if (entityId && !getDb().prepare('SELECT 1 FROM entities WHERE id = ?').get(entityId)) throw new AppError(409, 'REFERENCE_INVALID');
}

const shape = (w) => (w ? { id: w.id, name: w.name, url: w.url, events: JSON.parse(w.events_json), entity_id: w.entity_id, entity_code: w.entity_code, is_active: w.is_active,
  last_status: w.last_status, last_at: w.last_at, created_at: w.created_at, updated_at: w.updated_at } : null);

function load(id) {
  const w = getDb().prepare(`SELECT ${COLUMNS} FROM webhooks w LEFT JOIN entities e ON e.id = w.entity_id WHERE w.id = ? AND w.cancelled_at IS NULL`).get(id);
  if (!w) throw new AppError(404, 'NOT_FOUND');
  return shape(w);
}

function list(user) {
  assertAdmin(user);
  return getDb().prepare(`SELECT ${COLUMNS} FROM webhooks w LEFT JOIN entities e ON e.id = w.entity_id WHERE w.cancelled_at IS NULL ORDER BY w.id`).all().map(shape);
}

function get(user, id) {
  assertAdmin(user);
  const deliveries = getDb().prepare(`SELECT id, event, status, attempts, http_status, error, created_at, done_at FROM webhook_deliveries WHERE webhook_id = ? ORDER BY id DESC LIMIT 50`).all(id);
  return { ...load(id), deliveries };
}

function create(user, data, channel = 'api') {
  assertAdmin(user);
  const url = checkUrl(data.url);
  const events = checkEvents(data.events);
  checkEntity(data.entity_id);
  const secret = `whs_${crypto.randomBytes(32).toString('base64url')}`;
  const r = getDb().prepare('INSERT INTO webhooks (name, url, secret, events_json, entity_id, created_by) VALUES (?, ?, ?, ?, ?, ?)')
    .run(String(data.name).trim(), url, encrypt(secret), JSON.stringify(events), data.entity_id || null, user.id);
  logAudit(user.id, 'webhook.create', 'webhook', r.lastInsertRowid, { events, entity_id: data.entity_id || null }, channel);
  // Le secret n'est rendu qu'ici, une seule fois ; il ne va ni au journal ni dans une autre réponse.
  return { ...load(r.lastInsertRowid), secret };
}

function update(user, id, data, channel = 'api') {
  assertAdmin(user);
  const w = load(id);
  const next = { name: data.name !== undefined ? String(data.name).trim() : w.name, url: data.url !== undefined ? checkUrl(data.url) : w.url,
    events: data.events !== undefined ? checkEvents(data.events) : w.events, is_active: data.is_active !== undefined ? (data.is_active ? 1 : 0) : w.is_active };
  getDb().prepare("UPDATE webhooks SET name = ?, url = ?, events_json = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?")
    .run(next.name, next.url, JSON.stringify(next.events), next.is_active, id);
  logAudit(user.id, 'webhook.update', 'webhook', id, { fields: Object.keys(data) }, channel);
  return load(id);
}

/** Retrait : l'abonnement et son historique restent en base, plus rien ne part. */
function cancel(user, id, channel = 'api') {
  assertAdmin(user);
  load(id);
  getDb().prepare("UPDATE webhooks SET is_active = 0, cancelled_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(id);
  getDb().prepare("UPDATE webhook_deliveries SET status = 'failed', error = 'abonnement retiré', done_at = datetime('now') WHERE webhook_id = ? AND status = 'pending'").run(id);
  logAudit(user.id, 'webhook.cancel', 'webhook', id, {}, channel);
  return { id, cancelled: true };
}

/** Corps d'un événement : jamais de contenu ; un courrier restreint ou confidentiel ne donne que son numéro. */
function payloadFor(event, mailId) {
  const m = getDb().prepare(`SELECT m.id, m.number, m.entity_id, e.code AS entity_code, m.confidentiality, ${STATUS_SQL} AS status, m.type_id, m.service_id, m.received_date, m.due_date
    FROM mails m JOIN entities e ON e.id = m.entity_id WHERE m.id = ?`).get(mailId);
  if (!m) return null;
  const mail = m.confidentiality === 'normal'
    ? { id: m.id, number: m.number, status: m.status, type_id: m.type_id, service_id: m.service_id, received_date: m.received_date, due_date: m.due_date }
    : { number: m.number, limited: true };
  return { entity_id: m.entity_id, body: { event, at: new Date().toISOString(), entity: m.entity_code, mail } };
}

function emit(event, mailId) {
  if (!EVENTS.includes(event)) return 0;
  const db = getDb();
  const p = payloadFor(event, mailId);
  if (!p) return 0;
  const hooks = db.prepare('SELECT id, events_json FROM webhooks WHERE is_active = 1 AND cancelled_at IS NULL AND (entity_id IS NULL OR entity_id = ?)').all(p.entity_id)
    .filter((w) => JSON.parse(w.events_json).includes(event));
  for (const w of hooks) db.prepare('INSERT INTO webhook_deliveries (webhook_id, event, payload_json) VALUES (?, ?, ?)').run(w.id, event, JSON.stringify(p.body));
  if (hooks.length && process.env.APP_TEST_MODE !== '1') setImmediate(() => processDue().catch((e) => console.error('[WEBHOOK]', e.message)));
  return hooks.length;
}

/** Appelé par le journal d'audit après chaque écriture (ordre du standard 7.3 : écriture, journal, webhook). Ne lève jamais. */
function onAudit(action, entityType, entityId) {
  try {
    if (entityType === 'mail' && FROM_AUDIT[action] && entityId) return emit(FROM_AUDIT[action], entityId);
    if (action === 'outgoing.send' && entityId) {
      const o = getDb().prepare('SELECT in_reply_to FROM outgoing_mails WHERE id = ?').get(entityId);
      if (o && o.in_reply_to) return emit('mail.answered', o.in_reply_to);
    }
  } catch (e) { console.error('[WEBHOOK] Événement non mis en file :', e.message); }
  return 0;
}

const sign = (secret, body) => `sha256=${crypto.createHmac('sha256', secret).update(body).digest('hex')}`;

async function post(hook, deliveryId, event, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(hook.url, { method: 'POST', redirect: 'manual', signal: ctl.signal, body,
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'courrier-webhook', 'X-Courrier-Event': event, 'X-Courrier-Delivery': String(deliveryId), 'X-Courrier-Signature': sign(decrypt(hook.secret), body) } });
    // Le corps de la réponse n'est jamais lu : seul le code compte.
    try { await r.body?.cancel(); } catch { /* rien à libérer */ }
    return { ok: r.status >= 200 && r.status < 300, status: r.status, error: r.status >= 200 && r.status < 300 ? null : `HTTP ${r.status}` };
  } catch (e) {
    return { ok: false, status: null, error: e.name === 'AbortError' ? 'délai dépassé' : 'adresse injoignable' };
  } finally { clearTimeout(timer); }
}

function record(hookId, deliveryId, attempts, res) {
  const db = getDb();
  if (res.ok) db.prepare("UPDATE webhook_deliveries SET status = 'ok', attempts = ?, http_status = ?, error = NULL, done_at = datetime('now') WHERE id = ?").run(attempts, res.status, deliveryId);
  else if (attempts >= MAX_ATTEMPTS) db.prepare("UPDATE webhook_deliveries SET status = 'failed', attempts = ?, http_status = ?, error = ?, done_at = datetime('now') WHERE id = ?").run(attempts, res.status, res.error, deliveryId);
  else db.prepare("UPDATE webhook_deliveries SET attempts = ?, http_status = ?, error = ?, next_at = datetime('now', ?) WHERE id = ?").run(attempts, res.status, res.error, `+${BACKOFF_MIN[attempts - 1] || 120} minutes`, deliveryId);
  db.prepare("UPDATE webhooks SET last_status = ?, last_at = datetime('now') WHERE id = ?").run(res.ok ? `ok ${res.status}` : `échec ${res.error}`, hookId);
}

let running = false;
/** Envoie ce qui est dû (20 au plus par passage). Un seul passage à la fois. */
async function processDue() {
  if (running) return 0;
  running = true;
  let sent = 0;
  try {
    const db = getDb();
    const due = db.prepare(`SELECT d.id, d.webhook_id, d.event, d.payload_json, d.attempts, w.url, w.secret FROM webhook_deliveries d JOIN webhooks w ON w.id = d.webhook_id
      WHERE d.status = 'pending' AND d.next_at <= datetime('now') AND w.is_active = 1 AND w.cancelled_at IS NULL ORDER BY d.id LIMIT 20`).all();
    for (const d of due) {
      const res = await post(d, d.id, d.event, d.payload_json);
      record(d.webhook_id, d.id, d.attempts + 1, res);
      sent += 1;
    }
  } finally { running = false; }
  return sent;
}

/** Essai : un événement « ping » envoyé tout de suite ; le résultat (code HTTP ou raison) est rendu, jamais le corps de la réponse. */
async function test(user, id, channel = 'api') {
  assertAdmin(user);
  load(id);
  const db = getDb();
  const hook = db.prepare('SELECT id, url, secret FROM webhooks WHERE id = ?').get(id);
  const body = JSON.stringify({ event: 'ping', at: new Date().toISOString() });
  const r = db.prepare("INSERT INTO webhook_deliveries (webhook_id, event, payload_json, attempts) VALUES (?, 'ping', ?, ?)").run(id, body, MAX_ATTEMPTS - 1);
  const res = await post(hook, r.lastInsertRowid, 'ping', body);
  record(id, r.lastInsertRowid, MAX_ATTEMPTS, res);
  logAudit(user.id, 'webhook.test', 'webhook', id, { ok: res.ok, http_status: res.status }, channel);
  return { ok: res.ok, http_status: res.status, error: res.error };
}

/** Historique : 30 jours gardés (purge quotidienne). */
function purge() {
  return getDb().prepare("DELETE FROM webhook_deliveries WHERE status <> 'pending' AND created_at < datetime('now', '-30 days')").run().changes;
}

module.exports = { EVENTS, list, get, create, update, cancel, emit, onAudit, processDue, test, purge, sign };
