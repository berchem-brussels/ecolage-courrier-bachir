/**
 * Personnes qui lisent un courrier (version 0.6.0, CDC CE-072, CR-008) : à qui une tâche s'assigne, qui un commentaire peut mentionner.
 * Même règle que `canSeeMail`, vue par l'autre bout : le registre de l'entité ; pour un courrier normal, l'agent nommé et les membres du
 * service traitant et des services en copie ; pour un courrier restreint ou confidentiel, les personnes désignées. Administrateur et
 * auditeur n'y figurent jamais. Une personne désactivée n'y figure plus.
 */
const { getDb } = require('../database');
const attribution = require('./attribution');
const access = require('./access');

function readerIds(m) {
  const db = getDb();
  const ids = new Set(attribution.registerMemberIds(m.entity_id));
  const active = (id) => !!db.prepare('SELECT 1 FROM users WHERE id = ? AND is_active = 1').get(id);
  // Le niveau se relit en base : une ligne de courrier venue d'un autre chargeur peut ne pas le porter (CR-008, fermé par défaut).
  if (access.levelOf(m.id) !== 'normal') {
    for (const r of db.prepare('SELECT user_id FROM mail_designees WHERE mail_id = ?').all(m.id)) if (active(r.user_id)) ids.add(r.user_id);
    return ids;
  }
  if (m.agent_id && active(m.agent_id)) ids.add(m.agent_id);
  if (m.service_id) for (const id of attribution.memberIds(m.service_id, m.entity_id)) ids.add(id);
  for (const c of attribution.copiesOf(m.id)) for (const id of attribution.memberIds(c.service_id, m.entity_id)) ids.add(id);
  return ids;
}

/** Qui lit un commentaire de cette portée : portée « service », le registre et les membres du service ; portée « entité », tout lecteur du courrier. */
function commentReaderIds(m, scope) {
  const all = readerIds(m);
  if (scope !== 'service' || !m.service_id) return all;
  const allowed = new Set([...attribution.registerMemberIds(m.entity_id), ...attribution.memberIds(m.service_id, m.entity_id)]);
  return new Set([...all].filter((id) => allowed.has(id)));
}

function people(ids) {
  const list = [...ids];
  if (list.length === 0) return [];
  const clause = `WHERE id IN (${list.map(() => '?').join(', ')})`;
  return getDb().prepare(`SELECT id, first_name, last_name FROM users ${clause} ORDER BY last_name, first_name`).all(...list);
}

module.exports = { readerIds, commentReaderIds, people };
