/**
 * Notifications par courriel (version 0.6.5, CDC CE-141, écart E92).
 * Chaque personne choisit : « aucune » (défaut), « immédiate » (un courriel quelques minutes après, les notifications en attente
 * réunies) ou « résumé quotidien » (un courriel le matin, à partir de DIGEST_TIME dans le fuseau de l'instance).
 * Le courriel ne porte que le numéro du courrier, son type (pas pour un pli confidentiel), la nature de la notification et un lien vers
 * l'application : jamais l'objet, l'expéditeur, une note ni une pièce jointe. Une notification ne part que si :
 *   - la personne l'a choisie après la date de son choix (`notify_email_since`), pour qu'aucun ancien stock ne parte d'un coup ;
 *   - elle n'est pas encore lue dans la cloche, et la personne voit toujours le courrier (CR-008) ;
 *   - elle n'est pas trop ancienne (24 h en immédiat, 48 h en résumé) : régler la messagerie plus tard n'envoie pas de vieux courriels.
 * Sinon elle est marquée « ignorée » et ne repasse plus. Un envoi refusé par le serveur de messagerie se retente au passage suivant,
 * dans la limite d'âge. Rien ne part tant que la messagerie n'est pas réglée (Paramètres). Le journal d'audit garde les nombres, jamais
 * une adresse ni un numéro de courrier.
 */
const { getDb } = require('../database');
const { logAudit } = require('../audit');
const { rolesOf } = require('../auth');
const { canSeeMail } = require('./access');
const { getSetting } = require('../settings');
const { instanceSettings, todayInInstance, settingsWritten } = require('../instance');
const mailer = require('./mailer');

const MAX_AGE_HOURS = { immediate: 24, quotidien: 48 };
const DIGEST_TIME = '07:30';

const KIND = {
  attribue: ['Courrier attribué à vous', 'Brief aan u toegewezen'],
  service: ['Courrier attribué à votre service', 'Brief aan uw dienst toegewezen'],
  copie: ['Courrier en copie pour votre service', 'Brief in kopie voor uw dienst'],
  renvoye: ['Courrier renvoyé au secrétariat', 'Brief naar het secretariaat teruggestuurd'],
  commente: ['Nouveau commentaire', 'Nieuwe opmerking'],
  clos: ['Courrier clos', 'Brief afgesloten'],
  rouvert: ['Courrier rouvert', 'Brief heropend'],
  rappel: ['Rappel : l’échéance approche', 'Herinnering: de vervaldatum nadert'],
  echeance: ['Échéance atteinte', 'Vervaldatum bereikt'],
  escalade: ['Courrier en retard : escalade', 'Brief te laat: escalatie'],
  escalade_secretariat: ['Courrier en retard : escalade au secrétariat', 'Brief te laat: escalatie naar het secretariaat'],
  tache: ['Une tâche vous est confiée', 'Er is u een taak toevertrouwd'],
  tache_faite: ['Une tâche que vous aviez confiée est terminée', 'Een taak die u had toevertrouwd is afgewerkt'],
  mention: ['Vous êtes mentionné dans un commentaire', 'U wordt vermeld in een opmerking'],
  demande_enregistrement: ['Enregistrement complet d’un pli demandé', 'Volledige registratie van een omslag aangevraagd'],
  visa: ['Courrier à viser', 'Te viseren brief'],
  visa_reoriente: ['Circuit de visa réorienté vers le secrétariat', 'Visumcircuit teruggestuurd naar het secretariaat'],
  // 0.10.0 : courrier reçu par transfert d'une autre entité (CE-063).
  transfere: ['Courrier reçu par transfert d’une autre entité', 'Brief ontvangen door overdracht van een andere entiteit'],
};

const TEXT = {
  fr: {
    subjectOne: (n) => `Courrier : notification pour ${n}`,
    subjectMany: (c) => `Courrier : ${c} notifications`,
    subjectDigest: (c) => `Courrier : résumé du jour (${c} notification${c > 1 ? 's' : ''})`,
    intro: 'Bonjour,\n\nVoici vos notifications non lues dans l’application courrier :',
    type: 'type',
    confidential: 'pli confidentiel',
    open: 'Ouvrir',
    noLink: 'Ouvrez l’application courrier pour les consulter.',
    footer: 'Ce message ne contient ni l’objet ni l’expéditeur des courriers. Vous recevez ces courriels parce que vous les avez choisis dans votre menu (« Notifications par courriel ») ; vous pouvez les arrêter au même endroit.',
  },
  nl: {
    subjectOne: (n) => `Briefwisseling: melding voor ${n}`,
    subjectMany: (c) => `Briefwisseling: ${c} meldingen`,
    subjectDigest: (c) => `Briefwisseling: overzicht van de dag (${c} melding${c > 1 ? 'en' : ''})`,
    intro: 'Goeddag,\n\nHier zijn uw ongelezen meldingen in de toepassing briefwisseling:',
    type: 'type',
    confidential: 'vertrouwelijke omslag',
    open: 'Openen',
    noLink: 'Open de toepassing briefwisseling om ze te bekijken.',
    footer: 'Dit bericht bevat noch het onderwerp noch de afzender van de brieven. U ontvangt deze e-mails omdat u ze in uw menu hebt gekozen (« Meldingen per e-mail »); u kunt ze daar ook stopzetten.',
  },
};

