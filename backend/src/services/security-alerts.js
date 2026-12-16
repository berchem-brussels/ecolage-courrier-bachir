/**
 * Alertes de sécurité (version 0.10.0, standard 10.2, écart E115 point 2).
 * Un événement de sécurité part par courriel aux adresses réglées dans Paramètres › Sécurité, par la messagerie sortante de l'application :
 * - rafale de refus de connexion : au moins N refus (10 par défaut) en 15 minutes, une alerte par heure au plus ;
 * - droit d'administrateur donné (compte créé administrateur, compte passé administrateur, accès de secours donné) ;
 * - réglage de sécurité changé (connexion Microsoft, relève du courrier, alertes elles-mêmes, exceptions des webhooks) ;
 * - jeton d'application créé ; webhook créé ou dirigé vers une autre adresse.
 * Le courriel ne porte ni secret, ni contenu de courrier, ni mot de passe tapé : l'événement, l'heure, le compte qui a agi et le compte visé.
 * Rien ne part sans adresse réglée ni messagerie réglée : l'alerte est alors notée « non envoyée » dans l'historique. Chaque alerte
 * s'inscrit dans la table security_alerts et au journal (security.alert), qui n'est pas lui-même un événement surveillé.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { getSetting, setSetting } = require('../settings');
const { assertAdmin } = require('../rights');

const WINDOW_MIN = 15;
const BURST_PAUSE_MIN = 60;
const SETTINGS_ACTIONS = { 'settings.auth': 'Connexion Microsoft', 'intake.settings': 'Relève du courrier', 'settings.security': 'Alertes de sécurité et exceptions des webhooks' };
const LABELS = {
  connexions_refusees: ['Rafale de refus de connexion', 'Reeks geweigerde aanmeldingen'],
  administrateur: ['Droit d’administrateur donné', 'Beheerdersrecht toegekend'],
  reglage_securite: ['Réglage de sécurité changé', 'Beveiligingsinstelling gewijzigd'],
  jeton: ['Jeton d’application créé', 'Toepassingstoken aangemaakt'],
  webhook: ['Webhook créé ou redirigé', 'Webhook aangemaakt of omgeleid'],
  essai: ['Alerte d’essai', 'Testwaarschuwing'],
};

/** Contrôle d'adresse sans expression régulière (même règle que la messagerie, E98). */
function isEmail(value) {
  const s = typeof value === 'string' ? value : '';
  if (s.length < 5 || s.length > 254 || /\s/.test(s)) return false;
  const at = s.indexOf('@');
  if (at < 1 || at !== s.lastIndexOf('@')) return false;
  const labels = s.slice(at + 1).split('.');
  return labels.length >= 2 && labels.every((l) => l.length > 0);
}

const recipients = () => getSetting('security.alert_emails').split(',').map((s) => s.trim()).filter(isEmail);
const threshold = () => {
  const n = Number(getSetting('security.login_fail_threshold'));
  return Number.isInteger(n) && n >= 3 && n <= 1000 ? n : 10;
};
const emailOf = (id) => (id ? (getDb().prepare('SELECT email FROM users WHERE id = ?').get(id) || {}).email || null : null);

// File d'envoi : l'écriture qui déclenche l'alerte ne l'attend jamais ; les tests attendent la file par drain().
let pending = Promise.resolve();
// Pendant un changement des adresses, les adresses d'avant reçoivent aussi l'alerte : retirer les adresses ne passe pas inaperçu.
let previousRecipients = [];

/** Historique : la ligne s'écrit dès que l'alerte est levée (une rafale ne lève qu'une alerte), puis reçoit l'issue de l'envoi. */
function open(kind, summary, error) {
  return getDb().prepare('INSERT INTO security_alerts (kind, summary, sent_count, error) VALUES (?, ?, 0, ?)').run(kind, summary, error || null).lastInsertRowid;
}
function close(id, kind, sent, error) {
  getDb().prepare('UPDATE security_alerts SET sent_count = ?, error = ? WHERE id = ?').run(sent, error || null, id);
  // Journal sans adresse de destination ; « security.alert » n'est pas surveillé : pas de boucle.
  require('../audit').logAudit(null, 'security.alert', 'security_alert', id, { kind, sent }, 'job');
}

function message(kind, lines) {
  const [fr, nl] = LABELS[kind];
  const app = require('../instance').instanceSettings().app || {};
  const name = app.name_fr || 'courrier';
  const url = getSetting('auth.public_url');
  const text = [
    `Alerte de sécurité de l’application ${name} / Beveiligingswaarschuwing van de toepassing ${name}`,
    '',
    `${fr} / ${nl}`,
    ...lines,
    `Heure du serveur / Servertijd : ${new Date().toISOString()}`,
    url ? `Application / Toepassing : ${url}` : '',
    '',
    'Le détail est dans le journal d’audit de l’application. / Het detail staat in het auditlogboek van de toepassing.',
  ].join('\n');
  return { subject: `[${name}] ${fr} / ${nl}`, text };
}

/** Met une alerte en file ; rend tout de suite. */
function raise(kind, lines) {
  const to = [...new Set([...recipients(), ...previousRecipients])];
  const summary = lines.join(' ; ').slice(0, 500);
  const mailer = require('./mailer');
  if (to.length === 0) { close(open(kind, summary), kind, 0, 'aucune adresse réglée'); return; }
  if (!mailer.isReady()) { close(open(kind, summary), kind, 0, 'messagerie non réglée'); return; }
  const id = open(kind, summary, 'en cours');
  const { subject, text } = message(kind, lines);
  pending = pending.then(async () => {
    try {
      await mailer.send({ to: to.join(', '), subject, text });
      close(id, kind, to.length, null);
    } catch (e) {
      close(id, kind, 0, e.code || 'envoi impossible');
    }
  });
}

