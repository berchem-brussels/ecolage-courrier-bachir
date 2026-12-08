/**
 * Accusé de réception et messages préparés (version 0.6.0, CDC CE-090, CE-091, CE-095, CL-005) : texte tiré du modèle de l'entité dans la
 * langue de l'expéditeur, avec le numéro, la date de réception, le service traitant et son contact. Envoi par courriel quand l'expéditeur
 * a une adresse et que la messagerie est réglée ; sinon PDF imprimable (`pdfkit`) pour un envoi postal. Registre de l'entité seulement.
 * Un pli confidentiel n'a pas d'objet : l'objet n'est jamais cité pour un courrier restreint ou confidentiel. Le journal d'audit ne garde ni
 * adresse ni texte : numéro et canal seulement.
 */
const PDFDocument = require('pdfkit');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const rights = require('../rights');
const access = require('./access');
const templates = require('./templates');
const mailer = require('./mailer');

const COLUMNS = `m.id, m.number, m.entity_id, m.received_date, m.lang, m.subject, m.status, m.processing, m.service_id, m.agent_id, m.confidentiality, m.ack_status, m.ack_at,
  e.name_fr AS e_fr, e.name_nl AS e_nl, e.contact AS e_contact, sv.name_fr AS sv_fr, sv.name_nl AS sv_nl, sv.contact AS sv_contact,
  c.kind AS c_kind, c.name AS c_name, c.first_name AS c_first, c.organisation AS c_org, c.email AS c_email, c.street AS c_street, c.postal_code AS c_zip,
  c.city AS c_city, c.country AS c_country, c.lang AS c_lang`;
const FROM = 'FROM mails m JOIN entities e ON e.id = m.entity_id JOIN contacts c ON c.id = m.sender_contact_id LEFT JOIN org_services sv ON sv.id = m.service_id';

function loadRow(user, id) {
  const m = getDb().prepare(`SELECT ${COLUMNS} ${FROM} WHERE m.id = ?`).get(id);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
  rights.assertRegister(user, m.entity_id);
  return m;
}

/** Langue du message : celle du courrier reçu si elle est française ou néerlandaise, sinon celle du contact, sinon le français (CL-005). */
const langOf = (m) => (['fr', 'nl'].includes(m.lang) ? m.lang : (['fr', 'nl'].includes(m.c_lang) ? m.c_lang : 'fr'));
const pickName = (fr, nl, lang) => (lang === 'nl' ? (nl || fr) : fr) || '';
const dmy = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');
const senderName = (m) => (m.c_kind === 'organisation' ? m.c_name : [m.c_first, m.c_name].filter(Boolean).join(' ') + (m.c_org ? ` (${m.c_org})` : ''));

/** Aperçu d'un message préparé pour un courrier : sujet et texte remplis, adresse du destinataire, état de l'accusé et des moyens d'envoi. */
function preview(user, id, { code = 'accuse', lang, destinataire, administration, pieces } = {}) {
  const m = loadRow(user, id);
  const l = lang || langOf(m);
  const tpl = templates.get(m.entity_id, code, l);
  const vars = {
    entite: pickName(m.e_fr, m.e_nl, l), numero: m.number, date_reception: dmy(m.received_date), service: pickName(m.sv_fr, m.sv_nl, l),
    contact_service: (m.sv_contact || m.e_contact || '').trim(), expediteur: senderName(m),
    objet: access.levelOf(m.id) === 'normal' ? m.subject : '',
    destinataire: (destinataire || '').trim(), administration: (administration || '').trim(), pieces: (pieces || '').trim(),
  };
  return {
    code, lang: l, subject: templates.fillSubject(tpl.subject, vars), body: templates.fill(tpl.body, vars),
    to: m.c_email || null, sender_name: senderName(m), ack_status: m.ack_status || null, ack_at: m.ack_at || null,
    can_email: !!m.c_email && mailer.isReady(), can_pdf: true, mail_ready: mailer.isReady(),
    address: [m.c_street, [m.c_zip, m.c_city].filter(Boolean).join(' '), m.c_country].filter(Boolean),
  };
}

/** Lettre d'accusé de réception en PDF (A4), prête à imprimer pour un envoi postal. */
function pdf(user, id, { lang } = {}) {
  const p = preview(user, id, { code: 'accuse', lang });
  const m = loadRow(user, id);
  const doc = new PDFDocument({ size: 'A4', margins: { top: 64, bottom: 64, left: 72, right: 72 }, info: { Title: p.subject, Author: pickName(m.e_fr, m.e_nl, p.lang) } });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  doc.font('Helvetica-Bold').fontSize(13).text(pickName(m.e_fr, m.e_nl, p.lang));
  doc.moveDown(2);
  doc.font('Helvetica').fontSize(11).text([p.sender_name, ...p.address].join('\n'), { align: 'right' });
  doc.moveDown(2);
  doc.font('Helvetica-Bold').fontSize(11).text(p.subject);
  doc.moveDown(1);
  doc.font('Helvetica').fontSize(11).text(p.body, { lineGap: 2 });
  doc.end();
  logAudit(user.id, 'mail.ack_pdf', 'mail', m.id, { number: m.number }, 'api');
  return done.then((buffer) => ({ filename: `accuse-${m.number}.pdf`, buffer }));
}

/**
 * Enregistre l'envoi de l'accusé. « email » : envoie le message à l'adresse de l'expéditeur ; « poste » : note que la lettre PDF a été
 * imprimée et postée. Un accusé ne part qu'une fois par courrier ; un courrier annulé n'a pas d'accusé.
 */
async function send(user, id, { channel, lang }, auditChannel = 'api') {
  const m = loadRow(user, id);
  if (m.status === 'annule') throw new AppError(409, 'CANCELLED');
  if (m.ack_status === 'envoye' || m.ack_status === 'pdf') throw new AppError(409, 'ACK_ALREADY_SENT');
  const db = getDb();
  if (channel === 'email') {
    if (!m.c_email) throw new AppError(409, 'NO_ADDRESS');
    if (!mailer.isReady()) throw new AppError(409, 'MAIL_NOT_CONFIGURED');
    const p = preview(user, id, { code: 'accuse', lang });
    await mailer.send({ to: m.c_email, subject: p.subject, text: p.body });
    db.prepare("UPDATE mails SET ack_status = 'envoye', ack_at = datetime('now') WHERE id = ?").run(id);
  } else {
    db.prepare("UPDATE mails SET ack_status = 'pdf', ack_at = datetime('now') WHERE id = ?").run(id);
  }
  logAudit(user.id, 'mail.ack', 'mail', id, { number: m.number, channel }, auditChannel);
  const r = db.prepare('SELECT ack_status, ack_at FROM mails WHERE id = ?').get(id);
  return { id, ack_status: r.ack_status, ack_at: r.ack_at };
}

module.exports = { preview, pdf, send, langOf };
