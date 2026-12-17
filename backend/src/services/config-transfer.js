/**
 * Export et import de la configuration en un fichier (CDC CP-005, écart E62), version 0.9.0. Réservé à l'administrateur.
 *
 * Le fichier (JSON) porte le paramétrage d'une instance pour le reporter sur une autre (de l'acceptance vers la production, par exemple) :
 * entités, registres, services, types de courrier (délais, accusé, conservation), motifs de clôture, jours fériés et fermetures, réglages
 * des rappels, modèles de message et de lettre, validation du courrier sortant, circuits de visa, règles de proposition, FAQ locale et
 * quelques paramètres généraux. Tout se désigne par un nom (code d'entité, nom français d'un service, libellé d'un type), jamais par un
 * identifiant de base : le fichier se lit et se relit d'une instance à l'autre.
 *
 * Ce qui n'y entre jamais : aucun secret (mot de passe de messagerie, secrets Entra ID, secrets de webhook, jetons), aucun réglage propre
 * à une instance (connexion, messagerie, relève, adresse publique), aucun compte, aucun contact, aucun courrier, aucune pièce, aucun
 * compteur de numérotation. Seule donnée de personne : l'adresse de travail de l'agent nommé à une étape d'un circuit.
 *
 * L'import ajoute et met à jour ; il ne supprime, ne désactive ni ne réactive jamais rien. Il se fait en une seule transaction : tout ou
 * rien. La simulation joue exactement le même code puis annule la transaction : son bilan est celui que l'import donnera sur la même base.
 * À l'écran, l'import exige le jeton rendu par la simulation du même fichier (15 minutes) ; un assistant passe par prepare_ puis confirm_.
 * Le journal ne garde que l'empreinte du fichier et des nombres.
 */
const crypto = require('crypto');
const { getDb, seedCloseReasons } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { VERSION } = require('../config');
const settingsStore = require('../settings');
const { DEFAULTS: INSTANCE_DEFAULTS, settingsWritten } = require('../instance');
const templates = require('./templates');

const FORMAT = 'courrier-configuration';
const FORMAT_VERSION = 1;
const SIMULATION_TTL_MS = 15 * 60 * 1000;
const simulations = new Map();

const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const nil = (v) => (v === undefined || v === null || v === '' ? null : v);
const txt = (v) => (v === undefined || v === null ? '' : String(v));
const bit = (v) => (v === true || v === 1 || v === '1' ? 1 : 0);
// Version 0.9.1 (E113) : un texte en place et un texte du fichier se comparent tous deux rognés, fins de ligne Windows ramenées à \n ;
// un texte qui ne diffère que par des espaces en début ou en fin n'est ni compté comme modifié ni réécrit.
const sameText = (a, b) => txt(a).replace(/\r\n/g, '\n').trim() === txt(b).replace(/\r\n/g, '\n').trim();
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// ---------------------------------------------------------------- paramètres généraux qui voyagent

const intIn = (min, max) => (v) => /^[0-9]{1,6}$/.test(v) && Number(v) >= min && Number(v) <= max;
const yearsOrEmpty = (v) => v === '' || intIn(1, 100)(v);
const ROLE_CODES = ['admin', 'agent', 'chef_service', 'secretariat', 'gestionnaire', 'auditeur'];
const roleList = (v) => { const l = v.split(','); return l.length >= 1 && l.length <= 6 && new Set(l).size === l.length && l.every((r) => ROLE_CODES.includes(r)); };
function slaOk(v) {
  let o;
  try { o = JSON.parse(v); } catch { return false; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || Object.keys(o).sort().join() !== 'P1,P2,P3,P4') return false;
  return ['P1', 'P2', 'P3', 'P4'].every((p) => Array.isArray(o[p]) && o[p].length === 2 && o[p].every((n) => Number.isInteger(n) && n >= 1 && n <= 8760) && o[p][0] <= o[p][1]);
}
const text = (max) => (v) => v.length <= max;

/**
 * Liste fermée : clé en base → contrôle de la valeur (texte). Une clé absente d'ici ne s'exporte ni ne s'importe ; un secret n'y figure pas
 * (le test compare cette liste à celle des secrets). Les paramètres de connexion, de messagerie et de relève restent propres à l'instance.
 */
const TRANSFERABLE = {
  'pieces.max_mb': intIn(1, 50),
  'pieces.mcp_read_max_mb': intIn(1, 50),
  'tickets.sla_json': slaOk,
  'tickets.reopen_days': intIn(1, 90),
  'tickets.business_roles': roleList,
  'tickets.it_roles': roleList,
  'gdpr.register_fr': text(20000),
  'gdpr.register_nl': text(20000),
  'gdpr.rights_fr': text(20000),
  'gdpr.rights_nl': text(20000),
  'gdpr.dpo_contact': text(500),
  'gdpr.aipd_status': (v) => ['a_faire', 'en_cours', 'validee'].includes(v),
  'gdpr.aipd_ref': text(500),
  'retention.outgoing_years': yearsOrEmpty,
  'retention.journal_years': yearsOrEmpty,
  'retention.tickets_years': yearsOrEmpty,
  'intake.dedup_days': intIn(1, 365),
  'intake.purge_days': intIn(7, 365),
  'stats.quarterly_report': (v) => v === '0' || v === '1',
};

function settingDefault(key) {
  if (key in settingsStore.DEFAULTS) return String(settingsStore.DEFAULTS[key]);
  const [group, name] = key.split('.');
  return INSTANCE_DEFAULTS[group] && name in INSTANCE_DEFAULTS[group] ? String(INSTANCE_DEFAULTS[group][name]) : '';
}
function settingValue(db, key) {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key);
  return row && row.value !== null && row.value !== undefined ? String(row.value) : settingDefault(key);
}

