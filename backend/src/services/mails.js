/**
 * Courrier entrant : enregistrement et numérotation (CDC CE-040 à CE-044, CR-020 à CR-024).
 * - Le numéro est attribué par le serveur dans une transaction : compteur du registre d'entrée de l'entité pour
 *   l'année de la date de réception (décision D-20 du 13/10/2026), jamais réutilisé, sans trou.
 * - Format : <préfixe>-<année>-<numéro sur N chiffres>, préfixe et N réglés sur le registre.
 * - L'enregistrement et la date d'enregistrement sont posés par le serveur ; la date de réception ne se modifie pas
 *   dans cette version (correction avec motif à une étape suivante).
 * - Aucune suppression : l'annulation garde le numéro au registre avec son motif (standard v3.2, section 7.1).
 * Visibilité : secrétariat et gestionnaire de l'entité (0.1.0) ; depuis la 0.3.0, l'agent et le responsable d'un service
 * voient aussi les courriers attribués à leur service, mis en copie ou qui les nomment (services/access.js) ; ils ne
 * modifient ni n'annulent rien. La confidentialité (étape 5) restreindra cette règle.
 * Version 0.2.0 : l'enregistrement peut rattacher des pièces de la file « À enregistrer » (piece_ids) dans la même
 * transaction ; la lecture d'une fiche (get) rend ses pièces et s'inscrit au journal des consultations (CDC CG-003).
 */
const { getDb, safeBuildUpdate } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertRegister, registerEntities, rolesOf, AGENT_ROLES } = require('../rights');
const access = require('./access');
const attribution = require('./attribution');
const { todayInInstance } = require('../instance');
const deadlines = require('./deadlines');
const pieces = require('./pieces');
const consultations = require('./consultations');
const processing = require('./processing');
const conf = require('./confidentiality');

const COLUMNS = `m.id, m.number, m.entity_id, e.code AS entity_code, m.register_id, m.year, m.seq, m.received_date, m.registered_at,
  m.channel, m.tracking_number, m.sender_contact_id, c.kind AS sender_kind, c.name AS sender_name, c.first_name AS sender_first_name,
  c.organisation AS sender_organisation, c.is_demo AS sender_is_demo, m.addressee_name, m.subject, m.type_id,
  t.label_fr AS type_label_fr, t.label_nl AS type_label_nl, m.lang, m.urgency, m.due_date, m.due_original, m.ack_status, m.ack_at, m.answered_at, m.sender_reference, m.document_date, m.pieces_count,
  m.notes, ${access.STATUS_SQL} AS status, m.cancel_reason, m.service_id, sv.name_fr AS service_name_fr, sv.name_nl AS service_name_nl,
  m.agent_id, ag.first_name AS agent_first_name, ag.last_name AS agent_last_name, m.attributed_at, m.return_reason, m.returned_at,
  (SELECT COUNT(*) FROM pieces p WHERE p.mail_id = m.id AND p.status = 'rattachee') AS files_count, m.created_by, u.first_name AS created_by_first_name, u.last_name AS created_by_last_name,
  m.processing, m.taken_by, tk.first_name AS taken_by_first_name, tk.last_name AS taken_by_last_name, m.taken_at,
  m.closed_by, cb.first_name AS closed_by_first_name, cb.last_name AS closed_by_last_name, m.closed_at, m.close_reason_id,
  cr.label_fr AS close_reason_label_fr, cr.label_nl AS close_reason_label_nl, m.close_note,
  m.confidentiality, m.handed_by, hb.first_name AS handed_by_first_name, hb.last_name AS handed_by_last_name, m.handed_to,
  ht.first_name AS handed_to_first_name, ht.last_name AS handed_to_last_name, m.handed_at,
  m.full_request_at, m.full_request_by, fr.first_name AS full_request_by_first_name, fr.last_name AS full_request_by_last_name, m.full_request_note,
  m.transferred_to, (SELECT x.number FROM mails x WHERE x.id = m.transferred_to) AS transferred_to_number,
  (SELECT e2.name_fr FROM mails x JOIN entities e2 ON e2.id = x.entity_id WHERE x.id = m.transferred_to) AS transferred_to_entity_fr,
  (SELECT e2.name_nl FROM mails x JOIN entities e2 ON e2.id = x.entity_id WHERE x.id = m.transferred_to) AS transferred_to_entity_nl,
  m.transferred_from, (SELECT x.number FROM mails x WHERE x.id = m.transferred_from) AS transferred_from_number, m.transferred_at, m.transfer_note,
  m.transferred_by, tb.first_name AS transferred_by_first_name, tb.last_name AS transferred_by_last_name,
  m.created_at, m.updated_at`;
