/**
 * Envoi en série du courrier sortant (version 0.6.3, CDC CE-107, E89) : ce que le registre d'une entité poste en fin de journée.
 * - La série d'un jour : les courriers validés (numérotés) et pas encore envoyés, validés ce jour-là ou avant (un courrier oublié la veille
 *   reste dans la série tant qu'il n'est pas parti) ; et les courriers envoyés ce jour-là par la poste ou en recommandé.
 * - Les lettres de la série en un seul PDF, chacune sur ses pages. Un courrier qui porte un document final déposé (CE-103) n'y est pas :
 *   `pdfkit` crée des PDF mais n'en assemble pas (D-02) ; son document s'imprime depuis sa fiche, et la série le signale.
 * - « Envoyés par la poste » : plusieurs courriers validés passent à « envoyé », mode poste, en une fois ; tout ou rien. Le recommandé
 *   garde son envoi un par un, avec son numéro de suivi.
 * - La liste de dépôt postal du jour (PDF) : numéro de départ, destinataire et adresse, mode, numéro de suivi, avec un cadre pour la
 *   signature de la personne qui dépose et le cachet de la poste.
 * Réservé au registre de l'entité (secrétariat, gestionnaire). Les jours sont ceux du fuseau de l'instance ; les horodatages restent en UTC.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { todayInInstance, dayBoundsUtc } = require('../instance');
const { assertRegister } = require('../rights');
const letters = require('./letters');
const outgoing = require('./outgoing');

const POSTAL = ['poste', 'recommande'];
const COLUMNS = `o.id, o.number, o.status, o.lang, o.subject, o.validated_at, o.sent_at, o.send_mode, o.tracking_number, o.in_reply_to, o.recipient_contact_id,
  c.kind AS recipient_kind, c.name AS recipient_name, c.first_name AS recipient_first_name, c.organisation AS recipient_organisation,
  c.street AS recipient_street, c.postal_code AS recipient_postal_code, c.city AS recipient_city, c.country AS recipient_country,
  (SELECT COUNT(*) FROM outgoing_documents d WHERE d.outgoing_id = o.id AND d.is_current = 1) AS has_document`;
const FROM = 'FROM outgoing_mails o JOIN contacts c ON c.id = o.recipient_contact_id';

/**
 * Contrôle des paramètres dans le service (défense en profondeur, E100) : la route et l'outil MCP les valident déjà par leur schéma ;
 * le service refuse lui aussi tout paramètre qui n'a pas le type attendu (une liste au lieu d'un texte, par un paramètre répété).
 */
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const IDS = /^[0-9]+(,[0-9]+)*$/;
const bad = (field) => new AppError(400, 'VALIDATION', [field]);
function checkEntity(entityId) {
  if (!Number.isInteger(entityId) || entityId < 1) throw bad('entity_id');
  return entityId;
}
function checkDate(date) {
  if (date === undefined || date === null || date === '') return null;
  if (typeof date !== 'string' || !DATE.test(date)) throw bad('date');
  return date;
}
function checkIds(ids) {
  if (ids === undefined || ids === null || ids === '') return null;
  if (typeof ids !== 'string' || ids.length > 2000 || !IDS.test(ids)) throw bad('ids');
  return ids;
}
function checkLang(lang) {
  if (lang === undefined || lang === null) return 'fr';
  if (lang !== 'fr' && lang !== 'nl') throw bad('lang');
  return lang;
}

function scope(user, rawEntityId, rawDate) {
  const entityId = checkEntity(rawEntityId);
  const date = checkDate(rawDate);
  assertRegister(user, entityId);
  if (!getDb().prepare('SELECT 1 FROM entities WHERE id = ?').get(entityId)) throw new AppError(409, 'REFERENCE_INVALID');
  const day = date || todayInInstance();
  return { day, bounds: dayBoundsUtc(day) };
}

const toPrint = (entityId, bounds) => getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE o.entity_id = ? AND o.status = 'valide' AND o.validated_at <= ? ORDER BY o.year, o.seq`)
  .all(entityId, bounds.to).map((r) => ({ ...r, has_document: !!r.has_document }));
const postedOn = (entityId, bounds) => getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE o.entity_id = ? AND o.status = 'envoye' AND o.send_mode IN ('poste', 'recommande')
  AND o.sent_at >= ? AND o.sent_at <= ? ORDER BY o.year, o.seq`).all(entityId, bounds.from, bounds.to).map((r) => ({ ...r, has_document: !!r.has_document }));