/** Rafale : au moins N refus de connexion en 15 minutes, et aucune alerte de ce genre dans l'heure. */
function checkBurst() {
  const db = getDb();
  const n = db.prepare(`SELECT COUNT(*) AS n FROM audit_log WHERE action = 'login.failure' AND created_at >= datetime('now', ?)`).get(`-${WINDOW_MIN} minutes`).n;
  if (n < threshold()) return;
  const recent = db.prepare(`SELECT 1 FROM security_alerts WHERE kind = 'connexions_refusees' AND created_at >= datetime('now', ?)`).get(`-${BURST_PAUSE_MIN} minutes`);
  if (recent) return;
  raise('connexions_refusees', [`${n} refus de connexion en ${WINDOW_MIN} minutes / ${n} geweigerde aanmeldingen in ${WINDOW_MIN} minuten`]);
}

/**
 * Appelé par le journal d'audit après chaque écriture. Ne lève jamais : une alerte qui échoue n'empêche pas l'action de se faire.
 */
function onAudit(userId, action, entityType, entityId, details) {
  try {
    const by = emailOf(userId);
    const who = by ? `Par / Door : ${by}` : 'Par / Door : —';
    const d = details || {};
    if (action === 'login.failure') return checkBurst();
    if (action === 'user.create' && d.role === 'admin') return raise('administrateur', [`Compte créé administrateur / Account aangemaakt als beheerder : ${d.email || entityId}`, who]);
    if (action === 'user.update' && (d.granted_admin || d.granted_local)) {
      return raise('administrateur', [`Compte / Account : ${emailOf(entityId) || entityId}`, d.granted_admin ? 'Rôle d’administrateur / Beheerdersrol' : 'Accès de secours / Noodtoegang', who]);
    }
    if (SETTINGS_ACTIONS[action]) return raise('reglage_securite', [`Réglage / Instelling : ${SETTINGS_ACTIONS[action]}`, who]);
    if (action === 'api_token.create') return raise('jeton', [`Jeton n° / Token nr. ${entityId}`, who]);
    if (action === 'webhook.create' || (action === 'webhook.update' && Array.isArray(d.fields) && d.fields.includes('url'))) {
      return raise('webhook', [`Webhook n° / nr. ${entityId}`, who]);
    }
  } catch (e) { console.error('[ALERTE] Événement non traité :', e.message); }
  return undefined;
}

/** Réglages (administrateur) : adresses, seuil, exceptions des webhooks ; dix dernières alertes. */
function view() {
  const last = getDb().prepare('SELECT id, kind, summary, sent_count, error, created_at FROM security_alerts ORDER BY id DESC LIMIT 10').all();
  return {
    alert_emails: getSetting('security.alert_emails'), login_fail_threshold: threshold(), webhook_allowed_hosts: getSetting('webhooks.allowed_hosts'),
    mail_ready: require('./mailer').isReady(), recipients: recipients().length, last,
  };
}

const get = (user) => { assertAdmin(user); return view(); };

/** Hôte d'exception : nom d'hôte ou adresse IP, sans schéma ni chemin ni port. */
function isHost(h) {
  return typeof h === 'string' && h.length >= 1 && h.length <= 253 && /^[A-Za-z0-9.:-]+$/.test(h) && !h.startsWith('-') && !h.startsWith('.');
}

function update(user, data, channel = 'api') {
  assertAdmin(user);
  const before = recipients();
  const changed = [];
  if (data.alert_emails !== undefined) {
    const list = String(data.alert_emails || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length > 10 || list.some((e) => !isEmail(e))) throw new AppError(400, 'VALIDATION', ['alert_emails']);
    setSetting('security.alert_emails', list.join(', '));
    changed.push('alert_emails');
  }
  if (data.login_fail_threshold !== undefined) {
    setSetting('security.login_fail_threshold', String(data.login_fail_threshold));
    changed.push('login_fail_threshold');
  }
  if (data.webhook_allowed_hosts !== undefined) {
    const hosts = String(data.webhook_allowed_hosts || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (hosts.length > 20 || hosts.some((h) => !isHost(h))) throw new AppError(400, 'VALIDATION', ['webhook_allowed_hosts']);
    setSetting('webhooks.allowed_hosts', hosts.join(', '));
    changed.push('webhook_allowed_hosts');
  }
  // Journal : les champs changés et le nombre d'adresses, jamais les adresses elles-mêmes.
  if (changed.length) {
    previousRecipients = before;
    try { require('../audit').logAudit(user.id, 'settings.security', 'settings', null, { fields: changed, recipients: recipients().length }, channel); }
    finally { previousRecipients = []; }
  }
  return view();
}

/** Alerte d'essai : part tout de suite aux adresses réglées ; rend le nombre d'adresses ou la raison du refus. */
async function test(user, channel = 'api') {
  assertAdmin(user);
  const to = recipients();
  if (to.length === 0) throw new AppError(409, 'ALERT_NO_RECIPIENT');
  const mailer = require('./mailer');
  if (!mailer.isReady()) throw new AppError(409, 'MAIL_NOT_CONFIGURED');
  const { subject, text } = message('essai', [`Par / Door : ${user.email}`]);
  await mailer.send({ to: to.join(', '), subject, text });
  close(open('essai', `Par ${user.email}`), 'essai', to.length, null);
  require('../audit').logAudit(user.id, 'settings.security.test', 'settings', null, { recipients: to.length }, channel);
  return { sent: to.length };
}

/** Pour les tests : attend la fin des envois en file. */
const drain = () => pending;

module.exports = { onAudit, get, update, test, drain, isEmail, isHost, threshold, LABELS };