// ---------------------------------------------------------------- export

function build(db) {
  const entities = db.prepare('SELECT id, code, name_fr, name_nl, contact, is_active FROM entities ORDER BY id').all();
  const code = new Map(entities.map((e) => [e.id, e.code]));
  const services = db.prepare('SELECT id, name_fr, name_nl, nl_to_validate, parent_id, contact, is_active FROM org_services ORDER BY id').all();
  const serviceName = new Map(services.map((s) => [s.id, s.name_fr]));
  const types = db.prepare(`SELECT id, entity_id, label_fr, label_nl, nl_to_validate, is_demo, is_active, deadline_days, deadline_kind, legal_ref, ack_required, retention_years, retention_ref
    FROM mail_types ORDER BY id`).all();
  const typeLabel = new Map(types.map((t) => [t.id, t.label_fr]));
  const serviceEntities = db.prepare('SELECT entity_id FROM org_service_entities WHERE service_id = ? ORDER BY entity_id');
  const steps = db.prepare(`SELECT s.kind, s.actor, u.email AS actor_email, s.label_fr, s.label_nl FROM circuit_steps s LEFT JOIN users u ON u.id = s.actor_user_id
    WHERE s.circuit_id = ? ORDER BY s.position`);
  const settings = {};
  for (const key of Object.keys(TRANSFERABLE)) settings[key] = settingValue(db, key);
  return {
    format: FORMAT,
    format_version: FORMAT_VERSION,
    app_version: VERSION,
    exported_at: new Date().toISOString(),
    entities: entities.map((e) => ({ code: e.code, name_fr: e.name_fr, name_nl: e.name_nl, contact: nil(e.contact), is_active: !!e.is_active })),
    registers: db.prepare('SELECT entity_id, direction, prefix, digits, is_active FROM registers ORDER BY id').all()
      .map((r) => ({ entity: code.get(r.entity_id), direction: r.direction, prefix: r.prefix, digits: r.digits, is_active: !!r.is_active })),
    services: services.map((s) => ({ name_fr: s.name_fr, name_nl: nil(s.name_nl), nl_to_validate: !!s.nl_to_validate, parent: s.parent_id ? serviceName.get(s.parent_id) : null,
      contact: nil(s.contact), is_active: !!s.is_active, entities: serviceEntities.all(s.id).map((x) => code.get(x.entity_id)) })),
    mail_types: types.map((t) => ({ entity: code.get(t.entity_id), label_fr: t.label_fr, label_nl: nil(t.label_nl), nl_to_validate: !!t.nl_to_validate, is_demo: !!t.is_demo,
      is_active: !!t.is_active, deadline_days: nil(t.deadline_days), deadline_kind: t.deadline_kind, legal_ref: nil(t.legal_ref), ack_required: !!t.ack_required,
      retention_years: t.retention_years === null || t.retention_years === undefined ? null : Number(t.retention_years), retention_ref: nil(t.retention_ref) })),
    close_reasons: db.prepare('SELECT entity_id, label_fr, label_nl, sort_order, is_active FROM close_reasons ORDER BY entity_id, sort_order, id').all()
      .map((r) => ({ entity: code.get(r.entity_id), label_fr: r.label_fr, label_nl: nil(r.label_nl), sort_order: r.sort_order, is_active: !!r.is_active })),
    holidays: db.prepare('SELECT entity_id, day, label_fr, label_nl, kind FROM holidays ORDER BY entity_id, day').all()
      .map((h) => ({ entity: code.get(h.entity_id), day: h.day, label_fr: h.label_fr, label_nl: nil(h.label_nl), kind: h.kind })),
    holiday_years: db.prepare('SELECT entity_id, year FROM holiday_years ORDER BY entity_id, year').all().map((y) => ({ entity: code.get(y.entity_id), year: y.year })),
    deadline_settings: db.prepare('SELECT entity_id, reminder_days, escalation_days, escalation2_days, rollover FROM entity_deadline_settings ORDER BY entity_id').all()
      .map((d) => ({ entity: code.get(d.entity_id), reminder_days: d.reminder_days, escalation_days: d.escalation_days, escalation2_days: d.escalation2_days, rollover: !!d.rollover })),
    message_templates: db.prepare('SELECT entity_id, code, lang, subject, body FROM message_templates ORDER BY entity_id, code, lang').all()
      .map((m) => ({ entity: code.get(m.entity_id), code: m.code, lang: m.lang, subject: m.subject, body: m.body })),
    letter_templates: db.prepare('SELECT entity_id, lang, header, footer, closing, signature FROM letter_templates ORDER BY entity_id, lang').all()
      .map((l) => ({ entity: code.get(l.entity_id), lang: l.lang, header: l.header, footer: l.footer, closing: l.closing, signature: l.signature })),
    outgoing_settings: db.prepare('SELECT entity_id, validation_required FROM outgoing_settings ORDER BY entity_id').all()
      .map((o) => ({ entity: code.get(o.entity_id), validation_required: !!o.validation_required })),
    // Un circuit annulé ne voyage pas ; l'agent nommé à une étape voyage par son adresse de travail.
    circuits: db.prepare('SELECT id, entity_id, name_fr, name_nl, type_id, service_id FROM circuits WHERE is_active = 1 ORDER BY id').all()
      .map((c) => ({ entity: code.get(c.entity_id), name_fr: c.name_fr, name_nl: nil(c.name_nl), type: c.type_id ? typeLabel.get(c.type_id) : null, service: c.service_id ? serviceName.get(c.service_id) : null,
        steps: steps.all(c.id).map((s) => ({ kind: s.kind, actor: s.actor, actor_email: s.actor === 'user' ? nil(s.actor_email) : null, label_fr: s.label_fr, label_nl: nil(s.label_nl) })) })),
    // Une règle sur un expéditeur désigne un contact : les contacts ne voyagent pas, la règle non plus (comptée dans « omitted »).
    proposal_rules: db.prepare("SELECT entity_id, position, match_kind, match_value, type_id, service_id, is_active FROM proposal_rules WHERE match_kind <> 'sender' ORDER BY entity_id, position, id").all()
      .map((r) => ({ entity: code.get(r.entity_id), position: r.position, match_kind: r.match_kind, match_value: r.match_value, type: r.type_id ? typeLabel.get(r.type_id) : null,
        service: r.service_id ? serviceName.get(r.service_id) : null, is_active: !!r.is_active })),
    faq: db.prepare('SELECT topic_id, question_fr, question_nl, answer_fr, answer_nl, is_active FROM help_faq ORDER BY id').all()
      .map((f) => ({ topic_id: nil(f.topic_id), question_fr: f.question_fr, question_nl: f.question_nl, answer_fr: f.answer_fr, answer_nl: f.answer_nl, is_active: !!f.is_active })),
    settings,
    omitted: {
      sender_rules: Number(db.prepare("SELECT COUNT(*) AS n FROM proposal_rules WHERE match_kind = 'sender'").get().n),
      cancelled_circuits: Number(db.prepare('SELECT COUNT(*) AS n FROM circuits WHERE is_active = 0').get().n),
    },
  };
}

