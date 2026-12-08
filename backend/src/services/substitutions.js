/**
 * Suppléances (version 0.6.0, CDC CE-003) : pendant une période, une personne remplace une personne absente dans une entité. Le suppléant
 * voit les bannettes de l'absent (son service, ses courriers nommés, les copies, les clos) et agit comme un agent ; l'historique de chaque
 * courrier note qu'il agit en suppléance et pour qui. Deux limites écrites : la suppléance donne les droits d'un agent, jamais ceux d'un
 * responsable de service (rôle par entité : le copier élargirait les droits du suppléant sur ses propres services) ; elle n'ouvre ni les
 * courriers restreints ni les plis confidentiels, réservés aux personnes désignées (CR-001 à CR-005). Elle n'est pas transitive : un
 * suppléant ne transmet pas ce qu'il remplace. Les rôles de l'absent se lisent en base, jamais dans la session de quelqu'un d'autre.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { todayInInstance } = require('../instance');
const rights = require('../rights');

const MAX_DAYS = 366;
const WORK_ROLES = ['agent', 'chef_service'];
const ANY_ROLE = ['agent', 'chef_service', 'secretariat', 'gestionnaire'];
const dayDiff = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

function hasOwnRole(userId, entityId, roles) {
  const clause = `AND role IN (${roles.map(() => '?').join(', ')})`;
  return !!getDb().prepare(`SELECT 1 FROM user_roles WHERE user_id = ? AND entity_id = ? ${clause}`).get(userId, entityId, ...roles);
}

/** Suppléances en cours de cette personne comme suppléante, pour des absents actifs qui ont un rôle d'agent dans l'entité. */
function currentFor(userId) {
  const today = todayInInstance();
  return getDb().prepare(`SELECT s.id, s.entity_id, e.code AS entity_code, s.absent_id, a.first_name, a.last_name, s.starts_on, s.ends_on
    FROM substitutions s JOIN users a ON a.id = s.absent_id AND a.is_active = 1 JOIN entities e ON e.id = s.entity_id
    WHERE s.substitute_id = ? AND s.cancelled_at IS NULL AND s.starts_on <= ? AND s.ends_on >= ? ORDER BY s.ends_on, s.id`).all(userId, today, today)
    .filter((s) => hasOwnRole(s.absent_id, s.entity_id, WORK_ROLES));
}

/** Pour le chargement de la personne à chaque requête : qui elle remplace, et le rôle d'agent emprunté dans chaque entité. */
function activeFor(userId) {
  const rows = currentFor(userId);
  return { acting: rows.map((s) => ({ absent_id: s.absent_id, entity_id: s.entity_id })), borrowed: [...new Set(rows.map((s) => s.entity_id))].map((entity_id) => ({ entity_id, role: 'agent' })) };
}

const statusOf = (s, today) => (s.cancelled_at ? 'annulee' : (s.ends_on < today ? 'passee' : (s.starts_on > today ? 'a_venir' : 'en_cours')));
const isManager = (user, entityId) => rights.isAdmin(user) || rights.hasEntityRole(user, entityId, ['gestionnaire']);

const COLUMNS = `s.id, s.entity_id, e.code AS entity_code, s.absent_id, a.first_name AS absent_first_name, a.last_name AS absent_last_name,
  s.substitute_id, b.first_name AS substitute_first_name, b.last_name AS substitute_last_name, s.starts_on, s.ends_on, s.cancelled_at, s.created_at`;
const FROM = 'FROM substitutions s JOIN entities e ON e.id = s.entity_id JOIN users a ON a.id = s.absent_id JOIN users b ON b.id = s.substitute_id';

function decorate(user, s, today) {
  const status = statusOf(s, today);
  const canCancel = (status === 'en_cours' || status === 'a_venir') && (s.absent_id === user.id || isManager(user, s.entity_id));
  return { ...s, status, can_cancel: canCancel };
}

