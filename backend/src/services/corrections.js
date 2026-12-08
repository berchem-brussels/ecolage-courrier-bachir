/**
 * Correction de la date de réception (version 0.6.0, CDC CE-044, CE-042, CR-024). La date d'enregistrement posée par le serveur ne se
 * modifie jamais ; la date de réception se corrige avec un motif obligatoire, conservé à l'historique et au journal. Le numéro ne change
 * jamais : la date corrigée doit donc rester dans l'année du numéro (sinon, le courrier s'annule et s'enregistre à nouveau). L'échéance
 * se recalcule tant qu'elle n'a pas été prolongée ; une échéance prolongée reste celle qui a été décidée. Registre de l'entité seulement.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { todayInInstance } = require('../instance');
const rights = require('../rights');
const access = require('./access');
const deadlines = require('./deadlines');

function correctReceivedDate(user, id, data, channel = 'api') {
  const db = getDb();
  const m = db.prepare('SELECT id, number, year, entity_id, type_id, received_date, status, processing, due_date, due_original FROM mails WHERE id = ?').get(id);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  rights.assertRegister(user, m.entity_id);
  if (access.effectiveStatus(m) === 'annule') throw new AppError(409, 'CANCELLED');
  const reason = String(data.reason || '').trim();
  if (!reason) throw new AppError(400, 'VALIDATION', ['reason']);
  if (data.received_date > todayInInstance()) throw new AppError(400, 'DATE_FUTURE', ['received_date']);
  if (data.received_date === m.received_date) throw new AppError(409, 'DATE_UNCHANGED');
  if (Number(data.received_date.slice(0, 4)) !== m.year) throw new AppError(409, 'YEAR_MISMATCH', [String(m.year)]);
  const prolonged = !!m.due_date && m.due_date !== m.due_original;
  db.transaction(() => {
    db.prepare("UPDATE mails SET received_date = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(data.received_date, user.id, id);
    db.prepare('INSERT INTO mail_date_changes (mail_id, from_date, to_date, reason, author_id) VALUES (?, ?, ?, ?, ?)').run(id, m.received_date, data.received_date, reason, user.id);
    if (!prolonged) {
      const due = deadlines.computeDue(m.entity_id, m.type_id, data.received_date);
      db.prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(due, due, id);
      db.prepare('DELETE FROM reminder_log WHERE mail_id = ?').run(id);
    }
  })();
  logAudit(user.id, 'mail.received_date', 'mail', id, { number: m.number, from: m.received_date, to: data.received_date }, channel);
  const r = db.prepare('SELECT received_date, due_date, due_original FROM mails WHERE id = ?').get(id);
  return { id, ...r, due_kept: prolonged };
}

/** Corrections de la date de réception d'un courrier, de la plus ancienne à la plus récente (historique de la fiche). */
const changesOf = (mailId) => getDb().prepare(`SELECT c.id, c.from_date, c.to_date, c.reason, c.created_at AS at, u.first_name AS author_first_name, u.last_name AS author_last_name
  FROM mail_date_changes c LEFT JOIN users u ON u.id = c.author_id WHERE c.mail_id = ? ORDER BY c.id`).all(mailId);

module.exports = { correctReceivedDate, changesOf };
