/**
 * Courrier sortant (version 0.6.0, CDC CE-013, CE-014, CE-100 à CE-106). Brouillon sans numéro, circuit de validation par le responsable du
 * service (réglable par entité ; vide par défaut : un brouillon soumis est validé tout de suite), numéro de départ `D-<préfixe>-<année>-<n>`
 * attribué à la validation seulement (registre sans trou, jamais réutilisé), envoi daté avec son mode, lettre PDF. Une réponse liée reprend
 * le destinataire, la langue, la référence et l'objet du courrier d'entrée, et fait passer celui-ci à « répondu » à l'envoi. Un courrier validé
 * ou envoyé ne se corrige pas : une erreur se corrige par un nouveau courrier. Le journal d'audit ne garde ni objet ni texte.
 * Version 0.6.3 (CE-103, E66) : un document final produit hors de l'application (PDF signé, par exemple) se dépose sur le courrier tant
 * qu'il n'est ni envoyé ni abandonné ; un nouveau dépôt remplace le précédent, qui reste conservé. Envoyé par courriel, c'est ce document
 * qui part, à la place de la lettre produite par l'application.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { todayInInstance } = require('../instance');
const rights = require('../rights');
const access = require('./access');
const letters = require('./letters');
const mailer = require('./mailer');
const substitutions = require('./substitutions');
const pieces = require('./pieces');

const pad = (n, digits) => String(n).padStart(digits, '0');
const MODES = ['courriel', 'poste', 'recommande', 'main', 'ebox'];
const COLUMNS = `o.id, o.entity_id, e.code AS entity_code, o.service_id, sv.name_fr AS service_name_fr, sv.name_nl AS service_name_nl, o.number, o.status, o.in_reply_to,
  im.number AS in_reply_to_number, o.recipient_contact_id, c.kind AS recipient_kind, c.name AS recipient_name, c.first_name AS recipient_first_name, c.organisation AS recipient_organisation,
  o.lang, o.subject, o.your_reference, o.author_id, au.first_name AS author_first_name, au.last_name AS author_last_name, o.submitted_at, o.validated_at, o.sent_at, o.send_mode,
  o.tracking_number, o.return_reason, o.abandon_reason, o.created_at, o.updated_at`;
const FROM = `FROM outgoing_mails o JOIN entities e ON e.id = o.entity_id JOIN contacts c ON c.id = o.recipient_contact_id JOIN users au ON au.id = o.author_id
  LEFT JOIN org_services sv ON sv.id = o.service_id LEFT JOIN mails im ON im.id = o.in_reply_to`;

const raw = (id) => {
  const o = getDb().prepare('SELECT * FROM outgoing_mails WHERE id = ?').get(id);
  if (!o) throw new AppError(404, 'NOT_FOUND');
  return o;
};

/** Qui est la personne par rapport à ce courrier sortant : auteur, registre de l'entité, membre ou responsable du service. */
function who(user, o) {
  const register = access.isRegister(user, o.entity_id);
  const member = !!o.service_id && access.isMemberOf(user, o.entity_id, o.service_id);
  const chef = member && rights.hasEntityRole(user, o.entity_id, ['chef_service']);
  return { author: o.author_id === user.id, register, member, chef };
}
const canRead = (w) => w.author || w.register || w.member;

function rightsOf(user, o) {
  const w = who(user, o);
  const draft = o.status === 'brouillon';
  return {
    edit: draft && (w.author || w.register),
    submit: draft && (w.author || w.register),
    abandon: draft && (w.author || w.register),
    validate: o.status === 'en_validation' && (w.register || w.chef),
    return: o.status === 'en_validation' && (w.register || w.chef),
    send: o.status === 'valide' && (w.author || w.register || w.chef),
    pdf: true,
    document: ['brouillon', 'en_validation', 'valide'].includes(o.status) && (w.author || w.register || w.chef),
  };
}

function load(user, id) {
  const o = raw(id);
  if (!canRead(who(user, o))) throw new AppError(404, 'NOT_FOUND');
  return o;
}

