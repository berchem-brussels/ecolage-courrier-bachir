/**
 * Import des services et des agents depuis un tableau Excel ou CSV (CDC CI-020, standard 17.6), version 0.8.0, étape 18.
 * En attendant l'interface de lecture de SAGA : trois temps à l'écran (fichier, correspondance des colonnes, résultat), simulation sans
 * écriture, import rejouable sans doublon (clé : le nom français d'un service, l'adresse d'un agent). Réservé à l'administrateur, comme
 * la gestion des services et des comptes ; chaque ligne passe par les mêmes fonctions de service que l'écran (mêmes contrôles, même
 * journal). L'import ajoute et met à jour ; il ne désactive ni ne retire jamais rien. Un compte créé reçoit un mot de passe aléatoire
 * que personne ne connaît : la personne entre par Microsoft, ou l'administrateur lui donne un mot de passe depuis l'écran Utilisateurs.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { buildXlsx } = require('../xlsx-writer');
const orgServices = require('./org-services');
const users = require('./users');

const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const FIELDS = {
  services: [
    { key: 'name_fr', required: true, alias: ['nom', 'nom fr', 'nom francais', 'service', 'libelle', 'libelle fr', 'naam fr', 'name fr'] },
    { key: 'name_nl', alias: ['nom nl', 'nom neerlandais', 'naam', 'naam nl', 'libelle nl', 'name nl'] },
    { key: 'parent', alias: ['parent', 'service parent', 'departement', 'bovenliggende dienst'] },
    { key: 'entities', alias: ['entite', 'entites', 'entiteit', 'entiteiten', 'entity', 'entities'] },
  ],
  agents: [
    { key: 'email', required: true, alias: ['email', 'e mail', 'courriel', 'adresse', 'adresse e mail', 'mail', 'upn'] },
    { key: 'first_name', required: true, alias: ['prenom', 'voornaam', 'first name', 'firstname'] },
    { key: 'last_name', required: true, alias: ['nom', 'nom de famille', 'naam', 'familienaam', 'achternaam', 'last name', 'lastname'] },
    { key: 'lang', alias: ['langue', 'taal', 'lang', 'language'] },
    { key: 'entity', required: true, alias: ['entite', 'entiteit', 'entity'] },
    { key: 'role', required: true, alias: ['role', 'rol', 'fonction'] },
    { key: 'services', alias: ['service', 'services', 'dienst', 'diensten'] },
  ],
};
const ROLES = { agent: 'agent', bediende: 'agent', 'chef service': 'chef_service', responsable: 'chef_service', 'responsable de service': 'chef_service', diensthoofd: 'chef_service',
  secretariat: 'secretariat', secretariaat: 'secretariat', gestionnaire: 'gestionnaire', 'gestionnaire du registre': 'gestionnaire', beheerder: 'gestionnaire', auditeur: 'auditeur', auditor: 'auditeur' };
const TEMPLATES = {
  services: { headers: ['Nom FR', 'Nom NL', 'Service parent', 'Entités'], rows: [['Service fictif', 'Fictieve dienst', '', 'AC;CPAS']] },
  agents: { headers: ['Adresse e-mail', 'Prénom', 'Nom de famille', 'Langue', 'Entité', 'Rôle', 'Services'], rows: [['prenom.nom@exemple.test', 'Prénom', 'Nom', 'fr', 'AC', 'agent', 'Service fictif']] },
};
const EMAIL_MAX = 200;

function resourceOf(resource) {
  if (!FIELDS[resource]) throw new AppError(404, 'NOT_FOUND');
  return FIELDS[resource];
}

function isEmail(v) {
  const s = String(v || '');
  if (s.length < 5 || s.length > EMAIL_MAX || /\s/.test(s)) return false;
  const at = s.indexOf('@');
  if (at < 1 || at !== s.lastIndexOf('@')) return false;
  const dot = s.slice(at + 1).lastIndexOf('.');
  return dot > 0 && dot < s.length - at - 2;
}

function template(user, resource) {
  assertAdmin(user);
  resourceOf(resource);
  const t = TEMPLATES[resource];
  return { name: `modele-${resource}.xlsx`, buffer: buildXlsx({ sheetName: resource === 'services' ? 'Services' : 'Agents', headers: t.headers, rows: t.rows, widths: t.headers.map(() => 26) }) };
}

/** Temps 2 : colonnes du fichier, aperçu et correspondance proposée d'après les en-têtes. */
function analyse(user, resource, table) {
  assertAdmin(user);
  const fields = resourceOf(resource);
  const folded = table.headers.map(fold);
  const mapping = {};
  for (const f of fields) {
    const i = folded.findIndex((h, idx) => h && f.alias.includes(h) && !Object.values(mapping).includes(idx));
    if (i >= 0) mapping[f.key] = i;
  }
  return { resource, headers: table.headers, sample: table.rows.slice(0, 5), total: table.rows.length, mapping,
    fields: fields.map((f) => ({ key: f.key, required: !!f.required })) };
}

