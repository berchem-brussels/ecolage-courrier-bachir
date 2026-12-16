/**
 * Conservation appliquée (CDC CG-010, CE-134, standard 9.5), version 0.7.0, étape 20 ; étendue en 0.9.0 (écarts E37 et E103).
 * - Chaque type de courrier porte sa durée en années (écran RGPD). Quand la date de réception plus la durée est passée, la tâche quotidienne
 *   anonymise le courrier : objet, référence et notes de l'expéditeur, nom du destinataire, notes de traitement, commentaires, consignes des
 *   tâches et texte du courriel relevé ; les fichiers des pièces sont effacés du disque (la ligne reste, marquée). La ligne du registre garde
 *   numéro, dates, type, service, statut : le registre reste sans trou (CE-043).
 * - Courrier sortant (0.9.0) : un courrier envoyé ou abandonné est anonymisé quand le courrier entrant auquel il répond l'est (il porte les
 *   mêmes données), ou quand sa date d'envoi plus la durée générale du courrier sortant est passée : objet, référence, texte, signataire,
 *   numéro de suivi, motifs et notes de l'historique ; le document final déposé est effacé du disque. Le numéro de départ, les dates, le
 *   service et le mode d'envoi restent. Un brouillon ou un courrier en cours de validation n'est jamais touché.
 * - Journal (0.9.0) : passé la durée du journal, les lignes du journal d'audit, du journal des consultations et du journal des appels des
 *   applications métier sont effacées (une trace n'a pas à durer plus que son utilité). Depuis la 0.10.0, l'historique des alertes de
 *   sécurité aussi : il nomme le compte qui a agi.
 * - Tickets (0.9.0, E37) : passé la durée des tickets, un ticket terminé (résolu, clos, rejeté, annulé) perd son titre, ses textes, son
 *   contexte, sa capture et le texte de ses messages ; sa référence, son type, sa priorité, ses dates et son état restent pour les compteurs.
 * - Un contact « personne » dont tous les courriers entrants et sortants sont anonymisés est anonymisé à son tour (CE-134). Une
 *   organisation garde son nom (ce n'est pas une donnée personnelle).
 * - Chaque passage est inscrit (historique des anonymisations de l'écran RGPD, journal d'audit) avec les nombres, jamais les contenus.
 * - L'administrateur peut simuler (nombres) et lancer un passage à la main. Un type sans durée n'est jamais touché ; une durée générale
 *   vide (courrier sortant, journal, tickets) ne touche rien : la 0.9.0 n'efface rien de plus tant que l'administrateur n'a rien réglé,
 *   sauf les réponses aux courriers déjà anonymisés.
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

/** Durée générale en années (courrier sortant, journal, tickets), ou null si l'administrateur ne l'a pas fixée. */
const GENERAL = { outgoing: 'retention.outgoing_years', journal: 'retention.journal_years', tickets: 'retention.tickets_years' };
function generalYears(kind) {
  const v = String(getSetting(GENERAL[kind]) || '');
  return /^[0-9]{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= 100 ? Number(v) : null;
}

/** Jour (AAAA-MM-JJ) avant lequel une date est échue pour une durée donnée : aujourd'hui moins la durée. */
function cutoffDay(years, today = todayInInstance()) {
  return addYears(today, -Number(years));
}

/**
 * Courriers sortants à anonymiser : envoyés ou abandonnés seulement. Soit le courrier entrant auquel ils répondent est anonymisé (y compris
 * dans ce même passage : la liste des courriers échus du passage est donnée), soit leur date plus la durée générale est passée.
 */
function dueOutgoing(today = todayInInstance(), dueMailIds = []) {
  const years = generalYears('outgoing');
  const follow = new Set(dueMailIds);
  return getDb().prepare(`SELECT o.id, o.in_reply_to, o.sent_at, o.updated_at, o.created_at, m.anonymised_at AS reply_anonymised FROM outgoing_mails o
    LEFT JOIN mails m ON m.id = o.in_reply_to WHERE o.anonymised_at IS NULL AND o.status IN ('envoye', 'abandonne')`).all()
    .filter((o) => {
      if (o.reply_anonymised || (o.in_reply_to && follow.has(o.in_reply_to))) return true;
      if (years === null) return false;
      return addYears(String(o.sent_at || o.updated_at || o.created_at).slice(0, 10), years) <= today;
    });
}

/** Tickets terminés dont la date de fin plus la durée des tickets est passée. */
function dueTickets(today = todayInInstance()) {
  const years = generalYears('tickets');
  if (years === null) return [];
  return getDb().prepare(`SELECT id, closed_at, resolved_at, updated_at FROM tickets WHERE anonymised_at IS NULL AND status IN ('resolved', 'closed', 'rejected', 'cancelled')`).all()
    .filter((t) => addYears(String(t.closed_at || t.resolved_at || t.updated_at).slice(0, 10), years) <= today);
}

/** Journaux soumis à la durée du journal : journal d'audit, consultations, appels des applications métier, alertes de sécurité (0.10.0). Requêtes écrites en toutes lettres. */
const JOURNAL = [
  { count: 'SELECT COUNT(*) AS n FROM audit_log WHERE created_at < ?', purge: 'DELETE FROM audit_log WHERE created_at < ?' },
  { count: 'SELECT COUNT(*) AS n FROM consultations WHERE created_at < ?', purge: 'DELETE FROM consultations WHERE created_at < ?' },
  { count: 'SELECT COUNT(*) AS n FROM api_token_calls WHERE created_at < ?', purge: 'DELETE FROM api_token_calls WHERE created_at < ?' },
  { count: 'SELECT COUNT(*) AS n FROM security_alerts WHERE created_at < ?', purge: 'DELETE FROM security_alerts WHERE created_at < ?' },
];
/** Lignes de journal plus anciennes que la durée du journal. */
function dueJournal(today = todayInInstance()) {
  const years = generalYears('journal');
  if (years === null) return { cutoff: null, lines: 0 };
  const cutoff = `${cutoffDay(years, today)} 00:00:00`;
  let lines = 0;
  for (const j of JOURNAL) lines += Number(getDb().prepare(j.count).get(cutoff).n);
  return { cutoff, lines };
}

function preview(user) {
  assertAdmin(user);
  const rows = dueMails();
  const outgoing = dueOutgoing(undefined, rows.map((m) => m.id));
  return { today: todayInInstance(), mails: rows.length, by_type: summary(rows), contacts: candidateContacts(rows.map((m) => m.id), outgoing.map((o) => o.id)).length,
    outgoing: outgoing.length, journal: dueJournal().lines, tickets: dueTickets().length,
    general: { outgoing_years: generalYears('outgoing'), journal_years: generalYears('journal'), tickets_years: generalYears('tickets') } };
}

/**
 * Contacts « personne » à anonymiser : au moins un courrier, entrant ou sortant, et plus aucun courrier vivant. Pour la simulation, les
 * courriers qui seraient anonymisés par le passage (assumeMails, assumeOutgoing) comptent déjà comme anonymisés.
 */
function candidateContacts(assumeMails = [], assumeOutgoing = []) {
  const db = getDb();
  const am = new Set(assumeMails);
  const ao = new Set(assumeOutgoing);
  const liveIn = db.prepare('SELECT id FROM mails WHERE sender_contact_id = ? AND anonymised_at IS NULL');
  const liveOut = db.prepare('SELECT id FROM outgoing_mails WHERE recipient_contact_id = ? AND anonymised_at IS NULL');
  return db.prepare(`SELECT c.id FROM contacts c WHERE c.kind = 'personne' AND c.anonymised_at IS NULL
    AND (EXISTS (SELECT 1 FROM mails m WHERE m.sender_contact_id = c.id) OR EXISTS (SELECT 1 FROM outgoing_mails o WHERE o.recipient_contact_id = c.id))`).all()
    .filter((c) => liveIn.all(c.id).every((m) => am.has(m.id)) && liveOut.all(c.id).every((o) => ao.has(o.id)))
    .map((r) => r.id);
}

function anonymiseMail(db, id) {
  db.prepare(`UPDATE mails SET subject = ?, sender_reference = NULL, addressee_name = NULL, notes = NULL, tracking_number = NULL, close_note = NULL, return_reason = NULL,
    full_request_note = NULL, transfer_note = NULL, cancel_reason = CASE WHEN cancel_reason IS NULL THEN NULL ELSE ? END, anonymised_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(ANON, ANON, id);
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

/** Courrier sortant : textes retirés, document final effacé du disque (la ligne reste, marquée, et n'est plus « en vigueur »). */
function anonymiseOutgoing(db, id) {
  db.prepare(`UPDATE outgoing_mails SET subject = ?, your_reference = NULL, body = '', signer = NULL, tracking_number = NULL,
    return_reason = CASE WHEN return_reason IS NULL THEN NULL ELSE ? END, abandon_reason = CASE WHEN abandon_reason IS NULL THEN NULL ELSE ? END,
    anonymised_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(ANON, ANON, ANON, id);
  db.prepare('UPDATE outgoing_events SET note = NULL WHERE outgoing_id = ?').run(id);
  const files = db.prepare('SELECT id, storage_name FROM outgoing_documents WHERE outgoing_id = ? AND purged_at IS NULL').all(id);
  for (const d of files) {
    fs.rmSync(pieces.absolutePath(d.storage_name), { force: true });
    db.prepare("UPDATE outgoing_documents SET original_name = 'fichier anonymisé', is_current = 0, purged_at = datetime('now') WHERE id = ?").run(d.id);
  }
  return files.length;
}

/** Ticket terminé : titre, textes, contexte, capture et messages retirés ; référence, type, priorité, dates et état gardés. */
function anonymiseTicket(db, id) {
  db.prepare(`UPDATE tickets SET title = ?, description = NULL, expected = NULL, actual = NULL, context_json = NULL, screenshot = NULL,
    status_reason = CASE WHEN status_reason IS NULL THEN NULL ELSE ? END, resolution = CASE WHEN resolution IS NULL THEN NULL ELSE ? END,
    anonymised_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`).run(ANON, ANON, ANON, id);
  db.prepare("UPDATE ticket_messages SET body = ? WHERE ticket_id = ? AND kind = 'message'").run(ANON, id);
}

/** Un passage : anonymise ce qui est échu (courriers entrants et sortants, tickets, contacts sans courrier vivant), efface le journal échu ; inscrit le passage. */
function apply(mode, userId) {
  const db = getDb();
  const rows = dueMails();
  const out = db.transaction(() => {
    let files = 0;
    for (const m of rows) files += anonymiseMail(db, m.id);
    // Après les courriers entrants : une réponse suit le sort du courrier auquel elle répond, dans le même passage.
    const outgoing = dueOutgoing();
    for (const o of outgoing) files += anonymiseOutgoing(db, o.id);
    const tickets = dueTickets();
    for (const t of tickets) anonymiseTicket(db, t.id);
    const contacts = candidateContacts();
    for (const c of contacts) anonymiseContact(db, c);
    const j = dueJournal();
    let journal = 0;
    if (j.cutoff) for (const t of JOURNAL) journal += Number(db.prepare(t.purge).run(j.cutoff).changes);
    return { files, contacts: contacts.length, outgoing: outgoing.length, tickets: tickets.length, journal };
  })();
  const details = summary(rows).map((t) => ({ type_id: t.type_id, entity_code: t.entity_code, label_fr: t.label_fr, retention_years: t.retention_years, mails: t.mails }));
  if (rows.length || out.contacts || out.outgoing || out.tickets || out.journal) {
    db.prepare('INSERT INTO anonymisation_runs (mode, user_id, mails, pieces, contacts, outgoing, journal, tickets, details_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(mode, userId || null, rows.length, out.files, out.contacts, out.outgoing, out.journal, out.tickets, JSON.stringify(details));
  }
  logAudit(userId || null, 'retention.run', 'settings', null, { mode, mails: rows.length, pieces: out.files, contacts: out.contacts, outgoing: out.outgoing, journal: out.journal, tickets: out.tickets }, mode === 'auto' ? 'job' : 'api');
  return { mode, mails: rows.length, pieces: out.files, contacts: out.contacts, outgoing: out.outgoing, journal: out.journal, tickets: out.tickets, by_type: details };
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
  return getDb().prepare(`SELECT r.id, r.run_at, r.mode, r.mails, r.pieces, r.contacts, r.outgoing, r.journal, r.tickets, r.details_json, u.first_name, u.last_name FROM anonymisation_runs r
    LEFT JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT ?`).all(limit).map((r) => ({ ...r, details: r.details_json ? JSON.parse(r.details_json) : [], details_json: undefined }));
}

module.exports = { preview, runNow, runOncePerDay, apply, history, dueMails, dueOutgoing, dueTickets, dueJournal, generalYears, addYears, ANON, GENERAL };