const SECTIONS = ['entities', 'registers', 'services', 'mail_types', 'close_reasons', 'holidays', 'deadline_settings', 'message_templates', 'letter_templates',
  'outgoing_settings', 'circuits', 'proposal_rules', 'faq', 'settings'];
const countsOf = (config) => Object.fromEntries(SECTIONS.map((s) => [s, s === 'settings' ? Object.keys(config.settings || {}).length : (config[s] || []).length]));

function record(db, direction, user, channel, hash, appVersion, summary) {
  db.prepare('INSERT INTO config_transfers (direction, user_id, channel, file_sha256, app_version, summary_json) VALUES (?, ?, ?, ?, ?, ?)')
    .run(direction, user.id, channel, hash, appVersion || null, JSON.stringify(summary));
}

/** Fichier de configuration de l'instance. Rend le texte du fichier, son nom et son empreinte ; l'export est inscrit au journal (nombres seuls). */
function exportConfig(user, channel = 'api') {
  assertAdmin(user);
  const db = getDb();
  const config = build(db);
  const body = `${JSON.stringify(config, null, 2)}\n`;
  const hash = sha256(body);
  const counts = countsOf(config);
  record(db, 'export', user, channel, hash, VERSION, { counts });
  logAudit(user.id, 'config.export', 'settings', null, { sha256: hash, counts }, channel);
  return { config, body, sha256: hash, name: `courrier-configuration-${config.exported_at.slice(0, 10)}.json` };
}

// ---------------------------------------------------------------- import

class Simulated extends Error {}

