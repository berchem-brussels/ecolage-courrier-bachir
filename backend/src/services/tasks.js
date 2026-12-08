/**
 * Tâches liées à un courrier (version 0.6.0, CDC CE-072) : consigne, destinataire, échéance facultative, statut. La tâche apparaît dans
 * « Mes tâches » du destinataire et dans la cloche. Une tâche ne s'assigne qu'à une personne qui lit le courrier (CR-008) ; elle ne se
 * lit que de son auteur, de son destinataire, du registre et de ceux qui traitent le courrier. Aucune tâche sur un courrier annulé ni sur un
 * pli confidentiel. Le texte d'une consigne n'entre jamais au journal d'audit : numéro et personnes seulement.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { todayInInstance } = require('../instance');
const access = require('./access');
const readers = require('./readers');
const notifications = require('./notifications');

const COLUMNS = `t.id, t.mail_id, t.assignee_id, t.instruction, t.due_date, t.status, t.created_by, t.created_at, t.done_by, t.done_at,
  a.first_name AS assignee_first_name, a.last_name AS assignee_last_name, c.first_name AS created_by_first_name, c.last_name AS created_by_last_name`;
const FROM = 'FROM mail_tasks t JOIN users a ON a.id = t.assignee_id LEFT JOIN users c ON c.id = t.created_by';

const mailRow = (id) => {
  const m = getDb().prepare('SELECT id, number, entity_id, service_id, agent_id, status, processing, confidentiality FROM mails WHERE id = ?').get(id);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  return m;
};
const readable = (user, id) => {
  const m = mailRow(id);
  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
  return m;
};
const isWorker = (user, m) => access.isRegister(user, m.entity_id) || access.isMemberOf(user, m.entity_id, m.service_id) || (access.isAgent(user, m.entity_id) && !!m.agent_id && access.actingIds(user, m.entity_id).includes(m.agent_id));

/** Une tâche se lit de son auteur, de son destinataire, du registre et de ceux qui traitent le courrier, à condition de lire le courrier. */
const canSeeTask = (user, t, m) => access.canSeeMail(user, m) && (t.created_by === user.id || t.assignee_id === user.id || isWorker(user, m));

function decorate(user, t, m, today) {
  const open = t.status === 'ouverte';
  return {
    ...t, late: !!(open && t.due_date && t.due_date < today),
    can_done: open && (t.assignee_id === user.id || t.created_by === user.id || access.isRegister(user, m.entity_id)),
    can_cancel: open && (t.created_by === user.id || access.isRegister(user, m.entity_id)),
  };
}

/** Personnes à qui assigner une tâche ou à mentionner dans un commentaire de la portée donnée : lecteurs du courrier, la personne qui demande comprise. */
function people(user, mailId, scope) {
  const m = readable(user, mailId);
  return readers.people(readers.commentReaderIds(m, scope));
}

function list(user, mailId) {
  const m = readable(user, mailId);
  const today = todayInInstance();
  return getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE t.mail_id = ? ORDER BY CASE t.status WHEN 'ouverte' THEN 0 ELSE 1 END, t.id DESC`).all(mailId)
    .filter((t) => canSeeTask(user, t, m)).map((t) => decorate(user, t, m, today));
}

function create(user, mailId, data, channel = 'api') {
  const m = readable(user, mailId);
  if (!access.mailRights(user, { ...m, status: access.effectiveStatus(m) }).task) {
    throw new AppError(access.effectiveStatus(m) === 'annule' ? 409 : 403, access.effectiveStatus(m) === 'annule' ? 'CANCELLED' : 'FORBIDDEN');
  }
  const instruction = String(data.instruction || '').trim();
  if (!instruction) throw new AppError(400, 'VALIDATION', ['instruction']);
  if (data.due_date && data.due_date < todayInInstance()) throw new AppError(400, 'DATE_PAST', ['due_date']);
  if (!readers.readerIds(m).has(data.assignee_id)) throw new AppError(409, 'ASSIGNEE_INVALID');
  const db = getDb();
  const id = db.transaction(() => {
    const r = db.prepare('INSERT INTO mail_tasks (mail_id, assignee_id, instruction, due_date, created_by) VALUES (?, ?, ?, ?, ?)').run(mailId, data.assignee_id, instruction, data.due_date || null, user.id);
    notifications.notify([data.assignee_id], mailId, 'tache', user.id);
    return r.lastInsertRowid;
  })();
  require('./substitutions').record(user, m, 'tache', channel);
  logAudit(user.id, 'task.create', 'task', id, { mail_id: mailId, number: m.number, assignee_id: data.assignee_id }, channel);
  const t = db.prepare(`SELECT ${COLUMNS} ${FROM} WHERE t.id = ?`).get(id);
  return decorate(user, t, m, todayInInstance());
}

function loadTask(id) {
  const t = getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE t.id = ?`).get(id);
  if (!t) throw new AppError(404, 'NOT_FOUND');
  return t;
}

