/**
 * Liens d'un courrier et liste du Collège ou du Bureau permanent (CDC section 5 « Lien », CI-021 à CI-023, CE-066), version 0.8.0, étape 19.
 * - Lien : un courrier est relié à un autre courrier de la même entité ou à un dossier d'une application métier (BOS, STEGA, SAGA,
 *   Population, Finances, autre) par sa référence, avec une adresse facultative. L'application ne lit ni n'écrit dans l'application métier :
 *   la référence se saisit, ou arrive par le jeton de l'application (services/api-tokens.js). Qui lit le courrier lit ses liens ; le
 *   registre, le service traitant et l'agent nommé en ajoutent et en retirent (mêmes personnes que pour un commentaire).
 * - Liste du Collège (AC) ou du Bureau permanent (CPAS) : le registre de l'entité y inscrit un courrier, avec la date de séance, une note
 *   et la référence du point dans BOS ; la liste s'imprime et s'exporte. Un pli confidentiel n'y entre pas.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertRegister } = require('../rights');
const access = require('./access');
const { buildXlsx } = require('../xlsx-writer');

const KINDS = ['courrier', 'bos', 'stega', 'saga', 'population', 'finances', 'autre'];
const clean = (v) => (typeof v === 'string' ? v.trim() : '');

function readable(user, mailId) {
  const m = access.mailForAccess(mailId);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
  return m;
}

function checkUrl(value) {
  if (!value) return null;
  let u;
  try { u = new URL(String(value)); } catch { throw new AppError(400, 'LINK_URL'); }
  // Une adresse de lien est cliquée par un agent : http et https seulement (jamais javascript: ni data:), sans identifiants.
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw new AppError(400, 'LINK_URL');
  return u.toString();
}

/** Liens du courrier, notes des applications métier et inscription à la liste du Collège, selon les droits de la personne. */
function view(user, mailId) {
  const m = readable(user, mailId);
  const db = getDb();
  const own = db.prepare(`SELECT l.id, l.kind, l.reference, l.label, l.url, l.linked_mail_id, l.created_at, u.first_name, u.last_name, t.name AS app_name
    FROM mail_links l LEFT JOIN users u ON u.id = l.created_by LEFT JOIN api_tokens t ON t.id = l.api_token_id WHERE l.mail_id = ? AND l.cancelled_at IS NULL ORDER BY l.id`).all(mailId);
  // Lien vers un autre courrier : le numéro n'est montré, dans un sens comme dans l'autre, que si la personne lit aussi cet autre courrier.
  const links = own.filter((l) => l.kind !== 'courrier' || (l.linked_mail_id && access.canSeeMail(user, access.mailForAccess(l.linked_mail_id))));
  const back = db.prepare(`SELECT l.id, l.mail_id, x.number FROM mail_links l JOIN mails x ON x.id = l.mail_id WHERE l.linked_mail_id = ? AND l.cancelled_at IS NULL ORDER BY l.id`).all(mailId)
    .filter((l) => access.canSeeMail(user, access.mailForAccess(l.mail_id)))
    .map((l) => ({ id: l.id, kind: 'courrier', reference: l.number, label: null, url: null, linked_mail_id: l.mail_id, reverse: true }));
  const notes = db.prepare(`SELECT n.id, n.kind, n.body, n.created_at, t.name AS app_name FROM mail_app_notes n JOIN api_tokens t ON t.id = n.api_token_id WHERE n.mail_id = ? ORDER BY n.id`).all(mailId);
  const rights = access.mailRights(user, m);
  const register = access.isRegister(user, m.entity_id);
  const college = register ? db.prepare('SELECT status, session_date, note, bos_ref, updated_at FROM mail_college WHERE mail_id = ?').get(mailId) || null : null;
  return { links: [...links, ...back], notes, college, can_edit: !!rights.comment, can_college: register && m.status !== 'annule' && access.levelOf(mailId) !== 'confidentiel' };
}

function add(user, mailId, data, channel = 'api') {
  const m = readable(user, mailId);
  if (!access.mailRights(user, m).comment) throw new AppError(403, 'FORBIDDEN');
  if (!KINDS.includes(data.kind)) throw new AppError(400, 'VALIDATION', ['kind']);
  let reference = clean(data.reference);
  if (!reference) throw new AppError(400, 'VALIDATION', ['reference']);
  const db = getDb();
  let linked = null;
  if (data.kind === 'courrier') {
    // Même réponse pour un numéro inconnu, d'une autre entité ou illisible : l'existence d'un courrier ne se devine pas par un lien.
    const other = db.prepare('SELECT id, number FROM mails WHERE number = ? AND entity_id = ?').get(reference, m.entity_id);
    if (!other || other.id === m.id || !access.canSeeMail(user, access.mailForAccess(other.id))) throw new AppError(409, 'LINK_MAIL');
    linked = other.id;
    reference = other.number;
    if (db.prepare('SELECT 1 FROM mail_links WHERE cancelled_at IS NULL AND ((mail_id = ? AND linked_mail_id = ?) OR (mail_id = ? AND linked_mail_id = ?))').get(m.id, linked, linked, m.id)) throw new AppError(409, 'DUPLICATE');
  } else if (db.prepare('SELECT 1 FROM mail_links WHERE mail_id = ? AND kind = ? AND reference = ? AND cancelled_at IS NULL').get(m.id, data.kind, reference)) throw new AppError(409, 'DUPLICATE');
  const url = data.kind === 'courrier' ? null : checkUrl(clean(data.url));
  const r = db.prepare('INSERT INTO mail_links (mail_id, kind, reference, label, url, linked_mail_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(m.id, data.kind, reference, clean(data.label) || null, url, linked, user.id);
  logAudit(user.id, 'mail.link', 'mail_link', r.lastInsertRowid, { mail_id: m.id, kind: data.kind }, channel);
  return view(user, mailId);
}

function remove(user, mailId, linkId, channel = 'api') {
  const m = readable(user, mailId);
  if (!access.mailRights(user, m).comment) throw new AppError(403, 'FORBIDDEN');
  const db = getDb();
  const l = db.prepare('SELECT id FROM mail_links WHERE id = ? AND (mail_id = ? OR linked_mail_id = ?) AND cancelled_at IS NULL').get(linkId, mailId, mailId);
  if (!l) throw new AppError(404, 'NOT_FOUND');
  db.prepare("UPDATE mail_links SET cancelled_at = datetime('now'), cancelled_by = ? WHERE id = ?").run(user.id, linkId);
  logAudit(user.id, 'mail.unlink', 'mail_link', linkId, { mail_id: m.id }, channel);
  return view(user, mailId);
}

// ---------------------------------------------------------------- liste du Collège ou du Bureau permanent (CE-066)

function checkDate(d) {
  if (!d) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(`${d}T00:00:00Z`))) throw new AppError(400, 'VALIDATION', ['session_date']);
  return d;
}

