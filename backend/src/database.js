/**
 * Couche d'accès aux données : sql.js derrière l'interface prepare().get/all/run de SAGA.
 * sql.js est admis pour le maquettage ; la production passe sur PostgreSQL 16 par le pont de PILOT
 * (pg-handle.js), avec la même interface (standard v3.2, sections 5 et 7.1).
 * Aucun ORM. Toute valeur passe par un paramètre ?.
 */
const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');
const { DB_PATH } = require('./config');

let rawDb = null;
let saveTimer = null;
let wrapped = null;

/** Écriture atomique : fichier temporaire puis renommage ; PRAGMA reposé après export() (piège SAGA 72-73). */
function saveNow() {
  if (!rawDb) return;
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, Buffer.from(rawDb.export()));
  fs.renameSync(tmp, DB_PATH);
  rawDb.run('PRAGMA foreign_keys = ON');
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 1000);
}

function createWrapper(raw) {
  const norm = (params) => params.map((p) => (p === undefined ? null : p));
  const rows = (sql, params, first) => {
    let stmt;
    try {
      stmt = raw.prepare(sql);
      if (params.length) stmt.bind(norm(params));
      const out = [];
      while (stmt.step()) {
        const cols = stmt.getColumnNames();
        const vals = stmt.get();
        const row = {};
        cols.forEach((c, i) => { row[c] = vals[i]; });
        if (first) return row;
        out.push(row);
      }
      return first ? undefined : out;
    } finally {
      if (stmt) stmt.free();
    }
  };
  return {
    prepare(sql) {
      return {
        run(...params) {
          raw.run(sql, norm(params));
          scheduleSave();
          const r = raw.exec('SELECT last_insert_rowid() AS id, changes() AS c');
          return { lastInsertRowid: r.length ? r[0].values[0][0] : 0, changes: r.length ? r[0].values[0][1] : 0 };
        },
        get(...params) { return rows(sql, params, true); },
        all(...params) { return rows(sql, params, false); },
      };
    },
    exec(sql) { raw.run(sql); scheduleSave(); },
    transaction(fn) {
      return (...args) => {
        raw.run('BEGIN TRANSACTION');
        try {
          const r = fn(...args);
          raw.run('COMMIT');
          scheduleSave();
          return r;
        } catch (e) {
          raw.run('ROLLBACK');
          throw e;
        }
      };
    },
  };
}

/** Moteur PostgreSQL 16 (production, standard 5) quand DB_ENGINE=postgres ; sinon sql.js (maquette et essais). */
const USE_PG = () => process.env.DB_ENGINE === 'postgres';

async function initDb() {
  if (USE_PG()) {
    const { createPgWrapper } = require('./pg-handle');
    wrapped = createPgWrapper({ connectionString: process.env.DATABASE_URL, schema: process.env.PG_SCHEMA || null, dropSchemaOnClose: process.env.PG_DROP_SCHEMA_ON_CLOSE === '1' });
    if (process.env.NODE_ENV !== 'test') console.log('[DB] Moteur : PostgreSQL');
    migrate();
    return wrapped;
  }
  const SQL = await initSqlJs();
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  rawDb = fs.existsSync(DB_PATH) ? new SQL.Database(fs.readFileSync(DB_PATH)) : new SQL.Database();
  rawDb.run('PRAGMA foreign_keys = ON');
  wrapped = createWrapper(rawDb);
  migrate();
  return wrapped;
}

/** Ferme la base (moteur PostgreSQL : ferme la connexion ; maquette : enregistre le fichier). */
function closeDb() {
  if (wrapped && wrapped.close) wrapped.close();
  else saveNow();
  wrapped = null;
}

function getDb() {
  if (!wrapped) throw new Error('Base non initialisée');
  return wrapped;
}

/**
 * Migrations numérotées, rejouables, jamais destructrices (standard v3.2, section 7.2).
 * Une évolution du schéma = une entrée ajoutée en fin de liste. Aucun CREATE TABLE ailleurs.
 */
