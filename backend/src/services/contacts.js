/**
 * Contacts (expéditeurs et destinataires), communs à l'application (CDC CE-130, CE-045).
 * Données personnelles : réservées aux personnes qui tiennent un registre ; l'administrateur n'y a pas accès
 * sans rôle métier (CDC section 4). Désactivation avec motif ; l'effacement relève de la conservation (lot L4).
 * Version 0.6.6 : une personne se relie à une organisation de la liste (CE-130, E57) ; numéro BCE contrôlé sur sa forme et son
 * chiffre de contrôle, sans service extérieur (CE-132, E59) ; historique des courriers entrants et sortants, limité à ceux que la
 * personne voit (CE-133, E58) ; fusion de deux fiches en doublon, courriers reportés, au journal (CE-131).
 */
const { getDb, safeBuildUpdate } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertContacts } = require('../rights');

const COLUMNS = 'c.id, c.kind, c.name, c.first_name, c.organisation, c.organisation_id, org.name AS organisation_name, c.merged_into, c.email, c.phone, c.street, c.postal_code, c.city, c.country, c.lang, c.company_number, c.is_demo, c.is_active, c.cancel_reason, c.created_at, c.updated_at';
const FROM = 'FROM contacts c LEFT JOIN contacts org ON org.id = c.organisation_id';

/**
 * Numéro d'entreprise belge (BCE) : dix chiffres, le premier 0 ou 1 ; les deux derniers valent 97 moins le reste de la division des
 * huit premiers par 97. Accepte « BE », points, espaces et l'ancien format à neuf chiffres (zéro ajouté). Rend « 0123.456.749 ».
 */
function normalizeBce(value) {
  const digits = String(value).toUpperCase().replace(/^BE/, '').replace(/[\s.\-]/g, '');
  if (!/^\d{9,10}$/.test(digits)) return null;
  const n = digits.length === 9 ? `0${digits}` : digits;
  if (n[0] !== '0' && n[0] !== '1') return null;
  if (97 - (Number(n.slice(0, 8)) % 97) !== Number(n.slice(8))) return null;
  return `${n.slice(0, 4)}.${n.slice(4, 7)}.${n.slice(7)}`;
}

/** Contrôles communs à la création et à la modification : numéro BCE et organisation reliée. */
function checkFields(data, id, kind) {
  if (data.company_number !== undefined && data.company_number !== null && data.company_number !== '') {
    const bce = normalizeBce(data.company_number);
    if (!bce) throw new AppError(400, 'BCE_INVALID', ['company_number']);
    data.company_number = bce;
  }
  if (data.organisation_id !== undefined && data.organisation_id !== null) {
    if (kind !== 'personne') throw new AppError(409, 'ORG_INVALID');
    const org = getDb().prepare('SELECT kind, is_active FROM contacts WHERE id = ?').get(data.organisation_id);
    if (!org || org.kind !== 'organisation' || !org.is_active || data.organisation_id === id) throw new AppError(409, 'ORG_INVALID');
  }
}

function load(id) {
  const c = getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE c.id = ?`).get(id);
  if (!c) throw new AppError(404, 'NOT_FOUND');
  return c;
}

function list(user, { limit = 50, offset = 0, q, is_active, kind } = {}) {
  assertContacts(user);
  const where = [];
  const params = [];
  if (is_active !== undefined) { where.push('c.is_active = ?'); params.push(is_active); }
  if (kind) { where.push('c.kind = ?'); params.push(kind); }
  if (q) {
    where.push('(c.name LIKE ? OR c.first_name LIKE ? OR c.organisation LIKE ? OR org.name LIKE ? OR c.email LIKE ? OR c.company_number LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) AS n ${FROM} ${clause}`).get(...params).n;
  const rows = db.prepare(`SELECT ${COLUMNS} ${FROM} ${clause} ORDER BY c.name, c.first_name LIMIT ? OFFSET ?`).all(...params, limit, offset);
  return { rows, pagination: { total, limit, offset } };
}

function get(user, id) {
  assertContacts(user);
  return load(id);
}