const FROM = `FROM mails m JOIN entities e ON e.id = m.entity_id JOIN contacts c ON c.id = m.sender_contact_id
  JOIN mail_types t ON t.id = m.type_id LEFT JOIN users u ON u.id = m.created_by
  LEFT JOIN org_services sv ON sv.id = m.service_id LEFT JOIN users ag ON ag.id = m.agent_id
  LEFT JOIN users tk ON tk.id = m.taken_by LEFT JOIN users cb ON cb.id = m.closed_by LEFT JOIN close_reasons cr ON cr.id = m.close_reason_id
  LEFT JOIN users hb ON hb.id = m.handed_by LEFT JOIN users ht ON ht.id = m.handed_to LEFT JOIN users fr ON fr.id = m.full_request_by
  LEFT JOIN users tb ON tb.id = m.transferred_by`;

function load(id) {
  const m = getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE m.id = ?`).get(id);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  return deadlines.withLate(m);
}

/** Colonnes de tri permises (CE-121) : liste fermée écrite dans le code, jamais une valeur venue de la requête. */
const SORTS = {
  number: ['m.year', 'm.seq'], received_date: ['m.received_date', 'm.seq'], registered_at: ['m.registered_at'], sender: ['c.name', 'c.first_name'],
  subject: ['m.subject'], type: ['t.label_fr'], status: [access.STATUS_SQL], service: ['sv.name_fr'], due: ['m.due_date'],
};

function orderBySql(sort, order) {
  const dir = order === 'asc' ? 'ASC' : 'DESC';
  // Les courriers sans échéance viennent toujours en dernier, quel que soit le sens.
  if (sort === 'due') return `CASE WHEN m.due_date IS NULL THEN 1 ELSE 0 END ASC, m.due_date ${dir}, m.id ${dir}`;
  return [...(SORTS[sort] || SORTS.number), 'm.id'].map((c) => `${c} ${dir}`).join(', ');
}

/** Motif LIKE sans caractère joker venu de la saisie. */
const likeOf = (q) => `%${String(q).replace(/[\\%_]/g, '\\$&')}%`;

/**
 * Recherche dans les commentaires (CE-122), sans révéler plus que ce que la personne lit : le registre lit tous les commentaires de son entité,
 * les autres ceux de portée « entité » et ceux du service où ils sont rattachés. Elle ne s'applique qu'à des courriers déjà lisibles.
 */
function commentMatch(user, like) {
  const mine = [...new Set(rolesOf(user).filter((r) => AGENT_ROLES.includes(r.role)).flatMap((r) => access.serviceIdsOf(user.id, r.entity_id)))];
  const own = ["k.scope = 'entity'"];
  const params = [like];
  if (mine.length > 0) { own.push(`k.service_id IN (${mine.map(() => '?').join(', ')})`); params.push(...mine); }
  let sql = `m.id IN (SELECT k.mail_id FROM mail_comments k WHERE k.body LIKE ? ESCAPE '\\' AND (${own.join(' OR ')}))`;
  const regs = registerEntities(user);
  if (regs.length > 0) {
    sql = `(${sql} OR (m.entity_id IN (${regs.map(() => '?').join(', ')}) AND m.id IN (SELECT mail_id FROM mail_comments WHERE body LIKE ? ESCAPE '\\')))`;
    params.push(...regs, like);
  }
  return { sql, params };
}

/**
 * Condition de recherche de texte : numéro, objet, référence de l'expéditeur, expéditeur, commentaires lisibles.
 * L'expéditeur se cherche dans les contacts par une sous-requête (E64, 0.11.6) : écrite sur les colonnes du contact joint, la condition
 * mêlait la jointure et la recherche, et PostgreSQL relisait les 5 000 contacts pour chaque courrier quand peu de courriers répondaient
 * (11,6 s pour un numéro exact sur 100 000 courriers fictifs). La sous-requête lit les contacts une fois par recherche.
 */
function textMatch(user, q) {
  const like = likeOf(q);
  const c = commentMatch(user, like);
  return {
    sql: `(m.number LIKE ? ESCAPE '\\' OR m.subject LIKE ? ESCAPE '\\' OR m.sender_reference LIKE ? ESCAPE '\\'
      OR m.sender_contact_id IN (SELECT ct.id FROM contacts ct WHERE ct.name LIKE ? ESCAPE '\\' OR ct.organisation LIKE ? ESCAPE '\\' OR ct.first_name LIKE ? ESCAPE '\\')
      OR ${c.sql})`,
    params: [...Array(6).fill(like), ...c.params],
  };
}

/**
 * Conditions d'une liste : droits (bannette ou registre), puis filtres. Renvoie null quand la personne n'a aucun registre à lister, ou quand
 * la bannette ne la concerne dans aucune entité (action 91, 0.11.5) : la liste est alors vide sans que le courrier soit lu.
 */
function listConditions(user, { q, entity_id, status, year, channel, box, date_from, date_to, type_id, service_id, sender_contact_id, urgency, confidentiality, late, due_from, due_to, ids } = {}) {
  const where = [];
  const params = [];
  if (box) {
    // Bannette (CE-120) : mêmes droits que la fiche, courriers annulés exclus.
    const cond = attribution.boxCondition(user, box, entity_id);
    if (cond.sql === attribution.NEVER) return null;
    where.push(cond.sql);
    params.push(...cond.params);
  } else {
    const allowed = registerEntities(user);
    if (entity_id && !allowed.includes(Number(entity_id))) throw new AppError(403, 'FORBIDDEN');
    const entities = entity_id ? [Number(entity_id)] : allowed;
    if (entities.length === 0) return null;
    where.push(`m.entity_id IN (${entities.map(() => '?').join(', ')})`);
    params.push(...entities);
  }
  if (status) { where.push(`${access.STATUS_SQL} = ?`); params.push(status); }
  if (year) { where.push('m.year = ?'); params.push(year); }
  if (channel) { where.push('m.channel = ?'); params.push(channel); }
  if (date_from) { where.push('m.received_date >= ?'); params.push(date_from); }
  if (date_to) { where.push('m.received_date <= ?'); params.push(date_to); }
  if (type_id) { where.push('m.type_id = ?'); params.push(type_id); }
  if (service_id) { where.push('m.service_id = ?'); params.push(service_id); }
  if (sender_contact_id) { where.push('m.sender_contact_id = ?'); params.push(sender_contact_id); }
  if (urgency) { where.push('m.urgency = ?'); params.push(urgency); }
  if (confidentiality) { where.push('m.confidentiality = ?'); params.push(confidentiality); }
  if (late) { where.push(`m.due_date < ? AND ${access.STATUS_SQL} IN ('enregistre', 'en_traitement')`); params.push(todayInInstance()); }
  if (due_from) { where.push('m.due_date >= ?'); params.push(due_from); }
  if (due_to) { where.push('m.due_date <= ?'); params.push(due_to); }
  if (q) { const t = textMatch(user, q); where.push(t.sql); params.push(...t.params); }
  if (ids) {
    // Sélection (traitement en lot, CE-154) : restreint la liste, ne l'élargit jamais ; les conditions de droits ci-dessus restent.
    const list = [...new Set(String(ids).split(',').map(Number))].slice(0, 200);
    where.push(`m.id IN (${list.map(() => '?').join(', ')})`);
    params.push(...list);
  }
  return { where, params };
}

function list(user, { limit = 50, offset = 0, sort, order, ...filters } = {}) {
  const cond = listConditions(user, filters);
  if (!cond) return { rows: [], pagination: { total: 0, limit, offset } };
  const { where } = cond;
  const clause = `WHERE ${where.join(' AND ')}`;
  const orderBy = orderBySql(sort, order);
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) AS n FROM mails m JOIN contacts c ON c.id = m.sender_contact_id ${clause}`).get(...cond.params).n;
  // Deux temps (E64, 0.11.6) : la page se choisit sur les seuls identifiants, puis ses lignes se lisent en entier. En une seule requête,
  // PostgreSQL calculait les colonnes de chaque ligne sautée par OFFSET (nombre de pièces, transferts) : 1,5 s pour la page qui commence
  // à la 50 000e ligne d'un registre de 80 000 courriers fictifs. L'ordre de la page est celui du premier temps.
  const ids = db.prepare(`SELECT m.id ${FROM} ${clause} ORDER BY ${orderBy} LIMIT ? OFFSET ?`).all(...cond.params, limit, offset).map((r) => r.id);
  const rows = rowsInOrder(db, ids);
  const today = todayInInstance();
  const stars = favoriteIds(user, rows.map((r) => r.id));
  return { rows: rows.map((r) => ({ ...deadlines.withLate(r, today), favorite: stars.has(r.id) })), pagination: { total, limit, offset } };
}