const MIGRATIONS = [
  ['001_noyau', `
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      password_hash TEXT,
      user_role TEXT NOT NULL DEFAULT 'agent' CHECK (user_role IN ('agent', 'admin')),
      preferred_lang TEXT NOT NULL DEFAULT 'fr' CHECK (preferred_lang IN ('fr', 'nl')),
      ui_mode TEXT NOT NULL DEFAULT 'simple' CHECK (ui_mode IN ('simple', 'complet')),
      theme TEXT NOT NULL DEFAULT 'clair' CHECK (theme IN ('clair', 'sombre')),
      must_change_password INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      csrf_token TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL
    );
    CREATE INDEX idx_sessions_user ON sessions(user_id);
    CREATE TABLE audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      entity_type TEXT,
      entity_id INTEGER,
      channel TEXT NOT NULL DEFAULT 'api',
      details_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);
    CREATE TABLE app_settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `],
  // Entités (AC, CPAS...), registres et compteurs annuels, rôles par entité (CDC CE-001, CR-020, CR-021).
  ['002_entites_registres', `
    CREATE TABLE entities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE CHECK (length(code) BETWEEN 1 AND 20),
      name_fr TEXT NOT NULL CHECK (length(name_fr) BETWEEN 1 AND 200),
      name_nl TEXT NOT NULL CHECK (length(name_nl) BETWEEN 1 AND 200),
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE registers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      direction TEXT NOT NULL CHECK (direction IN ('entree', 'depart')),
      prefix TEXT NOT NULL UNIQUE CHECK (length(prefix) BETWEEN 1 AND 20),
      digits INTEGER NOT NULL DEFAULT 6 CHECK (digits BETWEEN 3 AND 9),
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (entity_id, direction)
    );
    CREATE INDEX idx_registers_entity ON registers(entity_id);
    CREATE TABLE register_counters (
      register_id INTEGER NOT NULL REFERENCES registers(id) ON DELETE RESTRICT,
      year INTEGER NOT NULL CHECK (year BETWEEN 2000 AND 2999),
      last_number INTEGER NOT NULL DEFAULT 0 CHECK (last_number >= 0),
      PRIMARY KEY (register_id, year)
    );
    CREATE TABLE user_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      role TEXT NOT NULL CHECK (role IN ('agent', 'chef_service', 'secretariat', 'gestionnaire', 'auditeur')),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, entity_id)
    );
    CREATE INDEX idx_user_roles_user ON user_roles(user_id);
    CREATE INDEX idx_user_roles_entity ON user_roles(entity_id);
  `],
  // Services destinataires (communs possibles à plusieurs entités), types de courrier par entité, contacts.
  ['003_referentiels', `
    CREATE TABLE org_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name_fr TEXT NOT NULL CHECK (length(name_fr) BETWEEN 1 AND 200),
      name_nl TEXT CHECK (name_nl IS NULL OR length(name_nl) <= 200),
      nl_to_validate INTEGER NOT NULL DEFAULT 0 CHECK (nl_to_validate IN (0, 1)),
      parent_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      cancel_reason TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_org_services_parent ON org_services(parent_id);
    CREATE TABLE org_service_entities (
      service_id INTEGER NOT NULL REFERENCES org_services(id) ON DELETE CASCADE,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      PRIMARY KEY (service_id, entity_id)
    );
    CREATE INDEX idx_org_service_entities_entity ON org_service_entities(entity_id);
    CREATE TABLE mail_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      label_fr TEXT NOT NULL CHECK (length(label_fr) BETWEEN 1 AND 200),
      label_nl TEXT CHECK (label_nl IS NULL OR length(label_nl) <= 200),
      nl_to_validate INTEGER NOT NULL DEFAULT 0 CHECK (nl_to_validate IN (0, 1)),
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      cancel_reason TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_mail_types_entity ON mail_types(entity_id);
    CREATE TABLE contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL CHECK (kind IN ('personne', 'organisation')),
      name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 200),
      first_name TEXT,
      organisation TEXT,
      email TEXT,
      phone TEXT,
      street TEXT,
      postal_code TEXT,
      city TEXT,
      country TEXT,
      lang TEXT NOT NULL DEFAULT 'fr' CHECK (lang IN ('fr', 'nl', 'autre')),
      company_number TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      cancel_reason TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_contacts_name ON contacts(name);
  `],
  // Courrier entrant : numéro attribué par le serveur dans le registre de l'entité (CDC CE-040 à CE-044).
  ['004_courrier_entrant', `
    CREATE TABLE mails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      register_id INTEGER NOT NULL REFERENCES registers(id) ON DELETE RESTRICT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      year INTEGER NOT NULL,
      seq INTEGER NOT NULL CHECK (seq >= 1),
      number TEXT NOT NULL UNIQUE,
      received_date TEXT NOT NULL,
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      channel TEXT NOT NULL CHECK (channel IN ('courrier', 'recommande', 'colis', 'guichet')),
      tracking_number TEXT,
      sender_contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT,
      addressee_name TEXT,
      subject TEXT NOT NULL CHECK (length(subject) BETWEEN 1 AND 500),
      type_id INTEGER NOT NULL REFERENCES mail_types(id) ON DELETE RESTRICT,
      lang TEXT NOT NULL DEFAULT 'fr' CHECK (lang IN ('fr', 'nl', 'autre')),
      urgency TEXT NOT NULL DEFAULT 'normale' CHECK (urgency IN ('normale', 'urgente')),
      sender_reference TEXT,
      document_date TEXT,
      pieces_count INTEGER CHECK (pieces_count IS NULL OR pieces_count BETWEEN 0 AND 9999),
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'enregistre' CHECK (status IN ('enregistre', 'annule')),
      cancel_reason TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (register_id, year, seq)
    );
    CREATE INDEX idx_mails_entity ON mails(entity_id);
    CREATE INDEX idx_mails_register ON mails(register_id);
    CREATE INDEX idx_mails_sender ON mails(sender_contact_id);
    CREATE INDEX idx_mails_type ON mails(type_id);
    CREATE INDEX idx_mails_received ON mails(received_date);
  `],
  // Pièces (fichiers déposés) et journal des consultations, version 0.2.0 (CDC CE-020, CE-025, CE-124, CG-003, CG-005).
  // Une pièce est d'abord dans la file « À enregistrer » de son entité (statut a_enregistrer, sans courrier),
  // puis rattachée à un courrier (rattachee) ou rejetée avec motif (rejetee). Le fichier vit hors de la base,
  // sous un nom généré par le serveur ; la base garde le nom d'origine, le type vérifié, la taille et l'empreinte.
  ['005_pieces_consultations', `
    CREATE TABLE pieces (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      mail_id INTEGER REFERENCES mails(id) ON DELETE RESTRICT,
      status TEXT NOT NULL DEFAULT 'a_enregistrer' CHECK (status IN ('a_enregistrer', 'rattachee', 'rejetee')),
      storage_name TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL CHECK (length(original_name) BETWEEN 1 AND 200),
      mime TEXT NOT NULL CHECK (mime IN ('application/pdf', 'image/jpeg', 'image/png')),
      size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
      sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
      position INTEGER NOT NULL DEFAULT 1 CHECK (position >= 1),
      origin TEXT NOT NULL DEFAULT 'depot' CHECK (origin IN ('depot')),
      reject_reason TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      CHECK ((status = 'rattachee') = (mail_id IS NOT NULL)),
      CHECK ((status = 'rejetee') = (reject_reason IS NOT NULL))
    );
    CREATE INDEX idx_pieces_entity_status ON pieces(entity_id, status);
    CREATE INDEX idx_pieces_mail ON pieces(mail_id);
    CREATE INDEX idx_pieces_sha ON pieces(sha256);
    CREATE TABLE consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      mail_id INTEGER REFERENCES mails(id) ON DELETE RESTRICT,
      piece_id INTEGER REFERENCES pieces(id) ON DELETE RESTRICT,
      action TEXT NOT NULL CHECK (action IN ('fiche', 'piece')),
      channel TEXT NOT NULL DEFAULT 'api' CHECK (channel IN ('api', 'mcp')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      CHECK (mail_id IS NOT NULL OR piece_id IS NOT NULL)
    );
    CREATE INDEX idx_consult_entity_date ON consultations(entity_id, created_at);
    CREATE INDEX idx_consult_mail ON consultations(mail_id);
    CREATE INDEX idx_consult_piece ON consultations(piece_id);
    CREATE INDEX idx_consult_user ON consultations(user_id);
  `],
  // Connexion Microsoft compatible avec Portal (standard v3.3, section 8.6) : identifiant Entra du compte, accès de secours,
  // état des connexions en cours. Les administrateurs existants gardent l'accès par mot de passe (secours).
  ['006_connexion_microsoft', `
    ALTER TABLE users ADD COLUMN oid TEXT;
    ALTER TABLE users ADD COLUMN is_admin_local INTEGER NOT NULL DEFAULT 0;
    UPDATE users SET is_admin_local = 1 WHERE user_role = 'admin' AND password_hash IS NOT NULL;
    CREATE UNIQUE INDEX idx_users_oid ON users(oid);
    CREATE TABLE auth_pending (
      state TEXT PRIMARY KEY,
      nonce TEXT NOT NULL,
      verifier TEXT NOT NULL,
      next_path TEXT NOT NULL DEFAULT '/',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `],
  // Tickets de l'application (standard v3.3, section 13.5) : le ticket porte l'entité du demandeur ; la file métier se règle par entité.
  ['007_tickets', `
    CREATE TABLE tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK (type IN ('incident', 'bug', 'question', 'wish')),
      title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
      description TEXT,
      expected TEXT,
      actual TEXT,
      queue TEXT NOT NULL CHECK (queue IN ('business', 'it')),
      entity_id INTEGER REFERENCES entities(id) ON DELETE RESTRICT,
      impact INTEGER NOT NULL CHECK (impact IN (1, 2, 3)),
      urgency INTEGER NOT NULL CHECK (urgency IN (1, 2, 3)),
      priority TEXT NOT NULL CHECK (priority IN ('P1', 'P2', 'P3', 'P4')),
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'waiting_requester', 'resolved', 'rejected', 'cancelled', 'closed')),
      status_reason TEXT,
      resolution TEXT,
      wish_status TEXT CHECK (wish_status IS NULL OR wish_status IN ('study', 'planned', 'delivered', 'refused')),
      fixed_version TEXT,
      requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      screen TEXT,
      context_json TEXT,
      screenshot TEXT,
      due_response_at TEXT,
      due_resolution_at TEXT,
      first_response_at TEXT,
      resolved_at TEXT,
      closed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_tickets_status ON tickets(status);
    CREATE INDEX idx_tickets_requester ON tickets(requester_id);
    CREATE INDEX idx_tickets_queue_entity ON tickets(queue, entity_id);
    CREATE TABLE ticket_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON DELETE RESTRICT,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      kind TEXT NOT NULL DEFAULT 'message' CHECK (kind IN ('message', 'event')),
      body TEXT NOT NULL,
      is_internal INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_ticket_messages_ticket ON ticket_messages(ticket_id)
  `],
  // FAQ locale (standard v3.3, section 13.1) : questions ajoutées par l'administrateur et les gestionnaires du registre, sans livraison.
  ['008_faq_locale', `
    CREATE TABLE help_faq (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      topic_id TEXT,
      question_fr TEXT NOT NULL,
      question_nl TEXT NOT NULL,
      answer_fr TEXT NOT NULL,
      answer_nl TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_help_faq_topic ON help_faq(topic_id)
  `],
  // Attribution (CDC CE-060 à CE-062, CE-120, CE-140) : service traitant, agent nommé, services en copie, historique,
  // rattachement des personnes aux services par entité, notifications. Un courrier renvoyé au secrétariat n'a plus de
  // service traitant et garde le motif du renvoi jusqu'à sa nouvelle attribution.
  ['009_attribution', `
    ALTER TABLE mails ADD COLUMN service_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT;
    ALTER TABLE mails ADD COLUMN agent_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE mails ADD COLUMN attributed_at TEXT;
    ALTER TABLE mails ADD COLUMN return_reason TEXT;
    ALTER TABLE mails ADD COLUMN returned_at TEXT;
    CREATE INDEX idx_mails_service ON mails(service_id);
    CREATE INDEX idx_mails_agent ON mails(agent_id);
    CREATE TABLE mail_copies (
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      service_id INTEGER NOT NULL REFERENCES org_services(id) ON DELETE RESTRICT,
      added_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      added_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (mail_id, service_id)
    );
    CREATE INDEX idx_mail_copies_service ON mail_copies(service_id);
    CREATE TABLE mail_attributions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('attribution', 'reattribution', 'agent', 'copies', 'renvoi')),
      service_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT,
      from_service_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT,
      agent_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      from_agent_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      copies TEXT,
      reason TEXT,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_mail_attributions_mail ON mail_attributions(mail_id);
    CREATE TABLE user_services (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      service_id INTEGER NOT NULL REFERENCES org_services(id) ON DELETE RESTRICT,
      PRIMARY KEY (user_id, entity_id, service_id)
    );
    CREATE INDEX idx_user_services_service ON user_services(service_id);
    CREATE TABLE notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('attribue', 'service', 'copie', 'renvoye')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      read_at TEXT
    );
    CREATE INDEX idx_notifications_user ON notifications(user_id, read_at)
  `],
  // Version 0.4.0 : traitement (CDC CE-070, CE-071, CE-073, CE-079). Le statut stocké reste « enregistre » ou « annule » :
  // l'avancement du traitement est dans `processing` et l'API rend le statut effectif (enregistre, en_traitement, clos, annule),
  // ce qui évite de reconstruire la table des courriers (clés étrangères RESTRICT). `notifications` n'est référencée par personne : reconstruite.
  ['010_traitement', `
    CREATE TABLE close_reasons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      label_fr TEXT NOT NULL,
      label_nl TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      cancel_reason TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_close_reasons_entity ON close_reasons(entity_id, is_active);
    INSERT INTO close_reasons (entity_id, label_fr, label_nl, sort_order) SELECT id, 'Répondu', 'Beantwoord', 1 FROM entities;
    INSERT INTO close_reasons (entity_id, label_fr, label_nl, sort_order) SELECT id, 'Traité sans réponse', 'Behandeld zonder antwoord', 2 FROM entities;
    INSERT INTO close_reasons (entity_id, label_fr, label_nl, sort_order) SELECT id, 'Transmis à l''extérieur', 'Doorgestuurd naar buiten', 3 FROM entities;
    INSERT INTO close_reasons (entity_id, label_fr, label_nl, sort_order) SELECT id, 'Classé sans suite', 'Zonder gevolg geklasseerd', 4 FROM entities;
    ALTER TABLE mails ADD COLUMN processing TEXT NOT NULL DEFAULT 'none' CHECK (processing IN ('none', 'en_traitement', 'clos'));
    ALTER TABLE mails ADD COLUMN taken_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE mails ADD COLUMN taken_at TEXT;
    ALTER TABLE mails ADD COLUMN closed_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE mails ADD COLUMN closed_at TEXT;
    ALTER TABLE mails ADD COLUMN close_reason_id INTEGER REFERENCES close_reasons(id) ON DELETE RESTRICT;
    ALTER TABLE mails ADD COLUMN close_note TEXT;
    CREATE TABLE mail_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('prise_en_charge', 'cloture', 'reouverture')),
      close_reason_id INTEGER REFERENCES close_reasons(id) ON DELETE RESTRICT,
      note TEXT,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_mail_events_mail ON mail_events(mail_id);
    CREATE TABLE mail_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      scope TEXT NOT NULL CHECK (scope IN ('service', 'entity')),
      service_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT,
      body TEXT NOT NULL,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      CHECK ((scope = 'service') = (service_id IS NOT NULL))
    );
    CREATE INDEX idx_mail_comments_mail ON mail_comments(mail_id);
    CREATE TABLE notifications_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('attribue', 'service', 'copie', 'renvoye', 'commente', 'clos', 'rouvert')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      read_at TEXT
    );
    INSERT INTO notifications_new (id, user_id, mail_id, kind, author_id, created_at, read_at) SELECT id, user_id, mail_id, kind, author_id, created_at, read_at FROM notifications;
    DROP TABLE notifications;
    ALTER TABLE notifications_new RENAME TO notifications;
    CREATE INDEX idx_notifications_user ON notifications(user_id, read_at)
  `],
  // Version 0.5.0 : confidentialité à trois niveaux (CDC CR-001 à CR-005). `confidentiality` : normal, restreint ou confidentiel ;
  // `mail_designees` : personnes nommément désignées (restreint) ou destinataire nommé du pli (confidentiel) ; remise du pli fermé :
  // qui remet (handed_by), qui reçoit (handed_to), quand (handed_at) ; `mail_confidentiality_changes` : historique des changements de niveau.
  ['011_confidentialite', `
    ALTER TABLE mails ADD COLUMN confidentiality TEXT NOT NULL DEFAULT 'normal' CHECK (confidentiality IN ('normal', 'restreint', 'confidentiel'));
    ALTER TABLE mails ADD COLUMN handed_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE mails ADD COLUMN handed_to INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE mails ADD COLUMN handed_at TEXT;
    CREATE TABLE mail_designees (
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      added_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (mail_id, user_id)
    );
    CREATE INDEX idx_mail_designees_user ON mail_designees(user_id);
    CREATE TABLE mail_confidentiality_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      from_level TEXT NOT NULL,
      to_level TEXT NOT NULL,
      reason TEXT,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_confidentiality_changes_mail ON mail_confidentiality_changes(mail_id)
  `],
  // Version 0.6.0, partie délais (CDC CE-072 à CE-078, CE-090 à CE-095, CE-140, CP-004). Types : délai de réponse en jours calendrier ou
  // ouvrables avec sa référence légale, accusé de réception oui ou non. Courrier : échéance calculée à l'enregistrement (`due_date`, valeur de
  // l'époque : un changement ultérieur du délai du type ne touche pas les courriers déjà enregistrés) et sa valeur d'origine (`due_original`).
  // `holidays` : jours fériés et de fermeture par entité (calendrier légal belge proposé, modifiable) ; `holiday_years` : années déjà proposées.
  // `entity_deadline_settings` : rappel, escalades et report des échéances tombant un jour non ouvrable, par entité. `reminder_log` : un
  // rappel ou une escalade ne part qu'une fois par courrier et par nature. `mail_tasks` : tâches liées à un courrier. `message_templates` :
  // modèles de message par entité et par langue. Les natures de notification s'allongent : la table est reconstruite (aucune clé étrangère
  // ne la référence).
  ['012_delais', `
    ALTER TABLE mail_types ADD COLUMN deadline_days INTEGER CHECK (deadline_days IS NULL OR deadline_days BETWEEN 1 AND 3650);
    ALTER TABLE mail_types ADD COLUMN deadline_kind TEXT NOT NULL DEFAULT 'calendrier' CHECK (deadline_kind IN ('calendrier', 'ouvrable'));
    ALTER TABLE mail_types ADD COLUMN legal_ref TEXT CHECK (legal_ref IS NULL OR length(legal_ref) <= 300);
    ALTER TABLE mail_types ADD COLUMN ack_required INTEGER NOT NULL DEFAULT 0 CHECK (ack_required IN (0, 1));
    ALTER TABLE mails ADD COLUMN due_date TEXT;
    ALTER TABLE mails ADD COLUMN due_original TEXT;
    ALTER TABLE mails ADD COLUMN ack_status TEXT CHECK (ack_status IS NULL OR ack_status IN ('a_envoyer', 'envoye', 'pdf', 'sans_adresse'));
    ALTER TABLE mails ADD COLUMN ack_at TEXT;
    CREATE INDEX idx_mails_due ON mails(due_date);
    CREATE TABLE holidays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      day TEXT NOT NULL CHECK (day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
      label_fr TEXT NOT NULL CHECK (length(label_fr) BETWEEN 1 AND 200),
      label_nl TEXT CHECK (label_nl IS NULL OR length(label_nl) <= 200),
      kind TEXT NOT NULL DEFAULT 'ferie' CHECK (kind IN ('ferie', 'fermeture')),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (entity_id, day)
    );
    CREATE TABLE holiday_years (
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      year INTEGER NOT NULL,
      PRIMARY KEY (entity_id, year)
    );
    CREATE TABLE entity_deadline_settings (
      entity_id INTEGER PRIMARY KEY REFERENCES entities(id) ON DELETE RESTRICT,
      reminder_days INTEGER NOT NULL DEFAULT 3 CHECK (reminder_days BETWEEN 0 AND 60),
      escalation_days INTEGER NOT NULL DEFAULT 2 CHECK (escalation_days BETWEEN 0 AND 60),
      escalation2_days INTEGER NOT NULL DEFAULT 0 CHECK (escalation2_days BETWEEN 0 AND 120),
      rollover INTEGER NOT NULL DEFAULT 1 CHECK (rollover IN (0, 1)),
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE mail_due_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      from_date TEXT NOT NULL,
      to_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_due_changes_mail ON mail_due_changes(mail_id);
    CREATE TABLE reminder_log (
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE CASCADE,
      kind TEXT NOT NULL CHECK (kind IN ('rappel', 'echeance', 'escalade', 'escalade_secretariat')),
      day TEXT NOT NULL,
      PRIMARY KEY (mail_id, kind)
    );
    CREATE TABLE mail_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      assignee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      instruction TEXT NOT NULL CHECK (length(instruction) BETWEEN 1 AND 1000),
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'ouverte' CHECK (status IN ('ouverte', 'faite', 'annulee')),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      done_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      done_at TEXT
    );
    CREATE INDEX idx_mail_tasks_assignee ON mail_tasks(assignee_id, status);
    CREATE INDEX idx_mail_tasks_mail ON mail_tasks(mail_id);
    CREATE TABLE message_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      code TEXT NOT NULL CHECK (code IN ('accuse', 'transfert', 'transmission', 'pieces')),
      lang TEXT NOT NULL CHECK (lang IN ('fr', 'nl')),
      subject TEXT NOT NULL CHECK (length(subject) BETWEEN 1 AND 300),
      body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 5000),
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (entity_id, code, lang)
    );
    CREATE TABLE notifications_v12 (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('attribue', 'service', 'copie', 'renvoye', 'commente', 'clos', 'rouvert', 'rappel', 'echeance', 'escalade', 'escalade_secretariat', 'tache', 'tache_faite', 'mention')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      read_at TEXT
    );
    INSERT INTO notifications_v12 (id, user_id, mail_id, kind, author_id, created_at, read_at) SELECT id, user_id, mail_id, kind, author_id, created_at, read_at FROM notifications;
    DROP TABLE notifications;
    ALTER TABLE notifications_v12 RENAME TO notifications;
    CREATE INDEX idx_notifications_user ON notifications(user_id, read_at)
  `],
  // Version 0.6.0, accusés de réception (CDC CE-090, CE-091) : le contact d'un service ou d'une entité (téléphone, adresse de messagerie,
  // horaires) que l'accusé de réception donne à l'expéditeur. Les modèles de message existent déjà (migration 012).
  ['013_contact_accuse', `
    ALTER TABLE org_services ADD COLUMN contact TEXT CHECK (contact IS NULL OR length(contact) <= 300);
    ALTER TABLE entities ADD COLUMN contact TEXT CHECK (contact IS NULL OR length(contact) <= 300)
  `],
  // Version 0.6.0, correction de la date de réception (CDC CE-044) et suppléances (CE-003). `mail_date_changes` : chaque correction de
  // la date de réception, avec son motif (la date d'enregistrement posée par le serveur ne se modifie jamais). `substitutions` : une
  // personne absente, son suppléant, la période ; annulée plutôt qu'effacée. `mail_acting` : chaque action faite en suppléance, pour que
  // l'historique du courrier le dise.
  ['014_dates_suppleances', `
    CREATE TABLE mail_date_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      from_date TEXT NOT NULL,
      to_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_date_changes_mail ON mail_date_changes(mail_id);
    CREATE TABLE substitutions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      absent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      substitute_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      starts_on TEXT NOT NULL CHECK (starts_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
      ends_on TEXT NOT NULL CHECK (ends_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      cancelled_at TEXT,
      cancelled_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      CHECK (starts_on <= ends_on),
      CHECK (absent_id <> substitute_id)
    );
    CREATE INDEX idx_substitutions_substitute ON substitutions(substitute_id, starts_on, ends_on);
    CREATE INDEX idx_substitutions_absent ON substitutions(absent_id);
    CREATE TABLE mail_acting (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      absent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      action TEXT NOT NULL CHECK (action IN ('prise_en_charge', 'commentaire', 'cloture', 'tache', 'prolongation')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_mail_acting_mail ON mail_acting(mail_id)
  `],
  // Version 0.6.0, courrier sortant (CDC CE-013, CE-014, CE-100 à CE-106). `outgoing_mails` : brouillon sans numéro, circuit simple de
  // validation par le responsable du service (réglable par entité, vide par défaut), numéro de départ attribué à la validation seulement
  // (registre sans trou), envoi daté avec son mode. `outgoing_events` : historique. `letter_templates` : en-tête, pied, formule finale et
  // signature de la lettre par entité et par langue. `outgoing_settings` : la validation est-elle exigée ? `mails.answered_*` : le courrier
  // d'entrée est « répondu » quand une réponse liée part.
  ['015_sortant', `
    CREATE TABLE outgoing_mails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      service_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT,
      register_id INTEGER REFERENCES registers(id) ON DELETE RESTRICT,
      year INTEGER,
      seq INTEGER,
      number TEXT UNIQUE,
      status TEXT NOT NULL DEFAULT 'brouillon' CHECK (status IN ('brouillon', 'en_validation', 'valide', 'envoye', 'abandonne')),
      in_reply_to INTEGER REFERENCES mails(id) ON DELETE RESTRICT,
      recipient_contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE RESTRICT,
      lang TEXT NOT NULL DEFAULT 'fr' CHECK (lang IN ('fr', 'nl')),
      subject TEXT NOT NULL CHECK (length(subject) BETWEEN 1 AND 500),
      your_reference TEXT CHECK (your_reference IS NULL OR length(your_reference) <= 200),
      body TEXT NOT NULL DEFAULT '' CHECK (length(body) <= 20000),
      signer TEXT CHECK (signer IS NULL OR length(signer) <= 200),
      author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      submitted_at TEXT,
      validated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      validated_at TEXT,
      sent_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      sent_at TEXT,
      send_mode TEXT CHECK (send_mode IS NULL OR send_mode IN ('courriel', 'poste', 'recommande', 'main', 'ebox')),
      tracking_number TEXT CHECK (tracking_number IS NULL OR length(tracking_number) <= 100),
      return_reason TEXT,
      abandon_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (register_id, year, seq)
    );
    CREATE INDEX idx_outgoing_entity ON outgoing_mails(entity_id, status);
    CREATE INDEX idx_outgoing_author ON outgoing_mails(author_id);
    CREATE INDEX idx_outgoing_reply ON outgoing_mails(in_reply_to);
    CREATE TABLE outgoing_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outgoing_id INTEGER NOT NULL REFERENCES outgoing_mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('creation', 'soumission', 'renvoi', 'validation', 'envoi', 'abandon')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_outgoing_events ON outgoing_events(outgoing_id);
    CREATE TABLE letter_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      lang TEXT NOT NULL CHECK (lang IN ('fr', 'nl')),
      header TEXT NOT NULL DEFAULT '' CHECK (length(header) <= 500),
      footer TEXT NOT NULL DEFAULT '' CHECK (length(footer) <= 500),
      closing TEXT NOT NULL DEFAULT '' CHECK (length(closing) <= 300),
      signature TEXT NOT NULL DEFAULT '' CHECK (length(signature) <= 500),
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (entity_id, lang)
    );
    CREATE TABLE outgoing_settings (
      entity_id INTEGER PRIMARY KEY REFERENCES entities(id) ON DELETE RESTRICT,
      validation_required INTEGER NOT NULL DEFAULT 0 CHECK (validation_required IN (0, 1)),
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    ALTER TABLE mails ADD COLUMN answered_at TEXT;
    ALTER TABLE mails ADD COLUMN answered_by INTEGER REFERENCES outgoing_mails(id) ON DELETE SET NULL
  `],
  // Version 0.6.2, demande d'enregistrement complet d'un pli (CDC CR-006, E60) : le destinataire d'un pli confidentiel remis
  // demande, après ouverture, que le registre l'enregistre complètement (objet, scan, niveau). La demande garde sa date, son auteur et
  // une note facultative ; la cloche connaît une nature de plus, « demande_enregistrement », pour le registre de l'entité.
  ['016_demande_enregistrement', `
    ALTER TABLE mails ADD COLUMN full_request_at TEXT;
    ALTER TABLE mails ADD COLUMN full_request_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE mails ADD COLUMN full_request_note TEXT;
    CREATE TABLE notifications_v16 (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('attribue', 'service', 'copie', 'renvoye', 'commente', 'clos', 'rouvert', 'rappel', 'echeance', 'escalade', 'escalade_secretariat', 'tache', 'tache_faite', 'mention', 'demande_enregistrement')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      read_at TEXT
    );
    INSERT INTO notifications_v16 (id, user_id, mail_id, kind, author_id, created_at, read_at) SELECT id, user_id, mail_id, kind, author_id, created_at, read_at FROM notifications;
    DROP TABLE notifications;
    ALTER TABLE notifications_v16 RENAME TO notifications;
    CREATE INDEX idx_notifications_user ON notifications(user_id, read_at)
  `],
  // Version 0.6.3, document final d'un courrier sortant (CDC CE-103, E66) et envoi en série (CE-107). `outgoing_documents` : PDF produit
  // hors de l'application (signé, par exemple), déposé sur le courrier sortant ; un nouveau dépôt remplace le précédent sans l'effacer
  // (is_current). L'historique du courrier sortant connaît une nature de plus, « document ».
  ['017_sortant_document', `
    CREATE TABLE outgoing_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outgoing_id INTEGER NOT NULL REFERENCES outgoing_mails(id) ON DELETE RESTRICT,
      storage_name TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL CHECK (length(original_name) BETWEEN 1 AND 200),
      mime TEXT NOT NULL CHECK (mime = 'application/pdf'),
      size_bytes INTEGER NOT NULL,
      sha256 TEXT NOT NULL,
      is_current INTEGER NOT NULL DEFAULT 1 CHECK (is_current IN (0, 1)),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_outgoing_documents ON outgoing_documents(outgoing_id, is_current);
    CREATE TABLE outgoing_events_v17 (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      outgoing_id INTEGER NOT NULL REFERENCES outgoing_mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('creation', 'soumission', 'renvoi', 'validation', 'envoi', 'abandon', 'document')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO outgoing_events_v17 (id, outgoing_id, kind, author_id, note, created_at) SELECT id, outgoing_id, kind, author_id, note, created_at FROM outgoing_events;
    DROP TABLE outgoing_events;
    ALTER TABLE outgoing_events_v17 RENAME TO outgoing_events;
    CREATE INDEX idx_outgoing_events ON outgoing_events(outgoing_id)
  `],
  // Version 0.6.5, notifications par courriel (CDC CE-141, E92) : choix de chaque personne (aucune, immédiate, résumé quotidien) et date
  // du choix (seules les notifications créées après partent) ; sur chaque notification, l'heure et l'issue du traitement par courriel
  // (envoyé, ou ignoré : déjà lue, courrier devenu invisible, trop ancienne). Aucun texte du courrier n'est gardé.
  ['018_notif_courriel', `
    ALTER TABLE users ADD COLUMN notify_email TEXT NOT NULL DEFAULT 'aucune' CHECK (notify_email IN ('aucune', 'immediate', 'quotidien'));
    ALTER TABLE users ADD COLUMN notify_email_since TEXT;
    ALTER TABLE notifications ADD COLUMN emailed_at TEXT;
    ALTER TABLE notifications ADD COLUMN email_state TEXT CHECK (email_state IS NULL OR email_state IN ('envoye', 'ignore'));
    CREATE INDEX idx_notifications_email ON notifications(emailed_at, user_id)
  `],
  // Version 0.6.6, contacts (CDC CE-130 à CE-133, E57 à E59) : une personne se relie à une organisation de la liste des contacts ; un
  // doublon fusionné garde la trace du contact qui le remplace. Le champ texte « organisation » reste pour les fiches anciennes.
  ['019_contacts_liens', `
    ALTER TABLE contacts ADD COLUMN organisation_id INTEGER REFERENCES contacts(id) ON DELETE SET NULL;
    ALTER TABLE contacts ADD COLUMN merged_into INTEGER REFERENCES contacts(id) ON DELETE SET NULL;
    CREATE INDEX idx_contacts_organisation ON contacts(organisation_id)
  `],
  // Version 0.6.7, fin de l'étape 15 : favoris et filtres enregistrés de chaque personne (CE-155) ; durée de conservation et sa référence par
  // type de courrier, saisies dans l'écran RGPD (CG-014) et appliquées à l'étape 20 (CG-010).
  ['020_favoris_rgpd', `
    CREATE TABLE mail_favorites (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, mail_id)
    );
    CREATE TABLE saved_filters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      screen TEXT NOT NULL CHECK (screen IN ('registre', 'bannettes', 'sortant')),
      name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
      query TEXT NOT NULL CHECK (length(query) <= 1000),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_saved_filters_user ON saved_filters(user_id, screen);
    ALTER TABLE mail_types ADD COLUMN retention_years INTEGER CHECK (retention_years IS NULL OR retention_years BETWEEN 0 AND 100);
    ALTER TABLE mail_types ADD COLUMN retention_ref TEXT
  `],
  // Version 0.7.0, étapes 12, 14 et 20 réunies.
  // Étape 12 : courriels relevés dans les boîtes partagées (Graph) et scans des copieurs (dossier de dépôt), avec leur trace ; source,
  // doublon probable et purge sur les pièces ; origine du courrier enregistré (le canal garde sa liste, E104).
  // Étape 14 : circuits de visa paramétrables et règles de proposition du type et du service (aucune IA).
  // Étape 20 : anonymisation à l'échéance (mails, contacts) et historique des passages de la tâche de conservation.
  ['021_releve_circuits_conservation', `
    CREATE TABLE inbound_emails (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      source TEXT NOT NULL CHECK (source IN ('graph', 'copieur')),
      mailbox TEXT,
      external_id TEXT,
      from_address TEXT,
      from_name TEXT,
      forwarded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      subject TEXT,
      received_at TEXT,
      body_text TEXT,
      refused_json TEXT,
      duplicate_hint TEXT,
      status TEXT NOT NULL DEFAULT 'a_enregistrer' CHECK (status IN ('a_enregistrer', 'enregistre', 'rejete', 'purge')),
      mail_id INTEGER REFERENCES mails(id) ON DELETE SET NULL,
      filed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (mailbox, external_id)
    );
    CREATE INDEX idx_inbound_status ON inbound_emails(entity_id, status);
    ALTER TABLE pieces ADD COLUMN inbound_email_id INTEGER REFERENCES inbound_emails(id) ON DELETE SET NULL;
    ALTER TABLE pieces ADD COLUMN source TEXT CHECK (source IS NULL OR source IN ('courriel', 'copieur'));
    ALTER TABLE pieces ADD COLUMN duplicate_hint TEXT;
    ALTER TABLE pieces ADD COLUMN purged_at TEXT;
    ALTER TABLE mails ADD COLUMN origin TEXT CHECK (origin IS NULL OR origin IN ('courriel', 'copieur'));
    ALTER TABLE mails ADD COLUMN anonymised_at TEXT;
    ALTER TABLE contacts ADD COLUMN anonymised_at TEXT;
    CREATE TABLE circuits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      name_fr TEXT NOT NULL CHECK (length(name_fr) BETWEEN 1 AND 120),
      name_nl TEXT,
      type_id INTEGER REFERENCES mail_types(id) ON DELETE RESTRICT,
      service_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      cancel_reason TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE circuit_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      circuit_id INTEGER NOT NULL REFERENCES circuits(id) ON DELETE CASCADE,
      position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 20),
      kind TEXT NOT NULL CHECK (kind IN ('visa', 'connaissance', 'validation')),
      actor TEXT NOT NULL CHECK (actor IN ('user', 'secretariat', 'chef_service')),
      actor_user_id INTEGER REFERENCES users(id) ON DELETE RESTRICT,
      label_fr TEXT NOT NULL CHECK (length(label_fr) BETWEEN 1 AND 120),
      label_nl TEXT,
      UNIQUE (circuit_id, position)
    );
    CREATE TABLE mail_circuits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL UNIQUE REFERENCES mails(id) ON DELETE CASCADE,
      circuit_id INTEGER NOT NULL REFERENCES circuits(id) ON DELETE RESTRICT,
      status TEXT NOT NULL DEFAULT 'en_cours' CHECK (status IN ('en_cours', 'termine', 'interrompu')),
      position INTEGER NOT NULL DEFAULT 1,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      ended_at TEXT
    );
    CREATE TABLE mail_circuit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_circuit_id INTEGER NOT NULL REFERENCES mail_circuits(id) ON DELETE CASCADE,
      step_id INTEGER REFERENCES circuit_steps(id) ON DELETE SET NULL,
      position INTEGER NOT NULL,
      action TEXT NOT NULL CHECK (action IN ('vise', 'vise_remarque', 'reoriente')),
      remark TEXT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE proposal_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      position INTEGER NOT NULL DEFAULT 100,
      match_kind TEXT NOT NULL CHECK (match_kind IN ('sender', 'subject', 'mailbox')),
      match_value TEXT,
      sender_contact_id INTEGER REFERENCES contacts(id) ON DELETE RESTRICT,
      type_id INTEGER REFERENCES mail_types(id) ON DELETE RESTRICT,
      service_id INTEGER REFERENCES org_services(id) ON DELETE RESTRICT,
      is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE anonymisation_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_at TEXT NOT NULL DEFAULT (datetime('now')),
      mode TEXT NOT NULL CHECK (mode IN ('auto', 'manuel')),
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      mails INTEGER NOT NULL DEFAULT 0,
      pieces INTEGER NOT NULL DEFAULT 0,
      contacts INTEGER NOT NULL DEFAULT 0,
      details_json TEXT
    );
    CREATE TABLE notifications_v21 (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('attribue', 'service', 'copie', 'renvoye', 'commente', 'clos', 'rouvert', 'rappel', 'echeance', 'escalade', 'escalade_secretariat', 'tache', 'tache_faite', 'mention', 'demande_enregistrement', 'visa', 'visa_reoriente')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      read_at TEXT,
      emailed_at TEXT,
      email_state TEXT CHECK (email_state IS NULL OR email_state IN ('envoye', 'ignore'))
    );
    INSERT INTO notifications_v21 (id, user_id, mail_id, kind, author_id, created_at, read_at, emailed_at, email_state) SELECT id, user_id, mail_id, kind, author_id, created_at, read_at, emailed_at, email_state FROM notifications;
    DROP TABLE notifications;
    ALTER TABLE notifications_v21 RENAME TO notifications;
    CREATE INDEX idx_notifications_user ON notifications(user_id, read_at)
  `],
  ['022_import_webhooks_oauth', `
    CREATE TABLE import_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      resource TEXT NOT NULL CHECK (resource IN ('services', 'agents')),
      entity_id INTEGER REFERENCES entities(id) ON DELETE SET NULL,
      file_name TEXT,
      total INTEGER NOT NULL DEFAULT 0,
      created INTEGER NOT NULL DEFAULT 0,
      updated INTEGER NOT NULL DEFAULT 0,
      unchanged INTEGER NOT NULL DEFAULT 0,
      skipped INTEGER NOT NULL DEFAULT 0,
      details_json TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE webhooks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      secret TEXT NOT NULL,
      events_json TEXT NOT NULL,
      entity_id INTEGER REFERENCES entities(id) ON DELETE RESTRICT,
      is_active INTEGER NOT NULL DEFAULT 1,
      cancelled_at TEXT,
      last_status TEXT,
      last_at TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE webhook_deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      webhook_id INTEGER NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
      event TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'ok', 'failed')),
      attempts INTEGER NOT NULL DEFAULT 0,
      http_status INTEGER,
      error TEXT,
      next_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      done_at TEXT
    );
    CREATE INDEX idx_webhook_deliveries_due ON webhook_deliveries(status, next_at);
    CREATE TABLE api_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      prefix TEXT NOT NULL,
      entity_id INTEGER NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
      scopes_json TEXT NOT NULL,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_used_at TEXT,
      revoked_at TEXT,
      revoked_by INTEGER REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE TABLE api_token_calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_id INTEGER NOT NULL REFERENCES api_tokens(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      mail_id INTEGER REFERENCES mails(id) ON DELETE SET NULL,
      status INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_api_token_calls_token ON api_token_calls(token_id);
    CREATE TABLE mail_links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('courrier', 'bos', 'stega', 'saga', 'population', 'finances', 'autre')),
      reference TEXT NOT NULL,
      label TEXT,
      url TEXT,
      linked_mail_id INTEGER REFERENCES mails(id) ON DELETE RESTRICT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      api_token_id INTEGER REFERENCES api_tokens(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      cancelled_at TEXT,
      cancelled_by INTEGER REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX idx_mail_links_mail ON mail_links(mail_id);
    CREATE INDEX idx_mail_links_linked ON mail_links(linked_mail_id);
    CREATE TABLE mail_app_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      api_token_id INTEGER NOT NULL REFERENCES api_tokens(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('commentaire', 'traite')),
      body TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_mail_app_notes_mail ON mail_app_notes(mail_id);
    CREATE TABLE mail_college (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      mail_id INTEGER NOT NULL UNIQUE REFERENCES mails(id) ON DELETE RESTRICT,
      status TEXT NOT NULL DEFAULT 'a_soumettre' CHECK (status IN ('a_soumettre', 'soumis', 'retire')),
      session_date TEXT,
      note TEXT,
      bos_ref TEXT,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE oauth_clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id TEXT NOT NULL UNIQUE,
      client_name TEXT NOT NULL,
      redirect_uris_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_used_at TEXT
    );
    CREATE TABLE oauth_codes (
      code_hash TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      redirect_uri TEXT NOT NULL,
      code_challenge TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT
    );
    CREATE TABLE oauth_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id TEXT NOT NULL,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      access_hash TEXT NOT NULL UNIQUE,
      refresh_hash TEXT NOT NULL UNIQUE,
      access_expires_at TEXT NOT NULL,
      refresh_expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_used_at TEXT,
      rotated_at TEXT,
      revoked_at TEXT
    );
    CREATE INDEX idx_oauth_tokens_user ON oauth_tokens(user_id);
   `],
  // Version 0.9.0, préparation de la mise en production (étape 23, côté code).
  // - Note de version (E18, standard 13.1 et 17.8) : dernière version dont la personne a lu la note.
  // - Conservation étendue (E37, E103, CG-010) : date d'anonymisation d'un courrier sortant et d'un ticket, effacement des documents
  //   finals déposés ; le passage compte aussi les courriers sortants, les lignes de journal effacées et les tickets.
  // - Export et import de la configuration (CP-005, E62) : historique des transferts, avec l'empreinte du fichier et des nombres seulement.
  ['023_note_conservation_configuration', `
    ALTER TABLE users ADD COLUMN last_seen_version TEXT;
    ALTER TABLE outgoing_mails ADD COLUMN anonymised_at TEXT;
    ALTER TABLE outgoing_documents ADD COLUMN purged_at TEXT;
    ALTER TABLE tickets ADD COLUMN anonymised_at TEXT;
    ALTER TABLE anonymisation_runs ADD COLUMN outgoing INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE anonymisation_runs ADD COLUMN journal INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE anonymisation_runs ADD COLUMN tickets INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE config_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      direction TEXT NOT NULL CHECK (direction IN ('export', 'import')),
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      channel TEXT NOT NULL DEFAULT 'api',
      file_sha256 TEXT NOT NULL,
      app_version TEXT,
      summary_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
   `],
  // Version 0.10.0 : transfert d'un courrier vers le registre d'une autre entité (étape 13, CE-063) : lien dans les deux sens, date, auteur et
  // note du transfert ; nature de notification « transfere » (table `notifications` reconstruite, elle n'est référencée par personne) ;
  // historique des alertes de sécurité (E115).
  ['024_transfert_alertes', `
    ALTER TABLE mails ADD COLUMN transferred_to INTEGER REFERENCES mails(id) ON DELETE RESTRICT;
    ALTER TABLE mails ADD COLUMN transferred_from INTEGER REFERENCES mails(id) ON DELETE RESTRICT;
    ALTER TABLE mails ADD COLUMN transferred_at TEXT;
    ALTER TABLE mails ADD COLUMN transferred_by INTEGER REFERENCES users(id) ON DELETE SET NULL;
    ALTER TABLE mails ADD COLUMN transfer_note TEXT;
    CREATE TABLE notifications_v24 (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mail_id INTEGER NOT NULL REFERENCES mails(id) ON DELETE RESTRICT,
      kind TEXT NOT NULL CHECK (kind IN ('attribue', 'service', 'copie', 'renvoye', 'commente', 'clos', 'rouvert', 'rappel', 'echeance', 'escalade', 'escalade_secretariat', 'tache', 'tache_faite', 'mention', 'demande_enregistrement', 'visa', 'visa_reoriente', 'transfere')),
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      read_at TEXT,
      emailed_at TEXT,
      email_state TEXT CHECK (email_state IS NULL OR email_state IN ('envoye', 'ignore'))
    );
    INSERT INTO notifications_v24 (id, user_id, mail_id, kind, author_id, created_at, read_at, emailed_at, email_state) SELECT id, user_id, mail_id, kind, author_id, created_at, read_at, emailed_at, email_state FROM notifications;
    DROP TABLE notifications;
    ALTER TABLE notifications_v24 RENAME TO notifications;
    CREATE INDEX idx_notifications_user ON notifications(user_id, read_at);
    CREATE TABLE security_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL CHECK (kind IN ('connexions_refusees', 'administrateur', 'reglage_securite', 'jeton', 'webhook', 'essai')),
      summary TEXT,
      sent_count INTEGER NOT NULL DEFAULT 0,
      error TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_security_alerts_kind ON security_alerts(kind, created_at)
   `],
  // Version 0.11.0 : organisation du menu choisie par la personne (« Par thèmes » ou « Par parcours », kit de Renaud), gardée sur son compte
  // pour la retrouver sur un autre poste. Vide : « Par thèmes ».
  ['025_menu_parcours', `
    ALTER TABLE users ADD COLUMN ui_menu_view TEXT CHECK (ui_menu_view IS NULL OR ui_menu_view IN ('themes', 'journey'))
   `],
  // Version 0.11.5 (action 91) : index dans l'ordre du tri par défaut du registre et des bannettes (année, numéro, clé), lu dans les deux sens.
  // Sans lui, chaque liste triait toutes les lignes retenues avant d'en garder 50 (atelier, 51 520 courriers fictifs : 125 ms → 1 ms).
  ['026_ordre_registre', `
    CREATE INDEX idx_mails_number_order ON mails(year, seq, id)
   `],
];

