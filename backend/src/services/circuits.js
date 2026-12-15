/**
 * Circuits de visa (CDC CE-064, CE-065) et règles de proposition du type et du service (CE-047), version 0.7.0, étape 14.
 * - Un circuit est une donnée (standard 11.4) : par entité, pour un type de courrier, un service traitant, ou les deux ; une suite d'étapes
 *   (visa, prise de connaissance, validation) confiées à une personne nommée, au registre de l'entité ou au responsable du service traitant.
 *   Le circuit par défaut est vide (A6) : sans circuit qui correspond, rien ne change.
 * - Le circuit démarre à l'enregistrement (circuit du type sans service) ou à l'attribution (circuit du service, puis du type et du service).
 *   Un pli confidentiel n'entre jamais dans un circuit. L'acteur de l'étape en cours lit le courrier (access.isCircuitActor) et le trouve
 *   dans la bannette « À viser » ; il vise, vise avec remarque ou réoriente (remarque obligatoire, circuit interrompu, registre prévenu).
 * - Les règles de proposition ne sont que des correspondances écrites (expéditeur, mot de l'objet, boîte de réception) : aucune IA. La
 *   première règle active qui correspond, dans l'ordre, propose le type ; la première qui porte un service propose le service.
 * Chaque écriture s'inscrit au journal d'audit.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertTypeManager, assertRegister, hasEntityRole, REGISTER_ROLES } = require('../rights');
const access = require('./access');
const { notify } = require('./notifications');

const KINDS = ['visa', 'connaissance', 'validation'];
const ACTORS = ['user', 'secretariat', 'chef_service'];

// ---------------------------------------------------------------- circuits (paramétrage)

function stepsOf(circuitId) {
  return getDb().prepare(`SELECT s.id, s.position, s.kind, s.actor, s.actor_user_id, u.first_name AS actor_first_name, u.last_name AS actor_last_name,
    s.label_fr, s.label_nl FROM circuit_steps s LEFT JOIN users u ON u.id = s.actor_user_id WHERE s.circuit_id = ? ORDER BY s.position`).all(circuitId);
}

function load(id) {
  const c = getDb().prepare(`SELECT c.*, t.label_fr AS type_label_fr, t.label_nl AS type_label_nl, o.name_fr AS service_name_fr, o.name_nl AS service_name_nl
    FROM circuits c LEFT JOIN mail_types t ON t.id = c.type_id LEFT JOIN org_services o ON o.id = c.service_id WHERE c.id = ?`).get(id);
  if (!c) throw new AppError(404, 'NOT_FOUND');
  return { ...c, steps: stepsOf(id), running: getDb().prepare("SELECT COUNT(*) AS n FROM mail_circuits WHERE circuit_id = ? AND status = 'en_cours'").get(id).n };
}

function list(user, { entity_id, is_active } = {}) {
  const db = getDb();
  const rows = db.prepare('SELECT id, entity_id, is_active FROM circuits ORDER BY entity_id, name_fr').all()
    .filter((c) => (!entity_id || c.entity_id === Number(entity_id)) && (is_active === undefined || c.is_active === Number(is_active)));
  return rows.filter((c) => { try { assertTypeManager(user, c.entity_id); return true; } catch { return false; } }).map((c) => load(c.id));
}

function get(user, id) {
  const c = load(id);
  assertTypeManager(user, c.entity_id);
  return c;
}

function checkCircuit(db, data, entityId) {
  if (!data.type_id && !data.service_id) throw new AppError(400, 'CIRCUIT_TARGET');
  if (data.type_id && !db.prepare('SELECT 1 AS x FROM mail_types WHERE id = ? AND entity_id = ?').get(data.type_id, entityId)) throw new AppError(409, 'REFERENCE_INVALID', ['type_id']);
  if (data.service_id && !db.prepare('SELECT 1 AS x FROM org_service_entities WHERE service_id = ? AND entity_id = ?').get(data.service_id, entityId)) throw new AppError(409, 'REFERENCE_INVALID', ['service_id']);
  const steps = data.steps || [];
  if (steps.length < 1 || steps.length > 20) throw new AppError(400, 'CIRCUIT_STEPS');
  for (const s of steps) {
    if (!KINDS.includes(s.kind) || !ACTORS.includes(s.actor)) throw new AppError(400, 'CIRCUIT_STEPS');
    if (s.actor === 'user') {
      // La personne nommée doit tenir un rôle de registre ou d'agent dans l'entité : elle doit pouvoir trouver la bannette.
      const ok = s.actor_user_id && db.prepare("SELECT 1 AS x FROM user_roles r JOIN users u ON u.id = r.user_id WHERE r.user_id = ? AND r.entity_id = ? AND r.role IN ('secretariat', 'gestionnaire', 'agent', 'chef_service') AND u.is_active = 1").get(s.actor_user_id, entityId);
      if (!ok) throw new AppError(409, 'CIRCUIT_ACTOR');
    }
    if (s.actor === 'chef_service' && !data.service_id && !s.allow_any_service) { /* le responsable est celui du service traitant au moment du visa */ }
  }
  // Un seul circuit actif par cible (type, service) et par entité : pas d'ambiguïté au démarrage.
  return steps;
}

