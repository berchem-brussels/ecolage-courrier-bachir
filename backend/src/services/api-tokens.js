/**
 * Jetons des applications tierces et webhooks entrants (CDC CA-008, CI-025, standard 7.3 et 17.6), version 0.8.0, étapes 19 et 21.
 * L'administrateur crée un jeton pour une application métier : un nom, une entité, des droits choisis dans une liste fermée. Le jeton est
 * montré une seule fois ; la base n'en garde que l'empreinte. Il se révoque d'un clic ; chaque appel est noté dans son journal.
 * Un jeton n'ouvre que les routes /api/integration, jamais l'API des personnes ni le MCP, et ne lit jamais de contenu : ni objet, ni
 * expéditeur, ni note, ni pièce (l'administrateur qui crée le jeton n'a pas droit au contenu du courrier ; son jeton non plus).
 * Il n'agit que sur les courriers de son entité au niveau normal : un courrier restreint, confidentiel, annulé ou d'une autre entité
 * répond « introuvable », comme un numéro inconnu.
 */
const crypto = require('crypto');
const { JWT_SECRET } = require('../config');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { STATUS_SQL } = require('./access');
const { notify } = require('./notifications');
const links = require('./links');

const SCOPES = ['mails:read', 'mails:comment', 'mails:treated', 'mails:link'];
const PREFIX = 'crt_';
const hash = (token) => crypto.createHmac('sha256', JWT_SECRET).update(String(token)).digest('hex');
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

const COLUMNS = 't.id, t.name, t.prefix, t.entity_id, e.code AS entity_code, t.scopes_json, t.created_at, t.last_used_at, t.revoked_at';
const shape = (t) => ({ id: t.id, name: t.name, prefix: t.prefix, entity_id: t.entity_id, entity_code: t.entity_code, scopes: JSON.parse(t.scopes_json), created_at: t.created_at, last_used_at: t.last_used_at, revoked_at: t.revoked_at });

function list(user) {
  assertAdmin(user);
  return getDb().prepare(`SELECT ${COLUMNS} FROM api_tokens t JOIN entities e ON e.id = t.entity_id ORDER BY t.id DESC`).all().map(shape);
}

function load(id) {
  const t = getDb().prepare(`SELECT ${COLUMNS} FROM api_tokens t JOIN entities e ON e.id = t.entity_id WHERE t.id = ?`).get(id);
  if (!t) throw new AppError(404, 'NOT_FOUND');
  return shape(t);
}

/** Jeton et son journal (200 derniers appels) : l'action, le code de réponse et le numéro du courrier, jamais de contenu. */
function get(user, id) {
  assertAdmin(user);
  const calls = getDb().prepare(`SELECT c.id, c.action, c.status, c.created_at, m.number AS mail_number FROM api_token_calls c LEFT JOIN mails m ON m.id = c.mail_id
    WHERE c.token_id = ? ORDER BY c.id DESC LIMIT 200`).all(id);
  return { ...load(id), calls };
}

function create(user, data, channel = 'api') {
  assertAdmin(user);
  const scopes = [...new Set(data.scopes || [])];
  if (scopes.length === 0 || scopes.some((s) => !SCOPES.includes(s))) throw new AppError(400, 'VALIDATION', ['scopes']);
  const db = getDb();
  if (!db.prepare('SELECT 1 FROM entities WHERE id = ? AND is_active = 1').get(data.entity_id)) throw new AppError(409, 'REFERENCE_INVALID');
  const token = `${PREFIX}${crypto.randomBytes(32).toString('base64url')}`;
  const r = db.prepare('INSERT INTO api_tokens (name, token_hash, prefix, entity_id, scopes_json, created_by) VALUES (?, ?, ?, ?, ?, ?)')
    .run(clean(data.name), hash(token), token.slice(0, 8), data.entity_id, JSON.stringify(scopes), user.id);
  logAudit(user.id, 'api_token.create', 'api_token', r.lastInsertRowid, { entity_id: data.entity_id, scopes }, channel);
  // Le jeton n'est rendu qu'ici, une seule fois.
  return { ...load(r.lastInsertRowid), token };
}

function revoke(user, id, channel = 'api') {
  assertAdmin(user);
  const t = load(id);
  if (t.revoked_at) throw new AppError(409, 'CANCELLED');
  getDb().prepare("UPDATE api_tokens SET revoked_at = datetime('now'), revoked_by = ? WHERE id = ?").run(user.id, id);
  logAudit(user.id, 'api_token.revoke', 'api_token', id, {}, channel);
  return load(id);
}

