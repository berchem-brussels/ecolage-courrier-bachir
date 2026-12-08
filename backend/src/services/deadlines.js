/**
 * Délais, jours fériés et échéances du courrier entrant (version 0.6.0, CDC CE-074 à CE-078, CE-125, CP-004, CR-021).
 * Un type de courrier porte un délai de réponse en jours calendrier ou ouvrables et sa référence légale. L'échéance se calcule à
 * l'enregistrement et se garde sur le courrier : une modification ultérieure du délai du type ne touche pas les courriers déjà
 * enregistrés (valeur de l'époque, CP-004). Les jours ouvrables excluent samedi, dimanche, jours fériés et jours de fermeture de
 * l'entité. Un délai en jours calendrier tombant un jour non ouvrable est reporté au jour ouvrable suivant (réglable par entité).
 * Le jour de réception ne compte pas ; le premier jour compté est le lendemain.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const rights = require('../rights');
const access = require('./access');
const { todayInInstance } = require('../instance');

const pad = (n) => String(n).padStart(2, '0');
const toDay = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fromDay = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const addCal = (day, n) => { const d = fromDay(day); d.setUTCDate(d.getUTCDate() + n); return toDay(d); };
const weekday = (day) => fromDay(day).getUTCDay();

/** Dimanche de Pâques (calcul grégorien de Meeus, Jones et Butcher). */
function easter(year) {
  const a = year % 19; const b = Math.floor(year / 100); const c = year % 100;
  const d = Math.floor(b / 4); const e = b % 4; const f = Math.floor((b + 8) / 25); const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30; const i = Math.floor(c / 4); const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7; const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Les dix jours fériés légaux belges d'une année, proposés par défaut à chaque entité (à confirmer par le gestionnaire du registre). */
function legalHolidays(year) {
  const p = easter(year);
  return [
    { day: `${year}-01-01`, label_fr: 'Nouvel An', label_nl: 'Nieuwjaar' },
    { day: addCal(p, 1), label_fr: 'Lundi de Pâques', label_nl: 'Paasmaandag' },
    { day: `${year}-05-01`, label_fr: 'Fête du Travail', label_nl: 'Dag van de Arbeid' },
    { day: addCal(p, 39), label_fr: 'Ascension', label_nl: 'O.L.H. Hemelvaart' },
    { day: addCal(p, 50), label_fr: 'Lundi de Pentecôte', label_nl: 'Pinkstermaandag' },
    { day: `${year}-07-21`, label_fr: 'Fête nationale', label_nl: 'Nationale feestdag' },
    { day: `${year}-08-15`, label_fr: 'Assomption', label_nl: 'O.L.V. Hemelvaart' },
    { day: `${year}-11-01`, label_fr: 'Toussaint', label_nl: 'Allerheiligen' },
    { day: `${year}-11-11`, label_fr: 'Armistice', label_nl: 'Wapenstilstand' },
    { day: `${year}-12-25`, label_fr: 'Noël', label_nl: 'Kerstmis' },
  ];
}

/** Propose les jours fériés légaux d'une année à une entité, une seule fois ; ensuite le gestionnaire les modifie librement. */
function ensureYear(entityId, year) {
  const db = getDb();
  if (db.prepare('SELECT 1 FROM holiday_years WHERE entity_id = ? AND year = ?').get(entityId, year)) return;
  db.transaction(() => {
    for (const h of legalHolidays(year)) {
      db.prepare("INSERT OR IGNORE INTO holidays (entity_id, day, label_fr, label_nl, kind) VALUES (?, ?, ?, ?, 'ferie')").run(entityId, h.day, h.label_fr, h.label_nl);
    }
    db.prepare('INSERT INTO holiday_years (entity_id, year) VALUES (?, ?)').run(entityId, year);
  })();
}

function holidaySet(entityId, fromYear, toYear) {
  for (let y = fromYear; y <= toYear; y++) ensureYear(entityId, y);
  const rows = getDb().prepare('SELECT day FROM holidays WHERE entity_id = ? AND day >= ? AND day <= ?').all(entityId, `${fromYear}-01-01`, `${toYear}-12-31`);
  return new Set(rows.map((r) => r.day));
}

const DEFAULT_SETTINGS = { reminder_days: 3, escalation_days: 2, escalation2_days: 0, rollover: 1 };
function settingsOf(entityId) {
  const r = getDb().prepare('SELECT reminder_days, escalation_days, escalation2_days, rollover FROM entity_deadline_settings WHERE entity_id = ?').get(entityId);
  return { ...DEFAULT_SETTINGS, ...(r || {}) };
}

/** Échéance d'un courrier reçu à la date donnée pour ce type, ou null quand le type n'a pas de délai. */
function computeDue(entityId, typeId, receivedDate) {
  const t = getDb().prepare('SELECT deadline_days, deadline_kind FROM mail_types WHERE id = ?').get(typeId);
  if (!t || !t.deadline_days) return null;
  const y = Number(receivedDate.slice(0, 4));
  const spanYears = Math.ceil((t.deadline_days * 1.6) / 365) + 1;
  const set = holidaySet(entityId, y, y + spanYears);
  const working = (d) => { const w = weekday(d); return w !== 0 && w !== 6 && !set.has(d); };
  if (t.deadline_kind === 'ouvrable') {
    let d = receivedDate;
    for (let n = 0; n < t.deadline_days;) { d = addCal(d, 1); if (working(d)) n += 1; }
    return d;
  }
  let due = addCal(receivedDate, t.deadline_days);
  if (settingsOf(entityId).rollover) while (!working(due)) due = addCal(due, 1);
  return due;
}

const OPEN = ['enregistre', 'en_traitement'];
/** Un courrier est en retard quand son échéance est passée et qu'il n'est ni clos ni annulé. */
const isLate = (m, today = todayInInstance()) => !!(m.due_date && m.due_date < today && OPEN.includes(m.status));
const withLate = (m, today) => ({ ...m, late: isLate(m, today) });

// ---------------------------------------------------------------- jours fériés et réglages (gestionnaire du registre)

function assertManager(user, entityId) {
  if (rights.isAdmin(user) || rights.hasEntityRole(user, entityId, ['gestionnaire'])) return;
  throw new AppError(403, 'FORBIDDEN');
}
function assertReader(user, entityId) {
  if (rights.isAdmin(user) || rights.hasEntityRole(user, entityId, ['secretariat', 'gestionnaire', 'agent', 'chef_service', 'auditeur'])) return;
  throw new AppError(403, 'FORBIDDEN');
}
const entityExists = (id) => { if (!getDb().prepare('SELECT 1 FROM entities WHERE id = ?').get(id)) throw new AppError(409, 'REFERENCE_INVALID'); };

function listHolidays(user, { entity_id: entityId, year }) {
  assertReader(user, entityId);
  entityExists(entityId);
  const y = year || Number(todayInInstance().slice(0, 4));
  ensureYear(entityId, y);
  return getDb().prepare('SELECT id, entity_id, day, label_fr, label_nl, kind FROM holidays WHERE entity_id = ? AND day >= ? AND day <= ? ORDER BY day').all(entityId, `${y}-01-01`, `${y}-12-31`);
}

function createHoliday(user, data, channel = 'api') {
  assertManager(user, data.entity_id);
  entityExists(data.entity_id);
  const y = Number(data.day.slice(0, 4));
  ensureYear(data.entity_id, y);
  if (getDb().prepare('SELECT 1 FROM holidays WHERE entity_id = ? AND day = ?').get(data.entity_id, data.day)) throw new AppError(409, 'HOLIDAY_EXISTS');
  const r = getDb().prepare('INSERT INTO holidays (entity_id, day, label_fr, label_nl, kind, created_by) VALUES (?, ?, ?, ?, ?, ?)')
    .run(data.entity_id, data.day, data.label_fr, data.label_nl || null, data.kind || 'fermeture', user.id);
  logAudit(user.id, 'holiday.create', 'holiday', r.lastInsertRowid, { entity_id: data.entity_id, day: data.day, kind: data.kind || 'fermeture' }, channel);
  return getDb().prepare('SELECT id, entity_id, day, label_fr, label_nl, kind FROM holidays WHERE id = ?').get(r.lastInsertRowid);
}

function deleteHoliday(user, id, channel = 'api') {
  const h = getDb().prepare('SELECT id, entity_id, day FROM holidays WHERE id = ?').get(id);
  if (!h) throw new AppError(404, 'NOT_FOUND');
  assertManager(user, h.entity_id);
  getDb().prepare('DELETE FROM holidays WHERE id = ?').run(id);
  logAudit(user.id, 'holiday.delete', 'holiday', id, { entity_id: h.entity_id, day: h.day }, channel);
  return { id, deleted: true };
}

function getSettings(user, entityId) {
  assertReader(user, entityId);
  entityExists(entityId);
  return { entity_id: entityId, ...settingsOf(entityId) };
}

function updateSettings(user, entityId, data, channel = 'api') {
  assertManager(user, entityId);
  entityExists(entityId);
  const next = { ...settingsOf(entityId), ...data };
  if (data.rollover !== undefined) next.rollover = data.rollover ? 1 : 0;
  getDb().prepare(`INSERT INTO entity_deadline_settings (entity_id, reminder_days, escalation_days, escalation2_days, rollover, updated_by) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(entity_id) DO UPDATE SET reminder_days = excluded.reminder_days, escalation_days = excluded.escalation_days, escalation2_days = excluded.escalation2_days,
      rollover = excluded.rollover, updated_by = excluded.updated_by, updated_at = datetime('now')`)
    .run(entityId, next.reminder_days, next.escalation_days, next.escalation2_days, next.rollover, user.id);
  logAudit(user.id, 'deadline_settings.update', 'entity', entityId, data, channel);
  return { entity_id: entityId, ...settingsOf(entityId) };
}

// ---------------------------------------------------------------- prolongation d'une échéance (CE-078)

/**
 * Prolonge l'échéance d'un courrier avec motif ; la date d'origine reste visible. Registre de l'entité, ou responsable du service
 * traitant. Jamais en arrière, jamais sur un courrier clos ou annulé, jamais sur un courrier que la personne ne lit pas.
 */
function extend(user, id, data, channel = 'api') {
  const db = getDb();
  // Le motif est obligatoire et ne peut pas être fait d'espaces.
  const reason = String(data.reason || '').trim();
  if (!reason) throw new AppError(400, 'VALIDATION', ['reason']);
  const m = db.prepare('SELECT id, number, entity_id, service_id, agent_id, status, processing, confidentiality, due_date, due_original FROM mails WHERE id = ?').get(id);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
  const register = rights.hasEntityRole(user, m.entity_id, ['secretariat', 'gestionnaire']);
  const chef = rights.hasEntityRole(user, m.entity_id, ['chef_service']) && !!m.service_id && access.isMemberOf(user, m.entity_id, m.service_id);
  if (!register && !chef) throw new AppError(403, 'FORBIDDEN');
  const status = access.effectiveStatus(m);
  if (status === 'annule') throw new AppError(409, 'CANCELLED');
  if (status === 'clos') throw new AppError(409, 'CLOSED');
  if (!m.due_date) throw new AppError(409, 'NO_DEADLINE');
  if (data.due_date <= m.due_date) throw new AppError(409, 'DUE_NOT_LATER');
  db.transaction(() => {
    db.prepare("UPDATE mails SET due_date = ?, updated_by = ?, updated_at = datetime('now') WHERE id = ?").run(data.due_date, user.id, id);
    db.prepare('INSERT INTO mail_due_changes (mail_id, from_date, to_date, reason, author_id) VALUES (?, ?, ?, ?, ?)').run(id, m.due_date, data.due_date, reason, user.id);
    // Les rappels et escalades repartent pour la nouvelle échéance.
    db.prepare('DELETE FROM reminder_log WHERE mail_id = ?').run(id);
  })();
  logAudit(user.id, 'mail.due', 'mail', id, { number: m.number, from: m.due_date, to: data.due_date }, channel);
  return { id, due_date: data.due_date, due_original: m.due_original || m.due_date };
}

/** Prolongations d'un courrier, de la plus ancienne à la plus récente (historique de la fiche). */
const changesOf = (mailId) => getDb().prepare(`SELECT c.id, c.from_date, c.to_date, c.reason, c.created_at AS at, u.first_name AS author_first_name, u.last_name AS author_last_name
  FROM mail_due_changes c LEFT JOIN users u ON u.id = c.author_id WHERE c.mail_id = ? ORDER BY c.id`).all(mailId);

module.exports = { easter, legalHolidays, ensureYear, holidaySet, settingsOf, computeDue, isLate, withLate, listHolidays, createHoliday, deleteHoliday, getSettings, updateSettings, extend, changesOf, addCal, OPEN };