/** Personnes à qui confier une suppléance : toute personne active qui a un rôle dans l'entité. Prénom et nom seulement. */
function candidates(user, { entity_id: entityId }) {
  if (!rights.isAdmin(user) && !rights.hasEntityRole(user, entityId, ANY_ROLE)) throw new AppError(403, 'FORBIDDEN');
  const clause = `AND r.role IN (${ANY_ROLE.map(() => '?').join(', ')})`;
  return getDb().prepare(`SELECT DISTINCT u.id, u.first_name, u.last_name FROM users u JOIN user_roles r ON r.user_id = u.id AND r.entity_id = ?
    WHERE u.is_active = 1 ${clause} ORDER BY u.last_name, u.first_name`).all(entityId, ...ANY_ROLE);
}

/** Suppléances : les miennes (comme absent ou comme suppléant) ; avec scope « entity », toutes celles de l'entité (gestionnaire, administrateur). */
function list(user, { entity_id: entityId, scope = 'mine' } = {}) {
  const today = todayInInstance();
  let where = '(s.absent_id = ? OR s.substitute_id = ?)';
  const params = [user.id, user.id];
  if (scope === 'entity') {
    if (!entityId || !isManager(user, entityId)) throw new AppError(403, 'FORBIDDEN');
    where = 's.entity_id = ?'; params.length = 0; params.push(entityId);
  } else if (entityId) { where += ' AND s.entity_id = ?'; params.push(entityId); }
  const clause = `WHERE ${where}`;
  return getDb().prepare(`SELECT ${COLUMNS} ${FROM} ${clause} ORDER BY s.ends_on DESC, s.id DESC LIMIT 200`).all(...params).map((s) => decorate(user, s, today));
}

function create(user, data, channel = 'api') {
  const db = getDb();
  const entityId = data.entity_id;
  const absentId = data.absent_id || user.id;
  if (!db.prepare('SELECT 1 FROM entities WHERE id = ?').get(entityId)) throw new AppError(409, 'REFERENCE_INVALID');
  if (absentId !== user.id && !isManager(user, entityId)) throw new AppError(403, 'FORBIDDEN');
  if (absentId === user.id && !rights.isAdmin(user) && !hasOwnRole(user.id, entityId, ANY_ROLE)) throw new AppError(403, 'FORBIDDEN');
  if (!db.prepare('SELECT 1 FROM users WHERE id = ? AND is_active = 1').get(absentId)) throw new AppError(409, 'REFERENCE_INVALID');
  if (!hasOwnRole(absentId, entityId, WORK_ROLES)) throw new AppError(409, 'NOTHING_TO_SUBSTITUTE');
  if (data.substitute_id === absentId) throw new AppError(400, 'SELF_SUBSTITUTE');
  if (!db.prepare('SELECT 1 FROM users WHERE id = ? AND is_active = 1').get(data.substitute_id)) throw new AppError(409, 'REFERENCE_INVALID');
  if (!hasOwnRole(data.substitute_id, entityId, ANY_ROLE)) throw new AppError(409, 'SUBSTITUTE_NO_ROLE');
  if (data.starts_on > data.ends_on) throw new AppError(400, 'DATE_ORDER', ['ends_on']);
  if (data.ends_on < todayInInstance()) throw new AppError(400, 'DATE_PAST', ['ends_on']);
  if (dayDiff(data.starts_on, data.ends_on) + 1 > MAX_DAYS) throw new AppError(400, 'SUBSTITUTION_TOO_LONG', [String(MAX_DAYS)]);
  const overlap = db.prepare(`SELECT 1 FROM substitutions WHERE entity_id = ? AND absent_id = ? AND substitute_id = ? AND cancelled_at IS NULL AND starts_on <= ? AND ends_on >= ?`)
    .get(entityId, absentId, data.substitute_id, data.ends_on, data.starts_on);
  if (overlap) throw new AppError(409, 'SUBSTITUTION_OVERLAP');
  const r = db.prepare('INSERT INTO substitutions (entity_id, absent_id, substitute_id, starts_on, ends_on, created_by) VALUES (?, ?, ?, ?, ?, ?)')
    .run(entityId, absentId, data.substitute_id, data.starts_on, data.ends_on, user.id);
  logAudit(user.id, 'substitution.create', 'substitution', r.lastInsertRowid, { entity_id: entityId, absent_id: absentId, substitute_id: data.substitute_id, starts_on: data.starts_on, ends_on: data.ends_on }, channel);
  return decorate(user, db.prepare(`SELECT ${COLUMNS} ${FROM} WHERE s.id = ?`).get(r.lastInsertRowid), todayInInstance());
}