function writeSteps(db, circuitId, steps) {
  db.prepare('DELETE FROM circuit_steps WHERE circuit_id = ?').run(circuitId);
  steps.forEach((s, i) => db.prepare('INSERT INTO circuit_steps (circuit_id, position, kind, actor, actor_user_id, label_fr, label_nl) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(circuitId, i + 1, s.kind, s.actor, s.actor === 'user' ? s.actor_user_id : null, String(s.label_fr).trim(), s.label_nl ? String(s.label_nl).trim() : null));
}

function assertUniqueTarget(db, entityId, typeId, serviceId, exceptId) {
  const twin = db.prepare(`SELECT id FROM circuits WHERE entity_id = ? AND is_active = 1 AND COALESCE(type_id, 0) = ? AND COALESCE(service_id, 0) = ? AND id <> ?`)
    .get(entityId, typeId || 0, serviceId || 0, exceptId || 0);
  if (twin) throw new AppError(409, 'CIRCUIT_DUPLICATE');
}

function create(user, data, channel = 'api') {
  assertTypeManager(user, data.entity_id);
  const db = getDb();
  const steps = checkCircuit(db, data, data.entity_id);
  assertUniqueTarget(db, data.entity_id, data.type_id, data.service_id);
  const id = db.transaction(() => {
    const r = db.prepare('INSERT INTO circuits (entity_id, name_fr, name_nl, type_id, service_id, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(data.entity_id, data.name_fr.trim(), data.name_nl ? data.name_nl.trim() : null, data.type_id || null, data.service_id || null, user.id, user.id);
    writeSteps(db, r.lastInsertRowid, steps);
    return Number(r.lastInsertRowid);
  })();
  logAudit(user.id, 'circuit.create', 'circuit', id, { entity_id: data.entity_id, steps: steps.length }, channel);
  return load(id);
}

function update(user, id, data, channel = 'api') {
  const c = get(user, id);
  if (!c.is_active) throw new AppError(409, 'CANCELLED');
  const db = getDb();
  const merged = { type_id: data.type_id !== undefined ? data.type_id : c.type_id, service_id: data.service_id !== undefined ? data.service_id : c.service_id, steps: data.steps || c.steps };
  const steps = checkCircuit(db, merged, c.entity_id);
  // Les étapes d'un circuit en cours sur des courriers ne changent pas : la position courante doit garder son sens.
  if (data.steps && c.running > 0) throw new AppError(409, 'CIRCUIT_IN_USE');
  assertUniqueTarget(db, c.entity_id, merged.type_id, merged.service_id, id);
  db.transaction(() => {
    db.prepare("UPDATE circuits SET name_fr = ?, name_nl = ?, type_id = ?, service_id = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?")
      .run(data.name_fr !== undefined ? data.name_fr.trim() : c.name_fr, data.name_nl !== undefined ? (data.name_nl || null) : c.name_nl, merged.type_id || null, merged.service_id || null, user.id, id);
    if (data.steps) writeSteps(db, id, steps);
  })();
  logAudit(user.id, 'circuit.update', 'circuit', id, { fields: Object.keys(data) }, channel);
  return load(id);
}

function cancel(user, id, reason, channel = 'api') {
  const c = get(user, id);
  if (!c.is_active) throw new AppError(409, 'CANCELLED');
  // Désactiver un circuit n'interrompt pas ceux qui tournent : ils vont à leur terme.
  getDb().prepare("UPDATE circuits SET is_active = 0, cancel_reason = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(reason, user.id, id);
  logAudit(user.id, 'circuit.cancel', 'circuit', id, { reason }, channel);
  return load(id);
}

// ---------------------------------------------------------------- circuits (déroulement)

/** Circuit actif qui correspond : type et service, puis service seul, puis type seul (à l'enregistrement, service absent). */
function match(entityId, typeId, serviceId) {
  const db = getDb();
  const pick = (t, s) => db.prepare('SELECT id FROM circuits WHERE entity_id = ? AND is_active = 1 AND COALESCE(type_id, 0) = ? AND COALESCE(service_id, 0) = ?').get(entityId, t || 0, s || 0);
  if (serviceId) return pick(typeId, serviceId) || pick(null, serviceId) || pick(typeId, null) || null;
  return pick(typeId, null) || null;
}

/** Utilisateurs à prévenir pour une étape : personne nommée, registre de l'entité, ou responsables du service traitant. */
function actorUsers(step, m) {
  const db = getDb();
  if (step.actor === 'user') return [step.actor_user_id];
  if (step.actor === 'secretariat') return db.prepare(`SELECT DISTINCT r.user_id FROM user_roles r JOIN users u ON u.id = r.user_id WHERE r.entity_id = ? AND r.role IN ('secretariat', 'gestionnaire') AND u.is_active = 1`).all(m.entity_id).map((r) => r.user_id);
  if (!m.service_id) return [];
  return db.prepare(`SELECT DISTINCT r.user_id FROM user_roles r JOIN user_services us ON us.user_id = r.user_id AND us.entity_id = r.entity_id JOIN users u ON u.id = r.user_id
    WHERE r.entity_id = ? AND r.role = 'chef_service' AND us.service_id = ? AND u.is_active = 1`).all(m.entity_id, m.service_id).map((r) => r.user_id);
}

/** Démarre le circuit qui correspond au courrier, s'il n'en a pas déjà un ; appelé après l'enregistrement et après l'attribution. */
function startFor(mailId, authorId) {
  const db = getDb();
  const m = db.prepare('SELECT id, entity_id, type_id, service_id, confidentiality, status, processing FROM mails WHERE id = ?').get(mailId);
  if (!m || m.confidentiality === 'confidentiel' || m.status === 'annule' || m.processing === 'clos') return null;
  if (db.prepare('SELECT 1 AS x FROM mail_circuits WHERE mail_id = ?').get(mailId)) return null;
  const c = match(m.entity_id, m.type_id, m.service_id);
  if (!c) return null;
  const steps = stepsOf(c.id);
  if (steps.length === 0) return null;
  db.prepare('INSERT INTO mail_circuits (mail_id, circuit_id) VALUES (?, ?)').run(mailId, c.id);
  notify(actorUsers(steps[0], m), mailId, 'visa', authorId);
  logAudit(authorId, 'circuit.start', 'mail', mailId, { circuit_id: c.id }, 'api');
  return c.id;
}

function stateOf(mailId) {
  return getDb().prepare('SELECT * FROM mail_circuits WHERE mail_id = ?').get(mailId);
}

/** État du circuit d'un courrier pour sa fiche ; null s'il n'en a pas. Les droits de lecture du courrier sont vérifiés par l'appelant. */
function view(user, mailId) {
  const mc = stateOf(mailId);
  if (!mc) return null;
  const db = getDb();
  const c = db.prepare('SELECT id, name_fr, name_nl FROM circuits WHERE id = ?').get(mc.circuit_id);
  const events = db.prepare(`SELECT e.position, e.action, e.remark, e.created_at, u.first_name, u.last_name FROM mail_circuit_events e LEFT JOIN users u ON u.id = e.user_id
    WHERE e.mail_circuit_id = ? ORDER BY e.id`).all(mc.id);
  const m = access.mailForAccess(mailId);
  const steps = stepsOf(mc.circuit_id).map((s) => {
    const ev = events.filter((e) => e.position === s.position).pop() || null;
    return { position: s.position, kind: s.kind, actor: s.actor, actor_first_name: s.actor_first_name, actor_last_name: s.actor_last_name, label_fr: s.label_fr, label_nl: s.label_nl,
      state: ev ? ev.action : (mc.status === 'en_cours' && s.position === mc.position ? 'en_cours' : 'a_venir'),
      done_by: ev ? `${ev.first_name || ''} ${ev.last_name || ''}`.trim() : null, done_at: ev ? ev.created_at : null, remark: ev ? ev.remark : null };
  });
  return { id: mc.id, circuit_id: c.id, name_fr: c.name_fr, name_nl: c.name_nl, status: mc.status, position: mc.position, started_at: mc.started_at, ended_at: mc.ended_at,
    steps, can_act: mc.status === 'en_cours' && access.isCircuitActor(user, m) };
}

/** Viser, viser avec remarque ou réorienter l'étape en cours (CE-065). */
function act(user, mailId, data, channel = 'api') {
  const db = getDb();
  const m = access.mailForAccess(mailId);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
  const mc = stateOf(mailId);
  if (!mc || mc.status !== 'en_cours') throw new AppError(409, 'CIRCUIT_NONE');
  if (!access.isCircuitActor(user, m)) throw new AppError(403, 'FORBIDDEN');
  const remark = data.remark ? String(data.remark).trim() : '';
  if ((data.action === 'vise_remarque' || data.action === 'reoriente') && !remark) throw new AppError(400, 'REMARK_REQUIRED');
  const steps = stepsOf(mc.circuit_id);
  const step = steps.find((s) => s.position === mc.position);
  db.transaction(() => {
    db.prepare('INSERT INTO mail_circuit_events (mail_circuit_id, step_id, position, action, remark, user_id) VALUES (?, ?, ?, ?, ?, ?)')
      .run(mc.id, step ? step.id : null, mc.position, data.action, remark || null, user.id);
    if (data.action === 'reoriente') {
      db.prepare("UPDATE mail_circuits SET status = 'interrompu', ended_at = datetime('now') WHERE id = ?").run(mc.id);
      notify(actorUsers({ actor: 'secretariat' }, m), mailId, 'visa_reoriente', user.id);
    } else if (mc.position >= steps.length) {
      db.prepare("UPDATE mail_circuits SET status = 'termine', position = ?, ended_at = datetime('now') WHERE id = ?").run(mc.position, mc.id);
    } else {
      db.prepare('UPDATE mail_circuits SET position = ? WHERE id = ?').run(mc.position + 1, mc.id);
      notify(actorUsers(steps.find((s) => s.position === mc.position + 1), m), mailId, 'visa', user.id);
    }
  })();
  logAudit(user.id, `circuit.${data.action}`, 'mail', mailId, { position: mc.position }, channel);
  return view(user, mailId);
}

// ---------------------------------------------------------------- règles de proposition (CE-047)

const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function loadRule(id) {
  const r = getDb().prepare(`SELECT r.*, c.name AS sender_name, c.first_name AS sender_first_name, t.label_fr AS type_label_fr, t.label_nl AS type_label_nl,
    o.name_fr AS service_name_fr, o.name_nl AS service_name_nl FROM proposal_rules r LEFT JOIN contacts c ON c.id = r.sender_contact_id
    LEFT JOIN mail_types t ON t.id = r.type_id LEFT JOIN org_services o ON o.id = r.service_id WHERE r.id = ?`).get(id);
  if (!r) throw new AppError(404, 'NOT_FOUND');
  return r;
}

function listRules(user, { entity_id } = {}) {
  return getDb().prepare('SELECT id, entity_id FROM proposal_rules ORDER BY entity_id, position, id').all()
    .filter((r) => (!entity_id || r.entity_id === Number(entity_id)))
    .filter((r) => { try { assertTypeManager(user, r.entity_id); return true; } catch { return false; } }).map((r) => loadRule(r.id));
}

function checkRule(db, d) {
  if (!d.type_id && !d.service_id) throw new AppError(400, 'RULE_TARGET');
  if (d.match_kind === 'sender' && !d.sender_contact_id) throw new AppError(400, 'VALIDATION', ['sender_contact_id']);
  if (d.match_kind !== 'sender' && (!d.match_value || String(d.match_value).trim().length < 2)) throw new AppError(400, 'VALIDATION', ['match_value']);
  if (d.match_kind === 'mailbox' && !/^[^@\s]+@[^@\s]+$/.test(String(d.match_value).trim())) throw new AppError(400, 'VALIDATION', ['match_value']);
  if (d.sender_contact_id && !db.prepare('SELECT 1 AS x FROM contacts WHERE id = ? AND is_active = 1').get(d.sender_contact_id)) throw new AppError(409, 'REFERENCE_INVALID', ['sender_contact_id']);
  if (d.type_id && !db.prepare('SELECT 1 AS x FROM mail_types WHERE id = ? AND entity_id = ?').get(d.type_id, d.entity_id)) throw new AppError(409, 'REFERENCE_INVALID', ['type_id']);
  if (d.service_id && !db.prepare('SELECT 1 AS x FROM org_service_entities WHERE service_id = ? AND entity_id = ?').get(d.service_id, d.entity_id)) throw new AppError(409, 'REFERENCE_INVALID', ['service_id']);
}

function createRule(user, data, channel = 'api') {
  assertTypeManager(user, data.entity_id);
  const db = getDb();
  checkRule(db, data);
  const r = db.prepare(`INSERT INTO proposal_rules (entity_id, position, match_kind, match_value, sender_contact_id, type_id, service_id, created_by, updated_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(data.entity_id, data.position || 100, data.match_kind, data.match_kind === 'sender' ? null : String(data.match_value).trim(),
    data.match_kind === 'sender' ? data.sender_contact_id : null, data.type_id || null, data.service_id || null, user.id, user.id);
  const id = Number(r.lastInsertRowid);
  logAudit(user.id, 'rule.create', 'proposal_rule', id, { entity_id: data.entity_id, match_kind: data.match_kind }, channel);
  return loadRule(id);
}

function updateRule(user, id, data, channel = 'api') {
  const r = loadRule(id);
  assertTypeManager(user, r.entity_id);
  const merged = { ...r, ...data, entity_id: r.entity_id };
  checkRule(getDb(), merged);
  getDb().prepare(`UPDATE proposal_rules SET position = ?, match_kind = ?, match_value = ?, sender_contact_id = ?, type_id = ?, service_id = ?, is_active = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?`)
    .run(merged.position, merged.match_kind, merged.match_kind === 'sender' ? null : String(merged.match_value).trim(), merged.match_kind === 'sender' ? merged.sender_contact_id : null,
      merged.type_id || null, merged.service_id || null, merged.is_active === undefined ? 1 : merged.is_active, user.id, id);
  logAudit(user.id, 'rule.update', 'proposal_rule', id, { fields: Object.keys(data) }, channel);
  return loadRule(id);
}

function deleteRule(user, id, channel = 'api') {
  const r = loadRule(id);
  assertTypeManager(user, r.entity_id);
  // Une règle n'est qu'un paramètre sans trace dans les courriers : elle se supprime vraiment ; le journal garde sa suppression.
  getDb().prepare('DELETE FROM proposal_rules WHERE id = ?').run(id);
  logAudit(user.id, 'rule.delete', 'proposal_rule', id, { entity_id: r.entity_id, match_kind: r.match_kind }, channel);
  return { id, deleted: true };
}

/** Proposition pour le formulaire d'enregistrement : type et service, avec la règle qui les donne. */
function propose(user, { entity_id, sender_contact_id, subject, mailbox }) {
  assertRegister(user, entity_id);
  const rules = getDb().prepare('SELECT * FROM proposal_rules WHERE entity_id = ? AND is_active = 1 ORDER BY position, id').all(entity_id);
  const words = fold(subject);
  const hits = rules.filter((r) => (r.match_kind === 'sender' && sender_contact_id && r.sender_contact_id === Number(sender_contact_id))
    || (r.match_kind === 'subject' && words && words.includes(fold(r.match_value)))
    || (r.match_kind === 'mailbox' && mailbox && fold(mailbox) === fold(r.match_value)));
  const typeRule = hits.find((r) => r.type_id);
  const serviceRule = hits.find((r) => r.service_id);
  return { type_id: typeRule ? typeRule.type_id : null, type_rule_id: typeRule ? typeRule.id : null, service_id: serviceRule ? serviceRule.service_id : null, service_rule_id: serviceRule ? serviceRule.id : null };
}

module.exports = { list, get, create, update, cancel, match, startFor, view, act, listRules, createRule, updateRule, deleteRule, propose, KINDS, ACTORS, REGISTER_ROLES, hasEntityRole };
