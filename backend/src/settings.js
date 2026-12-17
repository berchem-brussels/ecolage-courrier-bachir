/**
 * Paramètres de connexion en base (table app_settings), avec leur défaut (standard v3.3, sections 8.6 et 11).
 * Les paramètres de fichiers (pieces.*) restent dans services/settings.js et instance.js.
 * Les secrets sont chiffrés en AES-256-GCM et ne sont jamais renvoyés ; seul leur état « renseigné » l'est.
 */
const { getDb } = require('./database');
const { encrypt, decrypt } = require('./crypto-util');

const DEFAULTS = {
  'auth.mode': 'local',
  'auth.tenant': '',
  'auth.client_id': '',
  'auth.client_secret': '',
  'auth.public_url': '',
  'auth.domains': '',
  'mail.transport': 'aucun',
  'mail.smtp_host': '',
  'mail.smtp_port': '587',
  'mail.smtp_secure': 'starttls',
  'mail.smtp_user': '',
  'mail.smtp_password': '',
  'mail.from_address': '',
  'mail.from_name': '',
  'tickets.sla_json': '{"P1":[1,8],"P2":[4,24],"P3":[8,72],"P4":[24,240]}',
  'tickets.reopen_days': '14',
  'tickets.business_roles': 'gestionnaire',
  'tickets.it_roles': 'admin',
  // Écran RGPD (0.6.7, CG-014) : textes du registre article 30 et des droits des personnes en FR et en NL, contact du DPO, état de l'AIPD.
  'gdpr.register_fr': '',
  'gdpr.register_nl': '',
  'gdpr.rights_fr': '',
  'gdpr.rights_nl': '',
  'gdpr.dpo_contact': '',
  'gdpr.aipd_status': 'a_faire',
  'gdpr.aipd_ref': '',
  // Relève du courrier électronique (0.7.0, étape 12, CE-022 à CE-027, CI-002) : éteinte tant que l'administrateur ne l'a pas réglée.
  'intake.enabled': '0',
  'intake.tenant_id': '',
  'intake.client_id': '',
  'intake.client_secret': '',
  'intake.mailboxes': '[]',
  'intake.depot_enabled': '0',
  'intake.dedup_days': '30',
  'intake.purge_days': '31',
  'intake.last_purge': '',
  // Conservation (0.7.0, étape 20, CG-010) : dernier passage de la tâche quotidienne.
  'retention.last_run': '',
  // Conservation étendue (0.9.0, E37, E103) : durées en années, vides tant que l'administrateur ne les a pas fixées (rien n'est alors touché).
  'retention.outgoing_years': '',
  'retention.journal_years': '',
  'retention.tickets_years': '',
  // Rapport trimestriel (0.7.0, CE-128) : éteint par défaut ; dernier trimestre envoyé.
  'stats.quarterly_report': '0',
  'stats.last_quarter': '',
  // Alertes de sécurité (0.10.0, E115) : adresses qui reçoivent les alertes (vide : rien ne part), seuil de refus de connexion en 15 minutes.
  'security.alert_emails': '',
  'security.login_fail_threshold': '10',
  // Webhooks (0.10.0, E115) : hôtes admis même s'ils désignent une adresse interne ou une adresse http ; vide : https vers une adresse publique seulement.
  'webhooks.allowed_hosts': '',
};
const SECRETS = new Set(['auth.client_secret', 'mail.smtp_password', 'intake.client_secret']);

function getSetting(key) {
  const row = getDb().prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  const v = row ? row.value : DEFAULTS[key];
  if (v === undefined || v === null) return '';
  return SECRETS.has(key) ? decrypt(v) : String(v);
}

function isSet(key) {
  const row = getDb().prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  return !!(row && row.value);
}

function setSetting(key, value) {
  if (!(key in DEFAULTS)) throw new Error(`Paramètre inconnu : ${key}`);
  const stored = SECRETS.has(key) ? encrypt(value) : String(value);
  require('./instance').settingsWritten();
  getDb().prepare(`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).run(key, stored);
}

const listSetting = (key) => getSetting(key).split(',').map((s) => s.trim()).filter(Boolean);

module.exports = { DEFAULTS, getSetting, setSetting, isSet, listSetting };