/**
 * PostgreSQL : remet le compteur de chaque clé « id » après la plus grande clé présente. Une migration qui reconstruit une table
 * (016, 017) recopie les lignes avec leur clé : sans cette remise, la ligne suivante reprendrait une clé déjà prise. Sans effet sur sql.js,
 * dont AUTOINCREMENT suit la plus grande clé. Appelée à chaque démarrage, après les migrations.
 */
function resetIdentities(db) {
  const tables = db.prepare("SELECT table_name FROM information_schema.columns WHERE table_schema = current_schema() AND column_name = 'id'").all().map((r) => r.table_name);
  for (const table of tables) {
    // Le nom vient du catalogue de PostgreSQL, jamais d'une requête ; il est tout de même contrôlé avant de s'insérer dans le SQL.
    if (!/^[a-z_][a-z0-9_]*$/.test(table)) throw new Error(`Nom de table inattendu : ${table}`);
    const seq = db.prepare("SELECT pg_get_serial_sequence(?, 'id') AS s").get(table);
    if (seq && seq.s) db.prepare(`SELECT setval(?, COALESCE((SELECT MAX(id) FROM ${table}), 0) + 1, false)`).get(seq.s);
  }
}

function migrate() {
  const db = wrapped;
  db.exec("CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, applied_at TEXT DEFAULT (datetime('now')))");
  const isApplied = (name) => !!db.prepare('SELECT 1 FROM schema_migrations WHERE name = ?').get(name);
  for (const [name, sql] of MIGRATIONS) {
    if (isApplied(name)) continue;
    db.transaction(() => {
      for (const stmt of sql.split(';').map((s) => s.trim()).filter(Boolean)) db.exec(stmt);
      db.prepare('INSERT INTO schema_migrations (name) VALUES (?)').run(name);
    })();
    console.log(`[DB] Migration ${name} appliquée`);
  }
  seedReference(db);
  if (db.refreshIds) db.refreshIds();
  if (USE_PG()) resetIdentities(db);
  saveNow();
}

