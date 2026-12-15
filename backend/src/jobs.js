/**
 * Tâches planifiées du serveur : rappels et escalades des échéances, une fois par jour (services/reminders.js, version 0.6.0) ;
 * notifications par courriel (services/notify-mail.js, version 0.6.5) : passage « immédiat » toutes les deux minutes, résumé quotidien
 * au premier passage du matin. Premier passage peu après le démarrage (le NAS peut redémarrer la nuit). Jamais en test.
 */
const reminders = require('./services/reminders');
const notifyMail = require('./services/notify-mail');
const intake = require('./services/intake');
const retention = require('./services/retention');
const stats = require('./services/stats');
const webhooks = require('./services/webhooks');

function safeRun() {
  try { reminders.runOncePerDay(); } catch (e) { console.error('[JOB] Rappels impossibles :', e.message); }
  // 0.7.0 : conservation (CG-010) une fois par jour ; rapport trimestriel (CE-128) au premier passage d'un trimestre, s'il est allumé.
  try { retention.runOncePerDay(); } catch (e) { console.error('[JOB] Conservation impossible :', e.message); }
  stats.sendQuarterly().catch((e) => console.error('[JOB] Rapport trimestriel impossible :', e.message));
  // 0.8.0 : l'historique des envois de webhooks garde 30 jours.
  try { webhooks.purge(); } catch (e) { console.error('[JOB] Purge des webhooks impossible :', e.message); }
}

/** 0.8.0, étape 19 : envois de webhooks dus (premier essai et reprises). */
async function safeHooks() {
  try { await webhooks.processDue(); } catch (e) { console.error('[JOB] Webhooks impossibles :', e.message); }
}

/** 0.7.0, étape 12 : relève des boîtes partagées et du dossier des copieurs, rangement, purge quotidienne de la file. */
async function safeIntake() {
  try { await intake.run(); } catch (e) { console.error('[JOB] Relève impossible :', e.message); }
}

async function safeMail() {
  try {
    await notifyMail.runImmediate();
    await notifyMail.runDigestOncePerDay();
  } catch (e) { console.error('[JOB] Notifications par courriel impossibles :', e.message); }
}

function start() {
  if (process.env.APP_TEST_MODE === '1') return;
  setTimeout(safeRun, 20 * 1000).unref();
  setInterval(safeRun, 60 * 60 * 1000).unref();
  setTimeout(safeMail, 40 * 1000).unref();
  setInterval(safeMail, 2 * 60 * 1000).unref();
  setTimeout(safeIntake, 60 * 1000).unref();
  setInterval(safeIntake, 5 * 60 * 1000).unref();
  setInterval(safeHooks, 60 * 1000).unref();
}

module.exports = { start, safeRun, safeMail, safeIntake, safeHooks };