/** Identité d'une application d'après son jeton ; null si le jeton est inconnu ou révoqué. */
function authenticate(token) {
  if (typeof token !== 'string' || !token.startsWith(PREFIX) || token.length > 200) return null;
  const t = getDb().prepare('SELECT id, name, entity_id, scopes_json FROM api_tokens WHERE token_hash = ? AND revoked_at IS NULL').get(hash(token));
  if (!t) return null;
  getDb().prepare("UPDATE api_tokens SET last_used_at = datetime('now') WHERE id = ?").run(t.id);
  return { id: t.id, name: t.name, entity_id: t.entity_id, scopes: JSON.parse(t.scopes_json) };
}

const journal = (app, action, mailId, status) => getDb().prepare('INSERT INTO api_token_calls (token_id, action, mail_id, status) VALUES (?, ?, ?, ?)').run(app.id, action, mailId || null, status);

/** Courrier visé par son numéro : de l'entité du jeton, au niveau normal, non annulé ; sinon « introuvable ». */
function target(app, scope, action, number) {
  if (!app.scopes.includes(scope)) { journal(app, action, null, 403); throw new AppError(403, 'FORBIDDEN'); }
  const m = getDb().prepare(`SELECT m.id, m.number, m.entity_id, m.confidentiality, ${STATUS_SQL} AS status, m.type_id, m.service_id, m.agent_id, m.received_date, m.due_date
    FROM mails m WHERE m.number = ? AND m.entity_id = ?`).get(String(number), app.entity_id);
  if (!m || m.confidentiality !== 'normal' || m.status === 'annule') { journal(app, action, null, 404); throw new AppError(404, 'NOT_FOUND'); }
  return m;
}

/** Personnes prévenues d'une note d'application : l'agent nommé, sinon les membres du service traitant. */
function recipients(m) {
  if (m.agent_id) return [m.agent_id];
  if (!m.service_id) return [];
  return getDb().prepare('SELECT user_id FROM user_services WHERE service_id = ? AND entity_id = ?').all(m.service_id, m.entity_id).map((r) => r.user_id);
}

function readMail(app, number) {
  const m = target(app, 'mails:read', 'read', number);
  journal(app, 'read', m.id, 200);
  return { number: m.number, status: m.status, type_id: m.type_id, service_id: m.service_id, received_date: m.received_date, due_date: m.due_date };
}

function note(app, number, kind, body) {
  const action = kind === 'traite' ? 'treated' : 'comment';
  const m = target(app, kind === 'traite' ? 'mails:treated' : 'mails:comment', action, number);
  const text = clean(body);
  if (kind === 'commentaire' && !text) { journal(app, action, m.id, 400); throw new AppError(400, 'VALIDATION', ['text']); }
  const db = getDb();
  if (kind === 'traite' && db.prepare("SELECT 1 FROM mail_app_notes WHERE mail_id = ? AND api_token_id = ? AND kind = 'traite'").get(m.id, app.id)) { journal(app, action, m.id, 409); throw new AppError(409, 'DUPLICATE'); }
  const r = db.prepare('INSERT INTO mail_app_notes (mail_id, api_token_id, kind, body) VALUES (?, ?, ?, ?)').run(m.id, app.id, kind, text || null);
  // « Traité » est une information pour le service : la clôture reste le geste d'une personne (motif choisi, CE-073).
  notify(recipients(m), m.id, 'commente', null);
  logAudit(null, `integration.${action}`, 'mail', m.id, { api_token_id: app.id, number: m.number }, 'app');
  journal(app, action, m.id, 201);
  return { id: r.lastInsertRowid, number: m.number, kind };
}

function link(app, number, data) {
  const m = target(app, 'mails:link', 'link', number);
  const kind = data.kind;
  const reference = clean(data.reference);
  if (!links.KINDS.includes(kind) || kind === 'courrier' || !reference) { journal(app, 'link', m.id, 400); throw new AppError(400, 'VALIDATION', ['kind', 'reference']); }
  let url;
  try { url = links.checkUrl(clean(data.url)); } catch (e) { journal(app, 'link', m.id, 400); throw e; }
  const db = getDb();
  if (db.prepare('SELECT 1 FROM mail_links WHERE mail_id = ? AND kind = ? AND reference = ? AND cancelled_at IS NULL').get(m.id, kind, reference)) { journal(app, 'link', m.id, 409); throw new AppError(409, 'DUPLICATE'); }
  const r = db.prepare('INSERT INTO mail_links (mail_id, kind, reference, label, url, api_token_id) VALUES (?, ?, ?, ?, ?, ?)').run(m.id, kind, reference, clean(data.label) || null, url, app.id);
  logAudit(null, 'integration.link', 'mail', m.id, { api_token_id: app.id, number: m.number, kind }, 'app');
  journal(app, 'link', m.id, 201);
  return { id: r.lastInsertRowid, number: m.number, kind, reference };
}

module.exports = { SCOPES, PREFIX, list, get, create, revoke, authenticate, readMail, note, link };
