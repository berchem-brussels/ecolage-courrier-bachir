/**
 * Lettre du courrier sortant (version 0.6.0, CDC CE-102) : modèle par entité et par langue (en-tête, pied de page, formule finale,
 * signature) et production du PDF par `pdfkit`. Le gestionnaire du registre règle le modèle ; le texte de départ est proposé. La
 * génération au format Word est une décision (D-10), non retenue ici. Le PDF d'un brouillon porte la mention « Brouillon » et pas de numéro.
 */
const PDFDocument = require('pdfkit');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const rights = require('../rights');

const DEFAULTS = {
  fr: { header: '', footer: '', closing: 'Avec nos salutations distinguées,', signature: '' },
  nl: { header: '', footer: '', closing: 'Hoogachtend,', signature: '' },
};
const LABELS = {
  fr: { our: 'Notre référence', your: 'Votre référence', subject: 'Objet', draft: 'BROUILLON', dear: 'Madame, Monsieur,' },
  nl: { our: 'Ons kenmerk', your: 'Uw kenmerk', subject: 'Betreft', draft: 'ONTWERP', dear: 'Geachte mevrouw, geachte heer,' },
};

const entityExists = (id) => { if (!getDb().prepare('SELECT 1 FROM entities WHERE id = ?').get(id)) throw new AppError(409, 'REFERENCE_INVALID'); };
const assertRead = (user, entityId) => {
  if (rights.isAdmin(user) || rights.hasEntityRole(user, entityId, ['secretariat', 'gestionnaire', 'agent', 'chef_service'])) return;
  throw new AppError(403, 'FORBIDDEN');
};

/** Modèle d'une entité dans une langue : celui enregistré, sinon le texte de départ. */
function get(entityId, lang) {
  const r = getDb().prepare('SELECT header, footer, closing, signature FROM letter_templates WHERE entity_id = ? AND lang = ?').get(entityId, lang);
  return { ...DEFAULTS[lang], ...(r || {}) };
}

function list(user, { entity_id: entityId }) {
  assertRead(user, entityId);
  entityExists(entityId);
  return ['fr', 'nl'].map((lang) => {
    const t = get(entityId, lang);
    return { entity_id: entityId, lang, ...t, is_default: JSON.stringify(t) === JSON.stringify(DEFAULTS[lang]) };
  });
}

function update(user, entityId, lang, data, channel = 'api') {
  rights.assertTypeManager(user, entityId);
  entityExists(entityId);
  const next = { ...get(entityId, lang), ...data };
  getDb().prepare(`INSERT INTO letter_templates (entity_id, lang, header, footer, closing, signature, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(entity_id, lang) DO UPDATE SET header = excluded.header, footer = excluded.footer, closing = excluded.closing, signature = excluded.signature,
      updated_by = excluded.updated_by, updated_at = datetime('now')`).run(entityId, lang, next.header, next.footer, next.closing, next.signature, user.id);
  logAudit(user.id, 'letter_template.update', 'entity', entityId, { lang }, channel);
  return list(user, { entity_id: entityId }).find((t) => t.lang === lang);
}

const dmy = (d) => (typeof d === 'string' && d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');

const newDoc = (info) => {
  const doc = new PDFDocument({ size: 'A4', margins: { top: 64, bottom: 72, left: 72, right: 72 }, info, autoFirstPage: false });
  const chunks = [];
  doc.on('data', (c) => chunks.push(c));
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  return { doc, done };
};

/** Dessine une lettre sur une nouvelle page du document : en-tête, références, destinataire, objet, texte, formule finale, signature, pied. */
function drawLetter(doc, o, ctx) {
  const l = LABELS[o.lang];
  const t = get(o.entity_id, o.lang);
  doc.addPage();
  doc.font('Helvetica-Bold').fontSize(13).fillColor('#000000').text(ctx.entityName);
  if (t.header) doc.font('Helvetica').fontSize(10).text(t.header);
  if (o.status === 'brouillon' || o.status === 'en_validation') doc.font('Helvetica-Bold').fontSize(10).fillColor('#b00020').text(l.draft, { align: 'right' }).fillColor('#000000');
  doc.moveDown(1.5);
  doc.font('Helvetica').fontSize(11).text([ctx.recipient, ...ctx.address].filter(Boolean).join('\n'), { align: 'right' });
  doc.moveDown(1.5);
  doc.fontSize(10);
  if (o.number) doc.text(`${l.our} : ${o.number}`);
  if (o.your_reference) doc.text(`${l.your} : ${o.your_reference}`);
  doc.text(dmy(o.sent_at || o.validated_at || ctx.today));
  doc.moveDown(1);
  doc.font('Helvetica-Bold').fontSize(11).text(`${l.subject} : ${o.subject}`);
  doc.moveDown(1);
  doc.font('Helvetica').fontSize(11).text(l.dear);
  doc.moveDown(0.5);
  doc.text(o.body || '', { lineGap: 2 });
  doc.moveDown(1);
  if (t.closing) doc.text(t.closing);
  doc.moveDown(2);
  const sig = [o.signer, t.signature].filter(Boolean).join('\n');
  if (sig) doc.text(sig);
  if (t.footer) {
    // Le pied de page s'écrit dans la marge du bas : sans lever la marge le temps de l'écrire, pdfkit ouvrirait une page vide pour lui
    // (défaut de la 0.6.0 : une lettre avec pied de page faisait deux pages).
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.fontSize(8).fillColor('#555555').text(t.footer, 72, doc.page.height - 56, { width: doc.page.width - 144, align: 'center' }).fillColor('#000000');
    doc.page.margins.bottom = bottom;
  }
}

/** Lettre en PDF (A4). */
function renderPdf(o, ctx) {
  const { doc, done } = newDoc({ Title: o.number || o.subject, Author: ctx.entityName });
  drawLetter(doc, o, ctx);
  doc.end();
  return done;
}

/** Plusieurs lettres dans un seul PDF, chacune sur ses propres pages (impression en série, CE-107). items : [{ o, ctx }]. */
function renderManyPdf(items, title) {
  const { doc, done } = newDoc({ Title: title });
  for (const { o, ctx } of items) drawLetter(doc, o, ctx);
  doc.end();
  return done;
}

module.exports = { DEFAULTS, get, list, update, renderPdf, renderManyPdf, newDoc, dmy, LABELS };
