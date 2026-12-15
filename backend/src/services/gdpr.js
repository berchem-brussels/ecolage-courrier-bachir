/**
 * Écran RGPD (CDC CG-014, standard 9.4), première version 0.6.7.
 * Lecture : administrateur ou auditeur d'une entité. Écriture : administrateur. Aucun contenu de courrier : l'écran ne montre que des
 * paramètres (textes du registre article 30, état de l'analyse d'impact, contact du DPO), les durées de conservation par type de courrier et
 * la liste des tiers destinataires, tenue avec le code et marquée active ou non selon les réglages de l'instance.
 * Les durées sont saisies ici et appliquées par la tâche de conservation (services/retention.js, depuis la 0.7.0). Depuis la 0.9.0, trois
 * durées générales s'y ajoutent : courrier sortant, journal, tickets (E37, E103).
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { isAdmin, auditEntities } = require('../rights');
const { getSetting, setSetting } = require('../settings');
const mailer = require('./mailer');

/** Textes modifiables (FR et NL) et leur clé dans app_settings. */
const TEXTS = {
  register_fr: 'gdpr.register_fr', register_nl: 'gdpr.register_nl',
  rights_fr: 'gdpr.rights_fr', rights_nl: 'gdpr.rights_nl',
  dpo_contact: 'gdpr.dpo_contact', aipd_status: 'gdpr.aipd_status', aipd_ref: 'gdpr.aipd_ref',
};
/** Durées générales de conservation en années (0.9.0, E37, E103) : courrier sortant, journal, tickets. Vide : rien n'est touché. */
const YEARS = {
  retention_outgoing_years: 'retention.outgoing_years', retention_journal_years: 'retention.journal_years', retention_tickets_years: 'retention.tickets_years',
};
const AIPD_STATUSES = ['a_faire', 'en_cours', 'validee'];

function assertRead(user) {
  if (!isAdmin(user) && auditEntities(user).length === 0) throw new AppError(403, 'FORBIDDEN');
}
function assertWrite(user) {
  if (!isAdmin(user)) throw new AppError(403, 'FORBIDDEN');
}

/**
 * Tiers qui peuvent recevoir des données personnelles, tenus avec le code (standard 9.4). « active » suit les réglages de l'instance.
 * Toute nouvelle sortie de données ajoutée au code s'ajoute ici dans la même version.
 */
function recipients() {
  return [
    { key: 'smtp', active: mailer.isReady(), data: 'mail' },
    { key: 'graph', active: getSetting('intake.enabled') === '1', data: 'graph' },
    { key: 'entra', active: ['sso', 'sso_optional'].includes(getSetting('auth.mode')), data: 'account' },
    { key: 'mcp', active: true, data: 'mcp' },
  ];
}

function retention() {
  return getDb().prepare(`SELECT t.id, t.entity_id, e.code AS entity_code, t.label_fr, t.label_nl, t.is_active, t.retention_years, t.retention_ref
    FROM mail_types t JOIN entities e ON e.id = t.entity_id ORDER BY e.code, t.label_fr`).all();
}

function view(user) {
  assertRead(user);
  const texts = {};
  for (const [field, key] of Object.entries(TEXTS)) texts[field] = getSetting(key) || '';
  if (!AIPD_STATUSES.includes(texts.aipd_status)) texts.aipd_status = 'a_faire';
  for (const [field, key] of Object.entries(YEARS)) { const v = getSetting(key); texts[field] = /^[0-9]{1,3}$/.test(v) ? Number(v) : null; }
  return { ...texts, retention: retention(), recipients: recipients(), can_edit: isAdmin(user), anonymisations: require('./retention').history() };
}

function updateTexts(user, data, channel = 'api') {
  assertWrite(user);
  const changed = [];
  for (const [field, key] of Object.entries(TEXTS)) {
    if (data[field] === undefined) continue;
    const v = data[field] === null ? '' : String(data[field]).trim();
    if (field === 'aipd_status' && !AIPD_STATUSES.includes(v)) throw new AppError(400, 'VALIDATION', ['aipd_status']);
    setSetting(key, v);
    changed.push(field);
  }
  // Durées générales : un entier de 1 à 100, ou vide. Le journal note l'ancienne et la nouvelle durée (ce ne sont pas des données personnelles).
  const years = {};
  for (const [field, key] of Object.entries(YEARS)) {
    if (data[field] === undefined) continue;
    const v = data[field] === null || data[field] === '' ? '' : String(data[field]);
    if (v !== '' && !(/^[0-9]{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= 100)) throw new AppError(400, 'VALIDATION', [field]);
    const before = getSetting(key);
    if (before === v) continue;
    setSetting(key, v);
    changed.push(field);
    years[field] = { from: before === '' ? null : Number(before), to: v === '' ? null : Number(v) };
  }
  if (changed.length) logAudit(user.id, 'gdpr.update', 'settings', null, Object.keys(years).length ? { fields: changed, years } : { fields: changed }, channel);
  return view(user);
}

function updateRetention(user, typeId, data, channel = 'api') {
  assertWrite(user);
  const db = getDb();
  const t = db.prepare('SELECT id, retention_years, retention_ref FROM mail_types WHERE id = ?').get(typeId);
  if (!t) throw new AppError(404, 'NOT_FOUND');
  const years = data.retention_years === undefined ? t.retention_years : data.retention_years;
  const ref = data.retention_ref === undefined ? t.retention_ref : (data.retention_ref ? String(data.retention_ref).trim() : null);
  db.prepare("UPDATE mail_types SET retention_years = ?, retention_ref = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(years, ref, user.id, typeId);
  logAudit(user.id, 'gdpr.retention', 'mail_type', typeId, { from: t.retention_years, to: years }, channel);
  return retention().find((r) => r.id === typeId);
}

module.exports = { view, updateTexts, updateRetention, recipients, TEXTS, YEARS, AIPD_STATUSES };