/** Horodatage UTC au format de la base (AAAA-MM-JJ HH:MM:SS), décalé de `hours` heures. */
function utcStamp(date, hours = 0) {
  return new Date(date.getTime() + hours * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

/** Heure HH:MM dans le fuseau de l'instance. */
function timeInInstance(date = new Date()) {
  const tz = instanceSettings().app.timezone || 'UTC';
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).format(date);
}

/** Notifications en attente d'un courriel pour les personnes qui ont choisi ce mode. */
function pendingFor(mode) {
  return getDb().prepare(`SELECT n.id, n.user_id, n.mail_id, n.kind, n.created_at, n.read_at,
      m.number, m.entity_id, m.service_id, m.agent_id, m.confidentiality, e.code AS entity_code, t.label_fr, t.label_nl,
      u.email, u.preferred_lang
    FROM notifications n JOIN users u ON u.id = n.user_id JOIN mails m ON m.id = n.mail_id JOIN entities e ON e.id = m.entity_id
    LEFT JOIN mail_types t ON t.id = m.type_id
    WHERE n.emailed_at IS NULL AND u.is_active = 1 AND u.notify_email = ? AND u.notify_email_since IS NOT NULL
      AND n.created_at >= u.notify_email_since
    ORDER BY n.user_id, n.id`).all(mode);
}

function mark(ids, state) {
  const st = getDb().prepare("UPDATE notifications SET emailed_at = datetime('now'), email_state = ? WHERE id = ? AND emailed_at IS NULL");
  for (const id of ids) st.run(state, id);
}

/** Texte du courriel : une ligne par notification, numéro, type (sauf pli confidentiel), nature et lien. */
function compose(rows, lang, digest) {
  const L = TEXT[lang] || TEXT.fr;
  const i = lang === 'nl' ? 1 : 0;
  const base = String(getSetting('auth.public_url') || '').replace(/\/$/, '');
  const lines = rows.map((r) => {
    const type = r.confidentiality === 'confidentiel' ? L.confidential : (i === 1 ? (r.label_nl || r.label_fr) : r.label_fr) || '';
    const kind = (KIND[r.kind] || [r.kind, r.kind])[i];
    const link = base ? `\n  ${L.open} : ${base}/bannettes?entite=${encodeURIComponent(r.entity_code)}&courrier=${r.mail_id}` : '';
    return `- ${r.number}${type ? ` (${L.type} : ${type})` : ''} : ${kind}${link}`;
  });
  const subject = digest ? L.subjectDigest(rows.length) : rows.length === 1 ? L.subjectOne(rows[0].number) : L.subjectMany(rows.length);
  const text = [L.intro, '', ...lines, '', base ? '' : L.noLink, L.footer].filter((x, k, a) => !(x === '' && a[k - 1] === '')).join('\n');
  return { subject, text };
}

let running = false;

/**
 * Traite les notifications en attente d'un mode. Rend un bilan chiffré, ou null si la messagerie n'est pas réglée ou si un passage
 * est déjà en cours. `now` sert aux essais.
 */
async function flush(mode, now = new Date()) {
  if (!mailer.isReady() || running) return null;
  running = true;
  const result = { mode, users: 0, sent: 0, ignored: 0, failed: 0 };
  try {
    const cutoff = utcStamp(now, -MAX_AGE_HOURS[mode]);
    const byUser = new Map();
    const ignore = [];
    const contexts = new Map();
    for (const r of pendingFor(mode)) {
      if (!contexts.has(r.user_id)) contexts.set(r.user_id, { id: r.user_id, ...rolesOf(r.user_id) });
      const visible = canSeeMail(contexts.get(r.user_id), { id: r.mail_id, entity_id: r.entity_id, service_id: r.service_id, agent_id: r.agent_id });
      if (r.read_at || r.created_at < cutoff || !visible) { ignore.push(r.id); continue; }
      if (!byUser.has(r.user_id)) byUser.set(r.user_id, []);
      byUser.get(r.user_id).push(r);
    }
    mark(ignore, 'ignore');
    result.ignored = ignore.length;
    for (const rows of byUser.values()) {
      const { subject, text } = compose(rows, rows[0].preferred_lang, mode === 'quotidien');
      try {
        await mailer.send({ to: rows[0].email, subject, text });
        mark(rows.map((r) => r.id), 'envoye');
        result.users += 1;
        result.sent += rows.length;
      } catch (e) {
        result.failed += rows.length;
      }
    }
    if (result.sent || result.ignored || result.failed) logAudit(null, 'job.notify_email', 'job', null, result, 'job');
    return result;
  } finally {
    running = false;
  }
}

/** Passage « immédiat » : appelé toutes les deux minutes par le serveur. */
const runImmediate = (now = new Date()) => flush('immediate', now);

/** Résumé quotidien : une fois par jour, au premier passage à partir de DIGEST_TIME dans le fuseau de l'instance. */
async function runDigestOncePerDay(now = new Date(), today = todayInInstance()) {
  if (timeInInstance(now) < DIGEST_TIME || !mailer.isReady()) return null;
  const db = getDb();
  const last = db.prepare("SELECT value FROM app_settings WHERE key = 'jobs.digest.last_day'").get();
  if (last && last.value === today) return null;
  const result = await flush('quotidien', now);
  if (result) settingsWritten();
  if (result) db.prepare("INSERT INTO app_settings (key, value) VALUES ('jobs.digest.last_day', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')").run(today);
  return result;
}

module.exports = { flush, runImmediate, runDigestOncePerDay, compose, timeInInstance, MAX_AGE_HOURS, DIGEST_TIME, KIND };