/** La série d'un jour : à imprimer et poster, et déjà postés ce jour-là. */
function day(user, { entity_id: entityId, date }) {
  const { day: d, bounds } = scope(user, entityId, date);
  return { entity_id: entityId, date: d, to_print: toPrint(entityId, bounds), posted: postedOn(entityId, bounds) };
}

const parseIds = (ids) => (checkIds(ids) ? [...new Set(ids.split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0))] : null);

/** Les lettres produites par l'application, en un seul PDF ; ids (« 4,7,9 ») restreint la série à une sélection. */
async function lettersPdf(user, { entity_id: entityId, date, ids }, channel = 'api') {
  const { day: d, bounds } = scope(user, entityId, date);
  const wanted = parseIds(ids);
  const rows = toPrint(entityId, bounds).filter((r) => !r.has_document && (!wanted || wanted.includes(r.id)));
  if (rows.length === 0) throw new AppError(409, 'NOTHING_TO_PRINT');
  const items = rows.map((r) => { const o = outgoing.raw(r.id); return { o, ctx: outgoing.context(o) }; });
  const buffer = await letters.renderManyPdf(items, `Courrier sortant ${d}`);
  logAudit(user.id, 'outgoing.batch_print', 'entity', entityId, { date: d, count: rows.length }, channel);
  return { filename: `serie-${d}.pdf`, buffer, count: rows.length };
}

const LIST_LABELS = {
  fr: { title: 'Liste de dépôt postal', date: 'Date de dépôt', n: 'N°', number: 'Numéro de départ', recipient: 'Destinataire et adresse', mode: 'Mode', tracking: 'Numéro de suivi',
    poste: 'Poste', recommande: 'Recommandé', total: 'Total', by: 'Déposé par (nom et signature)', stamp: 'Cachet de la poste', page: 'Page' },
  nl: { title: 'Lijst van postafgifte', date: 'Datum van afgifte', n: 'Nr.', number: 'Uitgaand nummer', recipient: 'Geadresseerde en adres', mode: 'Wijze', tracking: 'Volgnummer',
    poste: 'Post', recommande: 'Aangetekend', total: 'Totaal', by: 'Afgegeven door (naam en handtekening)', stamp: 'Stempel van de post', page: 'Pagina' },
};

const recipientLines = (r) => {
  const who = r.recipient_kind === 'organisation' ? r.recipient_name : [r.recipient_first_name, r.recipient_name].filter(Boolean).join(' ') + (r.recipient_organisation ? `, ${r.recipient_organisation}` : '');
  return [who, r.recipient_street, [r.recipient_postal_code, r.recipient_city].filter(Boolean).join(' '), r.recipient_country].filter(Boolean).join('\n');
};

