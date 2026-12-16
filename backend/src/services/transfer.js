/**
 * Transfert d'un courrier adressé à la mauvaise entité (version 0.10.0, étape 13, CDC CE-063).
 * Le registre de l'entité d'origine transfère le courrier en un geste au registre de l'autre entité :
 * - le courrier reçoit un numéro dans le registre d'entrée de destination (année de sa date de réception, comme tout enregistrement) ;
 * - le numéro d'origine est annulé avec le motif « transféré » ; il garde le lien vers le nouveau numéro, et le nouveau vers l'ancien ;
 * - les pièces sont recopiées (fichiers distincts : la conservation de l'une ne touche pas l'autre) ;
 * - le type est choisi parmi ceux de l'entité de destination (les types sont propres à chaque entité) ; l'échéance et l'accusé suivent ce type ;
 * - le courrier arrive non attribué, dans « À attribuer » ; les tenants du registre de destination sont notifiés (nature « transfere ») ;
 * - ni les notes, ni les commentaires, ni les tâches, ni l'historique interne de l'entité d'origine ne passent : seule la note de transfert.
 * Un pli confidentiel ne se transfère pas (il se remet fermé à son destinataire nommé) ; un courrier restreint arrive restreint, sans personne
 * désignée : seul le registre de destination le lit d'abord. Un courrier clos ou annulé ne se transfère pas.
 * La personne qui transfère n'a besoin d'aucun rôle dans l'entité de destination ; elle ne lit pas le courrier transféré si elle n'en a pas.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertRegister } = require('../rights');
const access = require('./access');
const pieces = require('./pieces');
const deadlines = require('./deadlines');
const { notify } = require('./notifications');

const pad = (n, digits) => String(n).padStart(digits, '0');
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

/** Courrier d'origine, contrôlé : registre de son entité, ni annulé, ni clos, ni confidentiel. */
function origin(user, id) {
  const m = getDb().prepare(`SELECT m.id, m.number, m.entity_id, m.type_id, m.confidentiality, ${access.STATUS_SQL} AS status, t.label_fr AS type_label_fr
    FROM mails m JOIN mail_types t ON t.id = m.type_id WHERE m.id = ?`).get(id);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  assertRegister(user, m.entity_id);
  if (m.status === 'annule') throw new AppError(409, 'CANCELLED');
  if (m.status === 'clos') throw new AppError(409, 'CLOSED');
  if (m.confidentiality === 'confidentiel') throw new AppError(409, 'TRANSFER_CONFIDENTIAL');
  return m;
}

/** Entités de destination possibles : actives, autres que celle d'origine, avec un registre d'entrée actif. */
function targetsFor(entityId) {
  const db = getDb();
  return db.prepare(`SELECT e.id, e.code, e.name_fr, e.name_nl FROM entities e
    WHERE e.is_active = 1 AND e.id <> ? AND EXISTS (SELECT 1 FROM registers r WHERE r.entity_id = e.id AND r.direction = 'entree' AND r.is_active = 1) ORDER BY e.id`).all(entityId)
    .map((e) => ({ ...e, types: db.prepare('SELECT id, label_fr, label_nl FROM mail_types WHERE entity_id = ? AND is_active = 1 ORDER BY label_fr').all(e.id) }));
}

/** Choix offerts à l'écran : entités et types de destination (libellés seulement), type proposé quand le libellé français est le même. */
function options(user, id) {
  const m = origin(user, id);
  const targets = targetsFor(m.entity_id).map((t) => ({ ...t, proposed_type_id: (t.types.find((x) => norm(x.label_fr) === norm(m.type_label_fr)) || {}).id || null }));
  return { mail: { id: m.id, number: m.number, entity_id: m.entity_id }, targets };
}

function checkTarget(m, data) {
  const target = targetsFor(m.entity_id).find((t) => t.id === Number(data.entity_id));
  if (!target || !target.types.some((t) => t.id === Number(data.type_id))) throw new AppError(409, 'TRANSFER_TARGET');
  return target;
}

/** Résumé avant confirmation (outil MCP en deux appels) : rien n'est écrit. */
function summary(user, id, data) {
  const m = origin(user, id);
  const target = checkTarget(m, data);
  const type = target.types.find((t) => t.id === Number(data.type_id));
  return { number: m.number, to_entity: target.code, to_type: type.label_fr, note: data.note || null };
}

/** Contact de l'expéditeur : celui du courrier, ou le contact gardé s'il a été fusionné depuis. */
function senderOf(contactId) {
  const db = getDb();
  let c = db.prepare('SELECT id, is_active, merged_into FROM contacts WHERE id = ?').get(contactId);
  for (let i = 0; c && !c.is_active && c.merged_into && i < 5; i += 1) c = db.prepare('SELECT id, is_active, merged_into FROM contacts WHERE id = ?').get(c.merged_into);
  return c ? c.id : contactId;
}

