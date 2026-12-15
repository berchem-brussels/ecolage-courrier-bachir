/**
 * Tâches planifiées du serveur : rappels et escalades des échéances, une fois par jour (services/reminders.js, version 0.6.0) ;
 * notifications par courriel (services/notify-mail.js, version 0.6.5) : passage « immédiat » toutes les deux minutes, résumé quotidien
 * au premier passage du matin. Premier passage peu après le démarrage (le NAS peut redémarrer la nuit). Jamais en test.
 */
const reminders = require('./services/reminders');
const notifyMail = require('./services/notify-mail');

function safeRun() {
  try { reminders.runOncePerDay(); } catch (e) { console.error('[JOB] Rappels impossibles :', e.message); }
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
}

module.exports = { start, safeRun, safeMail };
