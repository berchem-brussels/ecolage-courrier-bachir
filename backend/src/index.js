/** Point d'entrée : base, migrations, application, arrêt propre (la base est écrite avant la sortie). */
const { initDb, saveNow, closeDb } = require('./database');
const { PORT, VERSION } = require('./config');
const { buildApp } = require('./app');

async function start() {
  await initDb();
  const removed = require('./services/pieces').cleanTmp();
  if (removed) console.log(`[APP] ${removed} fichier(s) temporaire(s) d'envois interrompus effacé(s)`);
  const app = buildApp();
  const server = app.listen(PORT, '0.0.0.0', () => console.log(`[APP] API ${VERSION} sur le port ${PORT}`));
  require('./jobs').start();
  const stop = () => { closeDb(); server.close(() => process.exit(0)); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

start().catch((err) => { console.error('[APP] Démarrage impossible :', err); process.exit(1); });
