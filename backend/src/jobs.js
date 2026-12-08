/**
 * Tâches planifiées du serveur (version 0.6.0) : rappels et escalades des échéances, une fois par jour (services/reminders.js).
 * Premier passage peu après le démarrage (le NAS peut redémarrer la nuit), puis une vérification par heure. Jamais en test.
 */
const reminders = require('./services/reminders');

function safeRun() {
  try { reminders.runOncePerDay(); } catch (e) { console.error('[JOB] Rappels impossibles :', e.message); }
}

function start() {
  if (process.env.APP_TEST_MODE === '1') return;
  setTimeout(safeRun, 20 * 1000).unref();
  setInterval(safeRun, 60 * 60 * 1000).unref();
}

module.exports = { start, safeRun };