const validationRequired = (entityId) => {
  const r = getDb().prepare('SELECT validation_required FROM outgoing_settings WHERE entity_id = ?').get(entityId);
  return !!(r && r.validation_required);
};

function event(db, id, kind, userId, note) {
  db.prepare('INSERT INTO outgoing_events (outgoing_id, kind, author_id, note) VALUES (?, ?, ?, ?)').run(id, kind, userId, note || null);
}

function timeline(id) {
  return getDb().prepare(`SELECT ev.id, ev.kind AS type, ev.note AS reason, ev.created_at AS at, u.first_name AS author_first_name, u.last_name AS author_last_name
    FROM outgoing_events ev LEFT JOIN users u ON u.id = ev.author_id WHERE ev.outgoing_id = ? ORDER BY ev.id DESC`).all(id);
}

const DOC_COLUMNS = `d.id, d.original_name, d.mime, d.size_bytes, d.sha256, d.created_at, u.first_name AS created_by_first_name, u.last_name AS created_by_last_name`;

/** Document final en vigueur d'un courrier sortant, ou null. */
function currentDocument(id) {
  return getDb().prepare(`SELECT ${DOC_COLUMNS} FROM outgoing_documents d LEFT JOIN users u ON u.id = d.created_by WHERE d.outgoing_id = ? AND d.is_current = 1`).get(id) || null;
}

function view(user, id) {
  const o = load(user, id);
  const row = getDb().prepare(`SELECT ${COLUMNS}, o.body, o.signer ${FROM} WHERE o.id = ?`).get(id);
  const documents = getDb().prepare('SELECT COUNT(*) AS n FROM outgoing_documents WHERE outgoing_id = ?').get(id).n;
  return { ...row, document: currentDocument(id), documents_count: documents, timeline: timeline(id), rights: rightsOf(user, o), validation_required: validationRequired(o.entity_id) };
}

/**
 * Dépôt du document final (CE-103) : PDF seulement, vérifié sur ses premiers octets, sous le plafond des pièces. Le fichier est rangé sous
 * un nom généré, hors racine web ; un dépôt précédent cesse d'être en vigueur mais reste conservé. Le fichier temporaire est toujours effacé.
 */
