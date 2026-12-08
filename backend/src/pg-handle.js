/**
 * Pont PostgreSQL 16 (version 0.6.0, CDC CR-040 à CR-045, standard 5 et 7.1) : la même interface que la couche de la maquette (sql.js) :
 * prepare().run/get/all, exec, transaction. Le code de l'application, écrit pour un accès synchrone, n'en change pas : les requêtes passent
 * par le fil d'exécution `pg-worker.js` et le fil principal attend la réponse (Atomics.wait), exactement comme il attendait sql.js.
 * Chaque requête est traduite (pg-translate.js) puis exécutée avec ses paramètres numérotés : aucune valeur n'entre jamais dans le texte SQL.
 * Les erreurs de contrainte gardent les messages que le code attend (« UNIQUE constraint failed », « FOREIGN KEY constraint failed »…).
 */
const path = require('path');
const { Worker, MessageChannel, receiveMessageOnPort } = require('worker_threads');
const { translate } = require('./pg-translate');

const WAIT_MS = 70000;

/** Messages d'erreur de contrainte, au format de la maquette : le code applicatif les reconnaît (app.js). */
function shape(e) {
  let message = e.message;
  if (e.code === '23505') message = `UNIQUE constraint failed: ${e.table || ''}${e.detail ? `.${(/Key \(([^)]*)\)/.exec(e.detail) || [])[1] || ''}` : ''}`;
  else if (e.code === '23503') message = `FOREIGN KEY constraint failed${e.constraint ? ` (${e.constraint})` : ''}`;
  else if (e.code === '23514') message = `CHECK constraint failed: ${e.constraint || ''}`;
  else if (e.code === '23502') message = `NOT NULL constraint failed: ${e.table || ''}.${e.column || ''}`;
  const err = new Error(message);
  err.pgCode = e.code;
  err.pgMessage = e.message;
  return err;
}

function createPgWrapper({ connectionString, schema, dropSchemaOnClose = false }) {
  if (!connectionString) throw new Error('DATABASE_URL manquant pour le moteur PostgreSQL');
  const sab = new SharedArrayBuffer(4);
  const flag = new Int32Array(sab);
  const { port1, port2 } = new MessageChannel();
  const worker = new Worker(path.join(__dirname, 'pg-worker.js'), { workerData: { sab, port: port2, config: { connectionString, schema, dropSchema: dropSchemaOnClose } }, transferList: [port2] });
  worker.on('error', (e) => { console.error('[PG] Fil d’exécution arrêté :', e.message); });
  let closed = false;
  let depth = 0;
  let idTables = new Set();

  /**
   * Appel synchrone : envoie la requête numérotée, attend le signal du fil d'exécution, puis relit le port jusqu'à trouver SA réponse.
   * Le signal peut précéder de quelques microsecondes la livraison du message (course constatée sur la suite complète, 25/11/2026) :
   * on relit donc en boucle, par attentes courtes, jusqu'à l'échéance. Une réponse d'un appel plus ancien (abandonné à l'échéance) est ignorée.
   */
  let seq = 0;
  const call = (msg) => {
    if (closed) throw new Error('Base fermée');
    const id = ++seq;
    Atomics.store(flag, 0, 0);
    port1.postMessage({ ...msg, id });
    const deadline = Date.now() + WAIT_MS;
    for (;;) {
      const left = deadline - Date.now();
      if (left <= 0) throw new Error('Délai dépassé en attendant PostgreSQL');
      Atomics.wait(flag, 0, 0, Math.min(left, 50));
      let r;
      while ((r = receiveMessageOnPort(port1))) {
        if (r.message.id !== id) continue;
        if (!r.message.ok) throw shape(r.message.error);
        return r.message;
      }
    }
  };
  const norm = (params) => params.map((p) => (p === undefined ? null : (typeof p === 'boolean' ? (p ? 1 : 0) : p)));
  const refreshIds = () => {
    idTables = new Set(call({ op: 'query', text: "SELECT table_name FROM information_schema.columns WHERE table_schema = current_schema() AND column_name = 'id'" }).rows.map((r) => r.table_name));
  };
  // Connexion initiale : en cas d'échec (base injoignable, schéma refusé), le fil d'exécution s'arrête et l'erreur remonte.
  try { call({ op: 'ping' }); } catch (e) { closed = true; worker.terminate(); throw e; }

  const run = (sql, params) => {
    let text = translate(sql);
    const m = /^\s*INSERT\s+INTO\s+"?([A-Za-z_0-9]+)"?/i.exec(text);
    const wantsId = !!m && idTables.has(m[1]) && !/\bRETURNING\b/i.test(text);
    if (wantsId) text += ' RETURNING id';
    const r = call({ op: 'query', text, values: norm(params) });
    return { lastInsertRowid: wantsId && r.rows.length ? Number(r.rows[0].id) : 0, changes: r.rowCount };
  };

  const wrapper = {
    prepare(sql) {
      const text = translate(sql);
      return {
        run: (...params) => run(sql, params),
        get: (...params) => call({ op: 'query', text, values: norm(params) }).rows[0],
        all: (...params) => call({ op: 'query', text, values: norm(params) }).rows,
      };
    },
    exec(sql) {
      const text = translate(sql);
      if (text) call({ op: 'query', text });
      if (/\b(CREATE|ALTER|DROP)\s+TABLE\b/i.test(text)) refreshIds();
    },
    transaction(fn) {
      return (...args) => {
        // Une transaction imbriquée rejoint la transaction en cours (la maquette l'interdisait ; PostgreSQL la validerait trop tôt).
        if (depth > 0) return fn(...args);
        call({ op: 'query', text: 'BEGIN' });
        depth++;
        try {
          const r = fn(...args);
          depth--;
          call({ op: 'query', text: 'COMMIT' });
          return r;
        } catch (e) {
          depth--;
          try { call({ op: 'query', text: 'ROLLBACK' }); } catch (_) { /* la connexion a pu tomber : l'erreur d'origine prime */ }
          throw e;
        }
      };
    },
    refreshIds,
    close() {
      if (closed) return;
      try { call({ op: 'close' }); } catch (_) { /* déjà fermée */ }
      closed = true;
      worker.terminate();
    },
  };
  return wrapper;
}

module.exports = { createPgWrapper };