const FIELDS = ['kind', 'name', 'first_name', 'organisation', 'organisation_id', 'email', 'phone', 'street', 'postal_code', 'city', 'country', 'lang', 'company_number'];

function create(user, input, channel = 'api') {
  assertContacts(user);
  const data = { ...input };
  checkFields(data, null, data.kind);
  const vals = FIELDS.map((f) => (data[f] === undefined || data[f] === '' ? null : data[f]));
  vals[FIELDS.indexOf('lang')] = data.lang || 'fr';
  const r = getDb().prepare(`INSERT INTO contacts (${FIELDS.join(', ')}, created_by, updated_by) VALUES (${FIELDS.map(() => '?').join(', ')}, ?, ?)`)
    .run(...vals, user.id, user.id);
  // Le journal ne recopie pas les coordonnées : il garde la trace de l'opération.
  logAudit(user.id, 'contact.create', 'contact', r.lastInsertRowid, { kind: data.kind }, channel);
  return load(r.lastInsertRowid);
}

function update(user, id, input, channel = 'api') {
  assertContacts(user);
  const c = load(id);
  if (!c.is_active) throw new AppError(409, 'CANCELLED');
  const data = { ...input };
  const kind = data.kind || c.kind;
  checkFields(data, id, kind);
  // Une personne qui devient une organisation perd son lien d'organisation.
  if (kind === 'organisation' && c.organisation_id && data.organisation_id === undefined) data.organisation_id = null;
  const { sets, params } = safeBuildUpdate(data, ['id', 'is_demo', 'is_active', 'cancel_reason', 'merged_into']);
  if (sets.length) {
    getDb().prepare(`UPDATE contacts SET ${sets.join(', ')}, updated_by = ?, updated_at = datetime('now') WHERE id = ?`).run(...params, user.id, id);
    logAudit(user.id, 'contact.update', 'contact', id, { fields: Object.keys(data) }, channel);
  }
  return load(id);
}

