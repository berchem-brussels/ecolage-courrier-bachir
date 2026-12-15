/**
 * Conservation appliquée (CDC CG-010, CE-134, standard 9.5), version 0.7.0, étape 20.
 * - Chaque type de courrier porte sa durée en années (écran RGPD). Quand la date de réception plus la durée est passée, la tâche quotidienne
 *   anonymise le courrier : objet, référence et notes de l'expéditeur, nom du destinataire, notes de traitement, commentaires, consignes des
 *   tâches et texte du courriel relevé ; les fichiers des pièces sont effacés du disque (la ligne reste, marquée). La ligne du registre garde
 *   numéro, dates, type, service, statut : le registre reste sans trou (CE-043).
 * - Un contact « personne » dont tous les courriers entrants sont anonymisés, et qui n'est destinataire d'aucun courrier sortant, est
 *   anonymisé à son tour (CE-134). Une organisation garde son nom (ce n'est pas une donnée personnelle).
 * - Chaque passage est inscrit (historique des anonymisations de l'écran RGPD, journal d'audit) avec les nombres, jamais les contenus.
 * - L'administrateur peut simuler (nombres par type) et lancer un passage à la main. Un type sans durée n'est jamais touché.
 */
const fs = require('fs');
const { getDb } = require('../database');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { getSetting, setSetting } = require('../settings');
const { todayInInstance } = require('../instance');
const pieces = require('./pieces');

const ANON = '[Anonymisé]';

function addYears(date, years) {
  const y = Number(date.slice(0, 4)) + Number(years);
  const md = date.slice(5, 10) === '02-29' ? '02-28' : date.slice(5, 10);
  return `${y}-${md}`;
}

/** Courriers arrivés à échéance aujourd'hui (calcul en JavaScript : même résultat sur les deux moteurs de base). */
function dueMails(today = todayInInstance()) {
  return getDb().prepare(`SELECT m.id, m.received_date, m.type_id, t.retention_years, t.label_fr, e.code AS entity_code FROM mails m JOIN mail_types t ON t.id = m.type_id
    JOIN entities e ON e.id = m.entity_id WHERE t.retention_years IS NOT NULL AND m.anonymised_at IS NULL`).all()
    .filter((m) => addYears(m.received_date, m.retention_years) <= today);
}

function summary(rows) {
  const byType = {};
  for (const m of rows) {
    const k = m.type_id;
    if (!byType[k]) byType[k] = { type_id: k, entity_code: m.entity_code, label_fr: m.label_fr, retention_years: m.retention_years, mails: 0 };
    byType[k].mails += 1;
  }
  return Object.values(byType);
}

function preview(user) {
  assertAdmin(user);
  const rows = dueMails();
  return { today: todayInInstance(), mails: rows.length, by_type: summary(rows), contacts: candidateContacts().length };
}

/** Contacts « personne » à anonymiser : tous leurs courriers entrants anonymisés (au moins un), aucun courrier sortant. */
function candidateContacts() {
  const db = getDb();
  return db.prepare(`SELECT c.id FROM contacts c WHERE c.kind = 'personne' AND c.anonymised_at IS NULL
    AND EXISTS (SELECT 1 FROM mails m WHERE m.sender_contact_id = c.id)
    AND NOT EXISTS (SELECT 1 FROM mails m WHERE m.sender_contact_id = c.id AND m.anonymised_at IS NULL)
    AND NOT EXISTS (SELECT 1 FROM outgoing_mails o WHERE o.recipient_contact_id = c.id)`).all().map((r) => r.id);
}

function anonymiseMail(db, id) {
  db.prepare(`UPDATE mails SET subject = ?, sender_reference = NULL, addressee_name = NULL, notes = NULL, tracking_number = NULL, close_note = NULL, return_reason = NULL,
    full_request_note = NULL, cancel_reason = CASE WHEN cancel_reason IS NULL THEN NULL ELSE ? END, anonymised_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(ANON, ANON, id);
  db.prepare('UPDATE mail_comments SET body = ? WHERE mail_id = ?').run(ANON, id);
  db.prepare('UPDATE mail_tasks SET instruction = ? WHERE mail_id = ?').run(ANON, id);
  db.prepare('UPDATE mail_events SET note = NULL WHERE mail_id = ?').run(id);
  db.prepare('UPDATE mail_circuit_events SET remark = NULL WHERE mail_circuit_id IN (SELECT id FROM mail_circuits WHERE mail_id = ?)').run(id);
  db.prepare('UPDATE inbound_emails SET subject = NULL, body_text = NULL, from_address = NULL, from_name = NULL, refused_json = NULL WHERE mail_id = ?').run(id);
  const files = db.prepare('SELECT id, storage_name FROM pieces WHERE mail_id = ? AND purged_at IS NULL').all(id);
  for (const p of files) {
    fs.rmSync(pieces.absolutePath(p.storage_name), { force: true });
    db.prepare("UPDATE pieces SET original_name = 'fichier anonymisé', purged_at = datetime('now') WHERE id = ?").run(p.id);
  }
  return files.length;
}

function anonymiseContact(db, id) {
  db.prepare(`UPDATE contacts SET name = ?, first_name = NULL, organisation = NULL, email = NULL, phone = NULL, street = NULL, postal_code = NULL, city = NULL, country = NULL,
    company_number = NULL, anonymised_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(ANON, id);
}

/** Un passage : anonymise les courriers échus et les contacts qui n'ont plus de courrier vivant ; inscrit le passage. */
function apply(mode, userId) {
  const db = getDb();
  const rows = dueMails();
  const out = db.transaction(() => {
    let files = 0;
    for (const m of rows) files += anonymiseMail(db, m.id);
    const contacts = candidateContacts();
    for (const c of contacts) anonymiseContact(db, c);
    return { files, contacts: contacts.length };
  })();
  const details = summary(rows).map((t) => ({ type_id: t.type_id, entity_code: t.entity_code, label_fr: t.label_fr, retention_years: t.retention_years, mails: t.mails }));
  if (rows.length || out.contacts) {
    db.prepare('INSERT INTO anonymisation_runs (mode, user_id, mails, pieces, contacts, details_json) VALUES (?, ?, ?, ?, ?, ?)').run(mode, userId || null, rows.length, out.files, out.contacts, JSON.stringify(details));
  }
  logAudit(userId || null, 'retention.run', 'settings', null, { mode, mails: rows.length, pieces: out.files, contacts: out.contacts }, mode === 'auto' ? 'job' : 'api');
  return { mode, mails: rows.length, pieces: out.files, contacts: out.contacts, by_type: details };
}

function runNow(user) {
  assertAdmin(user);
  return apply('manuel', user.id);
}

/** Tâche quotidienne : un passage par jour au plus. */
function runOncePerDay() {
  const today = todayInInstance();
  if (getSetting('retention.last_run') === today) return null;
  setSetting('retention.last_run', today);
  return apply('auto', null);
}

function history(limit = 50) {
  return getDb().prepare(`SELECT r.id, r.run_at, r.mode, r.mails, r.pieces, r.contacts, r.details_json, u.first_name, u.last_name FROM anonymisation_runs r
    LEFT JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT ?`).all(limit).map((r) => ({ ...r, details: r.details_json ? JSON.parse(r.details_json) : [], details_json: undefined }));
}

module.exports = { preview, runNow, runOncePerDay, apply, history, dueMails, addYears, ANON };