/** Liste de dépôt postal d'un jour (PDF A4) : courriers envoyés ce jour-là par la poste ou en recommandé. */
async function depositListPdf(user, { entity_id: entityId, date, lang: rawLang }, channel = 'api') {
  const { day: d, bounds } = scope(user, entityId, date);
  const lang = checkLang(rawLang);
  const rows = postedOn(entityId, bounds);
  if (rows.length === 0) throw new AppError(409, 'NOTHING_TO_PRINT');
  const L = LIST_LABELS[lang];
  const e = getDb().prepare('SELECT name_fr, name_nl FROM entities WHERE id = ?').get(entityId);
  const entityName = lang === 'nl' ? (e.name_nl || e.name_fr) : e.name_fr;
  const { doc, done } = letters.newDoc({ Title: `${L.title} ${d}`, Author: entityName });
  const X = { n: 50, number: 80, recipient: 200, mode: 400, tracking: 470 };
  const W = { n: 28, number: 118, recipient: 195, mode: 68, tracking: 75 };
  const head = () => {
    doc.addPage({ size: 'A4', margins: { top: 50, bottom: 60, left: 50, right: 50 } });
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#000000').text(entityName, 50, 50);
    doc.fontSize(12).text(L.title);
    doc.font('Helvetica').fontSize(10).text(`${L.date} : ${letters.dmy(d)}`);
    doc.moveDown(1);
    const y = doc.y;
    doc.font('Helvetica-Bold').fontSize(9);
    for (const k of Object.keys(X)) doc.text(L[k], X[k], y, { width: W[k] });
    doc.moveTo(50, doc.y + 3).lineTo(545, doc.y + 3).stroke();
    doc.y += 8;
    doc.font('Helvetica').fontSize(9);
  };
  head();
  rows.forEach((r, i) => {
    const text = recipientLines(r);
    const h = Math.max(doc.heightOfString(text, { width: W.recipient }), doc.heightOfString(r.tracking_number || '', { width: W.tracking }), 12) + 6;
    if (doc.y + h > doc.page.height - 140) head();
    const y = doc.y;
    doc.text(String(i + 1), X.n, y, { width: W.n });
    doc.text(r.number || '', X.number, y, { width: W.number });
    doc.text(text, X.recipient, y, { width: W.recipient });
    doc.text(L[r.send_mode] || r.send_mode, X.mode, y, { width: W.mode });
    doc.text(r.tracking_number || '', X.tracking, y, { width: W.tracking });
    doc.y = y + h;
    doc.moveTo(50, doc.y - 3).lineTo(545, doc.y - 3).lineWidth(0.3).strokeColor('#999999').stroke().strokeColor('#000000').lineWidth(1);
  });
  const count = (m) => rows.filter((r) => r.send_mode === m).length;
  doc.moveDown(1);
  doc.font('Helvetica-Bold').fontSize(10).text(`${L.total} : ${rows.length} (${L.poste} : ${count('poste')} · ${L.recommande} : ${count('recommande')})`, 50);
  doc.moveDown(2);
  const y = doc.y;
  doc.font('Helvetica').fontSize(9).text(L.by, 50, y, { width: 230 });
  doc.text(L.stamp, 315, y, { width: 230 });
  doc.rect(50, y + 14, 230, 60).stroke();
  doc.rect(315, y + 14, 230, 60).stroke();
  doc.end();
  const buffer = await done;
  logAudit(user.id, 'outgoing.deposit_list', 'entity', entityId, { date: d, count: rows.length }, channel);
  return { filename: `depot-${d}.pdf`, buffer, count: rows.length };
}

/** « Envoyés par la poste » : des courriers validés de l'entité passent à « envoyé », mode poste, tout ou rien (CE-105, CE-106). */
function sendBatch(user, { entity_id: entityId, ids }, channel = 'api') {
  scope(user, entityId, null);
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200 || !ids.every((n) => Number.isInteger(n) && n > 0)) throw bad('ids');
  const list = [...new Set(ids)];
  const db = getDb();
  const numbers = [];
  db.transaction(() => {
    for (const id of list) {
      const o = db.prepare('SELECT id, entity_id, status, number, in_reply_to FROM outgoing_mails WHERE id = ?').get(id);
      if (!o || o.entity_id !== entityId) throw new AppError(409, 'REFERENCE_INVALID', [`id: ${id}`]);
      if (o.status !== 'valide') throw new AppError(409, 'TRANSITION', [`id: ${id}`]);
      db.prepare(`UPDATE outgoing_mails SET status = 'envoye', sent_by = ?, sent_at = datetime('now'), send_mode = 'poste', tracking_number = NULL, updated_at = datetime('now') WHERE id = ? AND status = 'valide'`).run(user.id, id);
      db.prepare("INSERT INTO outgoing_events (outgoing_id, kind, author_id, note) VALUES (?, 'envoi', ?, 'poste')").run(id, user.id);
      if (o.in_reply_to) db.prepare("UPDATE mails SET answered_at = datetime('now'), answered_by = ? WHERE id = ?").run(id, o.in_reply_to);
      numbers.push(o.number);
    }
  })();
  list.forEach((id, i) => logAudit(user.id, 'outgoing.send', 'outgoing', id, { number: numbers[i], mode: 'poste', batch: true }, channel));
  return { sent: list.length, numbers };
}

module.exports = { day, lettersPdf, depositListPdf, sendBatch, POSTAL };