function cancel(user, id, reason, channel = 'api') {
  assertContacts(user);
  const c = load(id);
  if (!c.is_active) throw new AppError(409, 'CANCELLED');
  getDb().prepare("UPDATE contacts SET is_active = 0, cancel_reason = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(reason, user.id, id);
  logAudit(user.id, 'contact.deactivate', 'contact', id, { reason }, channel);
  return load(id);
}

/**
 * Historique d'un contact (CE-133) : ses courriers entrants (expéditeur) et sortants (destinataire), par les listes ordinaires, qui
 * appliquent les droits de la personne (entités, services, confidentialité : un pli confidentiel n'y montre que son objet fixe).
 * Pour une organisation, les personnes qui lui sont reliées.
 */
function history(user, id, { limit = 50 } = {}) {
  assertContacts(user);
  const c = load(id);
  const incoming = require('./mails').list(user, { sender_contact_id: id, limit, offset: 0 });
  const outgoing = require('./outgoing').list(user, { recipient_contact_id: id, limit, offset: 0 });
  const members = c.kind === 'organisation'
    ? getDb().prepare('SELECT id, name, first_name, email, is_active FROM contacts WHERE organisation_id = ? ORDER BY is_active DESC, name, first_name').all(id)
    : [];
  return {
    contact: c,
    incoming: { total: incoming.pagination.total, rows: incoming.rows.map((m) => ({ id: m.id, number: m.number, entity_id: m.entity_id, received_date: m.received_date, subject: m.subject, status: m.status, confidentiality: m.confidentiality })) },
    outgoing: { total: outgoing.pagination.total, rows: outgoing.rows.map((o) => ({ id: o.id, number: o.number, entity_id: o.entity_id, subject: o.subject, status: o.status, sent_at: o.sent_at, created_at: o.created_at })) },
    members,
  };
}

/**
 * Fusion de deux fiches en doublon (CE-131) : les courriers entrants et sortants et les personnes reliées passent sur le contact
 * gardé ; le doublon est désactivé avec le motif et garde la trace du contact qui le remplace. Les deux fiches doivent être actives
 * et de même nature. Tous les courriers sont reportés, y compris ceux d'une entité que la personne ne voit pas : un contact est commun
 * à l'application. Au journal : les deux identifiants et les nombres reportés, sans coordonnées.
 */
function merge(user, id, intoId, reason, channel = 'api') {
  assertContacts(user);
  if (id === intoId) throw new AppError(409, 'MERGE_SAME');
  const from = load(id);
  const into = load(intoId);
  if (!from.is_active || !into.is_active) throw new AppError(409, 'CANCELLED');
  if (from.kind !== into.kind) throw new AppError(409, 'MERGE_KIND');
  const db = getDb();
  const moved = {};
  db.transaction(() => {
    moved.mails = db.prepare('UPDATE mails SET sender_contact_id = ? WHERE sender_contact_id = ?').run(intoId, id).changes;
    moved.outgoing = db.prepare('UPDATE outgoing_mails SET recipient_contact_id = ? WHERE recipient_contact_id = ?').run(intoId, id).changes;
    moved.members = db.prepare("UPDATE contacts SET organisation_id = ?, updated_at = datetime('now') WHERE organisation_id = ?").run(intoId, id).changes;
    db.prepare("UPDATE contacts SET is_active = 0, merged_into = ?, cancel_reason = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(intoId, reason, user.id, id);
  })();
  logAudit(user.id, 'contact.merge', 'contact', id, { into: intoId, ...moved }, channel);
  return { contact: load(intoId), merged: load(id), moved };
}

/**
 * Export des données d'une personne (CG-011, droit d'accès, 0.7.0) : la fiche du contact et tous les courriers entrants et sortants où il
 * figure, que la personne qui exporte voit (mêmes droits que les listes), en un fichier Excel ; l'export s'inscrit au journal d'audit
 * avec les nombres, sans contenu. 2 000 courriers au plus par sens.
 */
function exportData(user, id, channel = 'api') {
  assertContacts(user);
  const c = load(id);
  const nl = user.preferred_lang === 'nl';
  const inc = require('./mails').list(user, { sender_contact_id: id, limit: 2000, offset: 0 });
  const out = require('./outgoing').list(user, { recipient_contact_id: id, limit: 2000, offset: 0 });
  const { buildXlsx } = require('../xlsx-writer');
  const L = nl ? ['Richting', 'Nummer', 'Datum', 'Onderwerp', 'Status', 'Vertrouwelijkheid'] : ['Sens', 'Numéro', 'Date', 'Objet', 'Statut', 'Confidentialité'];
  const head = [
    [nl ? 'Contact' : 'Contact', [c.first_name, c.name].filter(Boolean).join(' ')], [nl ? 'Aard' : 'Nature', c.kind], ['E-mail', c.email || ''], [nl ? 'Telefoon' : 'Téléphone', c.phone || ''],
    [nl ? 'Adres' : 'Adresse', [c.street, c.postal_code, c.city, c.country].filter(Boolean).join(', ')], [nl ? 'Taal' : 'Langue', c.lang], [nl ? 'KBO-nummer' : 'Numéro BCE', c.company_number || ''],
    [nl ? 'Organisatie' : 'Organisation', c.organisation_name || c.organisation || ''], [nl ? 'Uitgevoerd op' : 'Exporté le', new Date().toISOString().slice(0, 10)], ['', ''],
  ];
  const rows = [
    ...head.map(([a, b]) => [a, b, '', '', '', '']),
    L,
    ...inc.rows.map((m) => [nl ? 'Ontvangen' : 'Reçu', m.number, m.received_date, m.subject, m.status, m.confidentiality]),
    ...out.rows.map((o) => [nl ? 'Verzonden' : 'Envoyé', o.number || '', (o.sent_at || o.created_at || '').slice(0, 10), o.subject, o.status, '']),
  ];
  logAudit(user.id, 'contact.export', 'contact', id, { incoming: inc.rows.length, outgoing: out.rows.length }, channel);
  return { buffer: buildXlsx({ sheetName: nl ? 'Gegevens' : 'Données', headers: ['', '', '', '', '', ''], rows, widths: [18, 22, 14, 60, 16, 16] }), name: `contact-${id}-donnees.xlsx`, incoming: inc.rows.length, outgoing: out.rows.length };
}

module.exports = { list, get, create, update, cancel, history, merge, normalizeBce, exportData };