function depositDocument(user, id, receivedPath, originalName, channel = 'api') {
  let finalPath = null;
  const tmpPath = pieces.tmpFile(receivedPath);
  try {
    const o = load(user, id);
    if (!rightsOf(user, o).document) {
      const open = ['brouillon', 'en_validation', 'valide'].includes(o.status);
      throw new AppError(open ? 403 : 409, open ? 'FORBIDDEN' : 'TRANSITION');
    }
    if (!tmpPath || !fs.existsSync(tmpPath)) throw new AppError(400, 'FILE_MISSING');
    const size = fs.statSync(tmpPath).size;
    const { maxBytes, maxMb } = pieces.limits();
    if (size === 0) throw new AppError(400, 'FILE_EMPTY');
    if (size > maxBytes) throw new AppError(413, 'FILE_TOO_LARGE', [`max_mb: ${maxMb}`]);
    const type = pieces.detectType(pieces.readHead(tmpPath));
    if (!type || type === 'tiff' || type.mime !== 'application/pdf') throw new AppError(415, 'FILE_PDF_ONLY');
    const sha = pieces.sha256File(tmpPath);
    const now = new Date();
    const storageName = `sortant/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomBytes(16).toString('hex')}.pdf`;
    finalPath = pieces.absolutePath(storageName);
    fs.mkdirSync(path.dirname(finalPath), { recursive: true });
    fs.renameSync(tmpPath, finalPath);
    const name = pieces.cleanName(originalName);
    const db = getDb();
    let replaced = false;
    db.transaction(() => {
      replaced = db.prepare('UPDATE outgoing_documents SET is_current = 0 WHERE outgoing_id = ? AND is_current = 1').run(id).changes > 0;
      db.prepare('INSERT INTO outgoing_documents (outgoing_id, storage_name, original_name, mime, size_bytes, sha256, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(id, storageName, name, 'application/pdf', size, sha, user.id);
      event(db, id, 'document', user.id, name);
      db.prepare("UPDATE outgoing_mails SET updated_at = datetime('now') WHERE id = ?").run(id);
    })();
    logAudit(user.id, 'outgoing.document', 'outgoing', id, { size_bytes: size, sha256: sha, replaced }, channel);
    finalPath = null;
    return view(user, id);
  } finally {
    if (tmpPath && fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
    if (finalPath && fs.existsSync(finalPath)) fs.rmSync(finalPath, { force: true });
  }
}

/** Dépôt depuis un contenu en mémoire (outil MCP) : passe par un fichier temporaire et les mêmes contrôles. */
function depositDocumentFromBuffer(user, id, buffer, originalName, channel = 'mcp') {
  fs.mkdirSync(pieces.TMP_DIR, { recursive: true });
  const tmp = path.join(pieces.TMP_DIR, `mcp-${crypto.randomBytes(12).toString('hex')}`);
  fs.writeFileSync(tmp, buffer);
  return depositDocument(user, id, tmp, originalName, channel);
}

/** Fichier du document final en vigueur : chemin absolu et nom d'origine (droits de lecture du courrier sortant). */
function documentFile(user, id) {
  load(user, id);
  return documentFileOf(id);
}
function documentFileOf(id) {
  const d = getDb().prepare('SELECT storage_name, original_name, size_bytes FROM outgoing_documents WHERE outgoing_id = ? AND is_current = 1').get(id);
  if (!d) throw new AppError(404, 'NO_DOCUMENT');
  const file = pieces.absolutePath(d.storage_name);
  if (!fs.existsSync(file)) { console.error(`[SORTANT] Fichier absent du disque pour le document final du courrier sortant ${id}`); throw new AppError(404, 'FILE_LOST'); }
  return { file, original_name: d.original_name, size_bytes: d.size_bytes };
}

const checkContact = (id) => { if (!getDb().prepare('SELECT 1 FROM contacts WHERE id = ? AND is_active = 1').get(id)) throw new AppError(409, 'REFERENCE_INVALID'); };

/** Un service que l'on choisit pour son courrier : membre de ce service (ou registre), dans cette entité. */
function checkService(user, entityId, serviceId) {
  if (!serviceId) return null;
  if (!getDb().prepare('SELECT 1 FROM org_service_entities WHERE entity_id = ? AND service_id = ?').get(entityId, serviceId)) throw new AppError(409, 'REFERENCE_INVALID');
  if (!access.isRegister(user, entityId) && !access.isMemberOf(user, entityId, serviceId)) throw new AppError(403, 'FORBIDDEN');
  return serviceId;
}

/** Brouillon : à partir de rien, ou réponse liée à un courrier d'entrée que la personne lit (destinataire, langue, référence et objet repris). */
function create(user, data, channel = 'api') {
  const db = getDb();
  let entityId = data.entity_id;
  let defaults = {};
  let replyTo = null;
  if (data.in_reply_to) {
    const m = db.prepare(`SELECT m.id, m.number, m.entity_id, m.service_id, m.agent_id, m.status, m.processing, m.confidentiality, m.sender_contact_id, m.lang, m.subject, m.sender_reference,
      c.lang AS c_lang FROM mails m JOIN contacts c ON c.id = m.sender_contact_id WHERE m.id = ?`).get(data.in_reply_to);
    if (!m) throw new AppError(404, 'NOT_FOUND');
    if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
    if (access.effectiveStatus(m) === 'annule') throw new AppError(409, 'CANCELLED');
    if (entityId && entityId !== m.entity_id) throw new AppError(409, 'REFERENCE_INVALID');
    entityId = m.entity_id;
    replyTo = m.id;
    const sealed = access.levelOf(m.id) === 'confidentiel';
    defaults = {
      recipient_contact_id: m.sender_contact_id, lang: ['fr', 'nl'].includes(m.lang) ? m.lang : (['fr', 'nl'].includes(m.c_lang) ? m.c_lang : 'fr'),
      your_reference: m.sender_reference || null, subject: sealed ? '' : m.subject, service_id: m.service_id,
    };
  }
  if (!entityId) throw new AppError(400, 'VALIDATION', ['entity_id']);
  const w = { register: access.isRegister(user, entityId), agent: access.isAgent(user, entityId) };
  if (!w.register && !w.agent) throw new AppError(403, 'FORBIDDEN');
  const recipient = data.recipient_contact_id || defaults.recipient_contact_id;
  const subject = String(data.subject ?? defaults.subject ?? '').trim();
  if (!recipient) throw new AppError(400, 'VALIDATION', ['recipient_contact_id']);
  if (!subject) throw new AppError(400, 'VALIDATION', ['subject']);
  checkContact(recipient);
  // Le service par défaut d'une réponse est celui du courrier d'entrée si la personne en est membre ; sinon le premier de ses services.
  let serviceId = data.service_id ?? null;
  if (serviceId === null && defaults.service_id && (w.register || access.isMemberOf(user, entityId, defaults.service_id))) serviceId = defaults.service_id;
  if (serviceId === null && !w.register) serviceId = access.serviceIdsOf(user.id, entityId)[0] || null;
  checkService(user, entityId, serviceId);
  if (!w.register && !serviceId) throw new AppError(409, 'SERVICE_REQUIRED');
  const lang = data.lang || defaults.lang || 'fr';
  const id = db.transaction(() => {
    const r = db.prepare(`INSERT INTO outgoing_mails (entity_id, service_id, in_reply_to, recipient_contact_id, lang, subject, your_reference, body, signer, author_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(entityId, serviceId, replyTo, recipient, lang, subject, data.your_reference ?? defaults.your_reference ?? null, data.body || '', data.signer || null, user.id);
    event(db, r.lastInsertRowid, 'creation', user.id);
    return r.lastInsertRowid;
  })();
  if (replyTo) substitutions.record(user, { id: replyTo, number: null, entity_id: entityId, service_id: defaults.service_id, agent_id: null }, 'commentaire', channel);
  logAudit(user.id, 'outgoing.create', 'outgoing', id, { entity_id: entityId, in_reply_to: replyTo }, channel);
  return view(user, id);
}

function update(user, id, data, channel = 'api') {
  const o = load(user, id);
  if (!rightsOf(user, o).edit) throw new AppError(o.status === 'brouillon' ? 403 : 409, o.status === 'brouillon' ? 'FORBIDDEN' : 'TRANSITION');
  const sets = {};
  if (data.recipient_contact_id !== undefined) { checkContact(data.recipient_contact_id); sets.recipient_contact_id = data.recipient_contact_id; }
  if (data.lang !== undefined) sets.lang = data.lang;
  if (data.subject !== undefined) { const s = String(data.subject).trim(); if (!s) throw new AppError(400, 'VALIDATION', ['subject']); sets.subject = s; }
  if (data.your_reference !== undefined) sets.your_reference = data.your_reference || null;
  if (data.body !== undefined) sets.body = data.body;
  if (data.signer !== undefined) sets.signer = data.signer || null;
  if (data.service_id !== undefined) sets.service_id = checkService(user, o.entity_id, data.service_id);
  const keys = Object.keys(sets);
  if (keys.length > 0) {
    getDb().prepare(`UPDATE outgoing_mails SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`).run(...keys.map((k) => sets[k]), id);
    logAudit(user.id, 'outgoing.update', 'outgoing', id, { fields: keys }, channel);
  }
  return view(user, id);
}

/** Attribue le numéro de départ dans le registre de départ de l'entité, dans la transaction de la validation. */
function assignNumber(db, o) {
  const reg = db.prepare("SELECT id, prefix, digits FROM registers WHERE entity_id = ? AND direction = 'depart' AND is_active = 1").get(o.entity_id);
  if (!reg) throw new AppError(409, 'REGISTER_MISSING');
  const year = Number(todayInInstance().slice(0, 4));
  db.prepare('INSERT OR IGNORE INTO register_counters (register_id, year, last_number) VALUES (?, ?, 0)').run(reg.id, year);
  db.prepare('UPDATE register_counters SET last_number = last_number + 1 WHERE register_id = ? AND year = ?').run(reg.id, year);
  const seq = db.prepare('SELECT last_number FROM register_counters WHERE register_id = ? AND year = ?').get(reg.id, year).last_number;
  return { register_id: reg.id, year, seq, number: `${reg.prefix}-${year}-${pad(seq, reg.digits)}` };
}

function validateNow(db, user, o) {
  if (!String(o.body || '').trim()) throw new AppError(400, 'VALIDATION', ['body']);
  const n = assignNumber(db, o);
  db.prepare(`UPDATE outgoing_mails SET status = 'valide', register_id = ?, year = ?, seq = ?, number = ?, validated_by = ?, validated_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`)
    .run(n.register_id, n.year, n.seq, n.number, user.id, o.id);
  event(db, o.id, 'validation', user.id);
  return n.number;
}

/** Soumettre : avec un circuit de validation (entité qui l'exige et service connu), le brouillon passe « en validation » ; sinon il est validé tout de suite (CE-014). */
function submit(user, id, channel = 'api') {
  const o = load(user, id);
  if (!rightsOf(user, o).submit) throw new AppError(o.status === 'brouillon' ? 403 : 409, o.status === 'brouillon' ? 'FORBIDDEN' : 'TRANSITION');
  const db = getDb();
  let number = null;
  db.transaction(() => {
    if (validationRequired(o.entity_id) && o.service_id) {
      if (!String(o.body || '').trim()) throw new AppError(400, 'VALIDATION', ['body']);
      db.prepare("UPDATE outgoing_mails SET status = 'en_validation', submitted_at = datetime('now'), return_reason = NULL, updated_at = datetime('now') WHERE id = ?").run(id);
      event(db, id, 'soumission', user.id);
    } else {
      number = validateNow(db, user, o);
    }
  })();
  logAudit(user.id, number ? 'outgoing.validate' : 'outgoing.submit', 'outgoing', id, { number }, channel);
  return view(user, id);
}

function validate(user, id, channel = 'api') {
  const o = load(user, id);
  if (!rightsOf(user, o).validate) throw new AppError(o.status === 'en_validation' ? 403 : 409, o.status === 'en_validation' ? 'FORBIDDEN' : 'TRANSITION');
  const db = getDb();
  let number;
  db.transaction(() => { number = validateNow(db, user, o); })();
  logAudit(user.id, 'outgoing.validate', 'outgoing', id, { number }, channel);
  return view(user, id);
}

function sendBack(user, id, data, channel = 'api') {
  const o = load(user, id);
  if (!rightsOf(user, o).return) throw new AppError(o.status === 'en_validation' ? 403 : 409, o.status === 'en_validation' ? 'FORBIDDEN' : 'TRANSITION');
  const reason = String(data.reason || '').trim();
  if (!reason) throw new AppError(400, 'VALIDATION', ['reason']);
  const db = getDb();
  db.transaction(() => {
    db.prepare("UPDATE outgoing_mails SET status = 'brouillon', return_reason = ?, updated_at = datetime('now') WHERE id = ?").run(reason, id);
    event(db, id, 'renvoi', user.id, reason);
  })();
  logAudit(user.id, 'outgoing.return', 'outgoing', id, {}, channel);
  return view(user, id);
}

function abandon(user, id, data, channel = 'api') {
  const o = load(user, id);
  if (!rightsOf(user, o).abandon) throw new AppError(o.status === 'brouillon' ? 403 : 409, o.status === 'brouillon' ? 'FORBIDDEN' : 'TRANSITION');
  const reason = String(data.reason || '').trim();
  if (!reason) throw new AppError(400, 'VALIDATION', ['reason']);
  const db = getDb();
  db.transaction(() => {
    db.prepare("UPDATE outgoing_mails SET status = 'abandonne', abandon_reason = ?, updated_at = datetime('now') WHERE id = ?").run(reason, id);
    event(db, id, 'abandon', user.id, reason);
  })();
  logAudit(user.id, 'outgoing.abandon', 'outgoing', id, {}, channel);
  return view(user, id);
}

function context(o) {
  const db = getDb();
  const c = db.prepare('SELECT kind, name, first_name, organisation, email, street, postal_code, city, country FROM contacts WHERE id = ?').get(o.recipient_contact_id);
  const e = db.prepare('SELECT name_fr, name_nl FROM entities WHERE id = ?').get(o.entity_id);
  return {
    entityName: o.lang === 'nl' ? (e.name_nl || e.name_fr) : e.name_fr, today: todayInInstance(),
    recipient: c.kind === 'organisation' ? c.name : [c.first_name, c.name].filter(Boolean).join(' ') + (c.organisation ? `\n${c.organisation}` : ''),
    address: [c.street, [c.postal_code, c.city].filter(Boolean).join(' '), c.country].filter(Boolean), email: c.email,
  };
}

/** Lettre en PDF, lisible de qui lit le courrier sortant ; un brouillon porte la mention « Brouillon ». */
async function pdf(user, id) {
  const o = load(user, id);
  const buffer = await letters.renderPdf(o, context(o));
  return { filename: `${o.number || `brouillon-${o.id}`}.pdf`, buffer };
}

/**
 * Envoi d'un courrier validé : courriel (la lettre PDF en pièce jointe, à l'adresse du destinataire), poste, recommandé (numéro de suivi
 * obligatoire), remise en main propre. eBox viendra après instruction de l'accès (D-06). La date d'envoi est notée ; le courrier d'entrée
 * auquel il répond passe à « répondu » (CE-106).
 */
async function send(user, id, data, channel = 'api') {
  const o = load(user, id);
  if (!rightsOf(user, o).send) throw new AppError(o.status === 'valide' ? 403 : 409, o.status === 'valide' ? 'FORBIDDEN' : 'TRANSITION');
  if (!MODES.includes(data.mode)) throw new AppError(400, 'VALIDATION', ['mode']);
  if (data.mode === 'ebox') throw new AppError(409, 'MODE_UNAVAILABLE');
  const tracking = String(data.tracking_number || '').trim();
  if (data.mode === 'recommande' && !tracking) throw new AppError(400, 'VALIDATION', ['tracking_number']);
  if (data.mode === 'courriel') {
    const ctx = context(o);
    if (!ctx.email) throw new AppError(409, 'NO_ADDRESS');
    if (!mailer.isReady()) throw new AppError(409, 'MAIL_NOT_CONFIGURED');
    // Le document final déposé part à la place de la lettre produite par l'application (CE-103).
    const final = getDb().prepare('SELECT 1 FROM outgoing_documents WHERE outgoing_id = ? AND is_current = 1').get(id);
    const buffer = final ? fs.readFileSync(documentFileOf(id).file) : await letters.renderPdf(o, ctx);
    const text = o.lang === 'nl' ? `Geachte mevrouw, geachte heer,\n\nGelieve in bijlage onze brief ${o.number} te vinden.\n\n${ctx.entityName}` : `Madame, Monsieur,\n\nVeuillez trouver ci-joint notre courrier ${o.number}.\n\n${ctx.entityName}`;
    await mailer.send({ to: ctx.email, subject: `${o.number} : ${o.subject}`, text, attachments: [{ filename: `${o.number}.pdf`, content: buffer, contentType: 'application/pdf' }] });
  }
  const db = getDb();
  db.transaction(() => {
    db.prepare(`UPDATE outgoing_mails SET status = 'envoye', sent_by = ?, sent_at = datetime('now'), send_mode = ?, tracking_number = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(user.id, data.mode, tracking || null, id);
    event(db, id, 'envoi', user.id, data.mode);
    if (o.in_reply_to) db.prepare("UPDATE mails SET answered_at = datetime('now'), answered_by = ? WHERE id = ?").run(id, o.in_reply_to);
  })();
  logAudit(user.id, 'outgoing.send', 'outgoing', id, { number: o.number, mode: data.mode }, channel);
  return view(user, id);
}

/** Liste : le registre de l'entité voit tout ; les autres voient leurs courriers et ceux de leurs services. */
function list(user, { entity_id: entityId, status, q, recipient_contact_id: recipient, limit = 50, offset = 0 } = {}) {
  const regs = new Set();
  const parts = [];
  const params = [];
  const ents = [...new Set(((user && user.roles) || []).filter((r) => ['secretariat', 'gestionnaire', 'agent', 'chef_service'].includes(r.role)).map((r) => r.entity_id))];
  if (entityId && !ents.includes(Number(entityId))) throw new AppError(403, 'FORBIDDEN');
  for (const e of ents) {
    if (entityId && e !== Number(entityId)) continue;
    if (access.isRegister(user, e)) { regs.add(e); parts.push('o.entity_id = ?'); params.push(e); continue; }
    const services = access.serviceIdsOf(user.id, e);
    const own = ['o.author_id = ?'];
    const ownParams = [user.id];
    if (services.length > 0) { own.push(`o.service_id IN (${services.map(() => '?').join(', ')})`); ownParams.push(...services); }
    parts.push(`(o.entity_id = ? AND (${own.join(' OR ')}))`);
    params.push(e, ...ownParams);
  }
  if (parts.length === 0) return { rows: [], pagination: { total: 0, limit, offset } };
  const where = [`(${parts.join(' OR ')})`];
  if (status) { where.push('o.status = ?'); params.push(status); }
  if (recipient) { where.push('o.recipient_contact_id = ?'); params.push(recipient); }
  if (q) {
    const like = `%${String(q).replace(/[\\%_]/g, '\\$&')}%`;
    where.push("(o.number LIKE ? ESCAPE '\\' OR o.subject LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR c.organisation LIKE ? ESCAPE '\\')");
    params.push(like, like, like, like);
  }
  const clause = `WHERE ${where.join(' AND ')}`;
  const db = getDb();
  const total = db.prepare(`SELECT COUNT(*) AS n FROM outgoing_mails o JOIN contacts c ON c.id = o.recipient_contact_id ${clause}`).get(...params).n;
  const rows = db.prepare(`SELECT ${COLUMNS} ${FROM} ${clause} ORDER BY o.id DESC LIMIT ? OFFSET ?`).all(...params, limit, offset);
  return { rows, pagination: { total, limit, offset } };
}

// ---------------------------------------------------------------- réglage par entité : la validation est-elle exigée ?

function getSettings(user, entityId) {
  if (!rights.isAdmin(user) && !rights.hasEntityRole(user, entityId, ['secretariat', 'gestionnaire', 'agent', 'chef_service'])) throw new AppError(403, 'FORBIDDEN');
  if (!getDb().prepare('SELECT 1 FROM entities WHERE id = ?').get(entityId)) throw new AppError(409, 'REFERENCE_INVALID');
  return { entity_id: entityId, validation_required: validationRequired(entityId) };
}
function updateSettings(user, entityId, data, channel = 'api') {
  rights.assertTypeManager(user, entityId);
  if (!getDb().prepare('SELECT 1 FROM entities WHERE id = ?').get(entityId)) throw new AppError(409, 'REFERENCE_INVALID');
  getDb().prepare(`INSERT INTO outgoing_settings (entity_id, validation_required, updated_by) VALUES (?, ?, ?)
    ON CONFLICT(entity_id) DO UPDATE SET validation_required = excluded.validation_required, updated_by = excluded.updated_by, updated_at = datetime('now')`).run(entityId, data.validation_required ? 1 : 0, user.id);
  logAudit(user.id, 'outgoing_settings.update', 'entity', entityId, { validation_required: !!data.validation_required }, channel);
  return getSettings(user, entityId);
}

module.exports = {
  list, view, create, update, submit, validate, sendBack, abandon, pdf, send, getSettings, updateSettings, MODES,
  depositDocument, depositDocumentFromBuffer, documentFile, currentDocument, context, who, raw,
};
