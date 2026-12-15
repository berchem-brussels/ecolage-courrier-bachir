/**
 * Traitement en lot dans une liste (CDC CE-154), version 0.6.7 : attribuer, prendre en charge ou clore plusieurs courriers à la fois.
 * Chaque courrier passe par la même fonction qu'une action unitaire (attribution.attribute, processing.take, processing.close) : mêmes
 * droits, mêmes contrôles, même historique, même journal par courrier. Un refus n'arrête pas le lot : le bilan dit, courrier par courrier,
 * ce qui est fait et le code du refus. Le numéro d'un courrier refusé n'est rendu que si la personne le lit (aucune fuite d'existence).
 * L'export d'une sélection passe par l'export de liste avec le filtre « ids » (services/mails.js).
 */
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const access = require('./access');
const attribution = require('./attribution');
const processing = require('./processing');

const ACTIONS = ['attribute', 'take', 'close'];
const MAX = 100;

function numberIfVisible(user, id) {
  const m = access.mailForAccess(id);
  if (!m || !access.canSeeMail(user, m)) return null;
  const row = require('../database').getDb().prepare('SELECT number FROM mails WHERE id = ?').get(id);
  return row ? row.number : null;
}

function run(user, data, channel = 'api') {
  const ids = [...new Set(data.ids || [])];
  if (!ACTIONS.includes(data.action) || ids.length === 0 || ids.length > MAX) throw new AppError(400, 'BATCH_PARAMS');
  if (data.action === 'attribute' && !data.service_id) throw new AppError(400, 'BATCH_PARAMS', ['service_id']);
  if (data.action === 'close' && !data.close_reason_id) throw new AppError(400, 'BATCH_PARAMS', ['close_reason_id']);
  const results = [];
  for (const id of ids) {
    try {
      let m;
      if (data.action === 'attribute') m = attribution.attribute(user, id, { service_id: data.service_id, ...(data.reason ? { reason: data.reason } : {}) }, channel);
      else if (data.action === 'take') m = processing.take(user, id, channel);
      else m = processing.close(user, id, { close_reason_id: data.close_reason_id, ...(data.note ? { note: data.note } : {}) }, channel);
      results.push({ id, number: m.number, ok: true });
    } catch (e) {
      if (!(e instanceof AppError)) throw e;
      results.push({ id, number: numberIfVisible(user, id), ok: false, code: e.code });
    }
  }
  const done = results.filter((r) => r.ok).length;
  logAudit(user.id, 'mail.batch', 'mail', null, { action: data.action, count: ids.length, done, failed: ids.length - done }, channel);
  return { action: data.action, total: ids.length, done, failed: ids.length - done, results };
}

module.exports = { run, ACTIONS, MAX };