/** Lignes complètes des courriers « ids », dans l'ordre de « ids » (liste en deux temps, E64, 0.11.6). */
function rowsInOrder(db, ids) {
  if (ids.length === 0) return [];
  const clause = ids.map(() => '?').join(', ');
  const byId = new Map(db.prepare(`SELECT ${COLUMNS} ${FROM} WHERE m.id IN (${clause})`).all(...ids).map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

/** Courriers parmi « ids » que la personne a marqués d'une étoile (CE-155). */
function favoriteIds(user, ids) {
  if (!ids.length) return new Set();
  const clause = ids.map(() => '?').join(', ');
  return new Set(getDb().prepare(`SELECT mail_id FROM mail_favorites WHERE user_id = ? AND mail_id IN (${clause})`).all(user.id, ...ids).map((r) => r.mail_id));
}

/** Plafond d'un export : au-delà, la personne affine ses filtres (aucun registre n'est exporté sans borne). */
const EXPORT_MAX = 20000;

/** Lignes d'un export (CE-127) : la liste avec ses filtres et son tri, sans page, mêmes droits que la liste ; l'export est journalisé. */
function exportRows(user, { sort, order, format, lang, ...filters } = {}, channel = 'api') {
  const cond = listConditions(user, filters);
  const orderBy = orderBySql(sort, order);
  const where = cond ? cond.where : [];
  const rows = cond
    ? getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE ${where.join(' AND ')} ORDER BY ${orderBy} LIMIT ?`).all(...cond.params, EXPORT_MAX + 1)
    : [];
  if (rows.length > EXPORT_MAX) throw new AppError(413, 'EXPORT_TOO_LARGE');
  logAudit(user.id, 'mail.export', 'mail', null, { format: format || 'csv', count: rows.length, filters: Object.keys(filters).filter((k) => filters[k] !== undefined) }, channel);
  const today = todayInInstance();
  return rows.map((r) => deadlines.withLate(r, today));
}

/** Recherche globale de l'en-tête (CE-122) : courriers que la personne lit, de toutes ses entités ; courriers annulés compris, marqués. */
function searchGlobal(user, { q, limit = 20 } = {}) {
  const readable = access.readableSql(user);
  const t = textMatch(user, q);
  const clause = `WHERE ${readable.sql} AND ${t.sql}`;
  const rows = getDb().prepare(`SELECT ${COLUMNS} ${FROM} ${clause} ORDER BY m.year DESC, m.seq DESC LIMIT ?`).all(...readable.params, ...t.params, limit);
  return rows.map((m) => ({ id: m.id, number: m.number, entity_id: m.entity_id, entity_code: m.entity_code, received_date: m.received_date, subject: m.subject, status: m.status,
    confidentiality: m.confidentiality, sender_kind: m.sender_kind, sender_name: m.sender_name, sender_first_name: m.sender_first_name, sender_organisation: m.sender_organisation }));
}

/** Courrier modifiable par la personne : rôle de registre dans l'entité (contrôle interne, sans journal). */
function writable(user, id) {
  const m = load(id);
  assertRegister(user, m.entity_id);
  return m;
}

/** Courrier lisible par la personne : registre de l'entité, ou service traitant, en copie, agent nommé (sans journal). */
function readable(user, id) {
  const m = load(id);
  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
  return m;
}

/** Courrier avec ses services en copie, son historique d'attribution et les actions permises à la personne. */
function withAttribution(user, m) {
  // Les personnes désignées ne se montrent qu'au registre ; le destinataire nommé sait seulement qu'il l'est (champ « designated »).
  const register = access.isRegister(user, m.entity_id);
  return { ...m, copies: attribution.copiesOf(m.id), attributions: attribution.history(m.id), rights: access.mailRights(user, m),
    designees: register ? conf.designeesOf(m.id) : [], designated: access.isDesignated(m.id, user.id),
    comments: processing.commentsOf(user, m), timeline: processing.timeline(user, m), favorite: favoriteIds(user, [m.id]).has(m.id) };
}

/** Vue de la fiche sans inscription au journal : sert après une écriture (attribution, renvoi). */
function view(user, id) {
  const m = readable(user, id);
  return { ...withAttribution(user, m), pieces: pieces.listForMail(m.id) };
}

/** Ouverture de la fiche : courrier, pièces rattachées, attribution ; la consultation s'inscrit au journal. */
function get(user, id, channel = 'api') {
  const m = readable(user, id);
  consultations.record(user, { entity_id: m.entity_id, mail_id: m.id, action: 'fiche' }, channel);
  return { ...withAttribution(user, m), pieces: pieces.listForMail(m.id), circuit: require('./circuits').view(user, m.id) };
}

function checkType(typeId, entityId) {
  const t = getDb().prepare('SELECT entity_id, is_active FROM mail_types WHERE id = ?').get(typeId);
  if (!t || t.entity_id !== Number(entityId) || !t.is_active) throw new AppError(409, 'TYPE_INVALID');
}

function checkContact(contactId) {
  const c = getDb().prepare('SELECT is_active FROM contacts WHERE id = ?').get(contactId);
  if (!c || !c.is_active) throw new AppError(409, 'CONTACT_INVALID');
}

function checkDate(d, field) {
  if (d === undefined || d === null) return;
  if (d > todayInInstance()) throw new AppError(400, 'DATE_FUTURE', [field]);
  if (d < '2000-01-01') throw new AppError(400, 'DATE_INVALID', [field]);
}

const pad = (n, digits) => String(n).padStart(digits, '0');

/** Enregistre un courrier et lui attribue le numéro suivant, dans une seule transaction. */
function create(user, data, channel = 'api') {
  assertRegister(user, data.entity_id);
  const db = getDb();
  const entity = db.prepare('SELECT is_active FROM entities WHERE id = ?').get(data.entity_id);
  if (!entity || !entity.is_active) throw new AppError(409, 'REFERENCE_INVALID');
  const reg = db.prepare("SELECT id, prefix, digits FROM registers WHERE entity_id = ? AND direction = 'entree' AND is_active = 1").get(data.entity_id);
  if (!reg) throw new AppError(409, 'REGISTER_MISSING');
  const received = data.received_date || todayInInstance();
  checkDate(received, 'received_date');
  checkDate(data.document_date, 'document_date');
  checkType(data.type_id, data.entity_id);
  checkContact(data.sender_contact_id);
  const year = Number(received.slice(0, 4));
  // Confidentialité (CR-001, CR-004) : le pli confidentiel s'enregistre sans scan et sans objet ; il nomme son destinataire.
  const level = data.confidentiality || 'normal';
  const designees = conf.checkDesignees(level, data.entity_id, data.designee_ids);
  if (level === 'confidentiel' && data.piece_ids && data.piece_ids.length > 0) throw new AppError(409, 'CONFIDENTIAL_NO_SCAN');
  const subject = level === 'confidentiel' ? conf.GENERIC_SUBJECT : data.subject;

  const done = db.transaction(() => {
    db.prepare('INSERT OR IGNORE INTO register_counters (register_id, year, last_number) VALUES (?, ?, 0)').run(reg.id, year);
    db.prepare('UPDATE register_counters SET last_number = last_number + 1 WHERE register_id = ? AND year = ?').run(reg.id, year);
    const seq = db.prepare('SELECT last_number FROM register_counters WHERE register_id = ? AND year = ?').get(reg.id, year).last_number;
    const number = `${reg.prefix}-${year}-${pad(seq, reg.digits)}`;
    const r = db.prepare(`INSERT INTO mails (register_id, entity_id, year, seq, number, received_date, channel, tracking_number,
      sender_contact_id, addressee_name, subject, type_id, lang, urgency, sender_reference, document_date, pieces_count, notes,
      confidentiality, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      reg.id, data.entity_id, year, seq, number, received, data.channel, data.tracking_number || null,
      data.sender_contact_id, data.addressee_name || null, subject, data.type_id, data.lang || 'fr', data.urgency || 'normale',
      data.sender_reference || null, data.document_date || null, data.pieces_count ?? null, data.notes || null, level, user.id, user.id,
    );
    conf.writeDesignees(db, r.lastInsertRowid, designees, user.id);
    const attached = pieces.attachInTransaction(db, user, r.lastInsertRowid, data.entity_id, data.piece_ids);
    return { mailId: r.lastInsertRowid, attached };
  })();
  // Échéance (CE-074) et accusé de réception (CE-090) selon le type : valeur de l'époque, gardée sur le courrier.
  const due = deadlines.computeDue(data.entity_id, data.type_id, received);
  if (due) db.prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(due, due, done.mailId);
  const type = db.prepare('SELECT ack_required FROM mail_types WHERE id = ?').get(data.type_id);
  if (type && type.ack_required) {
    const email = db.prepare('SELECT email FROM contacts WHERE id = ?').get(data.sender_contact_id);
    db.prepare('UPDATE mails SET ack_status = ? WHERE id = ?').run(email && email.email ? 'a_envoyer' : 'sans_adresse', done.mailId);
  }
  // Étape 12 (0.7.0) : pièces venues d'un courriel relevé ou d'un copieur : origine du courrier et courriel marqué « enregistré ».
  require('./intake').afterRegister(done.mailId, done.attached);
  // Étape 14 (0.7.0) : circuit du type, s'il en existe un.
  require('./circuits').startFor(done.mailId, user.id);
  const m = load(done.mailId);
  logAudit(user.id, 'mail.register', 'mail', m.id, { number: m.number, entity_id: m.entity_id, piece_ids: done.attached, confidentiality: level, designees: designees.length }, channel);
  for (const pid of done.attached) logAudit(user.id, 'piece.attach', 'piece', pid, { mail_id: m.id, number: m.number }, channel);
  return { ...m, pieces: pieces.listForMail(m.id) };
}

