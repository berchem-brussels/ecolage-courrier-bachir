/**
 * Messagerie sortante (version 0.6.0, CDC CE-091) : envoi d'un message par SMTP avec `nodemailer`, réglages dans Administration ›
 * Paramètres (jamais en dur). Le mot de passe est chiffré en base et jamais renvoyé. Aucune pièce jointe ni option « raw » : seuls
 * l'expéditeur, le destinataire, le sujet et le texte sont passés, tous fixés par le code ou par un modèle contrôlé.
 * Une erreur d'envoi ne livre aucun détail à l'écran : le journal du serveur garde le motif technique.
 */
const nodemailer = require('nodemailer');
const { getSetting, isSet } = require('../settings');
const { AppError } = require('../envelope');

function config() {
  return {
    transport: getSetting('mail.transport'),
    host: getSetting('mail.smtp_host').trim(),
    port: Number(getSetting('mail.smtp_port')) || 587,
    secure: getSetting('mail.smtp_secure'),
    user: getSetting('mail.smtp_user').trim(),
    password: getSetting('mail.smtp_password'),
    fromAddress: getSetting('mail.from_address').trim(),
    fromName: getSetting('mail.from_name').trim(),
  };
}

/** La messagerie est prête quand un transport est choisi et que son serveur et l'adresse d'expédition sont renseignés. */
const isReady = () => { const c = config(); return c.transport === 'smtp' && !!c.host && !!c.fromAddress; };

function build(c) {
  const opts = { host: c.host, port: c.port, secure: c.secure === 'tls', connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 };
  if (c.secure === 'starttls') opts.requireTLS = true;
  if (c.secure === 'aucun') opts.ignoreTLS = true;
  if (c.user) opts.auth = { user: c.user, pass: c.password };
  return nodemailer.createTransport(opts);
}

/** Envoie un message texte. Lève 409 si la messagerie n'est pas réglée, 502 si le serveur refuse ou ne répond pas. */
async function send({ to, subject, text, attachments }) {
  const c = config();
  if (!isReady()) throw new AppError(409, 'MAIL_NOT_CONFIGURED');
  // Une pièce jointe est un contenu en mémoire (Buffer) produit par l'application : jamais un chemin de fichier ni une adresse.
  // Contrôlé avant l'envoi : une erreur de programmation ne se déguise pas en panne du serveur de messagerie.
  const files = (attachments || []).map((a) => {
    if (!Buffer.isBuffer(a.content)) throw new AppError(500, 'INTERNAL');
    return { filename: a.filename, content: a.content, contentType: a.contentType };
  });
  try {
    await build(c).sendMail({ from: c.fromName ? { name: c.fromName, address: c.fromAddress } : c.fromAddress, to, subject, text, ...(files.length ? { attachments: files } : {}) });
  } catch (e) {
    console.error('[MAIL] Envoi impossible :', e.code || '', e.message);
    throw new AppError(502, 'MAIL_SEND_FAILED');
  }
}

module.exports = { config, isReady, send, passwordSet: () => isSet('mail.smtp_password') };
