/**
 * Fil d'exécution du pont PostgreSQL (version 0.6.0). Il possède l'unique connexion `pg` de l'application et répond aux requêtes que le fil
 * principal lui envoie, une à la fois, dans l'ordre. Une seule connexion : les transactions BEGIN … COMMIT restent sur la même session, et
 * l'ordre d'exécution est celui de la maquette (un seul fil, une requête à la fois). Les entiers 64 bits et les numériques reviennent en
 * nombres JavaScript ; les dates restent du texte.
 */
const { workerData } = require('worker_threads');
const { Client, types } = require('pg');

types.setTypeParser(20, (v) => Number(v));
types.setTypeParser(1700, (v) => Number(v));

const { sab, port, config } = workerData;
const flag = new Int32Array(sab);
// Au démarrage, PostgreSQL peut ne pas être prêt (conteneur lancé en même temps) : on réessaie un temps borné, seulement pour ces cas-là.
const RETRY = new Set(['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', '57P03']);
let client = null;
async function connect() {
  const tries = config.retries ?? 20;
  for (let i = 1; ; i++) {
    const c = new Client({ connectionString: config.connectionString, application_name: 'courrier', query_timeout: config.timeoutMs || 60000 });
    try { await c.connect(); return c; } catch (e) {
      try { await c.end(); } catch (_) { /* rien à fermer */ }
      if (i >= tries || !RETRY.has(e.code)) throw e;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}
/**
 * Limite de regroupement des jointures (action 91, 0.11.5). La liste et la fiche du courrier joignent 13 tables : avec la limite par défaut
 * (8), PostgreSQL cherchait l'ordre des jointures parmi des milliers de possibilités à chaque requête, 28 ms de planification pour 1 ms
 * d'exécution (atelier, 17/12/2026), et 100 ms sur NIXUS pour une bannette vide. Avec 4, il réordonne encore les quatre premières tables
 * (courrier, entité, expéditeur, type) et garde l'ordre écrit des suivantes, des recherches de noms par clé : 2 ms, même plan d'exécution
 * sur 51 520 courriers fictifs. Avec 1, plus aucun réordonnancement : la recherche par texte s'exécutait plus lentement.
 */
const JOIN_COLLAPSE_LIMIT = 4;
const ready = (async () => {
  client = await connect();
  await client.query(`SET join_collapse_limit = ${JOIN_COLLAPSE_LIMIT}`);
  await client.query('CREATE EXTENSION IF NOT EXISTS citext');
  if (config.schema) {
    if (!/^[a-z_][a-z0-9_]*$/i.test(config.schema)) throw new Error('Nom de schéma invalide');
    await client.query(`CREATE SCHEMA IF NOT EXISTS "${config.schema}"`);
    await client.query(`SET search_path TO "${config.schema}", public`);
  }
})();

async function handle(msg) {
  await ready;
  if (msg.op === 'ping') return { rows: [], rowCount: 0 };
  if (msg.op === 'close') {
    if (config.dropSchema && config.schema) await client.query(`DROP SCHEMA IF EXISTS "${config.schema}" CASCADE`);
    await client.end();
    return { rows: [], rowCount: 0 };
  }
  // op « query » : avec valeurs, protocole étendu (un seul énoncé) ; sans valeur, protocole simple (script de plusieurs énoncés possible).
  const r = msg.values && msg.values.length ? await client.query({ text: msg.text, values: msg.values }) : await client.query(msg.text);
  const last = Array.isArray(r) ? r[r.length - 1] : r;
  return { rows: last && last.rows ? last.rows : [], rowCount: last && last.rowCount != null ? last.rowCount : 0 };
}

port.on('message', (msg) => {
  handle(msg)
    .then((res) => port.postMessage({ id: msg.id, ok: true, ...res }))
    .catch((e) => port.postMessage({ id: msg.id, ok: false, error: { message: e.message, code: e.code, table: e.table, column: e.column, constraint: e.constraint, detail: e.detail } }))
    .finally(() => { Atomics.store(flag, 0, 1); Atomics.notify(flag, 0); });
});