/** Lignes du fichier en objets, selon la correspondance choisie (champ → numéro de colonne). */
function toRecords(resource, table, mapping) {
  const fields = resourceOf(resource);
  const map = mapping && typeof mapping === 'object' ? mapping : {};
  for (const f of fields) {
    const i = map[f.key];
    if (i === undefined || i === null || i === '') { if (f.required) throw new AppError(400, 'IMPORT_MAPPING', [f.key]); continue; }
    if (!Number.isInteger(Number(i)) || Number(i) < 0 || Number(i) >= table.headers.length) throw new AppError(400, 'IMPORT_MAPPING', [f.key]);
  }
  return table.rows.map((r) => Object.fromEntries(fields.filter((f) => map[f.key] !== undefined && map[f.key] !== null && map[f.key] !== '').map((f) => [f.key, r[Number(map[f.key])] || ''])));
}

const list = (v) => String(v || '').split(/[;,|]/).map((x) => x.trim()).filter(Boolean);

function entityIndex() {
  const byCode = new Map();
  for (const e of getDb().prepare('SELECT id, code FROM entities WHERE is_active = 1').all()) byCode.set(fold(e.code), e.id);
  return byCode;
}

function serviceIndex() {
  const idx = new Map();
  const db = getDb();
  for (const s of db.prepare('SELECT id, name_fr, name_nl, parent_id, is_active FROM org_services').all()) {
    idx.set(fold(s.name_fr), { ...s, entity_ids: db.prepare('SELECT entity_id FROM org_service_entities WHERE service_id = ? ORDER BY entity_id').all(s.id).map((x) => x.entity_id) });
  }
  return idx;
}

