/**
 * Preuves d'échec, version 0.6.0 et suivantes (standard, section 14) : chaque contrôle de sécurité, de confidentialité ou de règle métier ajouté dans la
 * version est neutralisé sur le code réel, un à la fois ; la suite qui le couvre est jouée ; le fichier est restauré, même en cas d'erreur.
 * Un contournement que la suite ne voit pas est écrit « NON DÉTECTÉ » : il appelle un test, jamais une retouche du résultat.
 * Usage, depuis la racine du dépôt :  node docs/essais/preuves-echec.mjs serveur|interface [préfixe] > résultat.md
 * Le préfixe facultatif ne joue que les contournements dont le libellé commence par lui (par exemple « 0.6.3 »). Ceux de la 0.6.3 portent la
 * version en tête ; « (PostgreSQL) » demande un PostgreSQL d'essai joignable (TEST_PG_URL, port 54329 par défaut).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const ROOT = new URL('../..', import.meta.url).pathname;
const B = 'backend/src/';
const F = 'frontend/src/';

const SERVEUR = [
  ['Recherche globale sans la condition de lecture', `${B}services/mails.js`, 'const readable = access.readableSql(user);\n  const t = textMatch', "const readable = { sql: '1 = 1', params: [] };\n  const t = textMatch", ['listes.test.js']],
  ['Export : formules de tableur non neutralisées', `${B}services/exports.js`, "return /^[=+\\-@\\t\\r]/.test(s) ? `'${s}` : s;", 'return s;', ['listes.test.js']],
  ['Prolongation d’échéance sans motif', `${B}services/deadlines.js`, "  if (!reason) throw new AppError(400, 'VALIDATION', ['reason']);", '', ['delais.test.js']],
  ['Accusé : objet d’un courrier restreint cité', `${B}services/acks.js`, "objet: access.levelOf(m.id) === 'normal' ? m.subject : '',", 'objet: m.subject,', ['accuses.test.js']],
  ['Accusé envoyé deux fois', `${B}services/acks.js`, "  if (m.ack_status === 'envoye' || m.ack_status === 'pdf') throw new AppError(409, 'ACK_ALREADY_SENT');", '', ['accuses.test.js']],
  ['Mot de passe de messagerie renvoyé', `${B}services/mail-settings.js`, 'password_set: mailer.passwordSet(),', 'password_set: mailer.passwordSet(), smtp_password: c.password,', ['accuses.test.js']],
  ['Modèle : champ inconnu accepté', `${B}services/templates.js`, 'if (unknown.length > 0) throw', 'if (false) throw', ['accuses.test.js']],
  ['Pièce jointe donnée par un chemin de fichier', `${B}services/mailer.js`, "if (!Buffer.isBuffer(a.content)) throw new AppError(500, 'INTERNAL');", '', ['accuses.test.js']],
  ['Tableau de bord : un agent compte toute l’entité', `${B}services/dashboard.js`, 'if (access.isRegister(user, entityId)) return {', 'if (true) return {', ['tableau.test.js']],
  ['Tableau de bord : clos et annulés comptés', `${B}services/dashboard.js`, `const OPEN = "('enregistre', 'en_traitement')";`, `const OPEN = "('enregistre', 'en_traitement', 'clos', 'annule')";`, ['tableau.test.js']],
  ['Date de réception corrigée hors de l’année du numéro', `${B}services/corrections.js`, 'if (Number(data.received_date.slice(0, 4)) !== m.year)', 'if (false)', ['date-reception.test.js']],
  ['Date de réception corrigée sans motif', `${B}services/corrections.js`, "  if (!reason) throw new AppError(400, 'VALIDATION', ['reason']);", '', ['date-reception.test.js']],
  ['Date de réception corrigée par un non-registre', `${B}services/corrections.js`, '  rights.assertRegister(user, m.entity_id);', '', ['date-reception.test.js']],
  ['Suppléance annulée encore active', `${B}services/access.js`, 'AND s.entity_id = ? AND s.cancelled_at IS NULL AND s.starts_on', 'AND s.entity_id = ? AND s.starts_on', ['suppleances.test.js']],
  ['Suppléance à venir déjà active', `${B}services/access.js`, 'AND s.cancelled_at IS NULL AND s.starts_on <= ? AND s.ends_on >= ?)) ORDER BY us.service_id', 'AND s.cancelled_at IS NULL AND s.starts_on <> ? AND s.ends_on >= ?)) ORDER BY us.service_id', ['suppleances.test.js']],
  ['Agent nommé : n’importe quel agent lit', `${B}services/access.js`, 'if (m.agent_id && actingIds(user, m.entity_id).includes(m.agent_id)) return true;', 'if (m.agent_id) return true;', ['suppleances.test.js', 'attribution.test.js']],
  ['Suppléance réglée pour autrui par un agent', `${B}services/substitutions.js`, "if (absentId !== user.id && !isManager(user, entityId)) throw new AppError(403, 'FORBIDDEN');", '', ['suppleances.test.js']],
  ['Suppléance annulée par le suppléant', `${B}services/substitutions.js`, 'if (!(s.absent_id === user.id || isManager(user, s.entity_id)))', 'if (!(s.absent_id === user.id || s.substitute_id === user.id || isManager(user, s.entity_id)))', ['suppleances.test.js']],
  ['Courrier sortant lisible de tous', `${B}services/outgoing.js`, 'const canRead = (w) => w.author || w.register || w.member;', 'const canRead = () => true;', ['sortant.test.js']],
  ['Courrier sortant validé par son auteur simple', `${B}services/outgoing.js`, "validate: o.status === 'en_validation' && (w.register || w.chef),", "validate: o.status === 'en_validation' && (w.register || w.chef || w.author),", ['sortant.test.js']],
  ['Circuit de validation contourné', `${B}services/outgoing.js`, 'if (validationRequired(o.entity_id) && o.service_id) {', 'if (false) {', ['sortant.test.js']],
  ['Réponse à un courrier que la personne ne lit pas', `${B}services/outgoing.js`, "    if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');", '', ['sortant.test.js']],
  ['Réponse à un pli : objet fixe repris', `${B}services/outgoing.js`, "subject: sealed ? '' : m.subject,", 'subject: m.subject,', ['sortant.test.js']],
  ['Recommandé sans numéro de suivi', `${B}services/outgoing.js`, "  if (data.mode === 'recommande' && !tracking) throw new AppError(400, 'VALIDATION', ['tracking_number']);", '', ['sortant.test.js']],
  ['Pont : réécriture dans les littéraux', `${B}pg-translate.js`, '(p.lit ? p : { ...p, text: code(p.text) })', '({ ...p, text: code(p.text) })', ['postgres.test.js']],
  ['Pont : booléen passé tel quel', `${B}pg-handle.js`, "(typeof p === 'boolean' ? (p ? 1 : 0) : p)", 'p', ['postgres.test.js']],
  ['Pont : transaction imbriquée validée trop tôt', `${B}pg-handle.js`, '        if (depth > 0) return fn(...args);\n', '', ['postgres.test.js']],
  ['Copie : base cible déjà remplie écrasée', 'backend/scripts/sqlite-vers-postgres.js', "if (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n > 0) throw new Error(", "if (false) throw new Error(", ['sqlite-vers-postgres.test.js']],
  // Version 0.6.3 : document final (CE-103) et envoi en série (CE-107).
  ['0.6.3 · Document déposé après l’envoi', `${B}services/outgoing.js`, "document: ['brouillon', 'en_validation', 'valide'].includes(o.status) && (w.author || w.register || w.chef),", 'document: (w.author || w.register || w.chef),', ['sortant-serie.test.js']],
  ['0.6.3 · Document final autre qu’un PDF', `${B}services/outgoing.js`, "if (!type || type === 'tiff' || type.mime !== 'application/pdf')", "if (!type || type === 'tiff')", ['sortant-serie.test.js']],
  ['0.6.3 · Deux documents en vigueur', `${B}services/outgoing.js`, "replaced = db.prepare('UPDATE outgoing_documents SET is_current = 0 WHERE outgoing_id = ? AND is_current = 1').run(id).changes > 0;", 'replaced = false;', ['sortant-serie.test.js']],
  ['0.6.3 · Courriel sans le document déposé', `${B}services/outgoing.js`, 'const buffer = final ? fs.readFileSync(documentFileOf(id).file) : await letters.renderPdf(o, ctx);', 'const buffer = await letters.renderPdf(o, ctx);', ['sortant-serie.test.js']],
  ['0.6.3 · Document lu sans le droit de lire le courrier', `${B}services/outgoing.js`, 'function documentFile(user, id) {\n  load(user, id);', 'function documentFile(user, id) {', ['sortant-serie.test.js']],
  ['0.6.3 · Série ouverte à tous', `${B}services/outgoing-batch.js`, '  assertRegister(user, entityId);\n', '', ['sortant-serie.test.js']],
  ['0.6.3 · Série avec les brouillons', `${B}services/outgoing-batch.js`, "o.status = 'valide' AND o.validated_at <= ?", "o.status IN ('valide', 'brouillon') AND COALESCE(o.validated_at, '') <= ?", ['sortant-serie.test.js']],
  ['0.6.3 · Série avec les documents déposés', `${B}services/outgoing-batch.js`, '.filter((r) => !r.has_document && (!wanted || wanted.includes(r.id)))', '.filter((r) => (!wanted || wanted.includes(r.id)))', ['sortant-serie.test.js']],
  ['0.6.3 · Envoi en série d’un courrier non validé', `${B}services/outgoing-batch.js`, "      if (o.status !== 'valide') throw new AppError(409, 'TRANSITION', [`id: ${id}`]);\n", '', ['sortant-serie.test.js']],
  ['0.6.3 · Envoi en série d’un courrier de l’autre entité', `${B}services/outgoing-batch.js`, 'if (!o || o.entity_id !== entityId)', 'if (!o)', ['sortant-serie.test.js']],
  ['0.6.3 · Pied de page sur une page de plus', `${B}services/letters.js`, '    doc.page.margins.bottom = 0;\n', '', ['sortant-serie.test.js']],
  ['0.6.3 · Compteurs de clés laissés en arrière (PostgreSQL)', `${B}database.js`, '    if (seq && seq.s) db.prepare(`SELECT setval(', '    if (false && seq && seq.s) db.prepare(`SELECT setval(', ['postgres.test.js']],
  ['0.6.5 · Courriel : notification déjà lue envoyée', `${B}services/notify-mail.js`, 'if (r.read_at || r.created_at < cutoff || !visible)', 'if (r.created_at < cutoff || !visible)', ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : courrier devenu invisible envoyé', `${B}services/notify-mail.js`, 'if (r.read_at || r.created_at < cutoff || !visible)', 'if (r.read_at || r.created_at < cutoff)', ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : notification trop ancienne envoyée', `${B}services/notify-mail.js`, 'if (r.read_at || r.created_at < cutoff || !visible)', 'if (r.read_at || !visible)', ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : notifications antérieures au choix envoyées', `${B}services/notify-mail.js`, '      AND n.created_at >= u.notify_email_since\n', '', ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : type d’un pli confidentiel montré', `${B}services/notify-mail.js`, "r.confidentiality === 'confidentiel' ? L.confidential :", 'false ? L.confidential :', ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : passage sans messagerie réglée', `${B}services/notify-mail.js`, 'if (!mailer.isReady() || running) return null;', 'if (running) return null;', ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : envoi refusé marqué envoyé', `${B}services/notify-mail.js`, '        result.failed += rows.length;', "        result.failed += rows.length; mark(rows.map((r) => r.id), 'envoye');", ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : résumé avant 7 h 30', `${B}services/notify-mail.js`, 'if (timeInInstance(now) < DIGEST_TIME || !mailer.isReady()) return null;', 'if (!mailer.isReady()) return null;', ['notif-courriel.test.js']],
  ['0.6.5 · Courriel : résumé deux fois le même jour', `${B}services/notify-mail.js`, "  if (last && last.value === today) return null;\n", '', ['notif-courriel.test.js']],
  ['0.6.5 · Préférence : date du choix non notée', `${B}routes/auth.js`, "notify_email = ?, notify_email_since = datetime('now'), ", 'notify_email = ?, ', ['notif-courriel.test.js']],
  ['0.6.7 · Lot : numéro d’un courrier invisible révélé', `${B}services/batch.js`, '  if (!m || !access.canSeeMail(user, m)) return null;\n', '  if (!m) return null;\n', ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · Lot : un refus arrête le lot', `${B}services/batch.js`, '      if (!(e instanceof AppError)) throw e;', '      throw e;', ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · Lot : attribution sans service acceptée', `${B}services/batch.js`, "  if (data.action === 'attribute' && !data.service_id) throw new AppError(400, 'BATCH_PARAMS', ['service_id']);\n", '', ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · Export : sélection ignorée', `${B}services/mails.js`, "    where.push(`m.id IN (${list.map(() => '?').join(', ')})`);\n    params.push(...list);\n", '', ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · Favori : étoile sur un courrier non lisible', `${B}services/favorites.js`, "  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');\n", '', ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · Favoris : courrier hors portée de l’agent montré', `${B}services/attribution.js`, "      if (isRegister(user, e)) { parts.push('(m.entity_id = ?)'); favParams.push(e); continue; }", "      { parts.push('(m.entity_id = ?)'); favParams.push(e); continue; }", ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · Filtre : suppression du filtre d’une autre personne', `${B}services/favorites.js`, "  if (!f || f.user_id !== user.id) throw new AppError(404, 'NOT_FOUND');", "  if (!f) throw new AppError(404, 'NOT_FOUND');", ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · RGPD : lecture ouverte au registre', `${B}services/gdpr.js`, '  assertRead(user);\n  const texts = {};', '  const texts = {};', ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · RGPD : textes modifiables par l’auditeur', `${B}services/gdpr.js`, '  assertWrite(user);\n  const changed = [];', '  assertRead(user);\n  const changed = [];', ['lot-favoris-rgpd.test.js']],
  ['0.6.7 · RGPD : durée modifiable par l’auditeur', `${B}services/gdpr.js`, '  assertWrite(user);\n  const db = getDb();', '  assertRead(user);\n  const db = getDb();', ['lot-favoris-rgpd.test.js']],
  ['0.6.6 · BCE : clé de contrôle ignorée', `${B}services/contacts.js`, "  if (97 - (Number(n.slice(0, 8)) % 97) !== Number(n.slice(8))) return null;\n", '', ['contacts-liens.test.js']],
  ['0.6.6 · BCE : premier chiffre libre', `${B}services/contacts.js`, "  if (n[0] !== '0' && n[0] !== '1') return null;\n", '', ['contacts-liens.test.js']],
  ['0.6.6 · BCE : numéro faux enregistré', `${B}services/contacts.js`, "if (!bce) throw new AppError(400, 'BCE_INVALID', ['company_number']);", "if (!bce) return;", ['contacts-liens.test.js']],
  ['0.6.6 · Lien : organisation reliée à une organisation', `${B}services/contacts.js`, "    if (kind !== 'personne') throw new AppError(409, 'ORG_INVALID');\n", '', ['contacts-liens.test.js']],
  ['0.6.6 · Lien : vers une personne ou un contact inactif', `${B}services/contacts.js`, "if (!org || org.kind !== 'organisation' || !org.is_active || data.organisation_id === id)", 'if (!org || data.organisation_id === id)', ['contacts-liens.test.js']],
  ['0.6.6 · Historique : sans contrôle du rôle', `${B}services/contacts.js`, "  assertContacts(user);\n  const c = load(id);\n  const incoming", "  const c = load(id);\n  const incoming", ['contacts-liens.test.js']],
  ['0.6.6 · Historique : courriers hors des droits montrés', `${B}services/contacts.js`, "const incoming = require('./mails').list(user, { sender_contact_id: id, limit, offset: 0 });", "const incoming = (() => { const rows = getDb().prepare('SELECT * FROM mails WHERE sender_contact_id = ?').all(id); return { rows, pagination: { total: rows.length } }; })();", ['contacts-liens.test.js']],
  ['0.6.6 · Fusion : natures différentes acceptées', `${B}services/contacts.js`, "  if (from.kind !== into.kind) throw new AppError(409, 'MERGE_KIND');\n", '', ['contacts-liens.test.js']],
  ['0.6.6 · Fusion : contact inactif accepté', `${B}services/contacts.js`, "  if (!from.is_active || !into.is_active) throw new AppError(409, 'CANCELLED');\n", '', ['contacts-liens.test.js']],
  ['0.6.6 · Fusion : courriers sortants non reportés', `${B}services/contacts.js`, "    moved.outgoing = db.prepare('UPDATE outgoing_mails SET recipient_contact_id = ? WHERE recipient_contact_id = ?').run(intoId, id).changes;", '    moved.outgoing = 0;', ['contacts-liens.test.js']],
  ['0.6.6 · Fusion : personnes reliées non reportées', `${B}services/contacts.js`, "    moved.members = db.prepare(\"UPDATE contacts SET organisation_id = ?, updated_at = datetime('now') WHERE organisation_id = ?\").run(intoId, id).changes;", '    moved.members = 0;', ['contacts-liens.test.js']],
  ['0.6.6 · Fusion : doublon sans renvoi au contact gardé', `${B}services/contacts.js`, "SET is_active = 0, merged_into = ?, cancel_reason = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?\").run(intoId, reason", "SET is_active = 0, merged_into = NULL, cancel_reason = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?\").run(reason", ['contacts-liens.test.js']],
  ['0.6.6 · Fusion : pas de trace au journal', `${B}services/contacts.js`, "  logAudit(user.id, 'contact.merge', 'contact', id, { into: intoId, ...moved }, channel);\n", '', ['contacts-liens.test.js']],
  ['0.6.4 · Pièce : chemin temporaire non contrôlé', `${B}services/pieces.js`, '  const tmpPath = tmpFile(receivedPath);', '  const tmpPath = receivedPath;', ['defense-e100.test.js']],
  ['0.6.4 · Document final : chemin temporaire non contrôlé', `${B}services/outgoing.js`, '  const tmpPath = pieces.tmpFile(receivedPath);', '  const tmpPath = receivedPath;', ['defense-e100.test.js']],
  ['0.6.4 · Chemin temporaire : sous-dossier accepté', `${B}services/pieces.js`, '  if (path.dirname(abs) !== root) return null;\n', '  if (!abs.startsWith(root + path.sep)) return null;\n', ['defense-e100.test.js']],
  ['0.6.4 · Chemin temporaire : nom libre accepté', `${B}services/pieces.js`, '  if (!TMP_NAME.test(base)) return null;\n', '', ['defense-e100.test.js']],
  ['0.6.4 · Série : entité en liste acceptée', `${B}services/outgoing-batch.js`, '  if (!Number.isInteger(entityId) || entityId < 1) throw bad', '  if (false) throw bad', ['defense-e100.test.js']],
  ['0.6.4 · Série : date en liste acceptée', `${B}services/outgoing-batch.js`, "  if (typeof date !== 'string' || !DATE.test(date)) throw bad('date');", "  if (!DATE.test(date)) throw bad('date');", ['defense-e100.test.js']],
  ['0.6.4 · Série : ids en liste acceptés', `${B}services/outgoing-batch.js`, "  if (typeof ids !== 'string' || ids.length > 2000 || !IDS.test(ids)) throw bad('ids');", "  if (!IDS.test(ids)) throw bad('ids');", ['defense-e100.test.js']],
  ['0.6.4 · Série : langue en liste acceptée', `${B}services/outgoing-batch.js`, "  if (lang !== 'fr' && lang !== 'nl') throw bad('lang');", "  if (!['fr', 'nl'].includes(String(lang))) throw bad('lang');", ['defense-e100.test.js']],
  ['0.6.4 · Envoi en série : ids d’un autre type', `${B}services/outgoing-batch.js`, "!ids.every((n) => Number.isInteger(n) && n > 0)) throw bad('ids');", "false) throw bad('ids');", ['defense-e100.test.js']],
  ['0.7.0 · Circuit : n’importe qui vise', `${B}services/circuits.js`, "  if (!access.isCircuitActor(user, m)) throw new AppError(403, 'FORBIDDEN');", '', ['releve-circuits-stats.test.js']],
  ['0.7.0 · Circuit : acteur d’une autre étape lit le courrier', `${B}services/access.js`, "  if (step.actor === 'secretariat') return isRegister(user, m.entity_id);", "  if (step.actor === 'secretariat') return true;", ['releve-circuits-stats.test.js']],
  ['0.7.0 · Circuit : remarque facultative pour réorienter', `${B}services/circuits.js`, "  if ((data.action === 'vise_remarque' || data.action === 'reoriente') && !remark) throw new AppError(400, 'REMARK_REQUIRED');", '', ['releve-circuits-stats.test.js']],
  ['0.7.0 · Circuit : pli confidentiel mis en circuit', `${B}services/circuits.js`, "  if (!m || m.confidentiality === 'confidentiel' || m.status === 'annule'", "  if (!m || m.status === 'annule'", ['releve-circuits-stats.test.js']],
  ['0.7.0 · Circuit : acteur sans rôle dans le registre', `${B}services/circuits.js`, "      if (!ok) throw new AppError(409, 'CIRCUIT_ACTOR');", '', ['releve-circuits-stats.test.js']],
  ['0.7.0 · Proposition lisible hors registre', `${B}services/circuits.js`, "function propose(user, { entity_id, sender_contact_id, subject, mailbox }) {\n  assertRegister(user, entity_id);", "function propose(user, { entity_id, sender_contact_id, subject, mailbox }) {", ['releve-circuits-stats.test.js']],
  ['0.7.0 · Relève : secret rendu par l’API', `${B}services/intake.js`, "    secret_set: isSet('intake.client_secret'),", "    secret_set: isSet('intake.client_secret'), client_secret: getSetting('intake.client_secret'),", ['releve-circuits-stats.test.js']],
  ['0.7.0 · Relève : agent qui transfère pris pour l’expéditeur', `${B}services/intake.js`, "  const m = /^(?:De|From|Van)", "  const m = null && /^(?:De|From|Van)", ['releve-circuits-stats.test.js']],
  ['0.7.0 · Purge : fichier gardé sur le disque', `${B}services/intake.js`, "    fs.rmSync(pieces.absolutePath(p.storage_name), { force: true });\n", '', ['releve-circuits-stats.test.js']],
  ['0.7.0 · Conservation : durée ignorée', `${B}services/retention.js`, "    .filter((m) => addYears(m.received_date, m.retention_years) <= today);", "    .filter(() => true);", ['releve-circuits-stats.test.js']],
  // 0.10.0 : motif repris sur le code de la 0.9.0, qui a déplacé ce contrôle de la requête vers un filtre (le motif d'origine n'existait plus).
  ['0.7.0 · Conservation : contact anonymisé malgré des courriers vivants', `${B}services/retention.js`, ".filter((c) => liveIn.all(c.id).every((m) => am.has(m.id)) && liveOut", ".filter((c) => true && liveOut", ['releve-circuits-stats.test.js']],
  ['0.7.0 · Statistiques lisibles par un agent', `${B}services/stats.js`, "  assertRead(user, entityId);", '', ['releve-circuits-stats.test.js']],
  ['0.7.0 · Export d’un contact par un agent', `${B}services/contacts.js`, "function exportData(user, id, channel = 'api') {\n  assertContacts(user);", "function exportData(user, id, channel = 'api') {", ['releve-circuits-stats.test.js']],
  ['0.7.1 · Relève : adresse de boîte non contrôlée', `${B}services/intake.js`, "if (!isEmail(String(b.address || '')) ||", 'if (', ['releve-circuits-stats.test.js']],
  ['0.7.1 · Relève : balise script gardée dans le texte', `${B}services/intake.js`, "    if (!closing && (name === 'script' || name === 'style')) {", '    if (false) {', ['releve-circuits-stats.test.js']],
  // Version 0.8.0 : import (CI-020), webhooks, jetons d'application, liens et liste du Collège (CI-024, CE-066), OAuth 2.1 du connecteur MCP (CA-008).
  ['0.8.0 · Import ouvert à tous', `${B}services/imports.js`, "function run(user, resource, records, { simulate = false, fileName = null } = {}, channel = 'api') {\n  assertAdmin(user);", "function run(user, resource, records, { simulate = false, fileName = null } = {}, channel = 'api') {", ['connecteurs.test.js']],
  ['0.8.0 · Import : son propre compte modifié', `${B}services/imports.js`, "if (existing && existing.id === user.id) return out.push(", "if (false) return out.push(", ['connecteurs.test.js']],
  ['0.8.0 · Webhooks lisibles par tous', `${B}services/webhooks.js`, "function list(user) {\n  assertAdmin(user);", "function list(user) {", ['connecteurs.test.js']],
  ['0.8.0 · Webhook : courrier restreint envoyé en entier', `${B}services/webhooks.js`, "const mail = m.confidentiality === 'normal'", "const mail = true", ['connecteurs.test.js']],
  // 0.10.0 : l'envoi ne passe plus par fetch (résolution gardée, E115) et ne peut plus suivre de redirection ; le contournement restant est de la prendre pour une réception.
  ['0.8.0 · Webhook : redirection prise pour une réception', `${B}services/webhooks.js`, "const ok = r.statusCode >= 200 && r.statusCode < 300;", "const ok = r.statusCode >= 200 && r.statusCode < 400;", ['connecteurs.test.js']],
  ['0.8.0 · Webhook : signature sans le secret', `${B}services/webhooks.js`, "'X-Courrier-Signature': sign(decrypt(hook.secret), body)", "'X-Courrier-Signature': sign('x', body)", ['connecteurs.test.js']],
  ['0.8.0 · Jeton d’application créé par un non-administrateur', `${B}services/api-tokens.js`, "function create(user, data, channel = 'api') {\n  assertAdmin(user);", "function create(user, data, channel = 'api') {", ['connecteurs.test.js']],
  ['0.8.0 · Jeton : portée non contrôlée', `${B}services/api-tokens.js`, "if (!app.scopes.includes(scope)) {", "if (false) {", ['connecteurs.test.js']],
  ['0.8.0 · Jeton : courrier restreint atteint', `${B}services/api-tokens.js`, "if (!m || m.confidentiality !== 'normal' || m.status === 'annule')", "if (!m || m.status === 'annule')", ['connecteurs.test.js']],
  ['0.8.0 · Jeton révoqué encore accepté', `${B}services/api-tokens.js`, "WHERE token_hash = ? AND revoked_at IS NULL'", "WHERE token_hash = ?'", ['connecteurs.test.js']],
  ['0.8.0 · Lien vers un courrier que la personne ne lit pas', `${B}services/links.js`, "if (!other || other.id === m.id || !access.canSeeMail(user, access.mailForAccess(other.id)))", "if (!other || other.id === m.id)", ['connecteurs.test.js']],
  ['0.8.0 · Liens lus sans le droit de lire le courrier', `${B}services/links.js`, "  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');\n  return m;", "  return m;", ['connecteurs.test.js']],
  ['0.8.0 · Collège : inscription hors registre', `${B}services/links.js`, "  assertRegister(user, m.entity_id);\n  if (m.status === 'annule') throw new AppError(409, 'CANCELLED');", "  if (m.status === 'annule') throw new AppError(409, 'CANCELLED');", ['connecteurs.test.js']],
  ['0.8.0 · Collège : pli confidentiel dans la liste', `${B}services/links.js`, `, "m.confidentiality <> 'confidentiel'"];`, '];', ['connecteurs.test.js']],
  ['0.8.0 · OAuth : vérifieur PKCE ignoré', `${B}services/oauth.js`, " || !sameText(challenge, row.code_challenge)) throw", ") throw", ['connecteurs.test.js']],
  ['0.8.0 · OAuth : code d’autorisation rejoué', `${B}services/oauth.js`, "    if (row.used_at) {", "    if (false) {", ['connecteurs.test.js']],
  ['0.8.0 · OAuth : jeton de rafraîchissement rejoué', `${B}services/oauth.js`, "    if (row.rotated_at || row.revoked_at) {", "    if (false) {", ['connecteurs.test.js']],
  ['0.8.0 · OAuth : accès révoqué encore accepté', `${B}services/oauth.js`, "WHERE t.access_hash = ? AND t.revoked_at IS NULL AND t.rotated_at IS NULL", "WHERE t.access_hash = ? AND t.rotated_at IS NULL", ['connecteurs.test.js']],
  ['0.8.0 · OAuth : adresse de retour http hors du poste', `${B}services/oauth.js`, "return (u.protocol === 'https:' || loopback || custom) ?", "return (u.protocol === 'https:' || u.protocol === 'http:' || loopback || custom) ?", ['connecteurs.test.js']],
  ['0.8.0 · OAuth : autorisations de tous lisibles par un agent', `${B}services/oauth.js`, "function allGrants(user) {\n  assertAdmin(user);", "function allGrants(user) {", ['connecteurs.test.js']],
  ['0.8.0 · MCP : jeton d’application créé par un assistant', `${B}mcp.js`, "    run: () => { throw new AppError(409, 'SCREEN_ONLY'); } },\n  { name: 'revoke_api_token'", "    run: (u, a) => apiTokensSvc.create(u, a, 'mcp') },\n  { name: 'revoke_api_token'", ['connecteurs.test.js']],
  // Version 0.9.0 : adresse annoncée au connecteur (E109), note de version (E18), conservation étendue (E37, E103), configuration (CP-005).
  ['0.9.0 · E109 : hôte transmis par le proxy ignoré (défaut de la 0.8.0)', `${B}services/oauth.js`, "return `${req.protocol}://${requestHost(req)}`;", "return `${req.protocol}://${req.get('host')}`;", ['preparation-production.test.js']],
  ['0.9.0 · E109 : X-Forwarded-Host repris sans contrôle de forme', `${B}services/oauth.js`, "if (fwd && HOST_RE.test(fwd) && (!port || (Number(port[1]) >= 1 && Number(port[1]) <= 65535))) return fwd;", "if (fwd) return fwd;", ['preparation-production.test.js']],
  ['0.9.0 · E109 : nginx ne transmet plus l’hôte au connecteur', 'frontend/nginx.conf', "    location /api/ {\n        proxy_pass http://backend:3001;\n        proxy_http_version 1.1;\n        proxy_set_header Host $host;\n        proxy_set_header X-Forwarded-Host $http_host;\n", "    location /api/ {\n        proxy_pass http://backend:3001;\n        proxy_http_version 1.1;\n        proxy_set_header Host $host;\n", ['preparation-production.test.js']],
  ['0.9.0 · Note de version : lignes d’administration montrées à tous', `${B}services/release-notes.js`, "n[lang].items.filter((i) => admin || !i.admin)", "n[lang].items.filter(() => true)", ['preparation-production.test.js']],
  ['0.9.0 · Note de version : « lue » inscrite pour tous les comptes', `${B}services/release-notes.js`, "getDb().prepare('UPDATE users SET last_seen_version = ? WHERE id = ?').run(VERSION, user.id);", "getDb().prepare('UPDATE users SET last_seen_version = ?').run(VERSION);", ['preparation-production.test.js']],
  ['0.9.0 · Note de version : montrée à un compte neuf', `${B}services/users.js`, "user.id, user.id, VERSION);", "user.id, user.id, null);", ['preparation-production.test.js']],
  ['0.9.0 · Note de version : « lue » sans jeton anti-CSRF', `${B}routes/auth.js`, "router.post('/release-notes/seen', authMiddleware, validate(S.empty),", "router.get('/release-notes/seen', authMiddleware,", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : brouillon de courrier sortant anonymisé', `${B}services/retention.js`, "WHERE o.anonymised_at IS NULL AND o.status IN ('envoye', 'abandonne')`", "WHERE o.anonymised_at IS NULL`", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : la réponse ne suit pas son courrier', `${B}services/retention.js`, "      if (o.reply_anonymised || (o.in_reply_to && follow.has(o.in_reply_to))) return true;\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : document final gardé sur le disque', `${B}services/retention.js`, "    fs.rmSync(pieces.absolutePath(d.storage_name), { force: true });\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : courrier sortant anonymisé sans durée réglée', `${B}services/retention.js`, "      if (years === null) return false;\n", "      if (years === null) return true;\n", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : ticket ouvert anonymisé', `${B}services/retention.js`, "WHERE anonymised_at IS NULL AND status IN ('resolved', 'closed', 'rejected', 'cancelled')`", "WHERE anonymised_at IS NULL`", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : messages du ticket gardés', `${B}services/retention.js`, "  db.prepare(\"UPDATE ticket_messages SET body = ? WHERE ticket_id = ? AND kind = 'message'\").run(ANON, id);\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : journal effacé sans durée réglée', `${B}services/retention.js`, "  const years = generalYears('journal');\n  if (years === null) return { cutoff: null, lines: 0 };", "  const years = generalYears('journal') || 1;", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : contact anonymisé malgré un courrier sortant vivant', `${B}services/retention.js`, " && liveOut.all(c.id).every((o) => ao.has(o.id)))", ")", ['preparation-production.test.js']],
  ['0.9.0 · Conservation : durées générales réglées par un non-administrateur', `${B}services/gdpr.js`, "function updateTexts(user, data, channel = 'api') {\n  assertWrite(user);", "function updateTexts(user, data, channel = 'api') {", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : export ouvert à tous', `${B}services/config-transfer.js`, "function exportConfig(user, channel = 'api') {\n  assertAdmin(user);", "function exportConfig(user, channel = 'api') {", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : un secret parmi les paramètres qui voyagent', `${B}services/config-transfer.js`, "  'stats.quarterly_report': (v) => v === '0' || v === '1',\n};", "  'stats.quarterly_report': (v) => v === '0' || v === '1',\n  'mail.smtp_password': text(500),\n};", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : règle sur un expéditeur exportée', `${B}services/config-transfer.js`, "FROM proposal_rules WHERE match_kind <> 'sender' ORDER BY", "FROM proposal_rules ORDER BY", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : la simulation écrit', `${B}services/config-transfer.js`, "      if (simulate) throw new Simulated();\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : import sans simulation', `${B}services/config-transfer.js`, "if (!s || s.userId !== user.id || s.expires < Date.now() || s.sha256 !== sha256(JSON.stringify(config))) throw new AppError(409, 'CONFIG_SIMULATION');", "if (false) throw new AppError(409, 'CONFIG_SIMULATION');", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : jeton de simulation valable pour un autre fichier', `${B}services/config-transfer.js`, " || s.sha256 !== sha256(JSON.stringify(config))) throw new AppError(409, 'CONFIG_SIMULATION');", ") throw new AppError(409, 'CONFIG_SIMULATION');", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : jeton de simulation valable pour une autre personne', `${B}services/config-transfer.js`, "if (!s || s.userId !== user.id || s.expires", "if (!s || s.expires", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : jeton de simulation réutilisable', `${B}services/config-transfer.js`, "  simulations.delete(String(token));\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : import par un non-administrateur', `${B}services/config-transfer.js`, "function run(user, config, simulate, channel) {\n  assertAdmin(user);", "function run(user, config, simulate, channel) {", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : registre renuméroté après ses premiers numéros', `${B}services/config-transfer.js`, "    if (Number(db.prepare('SELECT COALESCE(SUM(last_number), 0) AS n FROM register_counters WHERE register_id = ?').get(cur.id).n) > 0) { note(sec, key, 'skipped', 'REGISTER_IN_USE'); continue; }\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : boucle entre un service et son parent', `${B}services/config-transfer.js`, "    if (loop) { outcome.set(p.key, [outcome.get(p.key)[0], 'PARENT_INVALID']); continue; }\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : agent nommé inconnu accepté dans un circuit', `${B}services/config-transfer.js`, "        if (!u) { actorMissing = true; break; }\n        uid = u.id;", "        uid = u ? u.id : null;", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : deux circuits actifs sur la même cible', `${B}services/config-transfer.js`, "      if (twin(0)) { note(sec, key, 'skipped', 'CIRCUIT_DUPLICATE'); continue; }\n", "", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : champ inconnu accepté dans un modèle', `${B}services/config-transfer.js`, " || used.some((f) => !templates.FIELDS[m.code].includes(f))", "", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : paramètre hors liste importé', `${B}services/config-transfer.js`, "    if (!check) { note(sec, key, 'skipped', 'SETTING_NOT_TRANSFERABLE'); continue; }\n    const value = String(raw);\n    if (!check(value)) { note(sec, key, 'skipped', 'VALIDATION'); continue; }", "    const value = String(raw);", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : une ligne refusée par la base laisse le reste écrit', `${B}services/config-transfer.js`, "    db.transaction(() => {\n      sections = applyConfig(db, user, config, at);\n      if (simulate) throw new Simulated();\n    })();", "    sections = applyConfig(db, user, config, at);\n    if (simulate) throw new Simulated();", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : import par un assistant en un seul appel', `${B}mcp.js`, "{ name: 'import_configuration', route: 'POST /api/config-transfer/import', confirm: true,", "{ name: 'import_configuration', route: 'POST /api/config-transfer/import', confirm: false,", ['preparation-production.test.js']],
  ['0.9.0 · Configuration : jeton de l’écran rendu à un assistant', `${B}mcp.js`, "const { simulation_token: _t, expires_in_seconds: _e, ...r } = configTransfer.simulate(u, a.config, 'mcp'); return r;", "return configTransfer.simulate(u, a.config, 'mcp');", ['preparation-production.test.js']],
  // Version 0.9.1 : comparaison des textes à l'import (E113, constat de la recette de la 0.9.0).
  ['0.9.1 · Configuration : texte en place comparé sans être rogné (défaut de la 0.9.0)', `${B}services/config-transfer.js`, "const sameText = (a, b) => txt(a).replace(/\\r\\n/g, '\\n').trim() === txt(b).replace(/\\r\\n/g, '\\n').trim();", "const sameText = (a, b) => txt(a) === txt(b).replace(/\\r\\n/g, '\\n').trim();", ['preparation-production.test.js']],
  // Version 0.9.3 : grille de sécurité rejouée en entier, documentation dans les trois langues (E13).
  ['0.9.3 · Grille : l’empreinte du mot de passe rendue par la liste des comptes', `${B}services/users.js`, "const COLUMNS = 'id, ", "const COLUMNS = 'password_hash, id, ", ['grille.test.js']],
  ['0.9.3 · Grille : limite du connecteur MCP retirée', `${B}app.js`, "limit: Number(process.env.MCP_RATE_MAX || 60),", "limit: 100000,", ['grille.test.js']],
  ['0.9.3 · Grille : limite du connecteur MCP commune à tous au lieu d’être par personne', `${B}app.js`, "keyGenerator: (req) => `u${req.user.id}`,", "keyGenerator: () => 'tous',", ['grille.test.js']],
  ['0.9.3 · Grille : mot de passe haché à quatre tours', `${B}services/users.js`, "bcrypt.hashSync(password, 10)", "bcrypt.hashSync(password, 4)", ['grille.test.js']],
  ['0.9.3 · Grille : une écriture sans schéma de corps (paramètres de l’instance)', `${B}routes/settings.js`, "router.put('/', requireRole('admin'), validate(S.settingsUpdate), ", "router.put('/', requireRole('admin'), ", ['grille.test.js']],
  ['0.9.3 · Grille : npm install dans le Dockerfile du serveur', 'backend/Dockerfile', "RUN npm ci --omit=dev", "RUN npm install --omit=dev", ['grille.test.js']],
  ['0.9.3 · Grille : port de l’API publié', 'docker-compose.yml', "    expose:\n      - \"3001\"", "    ports:\n      - \"3001:3001\"", ['grille.test.js']],
  ['0.9.3 · Documentation : une route montée sans régénérer la référence', `${B}app.js`, "  app.use('/api/notifications', require('./routes/notifications'));", "  app.use('/api/notifications', require('./routes/notifications'));\n  app.get('/api/route-de-test-oubliee', (req, res) => res.json({}));", ['documentation.test.js']],
  ['0.9.3 · Documentation : un paramètre ajouté sans régénérer la référence', `${B}settings.js`, "  'stats.last_quarter': '',", "  'stats.last_quarter': '',\n  'essai.parametre': '1',", ['documentation.test.js']],
  ['0.9.3 · Documentation : une section perdue dans la traduction néerlandaise', 'docs/nl/EXPLOITATION.md', "## Certificaat", "Certificaat", ['documentation.test.js']],
  ['0.9.3 · Documentation : un terme de code changé dans la traduction anglaise', 'docs/en/MCP.md', "`POST /api/mcp`", "`GET /api/mcp`", ['documentation.test.js']],
  // Version 0.9.4 : alertes CodeQL de la demande de fusion de la 0.9.3 (échappement incomplet dans le générateur de la référence).
  ['0.9.4 · Référence : barre oblique inverse non échappée dans une cellule de tableau', 'backend/scripts/doc-reference.js', "String(v).split('\\\\').join('\\\\\\\\').split('|')", "String(v).split('|')", ['documentation.test.js']],
  // Version 0.10.0 : points 1 à 4 de l'écart E115 (alertes, SSRF des webhooks, test générique IDOR, algorithme du jeton) et transfert entre entités (CE-063).
  ['0.10.0 · Webhook : http accepté sans hôte admis', `${B}services/webhooks.js`, "  if (u.protocol === 'http:' && !allowed) throw new AppError(400, 'WEBHOOK_URL');\n", '', ['connecteurs.test.js', 'transfert-securite.test.js']],
  ['0.10.0 · Webhook : adresse interne acceptée à la création', `${B}services/webhooks.js`, "if (!allowed && (isInternalIp(host) || isLocalName(host))) throw", 'if (false) throw', ['connecteurs.test.js', 'transfert-securite.test.js']],
  // La conversion d'une IPv6 qui enveloppe une IPv4 (::ffff:7f00:1) est une seconde garde : la liste de blocage de Node reconnaît déjà ces adresses, son retrait n'est donc pas visible.
  ['0.10.0 · Webhook : adresse IPv6 privée (fc00::/7) acceptée', `${B}services/webhooks.js`, "['fc00::', 7], ", '', ['transfert-securite.test.js']],
  ['0.10.0 · Webhook : adresse résolue interne non refusée à l’envoi', `${B}services/webhooks.js`, 'if (!allowInternal && list.some((a) => isInternalIp(a.address)))', 'if (false)', ['transfert-securite.test.js']],
  ['0.10.0 · Alerte : rafale de refus de connexion jamais signalée', `${B}services/security-alerts.js`, '  if (n < threshold()) return;', '  if (true) return;', ['transfert-securite.test.js']],
  ['0.10.0 · Alerte : une alerte par refus au lieu d’une par heure', `${B}services/security-alerts.js`, '  if (recent) return;\n', '', ['transfert-securite.test.js']],
  ['0.10.0 · Alerte : droit d’administrateur donné sans alerte', `${B}services/security-alerts.js`, "if (action === 'user.update' && (d.granted_admin || d.granted_local))", 'if (false)', ['transfert-securite.test.js']],
  ['0.10.0 · Alerte : anciennes adresses non prévenues quand on les retire', `${B}services/security-alerts.js`, 'const to = [...new Set([...recipients(), ...previousRecipients])];', 'const to = [...new Set([...recipients()])];', ['transfert-securite.test.js']],
  ['0.10.0 · IDOR : liens d’un courrier lus sans droit sur le courrier', `${B}services/links.js`, "  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');\n  return m;", '  return m;', ['idor.test.js']],
  ['0.10.0 · IDOR : courrier sortant lu par une autre entité', `${B}services/outgoing.js`, 'const canRead = (w) => w.author || w.register || w.member;', 'const canRead = () => true;', ['idor.test.js']],
  ['0.10.0 · Jeton d’identité : algorithme autre que RS256 accepté', `${B}oidc.js`, "  if (header.alg !== 'RS256') throw new Error('OIDC_ALG');\n", '', ['sso.test.js']],
  ['0.10.0 · Jeton d’identité : clé publiée non RSA acceptée', `${B}oidc.js`, "if (!jwk || jwk.kty !== 'RSA') throw", 'if (!jwk) throw', ['sso.test.js']],
  ['0.10.0 · Transfert : par un compte qui ne tient pas le registre d’origine', `${B}services/transfer.js`, "  assertRegister(user, m.entity_id);\n  if (m.status === 'annule')", "  if (m.status === 'annule')", ['transfert-securite.test.js']],
  ['0.10.0 · Transfert : courrier confidentiel transféré', `${B}services/transfer.js`, "  if (m.confidentiality === 'confidentiel') throw new AppError(409, 'TRANSFER_CONFIDENTIAL');\n", '', ['transfert-securite.test.js']],
  ['0.10.0 · Transfert : l’origine reste ouverte', `${B}services/transfer.js`, "UPDATE mails SET status = 'annule', cancel_reason", "UPDATE mails SET status = status, cancel_reason", ['transfert-securite.test.js']],
  ['0.10.0 · Transfert : type d’une autre entité accepté', `${B}services/transfer.js`, "if (!target || !target.types.some((t) => t.id === Number(data.type_id))) throw", 'if (!target) throw', ['transfert-securite.test.js']],
  // Version 0.10.2 : alerte CodeQL n° 34 de la demande de fusion de la 0.10.1 (double décodage dans le lecteur de classeur des tests).
  ['0.10.2 · Lecteur de classeur : nom de feuille décodé en chaîne (double décodage)', 'backend/tests/xlsx-lecteur.js', "String(v).replace(/&(amp|lt|gt|quot|apos);/g, (m, e) => XML_ENTITIES[e])", "String(v).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '\"')", ['xlsx-writer.test.js']],
  // Version 0.11.0 : organisation du menu gardée sur le compte (kit de Renaud).
  ['0.11.0 · Organisation du menu : valeur quelconque acceptée', `${B}schemas.js`, "ui_menu_view: T.en('themes', 'journey'), ", "ui_menu_view: { type: 'string', maxLength: 40 }, ", ['api.test.js']],
  // Version 0.11.2 : alerte Dependabot n° 41 sur vite (E126).
  ['0.11.2 · Verrou : vite 8.3.5, touché par l’avis, accepté', 'frontend/package-lock.json', '"node_modules/vite": {\n      "version": "8.3.8"', '"node_modules/vite": {\n      "version": "8.3.5"', ['depot.test.js']],
  ['0.11.2 · Plage : vite « ^8.3.5 » accepté dans package.json', 'frontend/package.json', '"vite": "^8.3.8"', '"vite": "^8.3.5"', ['depot.test.js']],
  // Version 0.11.3 : session, rôles et suppléances lus une seule fois par requête (E128).
  ['0.11.3 · Session relue à chaque routeur traversé', `${B}auth.js`, '  if (req[CHECKED] === true && req.user) return next();\n', '', ['requetes.test.js']],
  ['0.11.3 · Contrôle de session non gardé sur la requête', `${B}auth.js`, '  req[CHECKED] = true;\n', '', ['requetes.test.js']],
  ['0.11.3 · Réglages relus à chaque appel dans une requête', `${B}instance.js`, '  if (!store.settings) store.settings = readSettings();\n  return structuredClone(store.settings);', '  return readSettings();', ['requetes.test.js']],
  ['0.11.3 · Fichier de tests absent de npm test (jamais joué en CI)', 'backend/package.json', 'tests/idor.test.js tests/requetes.test.js', 'tests/idor.test.js', ['depot.test.js']],
  ['0.11.3 · Réglage écrit, ancienne valeur servie dans la même requête', `${B}services/settings.js`, '  settingsWritten();\n  db.transaction(() => {', '  db.transaction(() => {', ['requetes.test.js']],
  // Version 0.11.4 : script de mesure sans page (E129) et contrôle du dépôt public étendu aux scripts .mjs et .cjs.
  ['0.11.4 · Mesure lancée depuis une page de l’application', 'frontend/help-capture/mesure-perf.mjs', 'const http = ctx.request;', 'const vue = await ctx.newPage();\nconst http = { fetch: (u, o) => vue.evaluate(([u, o]) => fetch(u, o), [u, o]) };', ['depot.test.js']],
  ['0.11.4 · Mesure qui écrit autre chose que le thème', 'frontend/help-capture/mesure-perf.mjs', "  row('compteurs des bannettes', await time('GET', '/api/mails/counts'));", "  row('compteurs des bannettes', await time('GET', '/api/mails/counts'));\n  row('courrier supprimé', await time('DELETE', '/api/mails/1'));", ['depot.test.js']],
  ['0.11.4 · Scripts .mjs et .cjs hors du contrôle des valeurs interdites', 'backend/tests/depot.test.js', '(md|js|mjs|cjs|ts|tsx|', '(md|js|ts|tsx|', ['depot.test.js']],
  // Version 0.11.5 : bannettes vides sur PostgreSQL (action 91) : liste sans objet non lue, index dans l'ordre du registre, jointures.
  ['0.11.5 · Bannette sans objet lue quand même', `${B}services/mails.js`, '    if (cond.sql === attribution.NEVER) return null;\n', '', ['requetes.test.js']],
  ['0.11.5 · Registre sans index dans son ordre', `${B}database.js`, '    CREATE INDEX idx_mails_number_order ON mails(year, seq, id)', '    CREATE INDEX idx_mails_number_order ON mails(year)', ['requetes.test.js']],
  ['0.11.5 · Jointures réordonnées sans limite (PostgreSQL)', `${B}pg-worker.js`, '  await client.query(`SET join_collapse_limit = ${JOIN_COLLAPSE_LIMIT}`);\n', '', ['postgres.test.js']],
  // Version 0.11.6 (E64) : volume de 100 000 courriers fictifs, recherche de l'expéditeur par sous-requête, page choisie sur les identifiants.
  ['0.11.6 · Expéditeur cherché sur le contact joint', `${B}services/mails.js`, 'OR m.sender_contact_id IN (SELECT ct.id FROM contacts ct WHERE ct.name LIKE ? ESCAPE \'\\\\\' OR ct.organisation LIKE ? ESCAPE \'\\\\\' OR ct.first_name LIKE ? ESCAPE \'\\\\\')', 'OR c.name LIKE ? ESCAPE \'\\\\\' OR c.organisation LIKE ? ESCAPE \'\\\\\' OR c.first_name LIKE ? ESCAPE \'\\\\\'', ['requetes.test.js']],
  ['0.11.6 · Page lue en une seule requête avec OFFSET', `${B}services/mails.js`, "const ids = db.prepare(`SELECT m.id ${FROM}", "const ids = db.prepare(`SELECT ${COLUMNS} ${FROM}", ['requetes.test.js']],
  ['0.11.6 · Volume versé dans une base qui ne finit pas par _volume', 'backend/scripts/volume-fictif.js', "  if (!/_volume$/.test(base)) return", "  if (false) return", ['volume.test.js']],
];

const INTERFACE = [
  ['Accusé : carte sans droit', `${F}components/AckCard.tsx`, '  if (!mail.rights?.message) return null;', '', ['accuses.test.tsx']],
  ['Accusé : envoi par courriel sans adresse ni messagerie', `${F}components/MessageModal.tsx`, 'disabled={done || !p.can_email}', 'disabled={done}', ['accuses.test.tsx']],
  ['Messagerie : mot de passe vide envoyé', `${F}components/MailSettingsCard.tsx`, '...(v.smtp_password ? { smtp_password: v.smtp_password } : {}),', 'smtp_password: v.smtp_password,', ['accuses.test.tsx']],
  ['Date de réception : carte sans droit', `${F}components/ReceivedDateCard.tsx`, '  if (!mail.rights?.correct_date) return null;', '', ['date-reception.test.tsx']],
  ['Date de réception : autre année proposée', `${F}components/ReceivedDateCard.tsx`, " || d.year() !== year", '', ['date-reception.test.tsx']],
  ['Suppléances : choix de l’absent pour un agent', `${F}pages/SubstitutionsPage.tsx`, '          {manager && (', '          {true && (', ['suppleances.test.tsx']],
  ['Tableau de bord : file « À enregistrer » pour un agent', `${F}pages/DashboardPage.tsx`, "{register && tile('a_enregistrer',", "{tile('a_enregistrer',", ['tableau.test.tsx']],
  ['Courrier sortant : motif de renvoi non obligatoire', `${F}components/OutgoingDrawer.tsx`, ": !reason.trim() }}", ': false }}', ['sortant.test.tsx']],
  ['Courrier sortant : eBox proposé', `${F}components/OutgoingDrawer.tsx`, ", disabled: m === 'ebox'", '', ['sortant.test.tsx']],
  ['Courrier sortant : recommandé sans suivi', `${F}components/OutgoingDrawer.tsx`, "(mode === 'recommande' && !tracking.trim())", 'false', ['sortant.test.tsx']],
  ['Réponse : carte sans droit ni réponse', `${F}components/ReplyCard.tsx`, '  if (!mail.rights?.reply && !mail.answered_at) return null;', '', ['sortant.test.tsx']],
  // Version 0.6.3.
  ['0.6.3 · Impression sans la sélection', `${F}pages/OutgoingBatchPage.tsx`, "ids: selected.length ? selected.join(',') : undefined", 'ids: undefined', ['serie.test.tsx']],
  ['0.6.3 · Envoi en série ouvert à un agent', `${F}pages/OutgoingBatchPage.tsx`, "if (!roles.some((r) => ['secretariat', 'gestionnaire'].includes(r.role)))", 'if (false)', ['serie.test.tsx']],
  ['0.6.3 · Cadre de dépôt sans le droit', `${F}components/OutgoingDrawer.tsx`, '{out && !isNew && (out.document || out.rights?.document) && (', '{out && !isNew && (', ['serie.test.tsx']],
  ['0.6.7 · Lot : motif d’attribution non envoyé', `${F}components/BatchBar.tsx`, 'reason: v.reason?.trim() })', 'reason: undefined })', ['lot-favoris-rgpd.test.tsx']],
  ['0.6.7 · Étoile : le clic ouvre aussi la fiche', `${F}components/FavoriteStar.tsx`, '    e.stopPropagation();\n', '', ['lot-favoris-rgpd.test.tsx']],
  ['0.6.7 · Filtre : enregistré avec la page', `${F}components/SavedFilters.tsx`, "      p.delete('page'); p.delete('courrier');", '      p.set(\'page\', \'1\');', ['lot-favoris-rgpd.test.tsx']],
  ['0.6.7 · RGPD : écran modifiable par l’auditeur', `${F}pages/GdprPage.tsx`, '  const ro = !data.can_edit;', '  const ro = false;', ['lot-favoris-rgpd.test.tsx']],
  ['0.6.6 · BCE : clé de contrôle ignorée à l’écran', `${F}components/ContactForm.tsx`, '  return 97 - (Number(n.slice(0, 8)) % 97) === Number(n.slice(8));', '  return true;', ['contacts-fiche.test.tsx']],
  ['0.6.6 · Fiche : motif de fusion non envoyé', `${F}components/ContactDrawer.tsx`, '{ into_id: v.into_id, reason: v.reason.trim() }', '{ into_id: v.into_id }', ['contacts-fiche.test.tsx']],
  // 0.10.0 : motif repris sur le code actuel de la fiche (le bouton tient sur une ligne depuis une version précédente).
  ['0.6.6 · Fiche : fusion proposée sur un contact déjà fusionné', `${F}components/ContactDrawer.tsx`, '{c.is_active ? <Button danger', '{true ? <Button danger', ['contacts-fiche.test.tsx']],
  ['0.6.6 · Fiche : courriers envoyés non montrés', `${F}components/ContactDrawer.tsx`, 'dataSource={data.outgoing.rows}', 'dataSource={[]}', ['contacts-fiche.test.tsx']],
  ['0.6.5 · Courriel : avertissement « messagerie non réglée » absent', `${F}components/NotifyEmailModal.tsx`, '{user && !user.mail_ready && <Alert', '{false && <Alert', ['notifmail.test.tsx']],
  ['0.6.4 · Chatbot : lien proposé sans contrôle du rôle', `${F}components/Chatbot.tsx`, 'const allowed = it.routes.find((r) => !r.access || can(r.access));', 'const allowed = it.routes[0];', ['chatbot.test.tsx']],
  ['0.6.4 · Chatbot : écrans du registre ouverts à l’agent', `${F}components/Chatbot.tsx`, "(a === 'register' ? register :", "(a === 'register' ? register || agentRoles(user).length > 0 :", ['chatbot.test.tsx']],
  ['0.6.4 · Chatbot : phrase « pas ouvert à votre rôle » absente', `${F}components/Chatbot.tsx`, "                {m.restricted && <div><Typography.Text type=\"secondary\">{t('chat.restricted')}</Typography.Text></div>}\n", '', ['chatbot.test.tsx']],
  ['0.6.4 · Chatbot : clé reconnue au milieu d’un mot', `${F}components/Chatbot.tsx`, "if ((i === 0 || text[i - 1] === ' ') &&", 'if (true &&', ['chatbot.test.tsx']],
  ['0.6.4 · Chatbot : accents gardés', `${F}components/Chatbot.tsx`, ".normalize('NFD').replace(/\\p{M}/gu, '')", '', ['chatbot.test.tsx']],
  ['0.6.4 · Chatbot : clés qui se recouvrent toutes comptées', `${F}components/Chatbot.tsx`, 'const kept = hits.filter(', 'const kept = hits || hits.filter(', ['chatbot.test.tsx']],
  ['0.7.0 · Circuit : remarque vide acceptée à l’écran', `${F}components/CircuitCard.tsx`, "okButtonProps={{ disabled: !remark.trim(),", "okButtonProps={{ disabled: false,", ['releve-circuits-stats.test.tsx']],
  ['0.7.0 · Enregistrement : service proposé non attribué', `${F}components/RegistrationForm.tsx`, "if (serviceId && body.confidentiality !== 'confidentiel') {", "if (false) {", ['releve-circuits-stats.test.tsx']],
  ['0.7.0 · Enregistrement : règle ignorée', `${F}components/RegistrationForm.tsx`, "        if (p.service_id && !form.isFieldTouched('service_id')) form.setFieldValue('service_id', p.service_id);\n", '', ['releve-circuits-stats.test.tsx']],
  ['0.7.0 · Relève : secret vide envoyé', `${F}components/IntakeSettingsCard.tsx`, "...(v.client_secret ? { client_secret: v.client_secret } : {}),", "client_secret: v.client_secret,", ['releve-circuits-stats.test.tsx']],
  ['0.7.0 · Conservation appliquée sans confirmation', `${F}pages/GdprPage.tsx`, "  const runRetention = () => modal.confirm({", "  const runRetention = () => ((o) => o.onOk())({", ['releve-circuits-stats.test.tsx']],
  ['0.8.0 · Import sans simulation préalable', `${F}pages/ImportPage.tsx`, "disabled={!report || !report.simulate} onClick={() => run(false)}", "onClick={() => run(false)}", ['connecteurs.test.tsx']],
  ['0.8.0 · Jeton gardé à l’écran après fermeture', `${F}pages/ConnectorsPage.tsx`, "onClick={() => setShown(null)}>{t('conn.shown.close')}", "onClick={() => {}}>{t('conn.shown.close')}", ['connecteurs.test.tsx']],
  ['0.8.0 · Consentement : demande illisible acceptée', `${F}pages/OAuthConsentPage.tsx`, "return out.client_id && out.redirect_uri ? out : null;", "return out;", ['connecteurs.test.tsx']],
  ['0.8.0 · Liens : cadre vide montré sans droit', `${F}components/LinksCard.tsx`, "  if (empty && !view.can_edit && !view.can_college) return null;\n", "", ['connecteurs.test.tsx']],
  ['0.8.0 · Lien vers un courrier : adresse demandée et envoyée', `${F}components/LinksCard.tsx`, "          {kind !== 'courrier' && (", "          {true && (", ['connecteurs.test.tsx']],
  // Version 0.9.0 : configuration (CP-005), durées générales (E37, E103), note de version (E18).
  ['0.9.0 · Import de la configuration sans simulation préalable', `${F}components/ConfigTransferCard.tsx`, "disabled={!result || !result.simulate || !result.simulation_token} onClick={runImport}", "onClick={runImport}", ['preparation-production.test.tsx']],
  ['0.9.0 · Fichier de configuration qui n’est pas un objet accepté', `${F}components/ConfigTransferCard.tsx`, "      if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('format');\n", "", ['preparation-production.test.tsx']],
  ['0.9.0 · Raison d’un refus non affichée', `${F}components/ConfigTransferCard.tsx`, "{d.reason ? ` : ${reason(d.reason)}` : ''}", "", ['preparation-production.test.tsx']],
  ['0.9.0 · Import envoyé sans le jeton de la simulation', `${F}components/ConfigTransferCard.tsx`, "{ config: file.config, simulation_token: result.simulation_token }", "{ config: file.config }", ['preparation-production.test.tsx']],
  ['0.9.0 · Durées générales modifiables par l’auditeur', `${F}pages/GdprPage.tsx`, "readOnly={ro} disabled={ro} placeholder={t('gdpr.retention.unset')}", "placeholder={t('gdpr.retention.unset')}", ['preparation-production.test.tsx']],
  ['0.9.0 · Durée vide envoyée comme zéro', `${F}pages/GdprPage.tsx`, "v[f] === undefined || v[f] === null ? null : Number(v[f])", "Number(v[f] || 0)", ['preparation-production.test.tsx']],
  ['0.9.0 · Note de version ouverte sous un outil d’essai', `${F}components/ReleaseNotes.tsx`, "(navigator as Navigator & { webdriver?: boolean }).webdriver === true;", "(navigator as Navigator & { webdriver?: boolean }).webdriver === null;", ['note-version.test.tsx']],
  ['0.9.0 · Note de version par-dessus le changement de mot de passe imposé', `${F}components/ReleaseNotes.tsx`, "const pending = !!user?.release_note_pending && user.must_change_password !== 1;", "const pending = !!user?.release_note_pending;", ['note-version.test.tsx']],
  ['0.9.0 · Note de version inscrite comme lue par la croix', `${F}components/ReleaseNotes.tsx`, "onOk={understood} onCancel={later}", "onOk={understood} onCancel={understood}", ['note-version.test.tsx']],
  ['0.9.0 · « J’ai compris » n’inscrit rien', `${F}components/ReleaseNotes.tsx`, "try { await api.post('/auth/release-notes/seen', {});", "try {", ['note-version.test.tsx']],
  // Version 0.9.2 : fin d'un fichier de tests d'écran (E114).
  ['0.9.2 · Fin de fichier : un message resté ouvert n’est plus fermé', `${F}test/fin-de-fichier.tsx`, "    message.destroy();", "    void message;", ['fin-de-fichier.test.tsx']],
  ['0.9.2 · Fin de fichier : racines statiques avec animation, jamais terminée sous jsdom', `${F}test/fin-de-fichier.tsx`, "theme={{ token: { motion: false } }}", "theme={{ token: {} }}", ['fin-de-fichier.test.tsx']],
  ['0.9.2 · Fin de fichier : `setup.ts` n’appelle plus la fermeture', `${F}test/setup.ts`, "afterAll(endOfTestFile);", "void endOfTestFile;", ['fin-de-fichier.test.tsx']],
  // Version 0.10.0 : transfert entre entités et carte « Sécurité ».
  ['0.10.0 · Transfert : cadre affiché sans droit ni lien', `${F}components/TransferCard.tsx`, '  if (!mail.rights?.transfer) return null;', '', ['transfert-securite.test.tsx']],
  ['0.10.0 · Transfert : type proposé ignoré', `${F}components/TransferCard.tsx`, 'form.setFieldsValue({ entity_id: first?.id, type_id: first?.proposed_type_id ?? undefined, note: \'\' });', 'form.setFieldsValue({ entity_id: first?.id, note: \'\' });', ['transfert-securite.test.tsx']],
  ['0.10.0 · Sécurité : seuil de refus non envoyé', `${F}components/SecuritySettingsCard.tsx`, 'login_fail_threshold: v.login_fail_threshold, ', '', ['transfert-securite.test.tsx']],
  // Version 0.11.0 : menu, style et aide du kit de Renaud.
  ['0.11.0 · Menu : écrans de tous les rôles montrés', `${F}kit/menu.tsx`, 'const shown = MENU.filter((e) => e.show(caps));', 'const shown = MENU.filter(() => true);', ['kit.test.tsx', 'entete.test.tsx']],
  ['0.11.0 · Menu : plusieurs groupes ouverts à la fois', `${F}kit/SideMenu.tsx`, 'setOpen(k.length ? [k[k.length - 1]] : []);', 'setOpen(k);', ['kit.test.tsx']],
  ['0.11.0 · Menu : choix « Par parcours » non envoyé au compte', `${F}kit/SideMenu.tsx`, '    onViewChange?.(v);\n', '', ['kit.test.tsx']],
  ['0.11.0 · Menu : préférence du compte ignorée', `${F}kit/SideMenu.tsx`, "if (initialView === 'themes' || initialView === 'journey') {", 'if (false) {', ['kit.test.tsx']],
  ['0.11.0 · Menu : barre dépliée sans le groupe de l’écran', `${F}kit/SideMenu.tsx`, '[selected, view, nav, collapsed]', '[selected, view, nav]', ['kit.test.tsx']],
  ['0.11.0 · En-tête : tout gardé dans l’en-tête, quelle que soit la largeur', `${F}kit/header.ts`, 'modeLang: 1300,', 'modeLang: 100,', ['entete.test.tsx', 'kit.test.tsx']],
  ['0.11.0 · En-tête : champ de recherche gardé sur téléphone', `${F}kit/header.ts`, '    searchBox: room >= HEADER_ROOM.searchBox,', '    searchBox: true,', ['entete.test.tsx', 'kit.test.tsx']],
  ['0.11.0 · En-tête : place de l’étiquette d’environnement retenue en production', `${F}components/AppLayout.tsx`, 'headerRoom(viewport, isMobile, collapsed), envTag);', 'headerRoom(viewport, isMobile, collapsed), true);', ['entete.test.tsx']],
  ['0.11.0 · Aide : fiches de tous les rôles lisibles', `${F}help/index.ts`, '  return TOPICS.filter((t) => t.roles.some((r) => roles.includes(r)));', '  return TOPICS;', ['aide.test.tsx', 'help.test.ts']],
  ['0.11.0 · Aide : parcours de tous les rôles montrés', `${F}help/index.ts`, '  return JOURNEYS.filter((j) => j.roles.some((r) => roles.includes(r)));', '  return JOURNEYS;', ['aide.test.tsx', 'help.test.ts']],
  ['0.11.0 · Aide : un pas de parcours laisse sa procédure fermée', `${F}pages/HelpPage.tsx`, 'openProc={focus.proc} ', '', ['aide.test.tsx']],
  ['0.11.0 · Aide : mode d’emploi imprimable sans impression', `${F}pages/HelpPage.tsx`, 'window.setTimeout(() => window.print(), 1200)', 'window.setTimeout(() => undefined, 1200)', ['aide.test.tsx']],
  ['0.11.0 · Aide : renvois du panneau vers les fiches d’autres rôles', `${F}help/HelpButton.tsx`, ' onOpenTopic={setTopicId} allowed={allowed} />', ' onOpenTopic={setTopicId} />', ['aide.test.tsx']],
  // Version 0.11.1 : noms lus par les lecteurs d'écran dans les menus du kit (défaut relevé à la recette de la 0.11.0 sur NIXUS).
  ['0.11.1 · Menu : nom anglais des icônes lu avec chaque entrée', `${F}kit/menu.tsx`, "cloneElement(icon as React.ReactElement<{ 'aria-hidden'?: boolean }>, { 'aria-hidden': true })", 'icon', ['kit.test.tsx']],
  ['0.11.1 · Menu de la personne : coche lue « check »', `${F}components/AppLayout.tsx`, '(on ? <CheckOutlined aria-hidden /> :', '(on ? <CheckOutlined /> :', ['entete.test.tsx']],
  ['0.11.1 · Menu de la personne : choix actif non dit', `${F}components/AppLayout.tsx`, "{on && <span className=\"sr-only\">({t('layout.current')})</span>}", '', ['entete.test.tsx']],
  ['0.11.1 · Mode d’emploi : nom de l’icône lu avec les boutons', `${F}pages/HelpPage.tsx`, '<Button block icon={<PrinterOutlined aria-hidden />}', '<Button block icon={<PrinterOutlined />}', ['aide.test.tsx']],
  ['0.11.0 · Aide : « Où le trouver » absent de la fiche', `${F}help/TopicView.tsx`, '{where && <Paragraph className="help-where">', '{false && <Paragraph className="help-where">', ['aide.test.tsx']],
  // Version 0.11.5 (E125, action 81) : noms lus des icônes et des commandes à icône seule, sur chaque écran.
  ['0.11.5 · Icônes lues par leur nom anglais (règle non posée)', `${F}contexts/I18nContext.tsx`, '  useEffect(() => watchIconNames(document, t), [t]);\n', '', ['icones.test.tsx']],
  ['0.11.5 · Icône nommée en français cachée comme une icône décorative', `${F}kit/icon-names.ts`, 'if (hasDefaultName(icon) && icon.getAttribute', 'if (icon.getAttribute', ['icones.test.tsx']],
  ['0.11.5 · Bouton de pagination sans nom', `${F}kit/icon-names.ts`, "const title = (el.getAttribute('title') || el.parentElement?.getAttribute('title') || '').trim();", "const title = '';", ['icones.test.tsx']],
  ['0.11.5 · Flèches d’un nombre nommées en anglais', `${F}kit/icon-names.ts`, "  ['.ant-input-number-handler-up', 'a11y.control.increase', true],", "  ['.ant-input-number-handler-up', 'a11y.control.increase'],", ['icones.test.tsx']],
  ['0.11.5 · Registre : case « Select all » en anglais', `${F}pages/RegisterPage.tsx`, "getTitleCheckboxProps: () => ({ 'aria-label': t('batch.select_all') }), ", '', ['pages.test.tsx', 'icones.test.tsx']],
  ['0.11.5 · Fiche : sélecteur de fichier « segmented control »', `${F}components/MailDrawer.tsx`, "<Segmented aria-label={t('piece.shown')} style={{ marginBottom: 8,", '<Segmented style={{ marginBottom: 8,', ['icones.test.tsx']],
  // Version 0.11.3 : repère de fin de chargement de la fiche, attendu par les scripts de recette (E128).
  ['0.11.3 · Fiche dite complète avant la réponse du serveur', `${F}components/MailDrawer.tsx`, "data-fiche={full && mail.id === full.id ? 'complete' : 'partielle'}", 'data-fiche="complete"', ['confidentialite.test.tsx']],  // Version 0.11.7 (E124, action 92) : contraste des fenêtres et des tiroirs, mesuré pour la première fois.
  ['0.11.7 · Fiches : libellés au gris d’Ant Design en clair (3,4:1)', `${F}App.tsx`, ", Descriptions: { labelColor: '#666' } },", ' },', ['fenetres.test.tsx']],
  ['0.11.7 · Fiches : libellés à 45 % en sombre (4,4:1)', `${F}App.tsx`, " Descriptions: { labelColor: 'rgba(255, 255, 255, 0.65)' },", '', ['fenetres.test.tsx']],
  ['0.11.7 · Fiche d’un courrier : listes vides à 1,8:1', `${F}index.css`, '.ant-list-empty-text { color: var(--app-text-secondary) !important; }', '', ['fenetres.test.tsx']],
  ['0.11.7 · RGPD : confirmation « Appliquer la conservation » hors du thème', `${F}pages/GdprPage.tsx`, 'const runRetention = () => modal.confirm({', 'const runRetention = () => Modal.confirm({', ['fenetres.test.tsx']],
  ['0.11.7 · Transfert de configuration : confirmation hors du thème', `${F}components/ConfigTransferCard.tsx`, 'const runImport = () => modal.confirm({', 'const runImport = () => Modal.confirm({', ['fenetres.test.tsx']],
];

const which = process.argv[2];
const only = process.argv[3];
const list = (which === 'interface' ? INTERFACE : SERVEUR).filter(([label]) => !only || label.startsWith(only));
const out = ['| Contournement | Fichier | Résultat |', '| --- | --- | --- |'];
let detected = 0;
for (const [label, file, from, to, tests] of list) {
  const path = join(ROOT, file);
  const orig = readFileSync(path, 'utf8');
  const count = orig.split(from).length - 1;
  if (count !== 1) { out.push(`| ${label} | \`${file}\` | MOTIF INTROUVABLE (${count} occurrences) |`); continue; }
  writeFileSync(path, orig.replace(from, to));
  let r;
  try {
    r = which === 'interface'
      ? spawnSync('npx', ['vitest', 'run', ...tests.map((t) => `src/test/${t}`)], { cwd: join(ROOT, 'frontend'), encoding: 'utf8', timeout: 400000 })
      : spawnSync(process.execPath, ['--test', '--test-concurrency=1', ...tests.map((t) => `tests/${t}`)], { cwd: join(ROOT, 'backend'), encoding: 'utf8', timeout: 400000, env: { ...process.env, APP_TEST_MODE: '1' } });
  } finally { writeFileSync(path, orig); }
  const text = (r.stdout || '') + (r.stderr || '');
  const failed = which === 'interface' ? Number((/Tests\s+(\d+) failed/.exec(text.replace(/\x1b\[[0-9;]*m/g, '')) || [])[1] || 0) : Number((/^# fail (\d+)/m.exec(text) || [])[1] || 0);
  const ok = failed > 0 || (r.status !== 0 && which === 'interface' && /Error/.test(text) && failed === 0 && /failed/.test(text));
  if (ok) detected++;
  out.push(`| ${label} | \`${file.replace(/^(backend|frontend)\//, '')}\` | ${ok ? `Détecté (${failed} en échec)` : 'NON DÉTECTÉ'} |`);
  console.error(`${ok ? 'détecté' : 'NON DÉTECTÉ'} : ${label}`);
}
out.push('', `${detected} contournements détectés sur ${list.length}.`);
console.log(out.join('\n'));
