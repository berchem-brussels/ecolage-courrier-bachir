/**
 * Preuves d'échec, version 0.6.0 (standard, section 14) : chaque contrôle de sécurité, de confidentialité ou de règle métier ajouté dans la
 * version est neutralisé sur le code réel, un à la fois ; la suite qui le couvre est jouée ; le fichier est restauré, même en cas d'erreur.
 * Un contournement que la suite ne voit pas est écrit « NON DÉTECTÉ » : il appelle un test, jamais une retouche du résultat.
 * Usage, depuis la racine du dépôt :  node docs/essais/preuves-echec.mjs serveur|interface > résultat.md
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
];

const which = process.argv[2];
const list = which === 'interface' ? INTERFACE : SERVEUR;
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