function importServices(user, records, simulate, channel) {
  const entities = entityIndex();
  const index = serviceIndex();
  const allEntities = [...entities.values()];
  const out = [];
  const parents = [];
  records.forEach((rec, i) => {
    const line = i + 2;
    const name = String(rec.name_fr || '').trim();
    if (!name) return out.push({ line, action: 'skipped', reason: 'NAME_REQUIRED' });
    if (name.length > 120 || String(rec.name_nl || '').length > 120) return out.push({ line, action: 'skipped', reason: 'TOO_LONG' });
    const codes = list(rec.entities);
    const ids = codes.map((c) => entities.get(fold(c)));
    if (ids.some((x) => !x)) return out.push({ line, action: 'skipped', reason: 'ENTITY_UNKNOWN' });
    const entityIds = [...new Set(ids.length ? ids : allEntities)].sort((a, b) => a - b);
    const key = fold(name);
    const existing = index.get(key);
    if (existing && !existing.is_active) return out.push({ line, action: 'skipped', reason: 'SERVICE_INACTIVE' });
    if (rec.parent) parents.push({ line, key, parent: fold(rec.parent) });
    if (!existing) {
      const created = simulate ? { id: -line } : orgServices.create(user, { name_fr: name, ...(rec.name_nl ? { name_nl: rec.name_nl } : {}), entity_ids: entityIds }, channel);
      index.set(key, { id: created.id, name_fr: name, name_nl: rec.name_nl || null, parent_id: null, is_active: 1, entity_ids: entityIds });
      return out.push({ line, action: 'created' });
    }
    const patch = {};
    if (rec.name_nl && rec.name_nl !== (existing.name_nl || '')) patch.name_nl = rec.name_nl;
    // Les entités du fichier s'ajoutent : l'import n'en retire jamais (des courriers peuvent déjà y être attribués).
    const merged = [...new Set([...existing.entity_ids, ...(codes.length ? entityIds : [])])].sort((a, b) => a - b);
    if (merged.length !== existing.entity_ids.length) patch.entity_ids = merged;
    if (Object.keys(patch).length === 0) return out.push({ line, action: 'unchanged' });
    if (!simulate) orgServices.update(user, existing.id, patch, channel);
    Object.assign(existing, patch);
    return out.push({ line, action: 'updated' });
  });
  // Second passage : les services parents, une fois tous les services du fichier connus.
  for (const p of parents) {
    const row = out.find((o) => o.line === p.line);
    const child = index.get(p.key);
    const parent = index.get(p.parent);
    if (!child || row.action === 'skipped') continue;
    if (!parent || !parent.is_active || parent === child) { row.warning = 'PARENT_UNKNOWN'; continue; }
    if (child.parent_id === parent.id) continue;
    if (!simulate) {
      try { orgServices.update(user, child.id, { parent_id: parent.id }, channel); } catch (e) { if (!(e instanceof AppError)) throw e; row.warning = 'PARENT_INVALID'; continue; }
    }
    child.parent_id = parent.id;
    if (row.action === 'unchanged') row.action = 'updated';
  }
  return out;
}

function importAgents(user, records, simulate, channel) {
  const db = getDb();
  const entities = entityIndex();
  const services = serviceIndex();
  const out = [];
  const pending = new Map();
  records.forEach((rec, i) => {
    const line = i + 2;
    const email = String(rec.email || '').trim().toLowerCase();
    if (!isEmail(email)) return out.push({ line, action: 'skipped', reason: 'EMAIL_INVALID' });
    if (!String(rec.first_name || '').trim() || !String(rec.last_name || '').trim()) return out.push({ line, action: 'skipped', reason: 'NAME_REQUIRED' });
    if (String(rec.first_name).length > 80 || String(rec.last_name).length > 80) return out.push({ line, action: 'skipped', reason: 'TOO_LONG' });
    const entityId = entities.get(fold(rec.entity));
    if (!entityId) return out.push({ line, action: 'skipped', reason: 'ENTITY_UNKNOWN' });
    const role = ROLES[fold(rec.role)];
    if (!role) return out.push({ line, action: 'skipped', reason: 'ROLE_UNKNOWN' });
    const lang = fold(rec.lang).startsWith('n') ? 'nl' : 'fr';
    const treats = role === 'agent' || role === 'chef_service';
    const wanted = list(rec.services).map((n) => services.get(fold(n)));
    if (wanted.some((s) => !s || !s.is_active || s.id < 0)) return out.push({ line, action: 'skipped', reason: 'SERVICE_UNKNOWN' });
    if (wanted.some((s) => !s.entity_ids.includes(entityId))) return out.push({ line, action: 'skipped', reason: 'SERVICE_ENTITY' });
    if (wanted.length && !treats) return out.push({ line, action: 'skipped', reason: 'SERVICE_ROLE' });
    const existing = db.prepare('SELECT id, is_active FROM users WHERE lower(email) = ?').get(email);
    if (existing && !existing.is_active) return out.push({ line, action: 'skipped', reason: 'USER_INACTIVE' });
    // Personne ne change ses propres rôles par un import (E75).
    if (existing && existing.id === user.id) return out.push({ line, action: 'skipped', reason: 'SELF_CHANGE' });
    const current = existing ? users.get(user, existing.id).entity_roles : (pending.get(email) || []);
    const mine = current.find((r) => r.entity_id === entityId);
    const serviceIds = [...new Set([...(mine && treats ? mine.service_ids || [] : []), ...wanted.map((s) => s.id)])].sort((a, b) => a - b);
    const same = mine && mine.role === role && serviceIds.length === (mine.service_ids || []).length;
    if ((existing || pending.has(email)) && same) return out.push({ line, action: 'unchanged' });
    const next = [...current.filter((r) => r.entity_id !== entityId).map((r) => ({ entity_id: r.entity_id, role: r.role, ...(r.service_ids && r.service_ids.length ? { service_ids: r.service_ids } : {}) })),
      { entity_id: entityId, role, ...(treats && serviceIds.length ? { service_ids: serviceIds } : {}) }];
    if (existing) {
      if (!simulate) users.update(user, existing.id, { entity_roles: next }, channel);
      return out.push({ line, action: 'updated' });
    }
    if (pending.has(email)) {
      // Deuxième ligne d'un compte créé plus haut dans le même fichier (rôle dans une autre entité).
      if (!simulate) users.update(user, db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(email).id, { entity_roles: next }, channel);
      pending.set(email, next.map((r) => ({ ...r, service_ids: r.service_ids || [] })));
      return out.push({ line, action: 'updated' });
    }
    if (!simulate) {
      users.create(user, { email, first_name: String(rec.first_name).trim(), last_name: String(rec.last_name).trim(), preferred_lang: lang, password_mode: 'generated', must_change_password: true, entity_roles: next }, channel);
    }
    pending.set(email, next.map((r) => ({ ...r, service_ids: r.service_ids || [] })));
    return out.push({ line, action: 'created' });
  });
  return out;
}

