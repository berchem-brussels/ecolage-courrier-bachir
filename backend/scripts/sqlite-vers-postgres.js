/**
 * Copie d'une base sql.js (fichier app.db de la maquette) vers PostgreSQL 16 (version 0.6.0, standard 7.2, écart E85).
 * Sert une seule fois, à la bascule d'une instance : tout est copié tel quel (comptes, rôles, courriers, numéros, historiques, journal).
 * Garde-fous :
 *  - la base PostgreSQL cible doit être vide de données métier (aucun courrier, aucun compte) : rien n'est jamais écrasé ;
 *  - la base source doit être au même niveau de migrations que l'application (sinon : démarrer d'abord la nouvelle version sur sql.js) ;
 *  - tout se fait dans une seule transaction : en cas d'erreur, la cible reste vide ;
 *  - à la fin, le nombre de lignes de chaque table est comparé, et les compteurs de clés sont recalés pour les insertions suivantes.
 * Les fichiers déposés (dossier pieces) ne bougent pas : ils restent dans le volume de données, à côté de l'ancien fichier.
 * Usage, API arrêtée, dans le conteneur de l'API avec DB_ENGINE=postgres et DATABASE_URL :
 *   node scripts/sqlite-vers-postgres.js /app/data/app.db
 */
const fs = require('fs');
const initSqlJs = require('sql.js');

async function main() {
  const file = process.argv[2];
  if (process.env.DB_ENGINE !== 'postgres') throw new Error('DB_ENGINE=postgres attendu : la cible est PostgreSQL');
  if (!file || !fs.existsSync(file)) throw new Error(`Fichier source introuvable : ${file || '(aucun)'}`);
  const SQL = await initSqlJs();
  const src = new SQL.Database(fs.readFileSync(file));
  const q = (sql, params = []) => {
    const st = src.prepare(sql); st.bind(params);
    const out = [];
    while (st.step()) out.push(st.getAsObject());
    st.free();
    return out;
  };
  const { initDb, getDb, closeDb, MIGRATIONS } = require('../src/database');
  await initDb();
  const db = getDb();
  try {
    const srcMig = new Set(q('SELECT name FROM schema_migrations').map((r) => r.name));
    const missing = MIGRATIONS.map(([n]) => n).filter((n) => !srcMig.has(n));
    if (missing.length) throw new Error(`La base source n'est pas à jour (migrations absentes : ${missing.join(', ')}). Démarrez d'abord cette version sur sql.js.`);
    for (const t of ['users', 'mails', 'outgoing_mails']) {
      if (db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n > 0) throw new Error(`La base PostgreSQL contient déjà des données (${t}) : rien n'est copié.`);
    }
    const tables = q("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name").map((r) => r.name);
    const counts = {};
    db.transaction(() => {
      // Contraintes de clés étrangères suspendues le temps de la copie (ordre des tables indifférent), rétablies à la fin de la transaction.
      db.exec('SET LOCAL session_replication_role = replica');
      db.exec(`TRUNCATE ${tables.join(', ')} RESTART IDENTITY CASCADE`);
      for (const t of tables) {
        const cols = q(`PRAGMA table_info(${t})`).map((c) => c.name);
        const rows = q(`SELECT * FROM ${t}`);
        counts[t] = rows.length;
        for (let i = 0; i < rows.length; i += 200) {
          const chunk = rows.slice(i, i + 200);
          const marks = chunk.map(() => `(${cols.map(() => '?').join(', ')})`).join(', ');
          const values = chunk.flatMap((r) => cols.map((c) => (r[c] instanceof Uint8Array ? Buffer.from(r[c]) : r[c])));
          db.prepare(`INSERT INTO ${t} (${cols.join(', ')}) VALUES ${marks}`).run(...values);
        }
      }
      // Les compteurs de clés repartent après la plus grande clé copiée.
      for (const t of tables) {
        // Seules les clés numériques auto-incrémentées ont une séquence (une colonne « id » textuelle, comme celle des sessions, n'en a pas).
        const seq = db.prepare("SELECT pg_get_serial_sequence(c.table_name, 'id') AS s FROM information_schema.columns c WHERE c.table_schema = current_schema() AND c.table_name = ? AND c.column_name = 'id'").get(t);
        if (seq && seq.s) db.prepare(`SELECT setval(?, COALESCE((SELECT MAX(id) FROM ${t}), 0) + 1, false)`).get(seq.s);
      }
    })();
    const diff = tables.filter((t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n !== counts[t]);
    if (diff.length) throw new Error(`Nombre de lignes différent après copie : ${diff.join(', ')}`);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    console.log(`[COPIE] ${tables.length} tables, ${total} lignes copiées et vérifiées (comptes : ${counts.users}, courriers : ${counts.mails}, contacts : ${counts.contacts}).`);
  } finally {
    closeDb();
    src.close();
  }
}

main().catch((e) => { console.error(`[COPIE] Échec : ${e.message}`); process.exit(1); });
