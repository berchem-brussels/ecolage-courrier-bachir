/** Journal d'audit de toute écriture et de toute connexion (patron SAGA audit.js, canal ajouté). */
const { getDb } = require('./database');

function logAudit(userId, action, entityType, entityId, details, channel = 'api') {
  try {
    getDb().prepare(`INSERT INTO audit_log (user_id, action, entity_type, entity_id, channel, details_json)
      VALUES (?, ?, ?, ?, ?, ?)`).run(userId || null, action, entityType || null, entityId || null, channel, details ? JSON.stringify(details) : null);
  } catch (e) {
    console.error('[AUDIT] Écriture impossible :', e.message);
  }
  // 0.8.0 : après le journal, les webhooks abonnés à cet événement (standard 7.3 ; chargement tardif, le service dépend du journal).
  if (entityType === 'mail' || action === 'outgoing.send') require('./services/webhooks').onAudit(action, entityType, entityId);
}

module.exports = { logAudit };