/** Copie des fichiers des pièces rattachées (hors transaction) ; rend les lignes à écrire. */
function copyFiles(mailId) {
  const rows = getDb().prepare("SELECT storage_name, original_name, mime, size_bytes, sha256, position, source FROM pieces WHERE mail_id = ? AND status = 'rattachee' AND purged_at IS NULL ORDER BY position, id").all(mailId);
  const copies = [];
  try {
    for (const p of rows) {
      const ext = path.extname(p.storage_name);
      const now = new Date();
      const storageName = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${crypto.randomBytes(16).toString('hex')}${ext}`;
      const to = pieces.absolutePath(storageName);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(pieces.absolutePath(p.storage_name), to, fs.constants.COPYFILE_EXCL);
      copies.push({ ...p, storage_name: storageName, file: to });
    }
  } catch (e) {
    for (const c of copies) fs.rmSync(c.file, { force: true });
    throw e;
  }
  return copies;
}

function transfer(user, id, data, channel = 'api') {
  const m = origin(user, id);
  const target = checkTarget(m, data);
  const db = getDb();
  const reg = db.prepare("SELECT id, prefix, digits FROM registers WHERE entity_id = ? AND direction = 'entree' AND is_active = 1").get(target.id);
  const src = db.prepare('SELECT * FROM mails WHERE id = ?').get(m.id);
  const note = data.note ? String(data.note).trim().slice(0, 1000) || null : null;
  const level = src.confidentiality === 'restreint' ? 'restreint' : 'normal';
  const copies = copyFiles(m.id);
  let done;
  try {
    done = db.transaction(() => {
      const year = Number(src.received_date.slice(0, 4));
      db.prepare('INSERT OR IGNORE INTO register_counters (register_id, year, last_number) VALUES (?, ?, 0)').run(reg.id, year);
      db.prepare('UPDATE register_counters SET last_number = last_number + 1 WHERE register_id = ? AND year = ?').run(reg.id, year);
      const seq = db.prepare('SELECT last_number FROM register_counters WHERE register_id = ? AND year = ?').get(reg.id, year).last_number;
      const number = `${reg.prefix}-${year}-${pad(seq, reg.digits)}`;
      const r = db.prepare(`INSERT INTO mails (register_id, entity_id, year, seq, number, received_date, channel, tracking_number, sender_contact_id, addressee_name,
        subject, type_id, lang, urgency, sender_reference, document_date, pieces_count, confidentiality, origin, transferred_from, transferred_at, transferred_by, transfer_note,
        created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, ?)`).run(
        reg.id, target.id, year, seq, number, src.received_date, src.channel, src.tracking_number, senderOf(src.sender_contact_id), src.addressee_name,
        src.subject, Number(data.type_id), src.lang, src.urgency, src.sender_reference, src.document_date, src.pieces_count, level, src.origin || null,
        m.id, user.id, note, user.id, user.id);
      const newId = r.lastInsertRowid;
      for (const c of copies) {
        db.prepare(`INSERT INTO pieces (entity_id, mail_id, status, storage_name, original_name, mime, size_bytes, sha256, position, source, created_by, updated_by)
          VALUES (?, ?, 'rattachee', ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(target.id, newId, c.storage_name, c.original_name, c.mime, c.size_bytes, c.sha256, c.position, c.source || null, user.id, user.id);
      }
      db.prepare(`UPDATE mails SET status = 'annule', cancel_reason = ?, transferred_to = ?, transferred_at = datetime('now'), transferred_by = ?, transfer_note = ?,
        updated_by = ?, updated_at = datetime('now') WHERE id = ?`).run(`Transféré / Overgedragen : ${number}`, newId, user.id, note, user.id, m.id);
      // Un circuit de visa en cours sur l'origine s'arrête : le courrier n'y est plus traité.
      db.prepare("UPDATE mail_circuits SET status = 'interrompu', ended_at = datetime('now') WHERE mail_id = ? AND status = 'en_cours'").run(m.id);
      return { id: Number(newId), number };
    })();
  } catch (e) {
    for (const c of copies) fs.rmSync(c.file, { force: true });
    throw e;
  }
  // Échéance et accusé de réception selon le type de destination, comme à l'enregistrement (CE-074, CE-090).
  const due = deadlines.computeDue(target.id, Number(data.type_id), src.received_date);
  if (due) db.prepare('UPDATE mails SET due_date = ?, due_original = ? WHERE id = ?').run(due, due, done.id);
  const type = db.prepare('SELECT ack_required FROM mail_types WHERE id = ?').get(Number(data.type_id));
  if (type && type.ack_required) {
    const email = db.prepare('SELECT c.email FROM mails x JOIN contacts c ON c.id = x.sender_contact_id WHERE x.id = ?').get(done.id);
    db.prepare('UPDATE mails SET ack_status = ? WHERE id = ?').run(email && email.email ? 'a_envoyer' : 'sans_adresse', done.id);
  }
  require('./circuits').startFor(done.id, user.id);
  // Les tenants du registre de destination sont prévenus ; la notification ne porte que le numéro et sa nature.
  const registry = db.prepare(`SELECT DISTINCT r.user_id FROM user_roles r JOIN users u ON u.id = r.user_id
    WHERE r.entity_id = ? AND r.role IN ('secretariat', 'gestionnaire') AND u.is_active = 1`).all(target.id).map((x) => x.user_id);
  notify(registry, done.id, 'transfere', user.id);
  logAudit(user.id, 'mail.transfer', 'mail', m.id, { number: m.number, to_number: done.number, to_entity_id: target.id }, channel);
  logAudit(user.id, 'mail.register', 'mail', done.id, { number: done.number, entity_id: target.id, transferred_from: m.number, pieces: copies.length, confidentiality: level }, channel);
  return { mail: require('./mails').view(user, m.id), to: { id: done.id, number: done.number, entity_id: target.id, entity_code: target.code, pieces: copies.length } };
}

module.exports = { options, summary, transfer, targetsFor };