/** Applique le fichier dans la transaction en cours et rend le bilan par section. Chaque refus est décidé avant toute écriture de la ligne. */
function applyConfig(db, user, config, at) {
  const report = [];
  const open = (name) => { const s = { section: name, total: 0, created: 0, updated: 0, unchanged: 0, skipped: 0, details: [] }; report.push(s); return s; };
  const note = (s, key, action, reason) => {
    s.total += 1; s[action] += 1;
    if (action !== 'unchanged') s.details.push(reason ? { key, action, reason } : { key, action });
  };
  const here = (section, key) => { at.section = section; at.key = key; };

  // Entités
  let sec = open('entities');
  const entityId = new Map(db.prepare('SELECT id, code FROM entities').all().map((e) => [e.code, e.id]));
  for (const e of config.entities || []) {
    here('entities', e.code);
    const id = entityId.get(e.code);
    if (!id) {
      const r = db.prepare('INSERT INTO entities (code, name_fr, name_nl, contact, is_active, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(e.code, e.name_fr.trim(), e.name_nl.trim(), nil(e.contact), e.is_active === false ? 0 : 1, user.id, user.id);
      entityId.set(e.code, r.lastInsertRowid);
      seedCloseReasons(db, r.lastInsertRowid);
      note(sec, e.code, 'created');
      continue;
    }
    const cur = db.prepare('SELECT name_fr, name_nl, contact FROM entities WHERE id = ?').get(id);
    if (sameText(cur.name_fr, e.name_fr) && sameText(cur.name_nl, e.name_nl) && nil(cur.contact) === nil(e.contact)) { note(sec, e.code, 'unchanged'); continue; }
    db.prepare("UPDATE entities SET name_fr = ?, name_nl = ?, contact = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(e.name_fr.trim(), e.name_nl.trim(), nil(e.contact), user.id, id);
    note(sec, e.code, 'updated');
  }
  const ent = (c) => entityId.get(c) || null;

  // Registres : la numérotation d'un registre qui a déjà attribué un numéro ne change jamais.
  sec = open('registers');
  for (const r of config.registers || []) {
    const key = `${r.entity} · ${r.direction}`;
    here('registers', key);
    const eid = ent(r.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const cur = db.prepare('SELECT id, prefix, digits FROM registers WHERE entity_id = ? AND direction = ?').get(eid, r.direction);
    const taken = db.prepare('SELECT id FROM registers WHERE prefix = ?').get(r.prefix);
    if (!cur) {
      if (taken) { note(sec, key, 'skipped', 'CODE_USED'); continue; }
      db.prepare('INSERT INTO registers (entity_id, direction, prefix, digits, is_active, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(eid, r.direction, r.prefix, r.digits, r.is_active === false ? 0 : 1, user.id, user.id);
      note(sec, key, 'created');
      continue;
    }
    if (cur.prefix === r.prefix && Number(cur.digits) === Number(r.digits)) { note(sec, key, 'unchanged'); continue; }
    if (Number(db.prepare('SELECT COALESCE(SUM(last_number), 0) AS n FROM register_counters WHERE register_id = ?').get(cur.id).n) > 0) { note(sec, key, 'skipped', 'REGISTER_IN_USE'); continue; }
    if (taken && taken.id !== cur.id) { note(sec, key, 'skipped', 'CODE_USED'); continue; }
    db.prepare("UPDATE registers SET prefix = ?, digits = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(r.prefix, r.digits, user.id, cur.id);
    note(sec, key, 'updated');
  }

  // Services : la clé est le nom français ; les entités s'ajoutent, aucune n'est retirée ; le parent se pose dans un second temps.
  sec = open('services');
  const serviceId = new Map();
  for (const s of db.prepare('SELECT id, name_fr FROM org_services ORDER BY id DESC').all()) serviceId.set(fold(s.name_fr), s.id);
  const pendingParents = [];
  const outcome = new Map();
  for (const s of config.services || []) {
    const key = s.name_fr.trim();
    here('services', key);
    const codes = [...new Set(s.entities || [])];
    if (codes.some((c) => !ent(c))) { outcome.set(key, ['skipped', 'ENTITY_UNKNOWN']); continue; }
    let id = serviceId.get(fold(key));
    if (!id) {
      if (codes.length === 0) { outcome.set(key, ['skipped', 'SERVICE_ENTITY_REQUIRED']); continue; }
      id = db.prepare('INSERT INTO org_services (name_fr, name_nl, nl_to_validate, contact, is_active, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(key, nil(s.name_nl), bit(s.nl_to_validate), nil(s.contact), s.is_active === false ? 0 : 1, user.id, user.id).lastInsertRowid;
      serviceId.set(fold(key), id);
      for (const c of codes) db.prepare('INSERT INTO org_service_entities (service_id, entity_id) VALUES (?, ?)').run(id, ent(c));
      outcome.set(key, ['created']);
    } else {
      const cur = db.prepare('SELECT name_nl, nl_to_validate, contact FROM org_services WHERE id = ?').get(id);
      const linked = new Set(db.prepare('SELECT entity_id FROM org_service_entities WHERE service_id = ?').all(id).map((x) => x.entity_id));
      const missing = codes.map(ent).filter((e) => !linked.has(e));
      const same = nil(cur.name_nl) === nil(s.name_nl) && bit(cur.nl_to_validate) === bit(s.nl_to_validate) && nil(cur.contact) === nil(s.contact);
      if (!same) db.prepare("UPDATE org_services SET name_nl = ?, nl_to_validate = ?, contact = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(nil(s.name_nl), bit(s.nl_to_validate), nil(s.contact), user.id, id);
      for (const e of missing) db.prepare('INSERT INTO org_service_entities (service_id, entity_id) VALUES (?, ?)').run(id, e);
      outcome.set(key, [same && missing.length === 0 ? 'unchanged' : 'updated']);
    }
    pendingParents.push({ key, id, parent: nil(s.parent) });
  }
  for (const p of pendingParents) {
    here('services', p.key);
    const cur = db.prepare('SELECT parent_id FROM org_services WHERE id = ?').get(p.id);
    if (!p.parent) continue; // un parent absent du fichier ne retire pas le parent en place
    const parentId = serviceId.get(fold(p.parent));
    if (!parentId) { outcome.set(p.key, [outcome.get(p.key)[0], 'PARENT_UNKNOWN']); continue; }
    if (cur.parent_id === parentId) continue;
    // Pas de boucle : en remontant depuis le parent proposé, on ne doit jamais retomber sur le service lui-même.
    let loop = parentId === p.id;
    for (let up = parentId, i = 0; !loop && up && i < 30; i += 1) {
      const row = db.prepare('SELECT parent_id FROM org_services WHERE id = ?').get(up);
      up = row ? row.parent_id : null;
      if (up === p.id) loop = true;
    }
    if (loop) { outcome.set(p.key, [outcome.get(p.key)[0], 'PARENT_INVALID']); continue; }
    db.prepare("UPDATE org_services SET parent_id = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(parentId, user.id, p.id);
    if (outcome.get(p.key)[0] === 'unchanged') outcome.set(p.key, ['updated']);
  }
  for (const [key, [action, reason]] of outcome) note(sec, key, action, reason);
  const svc = (name, eid) => {
    const id = name ? serviceId.get(fold(name)) : null;
    return id && db.prepare('SELECT 1 AS x FROM org_service_entities WHERE service_id = ? AND entity_id = ?').get(id, eid) ? id : null;
  };

  // Types de courrier : clé entité et libellé français.
  sec = open('mail_types');
  const typeKey = (eid, label) => `${eid}|${fold(label)}`;
  const typeId = new Map();
  for (const t of db.prepare('SELECT id, entity_id, label_fr FROM mail_types ORDER BY id DESC').all()) typeId.set(typeKey(t.entity_id, t.label_fr), t.id);
  for (const t of config.mail_types || []) {
    const key = `${t.entity} · ${t.label_fr.trim()}`;
    here('mail_types', key);
    const eid = ent(t.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const want = { label_nl: nil(t.label_nl), nl_to_validate: bit(t.nl_to_validate), deadline_days: nil(t.deadline_days), deadline_kind: t.deadline_kind || 'calendrier',
      legal_ref: nil(t.legal_ref), ack_required: bit(t.ack_required), retention_years: t.retention_years === undefined ? null : t.retention_years, retention_ref: nil(t.retention_ref) };
    const id = typeId.get(typeKey(eid, t.label_fr));
    if (!id) {
      const r = db.prepare(`INSERT INTO mail_types (entity_id, label_fr, label_nl, nl_to_validate, is_demo, is_active, deadline_days, deadline_kind, legal_ref, ack_required, retention_years, retention_ref, created_by, updated_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(eid, t.label_fr.trim(), want.label_nl, want.nl_to_validate, bit(t.is_demo), t.is_active === false ? 0 : 1, want.deadline_days, want.deadline_kind,
        want.legal_ref, want.ack_required, want.retention_years, want.retention_ref, user.id, user.id);
      typeId.set(typeKey(eid, t.label_fr), r.lastInsertRowid);
      note(sec, key, 'created');
      continue;
    }
    const cur = db.prepare('SELECT label_nl, nl_to_validate, deadline_days, deadline_kind, legal_ref, ack_required, retention_years, retention_ref FROM mail_types WHERE id = ?').get(id);
    const same = nil(cur.label_nl) === want.label_nl && bit(cur.nl_to_validate) === want.nl_to_validate && nil(cur.deadline_days) === want.deadline_days && cur.deadline_kind === want.deadline_kind
      && nil(cur.legal_ref) === want.legal_ref && bit(cur.ack_required) === want.ack_required && (cur.retention_years === null || cur.retention_years === undefined ? null : Number(cur.retention_years)) === want.retention_years
      && nil(cur.retention_ref) === want.retention_ref;
    if (same) { note(sec, key, 'unchanged'); continue; }
    db.prepare(`UPDATE mail_types SET label_nl = ?, nl_to_validate = ?, deadline_days = ?, deadline_kind = ?, legal_ref = ?, ack_required = ?, retention_years = ?, retention_ref = ?,
      updated_by = ?, updated_at = datetime('now') WHERE id = ?`).run(want.label_nl, want.nl_to_validate, want.deadline_days, want.deadline_kind, want.legal_ref, want.ack_required, want.retention_years, want.retention_ref, user.id, id);
    note(sec, key, 'updated');
  }
  const typ = (label, eid) => (label ? typeId.get(typeKey(eid, label)) || null : null);

  // Motifs de clôture
  sec = open('close_reasons');
  for (const c of config.close_reasons || []) {
    const key = `${c.entity} · ${c.label_fr.trim()}`;
    here('close_reasons', key);
    const eid = ent(c.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const cur = db.prepare('SELECT id, label_fr, label_nl, sort_order FROM close_reasons WHERE entity_id = ? ORDER BY id').all(eid).find((x) => fold(x.label_fr) === fold(c.label_fr));
    const order = c.sort_order === undefined || c.sort_order === null ? 0 : c.sort_order;
    if (!cur) {
      db.prepare('INSERT INTO close_reasons (entity_id, label_fr, label_nl, sort_order, is_active, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(eid, c.label_fr.trim(), nil(c.label_nl), order, c.is_active === false ? 0 : 1, user.id, user.id);
      note(sec, key, 'created');
      continue;
    }
    if (nil(cur.label_nl) === nil(c.label_nl) && Number(cur.sort_order) === Number(order)) { note(sec, key, 'unchanged'); continue; }
    db.prepare("UPDATE close_reasons SET label_nl = ?, sort_order = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(nil(c.label_nl), order, user.id, cur.id);
    note(sec, key, 'updated');
  }

  // Jours fériés et fermetures : clé entité et jour. Les années déjà préparées dans le fichier le sont aussi ici, pour qu'un jour férié
  // légal retiré dans l'instance d'origine ne revienne pas tout seul.
  sec = open('holidays');
  for (const h of config.holidays || []) {
    const key = `${h.entity} · ${h.day}`;
    here('holidays', key);
    const eid = ent(h.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const cur = db.prepare('SELECT id, label_fr, label_nl, kind FROM holidays WHERE entity_id = ? AND day = ?').get(eid, h.day);
    const kind = h.kind || 'fermeture';
    if (!cur) {
      db.prepare('INSERT INTO holidays (entity_id, day, label_fr, label_nl, kind, created_by) VALUES (?, ?, ?, ?, ?, ?)').run(eid, h.day, h.label_fr.trim(), nil(h.label_nl), kind, user.id);
      note(sec, key, 'created');
      continue;
    }
    if (sameText(cur.label_fr, h.label_fr) && nil(cur.label_nl) === nil(h.label_nl) && cur.kind === kind) { note(sec, key, 'unchanged'); continue; }
    db.prepare('UPDATE holidays SET label_fr = ?, label_nl = ?, kind = ? WHERE id = ?').run(h.label_fr.trim(), nil(h.label_nl), kind, cur.id);
    note(sec, key, 'updated');
  }
  for (const y of config.holiday_years || []) {
    here('holidays', `${y.entity} · ${y.year}`);
    const eid = ent(y.entity);
    if (eid && !db.prepare('SELECT 1 AS x FROM holiday_years WHERE entity_id = ? AND year = ?').get(eid, y.year)) db.prepare('INSERT INTO holiday_years (entity_id, year) VALUES (?, ?)').run(eid, y.year);
  }

  // Rappels et escalades : une ligne par entité.
  sec = open('deadline_settings');
  for (const d of config.deadline_settings || []) {
    here('deadline_settings', d.entity);
    const eid = ent(d.entity);
    if (!eid) { note(sec, d.entity, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const want = [Number(d.reminder_days), Number(d.escalation_days), Number(d.escalation2_days), bit(d.rollover)];
    const cur = db.prepare('SELECT reminder_days, escalation_days, escalation2_days, rollover FROM entity_deadline_settings WHERE entity_id = ?').get(eid);
    if (!cur) {
      db.prepare('INSERT INTO entity_deadline_settings (entity_id, reminder_days, escalation_days, escalation2_days, rollover, updated_by) VALUES (?, ?, ?, ?, ?, ?)').run(eid, ...want, user.id);
      note(sec, d.entity, 'created');
    } else if (Number(cur.reminder_days) === want[0] && Number(cur.escalation_days) === want[1] && Number(cur.escalation2_days) === want[2] && bit(cur.rollover) === want[3]) {
      note(sec, d.entity, 'unchanged');
    } else {
      db.prepare("UPDATE entity_deadline_settings SET reminder_days = ?, escalation_days = ?, escalation2_days = ?, rollover = ?, updated_by = ?, updated_at = datetime('now') WHERE entity_id = ?").run(...want, user.id, eid);
      note(sec, d.entity, 'updated');
    }
  }

  // Modèles de message : un champ {{…}} inconnu pour ce modèle est refusé, comme à l'écran.
  sec = open('message_templates');
  for (const m of config.message_templates || []) {
    const key = `${m.entity} · ${m.code} · ${m.lang}`;
    here('message_templates', key);
    const eid = ent(m.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const subject = m.subject.trim();
    const body = m.body.replace(/\r\n/g, '\n').trim();
    const used = [...`${subject}\n${body}`.matchAll(/\{\{([a-z_]+)\}\}/g)].map((x) => x[1]);
    if (!subject || !body || used.some((f) => !templates.FIELDS[m.code].includes(f))) { note(sec, key, 'skipped', 'TEMPLATE_FIELD'); continue; }
    const cur = db.prepare('SELECT id, subject, body FROM message_templates WHERE entity_id = ? AND code = ? AND lang = ?').get(eid, m.code, m.lang);
    if (!cur) {
      db.prepare('INSERT INTO message_templates (entity_id, code, lang, subject, body, updated_by) VALUES (?, ?, ?, ?, ?, ?)').run(eid, m.code, m.lang, subject, body, user.id);
      note(sec, key, 'created');
      continue;
    }
    if (sameText(cur.subject, subject) && sameText(cur.body, body)) { note(sec, key, 'unchanged'); continue; }
    db.prepare("UPDATE message_templates SET subject = ?, body = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(subject, body, user.id, cur.id);
    note(sec, key, 'updated');
  }

  // Modèles de lettre
  sec = open('letter_templates');
  for (const l of config.letter_templates || []) {
    const key = `${l.entity} · ${l.lang}`;
    here('letter_templates', key);
    const eid = ent(l.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const want = ['header', 'footer', 'closing', 'signature'].map((f) => txt(l[f]));
    const cur = db.prepare('SELECT id, header, footer, closing, signature FROM letter_templates WHERE entity_id = ? AND lang = ?').get(eid, l.lang);
    if (!cur) {
      db.prepare('INSERT INTO letter_templates (entity_id, lang, header, footer, closing, signature, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)').run(eid, l.lang, ...want, user.id);
      note(sec, key, 'created');
      continue;
    }
    if (txt(cur.header) === want[0] && txt(cur.footer) === want[1] && txt(cur.closing) === want[2] && txt(cur.signature) === want[3]) { note(sec, key, 'unchanged'); continue; }
    db.prepare("UPDATE letter_templates SET header = ?, footer = ?, closing = ?, signature = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(...want, user.id, cur.id);
    note(sec, key, 'updated');
  }

  // Validation du courrier sortant : une ligne par entité.
  sec = open('outgoing_settings');
  for (const o of config.outgoing_settings || []) {
    here('outgoing_settings', o.entity);
    const eid = ent(o.entity);
    if (!eid) { note(sec, o.entity, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    const cur = db.prepare('SELECT validation_required FROM outgoing_settings WHERE entity_id = ?').get(eid);
    if (!cur) {
      db.prepare('INSERT INTO outgoing_settings (entity_id, validation_required, updated_by) VALUES (?, ?, ?)').run(eid, bit(o.validation_required), user.id);
      note(sec, o.entity, 'created');
    } else if (bit(cur.validation_required) === bit(o.validation_required)) {
      note(sec, o.entity, 'unchanged');
    } else {
      db.prepare("UPDATE outgoing_settings SET validation_required = ?, updated_by = ?, updated_at = datetime('now') WHERE entity_id = ?").run(bit(o.validation_required), user.id, eid);
      note(sec, o.entity, 'updated');
    }
  }

  // Circuits de visa : clé entité et nom français. Un circuit annulé ici n'est pas relancé ; les étapes d'un circuit en route ne changent pas.
  sec = open('circuits');
  const actorId = db.prepare(`SELECT u.id FROM users u JOIN user_roles r ON r.user_id = u.id WHERE u.email = ? AND u.is_active = 1 AND r.entity_id = ?
    AND r.role IN ('secretariat', 'gestionnaire', 'agent', 'chef_service')`);
  for (const c of config.circuits || []) {
    const key = `${c.entity} · ${c.name_fr.trim()}`;
    here('circuits', key);
    const eid = ent(c.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    if (!c.type && !c.service) { note(sec, key, 'skipped', 'CIRCUIT_TARGET'); continue; }
    const tid = typ(c.type, eid);
    const sid = svc(c.service, eid);
    if ((c.type && !tid) || (c.service && !sid)) { note(sec, key, 'skipped', 'REFERENCE_INVALID'); continue; }
    const steps = [];
    let actorMissing = false;
    for (const s of c.steps) {
      let uid = null;
      if (s.actor === 'user') {
        const u = s.actor_email ? actorId.get(String(s.actor_email).trim(), eid) : null;
        if (!u) { actorMissing = true; break; }
        uid = u.id;
      }
      steps.push({ kind: s.kind, actor: s.actor, actor_user_id: uid, label_fr: s.label_fr.trim(), label_nl: nil(s.label_nl) });
    }
    if (actorMissing) { note(sec, key, 'skipped', 'CIRCUIT_ACTOR'); continue; }
    const cur = db.prepare('SELECT id, name_fr, name_nl, type_id, service_id, is_active FROM circuits WHERE entity_id = ? ORDER BY is_active DESC, id').all(eid).find((x) => fold(x.name_fr) === fold(c.name_fr));
    const twin = (exceptId) => db.prepare('SELECT id FROM circuits WHERE entity_id = ? AND is_active = 1 AND COALESCE(type_id, 0) = ? AND COALESCE(service_id, 0) = ? AND id <> ?').get(eid, tid || 0, sid || 0, exceptId || 0);
    const write = (circuitId) => {
      db.prepare('DELETE FROM circuit_steps WHERE circuit_id = ?').run(circuitId);
      steps.forEach((s, i) => db.prepare('INSERT INTO circuit_steps (circuit_id, position, kind, actor, actor_user_id, label_fr, label_nl) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(circuitId, i + 1, s.kind, s.actor, s.actor_user_id, s.label_fr, s.label_nl));
    };
    if (!cur) {
      if (twin(0)) { note(sec, key, 'skipped', 'CIRCUIT_DUPLICATE'); continue; }
      const r = db.prepare('INSERT INTO circuits (entity_id, name_fr, name_nl, type_id, service_id, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?)').run(eid, c.name_fr.trim(), nil(c.name_nl), tid, sid, user.id, user.id);
      write(r.lastInsertRowid);
      note(sec, key, 'created');
      continue;
    }
    if (!cur.is_active) { note(sec, key, 'skipped', 'CANCELLED'); continue; }
    const curSteps = db.prepare('SELECT kind, actor, actor_user_id, label_fr, label_nl FROM circuit_steps WHERE circuit_id = ? ORDER BY position').all(cur.id);
    const sameSteps = curSteps.length === steps.length && curSteps.every((x, i) => x.kind === steps[i].kind && x.actor === steps[i].actor && (x.actor_user_id || null) === steps[i].actor_user_id
      && sameText(x.label_fr, steps[i].label_fr) && nil(x.label_nl) === steps[i].label_nl);
    if (sameSteps && nil(cur.name_nl) === nil(c.name_nl) && (cur.type_id || null) === tid && (cur.service_id || null) === sid) { note(sec, key, 'unchanged'); continue; }
    if (!sameSteps && db.prepare("SELECT 1 AS x FROM mail_circuits WHERE circuit_id = ? AND status = 'en_cours'").get(cur.id)) { note(sec, key, 'skipped', 'CIRCUIT_IN_USE'); continue; }
    if (twin(cur.id)) { note(sec, key, 'skipped', 'CIRCUIT_DUPLICATE'); continue; }
    db.prepare("UPDATE circuits SET name_nl = ?, type_id = ?, service_id = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(nil(c.name_nl), tid, sid, user.id, cur.id);
    if (!sameSteps) write(cur.id);
    note(sec, key, 'updated');
  }

  // Règles de proposition (objet ou boîte de réception) : clé entité, nature et valeur.
  sec = open('proposal_rules');
  for (const r of config.proposal_rules || []) {
    const value = String(r.match_value || '').trim();
    const key = `${r.entity} · ${r.match_kind} · ${value}`;
    here('proposal_rules', key);
    const eid = ent(r.entity);
    if (!eid) { note(sec, key, 'skipped', 'ENTITY_UNKNOWN'); continue; }
    if (value.length < 2 || (r.match_kind === 'mailbox' && !/^[^@\s]+@[^@\s]+$/.test(value))) { note(sec, key, 'skipped', 'VALIDATION'); continue; }
    if (!r.type && !r.service) { note(sec, key, 'skipped', 'RULE_TARGET'); continue; }
    const tid = typ(r.type, eid);
    const sid = svc(r.service, eid);
    if ((r.type && !tid) || (r.service && !sid)) { note(sec, key, 'skipped', 'REFERENCE_INVALID'); continue; }
    const position = r.position === undefined || r.position === null ? 100 : r.position;
    const cur = db.prepare('SELECT id, position, match_value, type_id, service_id FROM proposal_rules WHERE entity_id = ? AND match_kind = ? ORDER BY id').all(eid, r.match_kind).find((x) => fold(x.match_value) === fold(value));
    if (!cur) {
      db.prepare('INSERT INTO proposal_rules (entity_id, position, match_kind, match_value, type_id, service_id, is_active, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(eid, position, r.match_kind, value, tid, sid, r.is_active === false ? 0 : 1, user.id, user.id);
      note(sec, key, 'created');
      continue;
    }
    if (Number(cur.position) === Number(position) && (cur.type_id || null) === tid && (cur.service_id || null) === sid) { note(sec, key, 'unchanged'); continue; }
    db.prepare("UPDATE proposal_rules SET position = ?, type_id = ?, service_id = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(position, tid, sid, user.id, cur.id);
    note(sec, key, 'updated');
  }

  // FAQ locale : clé la question en français.
  sec = open('faq');
  for (const f of config.faq || []) {
    const key = f.question_fr.trim().slice(0, 80);
    here('faq', key);
    const cur = db.prepare('SELECT id, topic_id, question_nl, answer_fr, answer_nl, question_fr FROM help_faq ORDER BY id').all().find((x) => fold(x.question_fr) === fold(f.question_fr));
    if (!cur) {
      db.prepare('INSERT INTO help_faq (topic_id, question_fr, question_nl, answer_fr, answer_nl, is_active, created_by, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .run(nil(f.topic_id), f.question_fr.trim(), f.question_nl.trim(), f.answer_fr.trim(), f.answer_nl.trim(), f.is_active === false ? 0 : 1, user.id, user.id);
      note(sec, key, 'created');
      continue;
    }
    if (nil(cur.topic_id) === nil(f.topic_id) && sameText(cur.question_nl, f.question_nl) && sameText(cur.answer_fr, f.answer_fr) && sameText(cur.answer_nl, f.answer_nl)) { note(sec, key, 'unchanged'); continue; }
    db.prepare("UPDATE help_faq SET topic_id = ?, question_nl = ?, answer_fr = ?, answer_nl = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?")
      .run(nil(f.topic_id), f.question_nl.trim(), f.answer_fr.trim(), f.answer_nl.trim(), user.id, cur.id);
    note(sec, key, 'updated');
  }

  // Paramètres généraux : liste fermée ; une clé hors liste (secret, réglage propre à l'instance, clé inconnue) est ignorée et dite.
  sec = open('settings');
  for (const [key, raw] of Object.entries(config.settings || {})) {
    here('settings', key);
    const check = Object.prototype.hasOwnProperty.call(TRANSFERABLE, key) ? TRANSFERABLE[key] : null;
    if (!check) { note(sec, key, 'skipped', 'SETTING_NOT_TRANSFERABLE'); continue; }
    const value = String(raw);
    if (!check(value)) { note(sec, key, 'skipped', 'VALIDATION'); continue; }
    if (settingValue(db, key) === value) { note(sec, key, 'unchanged'); continue; }
    settingsWritten();
    db.prepare(`INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`).run(key, value);
    note(sec, key, 'updated');
  }
  return report;
}

function totalsOf(sections) {
  const t = { total: 0, created: 0, updated: 0, unchanged: 0, skipped: 0 };
  for (const s of sections) for (const k of Object.keys(t)) t[k] += s[k];
  return t;
}

function checkHeader(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config) || config.format !== FORMAT) throw new AppError(400, 'CONFIG_FORMAT', ['format']);
  if (config.format_version !== FORMAT_VERSION) throw new AppError(400, 'CONFIG_FORMAT', ['format_version']);
}

function run(user, config, simulate, channel) {
  assertAdmin(user);
  checkHeader(config);
  const db = getDb();
  const at = { section: null, key: null };
  let sections;
  try {
    db.transaction(() => {
      sections = applyConfig(db, user, config, at);
      if (simulate) throw new Simulated();
    })();
  } catch (e) {
    if (e instanceof AppError) throw e;
    if (!(e instanceof Simulated)) {
      // Une contrainte de la base a refusé une ligne : rien n'est écrit, et la ligne en cause est nommée (jamais son contenu).
      console.error('[CONFIG] Import refusé :', e && e.message);
      throw new AppError(409, 'CONFIG_ITEM', [`${at.section || '?'} : ${String(at.key || '?').slice(0, 120)}`]);
    }
  }
  const hash = sha256(JSON.stringify(config));
  const out = { simulate, source_version: config.app_version || null, sha256: hash, totals: totalsOf(sections), sections };
  if (!simulate) {
    const summary = { totals: out.totals, sections: sections.map((s) => ({ section: s.section, created: s.created, updated: s.updated, unchanged: s.unchanged, skipped: s.skipped })) };
    record(db, 'import', user, channel, hash, config.app_version, summary);
    logAudit(user.id, 'config.import', 'settings', null, { sha256: hash, source_version: config.app_version || null, ...summary }, channel);
  }
  return out;
}

/** Simulation : le bilan de l'import, sans rien écrire. Rend le jeton qui autorise l'import de ce même fichier par cette personne. */
function simulate(user, config, channel = 'api') {
  const out = run(user, config, true, channel);
  const token = crypto.randomBytes(24).toString('base64url');
  const now = Date.now();
  for (const [k, v] of simulations) if (v.expires < now) simulations.delete(k);
  simulations.set(token, { userId: user.id, sha256: out.sha256, expires: now + SIMULATION_TTL_MS });
  return { ...out, simulation_token: token, expires_in_seconds: SIMULATION_TTL_MS / 1000 };
}

/** Import à l'écran : exige le jeton de la simulation du même fichier, par la même personne, depuis moins de 15 minutes. */
function importWithToken(user, config, token, channel = 'api') {
  assertAdmin(user);
  checkHeader(config);
  const s = simulations.get(String(token || ''));
  if (!s || s.userId !== user.id || s.expires < Date.now() || s.sha256 !== sha256(JSON.stringify(config))) throw new AppError(409, 'CONFIG_SIMULATION');
  simulations.delete(String(token));
  return run(user, config, false, channel);
}

/** Import par un assistant : la simulation est faite par prepare_import_configuration, l'accord de la personne par confirm_. */
const importConfirmed = (user, config, channel = 'mcp') => run(user, config, false, channel);

function history(user, limit = 50) {
  assertAdmin(user);
  return getDb().prepare(`SELECT t.id, t.direction, t.channel, t.file_sha256, t.app_version, t.summary_json, t.created_at, u.first_name, u.last_name FROM config_transfers t
    LEFT JOIN users u ON u.id = t.user_id ORDER BY t.id DESC LIMIT ?`).all(limit).map((r) => ({ ...r, summary: r.summary_json ? JSON.parse(r.summary_json) : null, summary_json: undefined }));
}

module.exports = { FORMAT, FORMAT_VERSION, TRANSFERABLE, SECTIONS, exportConfig, simulate, importWithToken, importConfirmed, history, build };