function cancel(user, id, channel = 'api') {
  const db = getDb();
  const s = db.prepare('SELECT id, entity_id, absent_id, substitute_id, ends_on, cancelled_at FROM substitutions WHERE id = ?').get(id);
  if (!s) throw new AppError(404, 'NOT_FOUND');
  if (!(s.absent_id === user.id || isManager(user, s.entity_id))) throw new AppError(s.substitute_id === user.id ? 403 : 404, s.substitute_id === user.id ? 'FORBIDDEN' : 'NOT_FOUND');
  if (s.cancelled_at) throw new AppError(409, 'ALREADY_CANCELLED');
  if (s.ends_on < todayInInstance()) throw new AppError(409, 'SUBSTITUTION_ENDED');
  db.prepare("UPDATE substitutions SET cancelled_at = datetime('now'), cancelled_by = ? WHERE id = ?").run(user.id, id);
  logAudit(user.id, 'substitution.cancel', 'substitution', id, { entity_id: s.entity_id, absent_id: s.absent_id, substitute_id: s.substitute_id }, channel);
  return decorate(user, db.prepare(`SELECT ${COLUMNS} ${FROM} WHERE s.id = ?`).get(id), todayInInstance());
}

// ---------------------------------------------------------------- l'historique d'un courrier le dit

const ownServiceIds = (userId, entityId) => getDb().prepare('SELECT service_id FROM user_services WHERE user_id = ? AND entity_id = ?').all(userId, entityId).map((r) => r.service_id);

/** Qui la personne remplace-t-elle pour ce courrier ? Rien si elle agit de son propre droit (agent nommé ou membre du service en propre). */
function actingFor(user, m) {
  const absents = ((user && user.acting) || []).filter((a) => a.entity_id === m.entity_id).map((a) => a.absent_id);
  if (absents.length === 0) return null;
  if (m.agent_id && m.agent_id === user.id) return null;
  if (m.agent_id && absents.includes(m.agent_id)) return m.agent_id;
  if (m.service_id && !ownServiceIds(user.id, m.entity_id).includes(m.service_id)) {
    return absents.find((a) => ownServiceIds(a, m.entity_id).includes(m.service_id)) || null;
  }
  return null;
}

/** Note une action faite en suppléance (historique du courrier et journal d'audit) ; sans effet si la personne agit de son propre droit. */
function record(user, m, action, channel = 'api') {
  const absent = actingFor(user, m);
  if (!absent) return null;
  getDb().prepare('INSERT INTO mail_acting (mail_id, user_id, absent_id, action) VALUES (?, ?, ?, ?)').run(m.id, user.id, absent, action);
  logAudit(user.id, 'mail.acting', 'mail', m.id, { number: m.number, action, absent_id: absent }, channel);
  return absent;
}

const historyOf = (mailId) => getDb().prepare(`SELECT g.id, g.action, g.created_at AS at, u.first_name AS author_first_name, u.last_name AS author_last_name,
  a.first_name AS absent_first_name, a.last_name AS absent_last_name FROM mail_acting g JOIN users u ON u.id = g.user_id JOIN users a ON a.id = g.absent_id WHERE g.mail_id = ? ORDER BY g.id`).all(mailId);

module.exports = { currentFor, activeFor, candidates, list, create, cancel, actingFor, record, historyOf };