/** Temps 3 : simulation (rien n'est écrit) ou import. Le rapport donne, par ligne du fichier, l'action et la raison d'un refus. */
function run(user, resource, records, { simulate = false, fileName = null } = {}, channel = 'api') {
  assertAdmin(user);
  resourceOf(resource);
  if (!Array.isArray(records) || records.length === 0) throw new AppError(400, 'IMPORT_FILE', ['vide']);
  if (records.length > 5000) throw new AppError(400, 'IMPORT_TOO_LARGE', ['max_rows: 5000']);
  const lines = resource === 'services' ? importServices(user, records, simulate, channel) : importAgents(user, records, simulate, channel);
  const count = (a) => lines.filter((l) => l.action === a).length;
  const summary = { resource, simulate: !!simulate, total: lines.length, created: count('created'), updated: count('updated'), unchanged: count('unchanged'), skipped: count('skipped'), lines };
  if (!simulate) {
    const details = lines.filter((l) => l.reason || l.warning).map((l) => ({ line: l.line, action: l.action, reason: l.reason || l.warning }));
    const r = getDb().prepare(`INSERT INTO import_runs (resource, file_name, total, created, updated, unchanged, skipped, details_json, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(resource, fileName ? String(fileName).slice(0, 200) : null, summary.total, summary.created, summary.updated, summary.unchanged, summary.skipped, JSON.stringify(details), user.id);
    // Le journal porte les nombres, jamais les noms ni les adresses du fichier.
    logAudit(user.id, 'import.run', 'import', r.lastInsertRowid, { resource, total: summary.total, created: summary.created, updated: summary.updated, skipped: summary.skipped }, channel);
    summary.id = r.lastInsertRowid;
  }
  return summary;
}

function history(user) {
  assertAdmin(user);
  return getDb().prepare(`SELECT r.id, r.resource, r.file_name, r.total, r.created, r.updated, r.unchanged, r.skipped, r.created_at, u.first_name, u.last_name
    FROM import_runs r LEFT JOIN users u ON u.id = r.created_by ORDER BY r.id DESC LIMIT 50`).all();
}

module.exports = { FIELDS, template, analyse, toRecords, run, history };
