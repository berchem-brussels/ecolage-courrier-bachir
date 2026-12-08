/**
 * Modèles de message par entité et par langue (version 0.6.0, CDC CE-095, CP-003) : accusé de réception, transfert à un autre service ou
 * à l'autre entité, transmission à une autre administration, demande de pièces complémentaires. Le gestionnaire du registre les modifie ;
 * le texte de départ est proposé et se rétablit. Un modèle ne peut citer que les champs prévus pour son usage : un champ inconnu est
 * refusé à l'enregistrement, jamais découvert dans un message envoyé. Une ligne dont un champ est vide disparaît du message.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const rights = require('../rights');

const CODES = ['accuse', 'transfert', 'transmission', 'pieces'];
const LANGS = ['fr', 'nl'];
const BASE = ['entite', 'numero', 'date_reception', 'service', 'contact_service', 'expediteur', 'objet'];
const FIELDS = { accuse: BASE, transfert: [...BASE, 'destinataire'], transmission: [...BASE, 'administration'], pieces: [...BASE, 'pieces'] };

const DEFAULTS = {
  accuse: {
    fr: { subject: 'Accusé de réception de votre courrier ({{numero}})', body: 'Madame, Monsieur,\n\nNous avons bien reçu votre courrier le {{date_reception}}. Il est enregistré sous le numéro {{numero}}.\nObjet : {{objet}}\nIl est confié à : {{service}}\nContact : {{contact_service}}\n\nMerci de rappeler ce numéro dans toute correspondance.\n\nAvec nos salutations distinguées,\n{{entite}}' },
    nl: { subject: 'Ontvangstbevestiging van uw brief ({{numero}})', body: 'Geachte mevrouw, geachte heer,\n\nWij hebben uw brief ontvangen op {{date_reception}}. Hij is geregistreerd onder nummer {{numero}}.\nOnderwerp: {{objet}}\nHij wordt toevertrouwd aan: {{service}}\nContact: {{contact_service}}\n\nGelieve dit nummer te vermelden in alle verdere briefwisseling.\n\nHoogachtend,\n{{entite}}' },
  },
  transfert: {
    fr: { subject: 'Transmission du courrier {{numero}}', body: 'Madame, Monsieur,\n\nNous vous transmettons le courrier enregistré sous le numéro {{numero}} le {{date_reception}} par {{entite}}.\nDestinataire : {{destinataire}}\nExpéditeur : {{expediteur}}\nObjet : {{objet}}\n\nMerci d’en assurer le suivi.\n\nCordialement,\n{{entite}}' },
    nl: { subject: 'Doorsturen van brief {{numero}}', body: 'Geachte mevrouw, geachte heer,\n\nWij sturen u de brief door die onder nummer {{numero}} op {{date_reception}} door {{entite}} werd geregistreerd.\nBestemmeling: {{destinataire}}\nAfzender: {{expediteur}}\nOnderwerp: {{objet}}\n\nGelieve instaan voor de opvolging.\n\nMet vriendelijke groeten,\n{{entite}}' },
  },
  transmission: {
    fr: { subject: 'Votre courrier du {{date_reception}} ({{numero}}) : transmission à {{administration}}', body: 'Madame, Monsieur,\n\nVotre courrier, enregistré sous le numéro {{numero}} le {{date_reception}}, relève de la compétence de {{administration}}. Nous le lui transmettons pour suite voulue.\nObjet : {{objet}}\n\nVous pouvez vous adresser directement à cette administration.\n\nAvec nos salutations distinguées,\n{{entite}}' },
    nl: { subject: 'Uw brief van {{date_reception}} ({{numero}}): doorgestuurd naar {{administration}}', body: 'Geachte mevrouw, geachte heer,\n\nUw brief, geregistreerd onder nummer {{numero}} op {{date_reception}}, valt onder de bevoegdheid van {{administration}}. Wij sturen hem daarheen door voor verder gevolg.\nOnderwerp: {{objet}}\n\nU kunt zich rechtstreeks tot dit bestuur richten.\n\nHoogachtend,\n{{entite}}' },
  },
  pieces: {
    fr: { subject: 'Votre courrier du {{date_reception}} ({{numero}}) : pièces complémentaires', body: 'Madame, Monsieur,\n\nPour traiter votre courrier enregistré sous le numéro {{numero}} le {{date_reception}}, il nous manque : {{pieces}}.\nObjet : {{objet}}\nContact : {{contact_service}}\n\nMerci de nous les faire parvenir en rappelant ce numéro.\n\nAvec nos salutations distinguées,\n{{entite}}' },
    nl: { subject: 'Uw brief van {{date_reception}} ({{numero}}): bijkomende stukken', body: 'Geachte mevrouw, geachte heer,\n\nOm uw brief, geregistreerd onder nummer {{numero}} op {{date_reception}}, te behandelen, ontbreekt ons: {{pieces}}.\nOnderwerp: {{objet}}\nContact: {{contact_service}}\n\nGelieve ze ons te bezorgen met vermelding van dit nummer.\n\nHoogachtend,\n{{entite}}' },
  },
};

const COLUMNS = 'id, entity_id, code, lang, subject, body, updated_at';

const fieldsIn = (text) => [...String(text).matchAll(/\{\{([a-z_]+)\}\}/g)].map((m) => m[1]);

/** Propose le texte de départ des modèles manquants d'une entité ; ne touche jamais un modèle existant. */
function ensure(entityId) {
  const db = getDb();
  for (const code of CODES) for (const lang of LANGS) {
    const d = DEFAULTS[code][lang];
    db.prepare('INSERT OR IGNORE INTO message_templates (entity_id, code, lang, subject, body) VALUES (?, ?, ?, ?, ?)').run(entityId, code, lang, d.subject, d.body);
  }
}

