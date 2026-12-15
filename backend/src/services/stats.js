/**
 * Statistiques (CDC CE-126, CL-007) et rapport trimestriel (CE-128), version 0.7.0, étape 20.
 * - Par entité et période (dates de réception pour le courrier entrant, d'envoi pour le sortant), regroupées par service, type, canal,
 *   langue ou mois : courriers reçus, envoyés, délai moyen de traitement (de la réception à la clôture), part clôturée dans le délai, retards
 *   en cours. Des nombres seulement : aucun objet, aucun expéditeur ; un courrier confidentiel compte sans être nommé (CR-008).
 * - Lecture : registre ou auditeur de l'entité, administrateur. Calculs en JavaScript sur les lignes de la période (portable sur les deux
 *   moteurs de base). Export Excel par l'écrivain maison.
 * - Rapport trimestriel : au premier passage d'un nouveau trimestre, chaque responsable de service et le registre de l'entité reçoivent par
 *   courriel les nombres du trimestre écoulé. Éteint par défaut ; l'administrateur l'allume. Rien ne part sans messagerie réglée.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { isAdmin, hasEntityRole, REGISTER_ROLES, assertAdmin } = require('../rights');
const { getSetting, setSetting } = require('../settings');
const { todayInInstance } = require('../instance');
const { buildXlsx } = require('../xlsx-writer');
const mailer = require('./mailer');

const GROUPS = ['service', 'type', 'channel', 'lang', 'month'];
const DAY = 86400000;

function assertRead(user, entityId) {
  if (isAdmin(user)) return;
  if (!hasEntityRole(user, entityId, [...REGISTER_ROLES, 'auditeur'])) throw new AppError(403, 'FORBIDDEN');
}

const days = (a, b) => (Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / DAY;
const round1 = (x) => Math.round(x * 10) / 10;

function compute(entityId, from, to, group, lang = 'fr') {
  if (!GROUPS.includes(group)) throw new AppError(400, 'VALIDATION', ['group']);
  const db = getDb();
  const today = todayInInstance();
  const incoming = db.prepare(`SELECT m.received_date, m.closed_at, m.processing, m.due_date, m.channel, m.lang, m.service_id, m.type_id,
    o.name_fr AS service_fr, o.name_nl AS service_nl, t.label_fr AS type_fr, t.label_nl AS type_nl
    FROM mails m LEFT JOIN org_services o ON o.id = m.service_id LEFT JOIN mail_types t ON t.id = m.type_id
    WHERE m.entity_id = ? AND m.status <> 'annule' AND m.received_date BETWEEN ? AND ?`).all(entityId, from, to);
  const outgoing = db.prepare(`SELECT g.sent_at, g.lang, g.service_id, g.send_mode, o.name_fr AS service_fr, o.name_nl AS service_nl
    FROM outgoing_mails g LEFT JOIN org_services o ON o.id = g.service_id
    WHERE g.entity_id = ? AND g.status = 'envoye' AND substr(g.sent_at, 1, 10) BETWEEN ? AND ?`).all(entityId, from, to);
  const late = db.prepare(`SELECT m.received_date, m.channel, m.lang, m.service_id, m.type_id, m.due_date, o.name_fr AS service_fr, o.name_nl AS service_nl,
    t.label_fr AS type_fr, t.label_nl AS type_nl FROM mails m LEFT JOIN org_services o ON o.id = m.service_id LEFT JOIN mail_types t ON t.id = m.type_id
    WHERE m.entity_id = ? AND m.status <> 'annule' AND m.processing <> 'clos' AND m.due_date IS NOT NULL AND m.due_date < ?`).all(entityId, today);
  const nl = lang === 'nl';
  const keyOf = (r, side) => {
    if (group === 'service') return r.service_id ? `s${r.service_id}` : 's0';
    if (group === 'type') return side === 'out' ? 't-' : (r.type_id ? `t${r.type_id}` : 't0');
    if (group === 'channel') return side === 'out' ? `c-${r.send_mode || 'inconnu'}` : `c${r.channel}`;
    if (group === 'lang') return `l${r.lang}`;
    return `m${String(side === 'out' ? r.sent_at : r.received_date).slice(0, 7)}`;
  };
  const labelOf = (r, side) => {
    if (group === 'service') return r.service_id ? ((nl && r.service_nl) || r.service_fr) : null;
    if (group === 'type') return side === 'out' ? null : ((nl && r.type_nl) || r.type_fr);
    if (group === 'channel') return side === 'out' ? `out:${r.send_mode || 'inconnu'}` : r.channel;
    if (group === 'lang') return r.lang;
    return String(side === 'out' ? r.sent_at : r.received_date).slice(0, 7);
  };
  const rows = new Map();
  const row = (r, side) => {
    const k = keyOf(r, side);
    if (!rows.has(k)) rows.set(k, { key: k, label: labelOf(r, side), received: 0, sent: 0, closed: 0, closed_days: 0, with_due: 0, in_time: 0, late_now: 0 });
    return rows.get(k);
  };
  for (const r of incoming) {
    const x = row(r, 'in');
    x.received += 1;
    if (r.processing === 'clos' && r.closed_at) {
      x.closed += 1;
      x.closed_days += Math.max(0, days(r.received_date, r.closed_at));
      if (r.due_date) { x.with_due += 1; if (r.closed_at.slice(0, 10) <= r.due_date) x.in_time += 1; }
    }
  }
  for (const r of outgoing) row(r, 'out').sent += 1;
  for (const r of late) row(r, 'in').late_now += 1;
  const list = [...rows.values()].map((x) => ({ key: x.key, label: x.label, received: x.received, sent: x.sent, closed: x.closed,
    avg_days: x.closed ? round1(x.closed_days / x.closed) : null, in_time_pct: x.with_due ? Math.round((x.in_time / x.with_due) * 100) : null, late_now: x.late_now }))
    .sort((a, b) => (group === 'month' ? a.key.localeCompare(b.key) : (b.received + b.sent) - (a.received + a.sent)));
  const sum = (f) => list.reduce((n, x) => n + x[f], 0);
  const closedAll = incoming.filter((r) => r.processing === 'clos' && r.closed_at);
  const dueAll = closedAll.filter((r) => r.due_date);
  return {
    entity_id: entityId, from, to, group, rows: list,
    totals: { received: sum('received'), sent: sum('sent'), closed: closedAll.length, late_now: late.length,
      avg_days: closedAll.length ? round1(closedAll.reduce((n, r) => n + Math.max(0, days(r.received_date, r.closed_at)), 0) / closedAll.length) : null,
      in_time_pct: dueAll.length ? Math.round((dueAll.filter((r) => r.closed_at.slice(0, 10) <= r.due_date).length / dueAll.length) * 100) : null },
  };
}

function view(user, { entity_id: entityId, from, to, group = 'service' }) {
  assertRead(user, entityId);
  const year = todayInInstance().slice(0, 4);
  const f = from || `${year}-01-01`;
  const t = to || todayInInstance();
  if (f > t) throw new AppError(400, 'VALIDATION', ['from']);
  return compute(Number(entityId), f, t, group, user.preferred_lang);
}

function exportXlsx(user, q) {
  const s = view(user, q);
  const nl = user.preferred_lang === 'nl';
  const headers = nl ? ['Groep', 'Ontvangen', 'Verzonden', 'Afgesloten', 'Gemiddelde termijn (dagen)', 'Binnen de termijn (%)', 'Nu te laat']
    : ['Groupe', 'Reçus', 'Envoyés', 'Clôturés', 'Délai moyen (jours)', 'Dans le délai (%)', 'En retard aujourd’hui'];
  const rows = s.rows.map((r) => [r.label || (nl ? '(geen)' : '(aucun)'), r.received, r.sent, r.closed, r.avg_days ?? '', r.in_time_pct ?? '', r.late_now]);
  rows.push([nl ? 'Totaal' : 'Total', s.totals.received, s.totals.sent, s.totals.closed, s.totals.avg_days ?? '', s.totals.in_time_pct ?? '', s.totals.late_now]);
  logAudit(user.id, 'stats.export', 'entity', s.entity_id, { from: s.from, to: s.to, group: s.group }, 'api');
  return { buffer: buildXlsx({ sheetName: nl ? 'Statistieken' : 'Statistiques', headers, rows, widths: [36, 10, 10, 10, 18, 16, 18] }), name: `statistiques-${s.from}-${s.to}.xlsx` };
}

// ---------------------------------------------------------------- rapport trimestriel (CE-128)

function quarterOf(date) {
  const y = Number(date.slice(0, 4));
  const q = Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1;
  return { key: `${y}-T${q}`, y, q };
}

function previousQuarter(date) {
  const { y, q } = quarterOf(date);
  const py = q === 1 ? y - 1 : y;
  const pq = q === 1 ? 4 : q - 1;
  const startM = (pq - 1) * 3 + 1;
  const endM = startM + 2;
  const last = new Date(Date.UTC(py, endM, 0)).getUTCDate();
  return { key: `${py}-T${pq}`, from: `${py}-${String(startM).padStart(2, '0')}-01`, to: `${py}-${String(endM).padStart(2, '0')}-${last}` };
}

function reportText(entity, period, s, nl) {
  const L = nl
    ? { t: `Rapport over de post ${entity.code}, ${period.key} (${period.from} tot ${period.to})`, r: 'Ontvangen', e: 'Verzonden', c: 'Afgesloten', d: 'Gemiddelde termijn (dagen)', p: 'Binnen de termijn (%)', l: 'Nu te laat', none: '(zonder dienst)' }
    : { t: `Rapport du courrier ${entity.code}, ${period.key} (du ${period.from} au ${period.to})`, r: 'Reçus', e: 'Envoyés', c: 'Clôturés', d: 'Délai moyen (jours)', p: 'Dans le délai (%)', l: 'En retard aujourd’hui', none: '(sans service)' };
  const line = (label, x) => `${label} : ${L.r} ${x.received}, ${L.e} ${x.sent}, ${L.c} ${x.closed}, ${L.d} ${x.avg_days ?? '-'}, ${L.p} ${x.in_time_pct ?? '-'}, ${L.l} ${x.late_now}`;
  return [L.t, '', line('Total', s.totals), '', ...s.rows.map((r) => line(r.label || L.none, r))].join('\n');
}

/** Envoie le rapport du trimestre écoulé ; « force » rejoue même si le trimestre est déjà envoyé (bouton de l'administrateur). */
async function sendQuarterly({ force = false, today = todayInInstance() } = {}) {
  const period = previousQuarter(today);
  if (!force && (getSetting('stats.quarterly_report') !== '1' || getSetting('stats.last_quarter') === period.key)) return null;
  if (!mailer.isReady()) return { period: period.key, sent: 0, skipped: 'mail_not_ready' };
  const db = getDb();
  let sent = 0;
  for (const e of db.prepare('SELECT id, code FROM entities WHERE is_active = 1').all()) {
    const recipients = db.prepare(`SELECT DISTINCT u.id, u.email, u.preferred_lang FROM user_roles r JOIN users u ON u.id = r.user_id
      WHERE r.entity_id = ? AND r.role IN ('secretariat', 'gestionnaire', 'chef_service') AND u.is_active = 1 AND u.email IS NOT NULL`).all(e.id);
    if (!recipients.length) continue;
    const fr = compute(e.id, period.from, period.to, 'service', 'fr');
    if (fr.totals.received === 0 && fr.totals.sent === 0) continue;
    const nlS = compute(e.id, period.from, period.to, 'service', 'nl');
    for (const u of recipients) {
      const nl = u.preferred_lang === 'nl';
      try {
        await mailer.send({ to: u.email, subject: nl ? `Rapport over de post ${e.code} ${period.key}` : `Rapport du courrier ${e.code} ${period.key}`, text: reportText(e, period, nl ? nlS : fr, nl) });
        sent += 1;
      } catch (err) { console.error('[STATS] Rapport non envoyé :', err.message); }
    }
  }
  setSetting('stats.last_quarter', period.key);
  logAudit(null, 'stats.quarterly', 'settings', null, { period: period.key, sent }, 'job');
  return { period: period.key, sent };
}

function reportSettings(user) {
  assertAdmin(user);
  return { enabled: getSetting('stats.quarterly_report') === '1', last_quarter: getSetting('stats.last_quarter') || null, mail_ready: mailer.isReady(), next: previousQuarter(todayInInstance()).key };
}

function updateReportSettings(user, { enabled }, channel = 'api') {
  assertAdmin(user);
  setSetting('stats.quarterly_report', enabled ? '1' : '0');
  logAudit(user.id, 'stats.report_settings', 'settings', null, { enabled: !!enabled }, channel);
  return reportSettings(user);
}

async function sendNow(user) {
  assertAdmin(user);
  const r = await sendQuarterly({ force: true });
  logAudit(user.id, 'stats.quarterly_now', 'settings', null, r, 'api');
  return r;
}

module.exports = { view, exportXlsx, compute, sendQuarterly, previousQuarter, reportSettings, updateReportSettings, sendNow, GROUPS };