/** Tâche faite : son destinataire, son auteur ou le registre ; l'auteur en est averti. */
function done(user, id, channel = 'api') {
  const t = loadTask(id);
  const m = mailRow(t.mail_id);
  if (!canSeeTask(user, t, m)) throw new AppError(404, 'NOT_FOUND');
  if (t.status !== 'ouverte') throw new AppError(409, 'TASK_CLOSED');
  if (!(t.assignee_id === user.id || t.created_by === user.id || access.isRegister(user, m.entity_id))) throw new AppError(403, 'FORBIDDEN');
  const db = getDb();
  db.transaction(() => {
    db.prepare("UPDATE mail_tasks SET status = 'faite', done_by = ?, done_at = datetime('now') WHERE id = ?").run(user.id, id);
    if (t.created_by) notifications.notify([t.created_by], t.mail_id, 'tache_faite', user.id);
  })();
  logAudit(user.id, 'task.done', 'task', id, { mail_id: t.mail_id, number: m.number }, channel);
  return decorate(user, loadTask(id), m, todayInInstance());
}

/** Tâche annulée : son auteur ou le registre. */
function cancel(user, id, channel = 'api') {
  const t = loadTask(id);
  const m = mailRow(t.mail_id);
  if (!canSeeTask(user, t, m)) throw new AppError(404, 'NOT_FOUND');
  if (t.status !== 'ouverte') throw new AppError(409, 'TASK_CLOSED');
  if (!(t.created_by === user.id || access.isRegister(user, m.entity_id))) throw new AppError(403, 'FORBIDDEN');
  getDb().prepare("UPDATE mail_tasks SET status = 'annulee', done_by = ?, done_at = datetime('now') WHERE id = ?").run(user.id, id);
  logAudit(user.id, 'task.cancel', 'task', id, { mail_id: t.mail_id, number: m.number }, channel);
  return decorate(user, loadTask(id), m, todayInInstance());
}

/** « Mes tâches » : celles qui me sont assignées (ou, avec scope « created », celles que j'ai créées), des courriers que je lis encore. */
function listMine(user, { status = 'ouverte', scope = 'assigned', limit = 50, offset = 0 } = {}) {
  const where = [scope === 'created' ? 't.created_by = ?' : 't.assignee_id = ?'];
  const params = [user.id];
  if (status !== 'toutes') { where.push('t.status = ?'); params.push(status); }
  const today = todayInInstance();
  const all = getDb().prepare(`SELECT ${COLUMNS}, m.number AS mail_number, m.entity_id, e.code AS entity_code, m.service_id, m.agent_id, m.status AS mail_status, m.processing, m.confidentiality
    ${FROM} JOIN mails m ON m.id = t.mail_id JOIN entities e ON e.id = m.entity_id WHERE ${where.join(' AND ')}
    ORDER BY CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END, t.due_date, t.id DESC LIMIT 1000`).all(...params)
    .filter((r) => canSeeTask(user, r, { id: r.mail_id, entity_id: r.entity_id, service_id: r.service_id, agent_id: r.agent_id, status: r.mail_status, processing: r.processing, confidentiality: r.confidentiality }));
  const rows = all.slice(offset, offset + limit).map((r) => {
    const { service_id: s, agent_id: a, mail_status: ms, processing: p, ...t } = r;
    return { ...t, late: t.status === 'ouverte' && !!t.due_date && t.due_date < today };
  });
  return { rows, pagination: { total: all.length, limit, offset } };
}

module.exports = { people, list, create, done, cancel, listMine, canSeeTask };