/** Motifs de clôture par défaut d'une entité (CDC CE-073) ; modifiables ensuite par le gestionnaire du registre. */
const DEFAULT_CLOSE_REASONS = [
  ['Répondu', 'Beantwoord'], ['Traité sans réponse', 'Behandeld zonder antwoord'],
  ["Transmis à l'extérieur", 'Doorgestuurd naar buiten'], ['Classé sans suite', 'Zonder gevolg geklasseerd'],
];

function seedCloseReasons(db, entityId) {
  DEFAULT_CLOSE_REASONS.forEach(([fr, nl], i) => {
    db.prepare('INSERT INTO close_reasons (entity_id, label_fr, label_nl, sort_order) VALUES (?, ?, ?, ?)').run(entityId, fr, nl, i + 1);
  });
}

/**
 * Données de référence livrées dans config/registres.defaut.json : entités et registres, chargés une seule fois
 * dans une base vide. Ensuite, l'administration les modifie (standard v3.2, sections 7.2 et 11.4).
 */
function seedReference(db) {
  if (db.prepare('SELECT COUNT(*) AS n FROM entities').get().n > 0) return;
  const file = path.join(__dirname, '..', 'config', 'registres.defaut.json');
  const ref = JSON.parse(fs.readFileSync(file, 'utf8'));
  db.transaction(() => {
    for (const e of ref.entities) {
      const r = db.prepare('INSERT INTO entities (code, name_fr, name_nl) VALUES (?, ?, ?)').run(e.code, e.name_fr, e.name_nl);
      for (const g of e.registers) {
        db.prepare('INSERT INTO registers (entity_id, direction, prefix, digits) VALUES (?, ?, ?, ?)').run(r.lastInsertRowid, g.direction, g.prefix, g.digits);
      }
      seedCloseReasons(db, r.lastInsertRowid);
    }
  })();
  console.log('[DB] Entités et registres de référence chargés');
}

/**
 * Clause SET à partir d'un corps déjà validé par un schéma ajv à additionalProperties:false.
 * Le schéma est la liste blanche des colonnes ; cette fonction ne contrôle que la forme du nom.
 */
function safeBuildUpdate(body, excludeKeys = ['id']) {
  const SAFE_COL = /^[a-z_][a-z0-9_]{0,63}$/i;
  const sets = [];
  const params = [];
  for (const [k, v] of Object.entries(body)) {
    if (excludeKeys.includes(k) || !SAFE_COL.test(k)) continue;
    sets.push(`${k} = ?`);
    params.push(v);
  }
  return { sets, params };
}

module.exports = { initDb, getDb, closeDb, saveNow, safeBuildUpdate, seedCloseReasons, resetIdentities, MIGRATIONS };
