/**
 * Réglages de la messagerie sortante (version 0.6.0, CDC CE-091, CP-001) : serveur SMTP, port, sécurité, compte, adresse d'expédition.
 * Administrateur seulement. Le mot de passe est chiffré en base et jamais renvoyé : seul son état « renseigné » l'est ; un mot de passe
 * laissé vide est conservé. Le bouton « Tester » envoie un message d'essai.
 */
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { getSetting, setSetting } = require('../settings');
const mailer = require('./mailer');

const MAP = { transport: 'mail.transport', smtp_host: 'mail.smtp_host', smtp_port: 'mail.smtp_port', smtp_secure: 'mail.smtp_secure', smtp_user: 'mail.smtp_user', from_address: 'mail.from_address', from_name: 'mail.from_name' };
/**
 * Contrôle d'adresse sans expression régulière (E98) : une seule « @ », aucun blanc, partie locale non vide,
 * domaine d'au moins deux étiquettes non vides. Temps linéaire, 254 caractères au plus.
 */
function isEmail(value) {
  const s = typeof value === 'string' ? value : '';
  if (s.length < 5 || s.length > 254 || /\s/.test(s)) return false;
  const at = s.indexOf('@');
  if (at < 1 || at !== s.lastIndexOf('@')) return false;
  const labels = s.slice(at + 1).split('.');
  return labels.length >= 2 && labels.every((l) => l.length > 0);
}

function view() {
  const c = mailer.config();
  return { transport: c.transport, smtp_host: c.host, smtp_port: c.port, smtp_secure: c.secure, smtp_user: c.user, password_set: mailer.passwordSet(), from_address: c.fromAddress, from_name: c.fromName, ready: mailer.isReady() };
}

const get = (user) => { assertAdmin(user); return view(); };

function update(user, data, channel = 'api') {
  assertAdmin(user);
  if (data.from_address && !isEmail(data.from_address)) throw new AppError(400, 'VALIDATION', ['from_address']);
  const changed = {};
  for (const [field, key] of Object.entries(MAP)) {
    if (data[field] === undefined) continue;
    setSetting(key, data[field] === null ? '' : String(data[field]).trim());
    changed[field] = true;
  }
  if (data.smtp_password) { setSetting('mail.smtp_password', data.smtp_password); changed.smtp_password = true; }
  logAudit(user.id, 'settings.mail', 'settings', null, Object.fromEntries(Object.entries(changed).map(([k]) => [k, k === 'smtp_password' ? '***' : getSetting(MAP[k])])), channel);
  return view();
}

/** Message d'essai à l'adresse donnée, ou à celle de la personne connectée. */
async function test(user, { to } = {}, channel = 'api') {
  assertAdmin(user);
  const dest = (to || user.email || '').trim();
  if (!isEmail(dest)) throw new AppError(400, 'VALIDATION', ['to']);
  try {
    await mailer.send({ to: dest, subject: 'Message d’essai de l’application courrier', text: 'Ce message confirme que la messagerie sortante de l’application courrier fonctionne.' });
    logAudit(user.id, 'settings.mail.test', 'settings', null, { ok: true }, channel);
    return { sent: true };
  } catch (e) {
    logAudit(user.id, 'settings.mail.test', 'settings', null, { ok: false }, channel);
    throw e;
  }
}

module.exports = { isEmail, get, update, test };
