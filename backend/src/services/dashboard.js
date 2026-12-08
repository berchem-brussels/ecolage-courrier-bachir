/**
 * Tableau de bord par rôle (version 0.6.0, CDC CE-125) : ce qu'il faut traiter, ce qui est en retard, les échéances de la semaine, les
 * derniers courriers, mes tâches ; le secrétariat voit en plus la file « À enregistrer » et les courriers sans service. Une entité à la
 * fois (celle que la personne choisit). Mêmes droits que les listes : un courrier restreint ou confidentiel n'apparaît que pour qui le
 * lit (CR-008) ; un pli garde son objet fixe ; les courriers clos ou annulés ne comptent jamais comme « à traiter » ni « en retard ».
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { todayInInstance } = require('../instance');
const { rolesOf, REGISTER_ROLES, AGENT_ROLES } = require('../rights');
const access = require('./access');
const attribution = require('./attribution');
const deadlines = require('./deadlines');
const tasks = require('./tasks');
const { COLUMNS, FROM } = require('./mails');

const OPEN = "('enregistre', 'en_traitement')";
const LIMIT = 8;

const allowedEntities = (user) => [...new Set(rolesOf(user).filter((r) => [...REGISTER_ROLES, ...AGENT_ROLES].includes(r.role)).map((r) => r.entity_id))];

/** Courriers « de travail » de la personne dans l'entité : tout le registre pour le secrétariat ; mon service et moi pour un agent. */
function workCondition(user, entityId) {
  if (access.isRegister(user, entityId)) return { sql: 'm.entity_id = ?', params: [entityId] };
  const a = attribution.boxCondition(user, 'mon_service', entityId);
  const b = attribution.boxCondition(user, 'moi', entityId);
  return { sql: `(${a.sql} OR ${b.sql})`, params: [...a.params, ...b.params] };
}

const slim = (m, today) => {
  const w = deadlines.withLate(m, today);
  return { id: w.id, number: w.number, entity_code: w.entity_code, received_date: w.received_date, subject: w.subject, status: w.status, confidentiality: w.confidentiality,
    due_date: w.due_date, late: w.late, sender_kind: w.sender_kind, sender_name: w.sender_name, sender_first_name: w.sender_first_name, sender_organisation: w.sender_organisation,
    type_label_fr: w.type_label_fr, type_label_nl: w.type_label_nl, service_name_fr: w.service_name_fr, service_name_nl: w.service_name_nl };
};

function build(user, { entity_id: asked } = {}) {
  const ents = allowedEntities(user);
  if (ents.length === 0) throw new AppError(403, 'FORBIDDEN');
  const entityId = asked ? Number(asked) : (ents.find((e) => access.isRegister(user, e)) || ents[0]);
  if (!ents.includes(entityId)) throw new AppError(403, 'FORBIDDEN');
  const db = getDb();
  const register = access.isRegister(user, entityId);
  const today = todayInInstance();
  const week = deadlines.addCal(today, 7);
  const cond = workCondition(user, entityId);
  const sql = `${access.STATUS_SQL} IN ${OPEN}`;
  const count = (extra, ...p) => {
    const clause = `WHERE ${cond.sql} AND ${sql} ${extra}`;
    return db.prepare(`SELECT COUNT(*) AS n FROM mails m ${clause}`).get(...cond.params, ...p).n;
  };
  const boxes = attribution.counts(user, { entity_id: entityId });

  const rows = (extra, orderBy, ...p) => {
    const clause = `WHERE ${cond.sql} AND ${sql} ${extra}`;
    return db.prepare(`SELECT ${COLUMNS} ${FROM} ${clause} ORDER BY ${orderBy} LIMIT ?`).all(...cond.params, ...p, LIMIT).map((m) => slim(m, today));
  };

  let recentRows;
  if (register) {
    recentRows = db.prepare(`SELECT ${COLUMNS} ${FROM} WHERE m.entity_id = ? ORDER BY m.id DESC LIMIT ?`).all(entityId, LIMIT);
  } else {
    const readable = access.readableSql(user);
    const clause = `WHERE m.entity_id = ? AND ${readable.sql}`;
    recentRows = db.prepare(`SELECT ${COLUMNS} ${FROM} ${clause} ORDER BY m.id DESC LIMIT ?`).all(entityId, ...readable.params, LIMIT);
  }

  const mine = tasks.listMine(user, { status: 'ouverte', limit: 200 });
  const entities = getDb().prepare(`SELECT id, code FROM entities WHERE id IN (${ents.map(() => '?').join(', ')}) ORDER BY id`).all(...ents);
  const out = {
    entity: entities.find((e) => e.id === entityId), entities, view: register ? 'registre' : 'service', today,
    counts: {
      a_traiter: count(''),
      en_retard: count('AND m.due_date < ?', today),
      echeances_semaine: count('AND m.due_date >= ? AND m.due_date <= ?', today, week),
      taches_ouvertes: mine.pagination.total,
      taches_en_retard: mine.rows.filter((t) => t.late).length,
    },
    late: rows('AND m.due_date < ?', 'm.due_date ASC, m.id ASC', today),
    due_week: rows('AND m.due_date >= ? AND m.due_date <= ?', 'm.due_date ASC, m.id ASC', today, week),
    recent: recentRows.map((m) => slim(m, today)),
  };
  if (register) { out.counts.a_enregistrer = boxes.a_enregistrer; out.counts.sans_service = boxes.a_attribuer; }
  return out;
}

module.exports = { build };