function update(user, id, data, channel = 'api') {
  const m = writable(user, id);
  if (m.status === 'annule') throw new AppError(409, 'CANCELLED');
  if (data.type_id !== undefined) checkType(data.type_id, m.entity_id);
  if (data.sender_contact_id !== undefined) checkContact(data.sender_contact_id);
  checkDate(data.document_date, 'document_date');
  const { sets, params } = safeBuildUpdate(data, ['id', 'number', 'entity_id', 'register_id', 'year', 'seq', 'received_date', 'registered_at', 'status', 'cancel_reason']);
  if (sets.length) {
    getDb().prepare(`UPDATE mails SET ${sets.join(', ')}, updated_by = ?, updated_at = datetime('now') WHERE id = ?`).run(...params, user.id, id);
    // Un changement de type recalcule l'échéance tant qu'elle n'a pas été prolongée ; une échéance prolongée reste celle décidée.
    if (data.type_id !== undefined && data.type_id !== m.type_id && (!m.due_date || m.due_date === m.due_original)) {
      const due = deadlines.computeDue(m.entity_id, data.type_id, m.received_date);
      getDb().prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(due, due, id);
    }
    logAudit(user.id, 'mail.update', 'mail', id, { number: m.number, fields: Object.keys(data) }, channel);
  }
  return withAttribution(user, load(id));
}

/** Annulation : le numéro reste au registre avec la mention « annulé » et son motif (CDC CE-043). */
function cancel(user, id, reason, channel = 'api') {
  const m = writable(user, id);
  if (m.status === 'annule') throw new AppError(409, 'CANCELLED');
  getDb().prepare("UPDATE mails SET status = 'annule', cancel_reason = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(reason, user.id, id);
  logAudit(user.id, 'mail.cancel', 'mail', id, { number: m.number, reason }, channel);
  return withAttribution(user, load(id));
}

module.exports = { list, get, view, create, update, cancel, loadRow: load, exportRows, searchGlobal, EXPORT_MAX, COLUMNS, FROM };