const assertRead = (user, entityId) => {
  if (rights.isAdmin(user) || rights.hasEntityRole(user, entityId, ['secretariat', 'gestionnaire'])) return;
  throw new AppError(403, 'FORBIDDEN');
};
const entityExists = (id) => { if (!getDb().prepare('SELECT 1 FROM entities WHERE id = ?').get(id)) throw new AppError(409, 'REFERENCE_INVALID'); };

function list(user, { entity_id: entityId }) {
  assertRead(user, entityId);
  entityExists(entityId);
  ensure(entityId);
  return getDb().prepare(`SELECT ${COLUMNS} FROM message_templates WHERE entity_id = ? ORDER BY code, lang`).all(entityId)
    .map((t) => ({ ...t, fields: FIELDS[t.code], is_default: t.subject === DEFAULTS[t.code][t.lang].subject && t.body === DEFAULTS[t.code][t.lang].body }));
}

function load(id) {
  const t = getDb().prepare(`SELECT ${COLUMNS} FROM message_templates WHERE id = ?`).get(id);
  if (!t) throw new AppError(404, 'NOT_FOUND');
  return t;
}

/** Modification : gestionnaire du registre ou administrateur. Un champ « {{…}} » inconnu pour ce modèle est refusé, avec son nom. */
function update(user, id, data, channel = 'api') {
  const t = load(id);
  rights.assertTypeManager(user, t.entity_id);
  const subject = String(data.subject ?? t.subject).trim();
  const body = String(data.body ?? t.body).replace(/\r\n/g, '\n').trim();
  if (!subject || !body) throw new AppError(400, 'VALIDATION', ['subject', 'body']);
  const unknown = [...new Set([...fieldsIn(subject), ...fieldsIn(body)].filter((f) => !FIELDS[t.code].includes(f)))];
  if (unknown.length > 0) throw new AppError(400, 'TEMPLATE_FIELD', unknown.map((f) => `{{${f}}}`));
  getDb().prepare("UPDATE message_templates SET subject = ?, body = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(subject, body, user.id, id);
  logAudit(user.id, 'template.update', 'template', id, { entity_id: t.entity_id, code: t.code, lang: t.lang }, channel);
  return list(user, { entity_id: t.entity_id }).find((x) => x.id === id);
}

/** Rétablit le texte de départ du modèle. */
function reset(user, id, channel = 'api') {
  const t = load(id);
  rights.assertTypeManager(user, t.entity_id);
  const d = DEFAULTS[t.code][t.lang];
  getDb().prepare("UPDATE message_templates SET subject = ?, body = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(d.subject, d.body, user.id, id);
  logAudit(user.id, 'template.reset', 'template', id, { entity_id: t.entity_id, code: t.code, lang: t.lang }, channel);
  return list(user, { entity_id: t.entity_id }).find((x) => x.id === id);
}

/** Texte d'un modèle pour une entité et une langue (le texte de départ si le modèle manque). */
function get(entityId, code, lang) {
  ensure(entityId);
  return getDb().prepare(`SELECT ${COLUMNS} FROM message_templates WHERE entity_id = ? AND code = ? AND lang = ?`).get(entityId, code, lang);
}

/** Remplace les champs ; une ligne qui cite un champ vide disparaît tout entière ; les trois sauts de ligne consécutifs se réduisent à deux. */
function fill(text, vars) {
  const out = String(text).split('\n').filter((line) => fieldsIn(line).every((f) => (vars[f] ?? '') !== ''))
    .map((line) => line.replace(/\{\{([a-z_]+)\}\}/g, (_, f) => vars[f] ?? '')).join('\n');
  return out.replace(/\n{3,}/g, '\n\n').trim();
}
const fillSubject = (subject, vars) => String(subject).replace(/\{\{([a-z_]+)\}\}/g, (_, f) => vars[f] ?? '').replace(/\s+/g, ' ').trim();

module.exports = { CODES, LANGS, FIELDS, DEFAULTS, ensure, list, update, reset, get, fill, fillSubject };