function setCollege(user, mailId, data, channel = 'api') {
  const m = access.mailForAccess(mailId);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  assertRegister(user, m.entity_id);
  if (m.status === 'annule') throw new AppError(409, 'CANCELLED');
  if (access.levelOf(mailId) === 'confidentiel') throw new AppError(409, 'COLLEGE_CONFIDENTIAL');
  const db = getDb();
  const before = db.prepare('SELECT id, status, session_date, note, bos_ref FROM mail_college WHERE mail_id = ?').get(mailId);
  const next = {
    status: data.status || (before ? before.status : 'a_soumettre'),
    session_date: data.session_date !== undefined ? checkDate(data.session_date) : (before ? before.session_date : null),
    note: data.note !== undefined ? clean(data.note) || null : (before ? before.note : null),
    bos_ref: data.bos_ref !== undefined ? clean(data.bos_ref) || null : (before ? before.bos_ref : null),
  };
  if (before) db.prepare("UPDATE mail_college SET status = ?, session_date = ?, note = ?, bos_ref = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(next.status, next.session_date, next.note, next.bos_ref, user.id, before.id);
  else db.prepare('INSERT INTO mail_college (mail_id, status, session_date, note, bos_ref, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)').run(mailId, next.status, next.session_date, next.note, next.bos_ref, user.id, user.id);
  // Le journal note l'état et la date de séance, jamais la note.
  logAudit(user.id, 'mail.college', 'mail', mailId, { status: next.status, session_date: next.session_date }, channel);
  return view(user, mailId);
}

function collegeRows(user, { entity_id, status, session_date } = {}) {
  assertRegister(user, entity_id);
  const where = ['m.entity_id = ?', "m.status <> 'annule'", "m.confidentiality <> 'confidentiel'"];
  const params = [entity_id];
  if (status) { where.push('c.status = ?'); params.push(status); } else where.push("c.status <> 'retire'");
  if (session_date) { where.push('c.session_date = ?'); params.push(checkDate(session_date)); }
  const clause = where.join(' AND ');
  return getDb().prepare(`SELECT m.id, m.number, m.received_date, m.subject, m.confidentiality, m.due_date, c.status, c.session_date, c.note, c.bos_ref,
      t.label_fr AS type_label_fr, t.label_nl AS type_label_nl, s.name_fr AS service_name_fr, s.name_nl AS service_name_nl,
      k.name AS sender_name, k.first_name AS sender_first_name
    FROM mail_college c JOIN mails m ON m.id = c.mail_id LEFT JOIN mail_types t ON t.id = m.type_id LEFT JOIN org_services s ON s.id = m.service_id
    LEFT JOIN contacts k ON k.id = m.sender_contact_id WHERE ${clause} ORDER BY COALESCE(c.session_date, '9999-12-31'), m.number`).all(...params);
}

const college = (user, q) => collegeRows(user, q);

function collegeExport(user, q, channel = 'api') {
  const rows = collegeRows(user, q);
  const nl = user.lang === 'nl';
  const headers = nl ? ['Nummer', 'Ontvangen op', 'Afzender', 'Onderwerp', 'Type', 'Dienst', 'Zitting', 'Stand', 'BOS-punt', 'Nota']
    : ['Numéro', 'Reçu le', 'Expéditeur', 'Objet', 'Type', 'Service', 'Séance', 'État', 'Point BOS', 'Note'];
  const state = nl ? { a_soumettre: 'Voor te leggen', soumis: 'Voorgelegd', retire: 'Ingetrokken' } : { a_soumettre: 'À soumettre', soumis: 'Soumis', retire: 'Retiré' };
  const body = rows.map((r) => [r.number, r.received_date, [r.sender_first_name, r.sender_name].filter(Boolean).join(' '), r.subject, (nl && r.type_label_nl) || r.type_label_fr || '',
    (nl && r.service_name_nl) || r.service_name_fr || '', r.session_date || '', state[r.status], r.bos_ref || '', r.note || '']);
  logAudit(user.id, 'college.export', 'entity', q.entity_id, { count: rows.length }, channel);
  return { name: `college-${q.session_date || 'liste'}.xlsx`, buffer: buildXlsx({ sheetName: nl ? 'College' : 'Collège', headers, rows: body, widths: [18, 12, 28, 50, 22, 26, 12, 14, 16, 40] }) };
}

module.exports = { KINDS, view, add, remove, setCollege, college, collegeExport, checkUrl };
