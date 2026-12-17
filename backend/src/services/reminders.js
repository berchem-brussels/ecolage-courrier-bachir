/**
 * Rappels et escalades des échéances (version 0.6.0, CDC CE-076, CE-077, CE-140).
 * Une fois par jour : un rappel part à l'agent nommé et au service traitant « reminder_days » jours avant l'échéance, un second le jour
 * de l'échéance ; un courrier en retard est signalé au responsable du service « escalation_days » jours après l'échéance, puis, si
 * l'entité le règle, au secrétariat « escalation2_days » jours après. Chaque nature ne part qu'une fois par courrier (reminder_log) ;
 * prolonger l'échéance remet le compteur à zéro. Un courrier sans service est signalé au registre. Une notification porte le numéro du
 * courrier et sa nature, jamais l'objet ; la cloche ne la montre qu'à qui voit encore le courrier (CR-008).
 */
const { getDb } = require('../database');
const { logAudit } = require('../audit');
const { todayInInstance, settingsWritten } = require('../instance');
const access = require('./access');
const attribution = require('./attribution');
const notifications = require('./notifications');
const deadlines = require('./deadlines');

/** Responsables d'un service dans l'entité. */
function chefIds(serviceId, entityId) {
  return getDb().prepare(`SELECT u.id FROM users u JOIN user_roles r ON r.user_id = u.id AND r.entity_id = ?
    JOIN user_services us ON us.user_id = u.id AND us.entity_id = r.entity_id AND us.service_id = ?
    WHERE u.is_active = 1 AND r.role = 'chef_service'`).all(entityId, serviceId).map((r) => r.id);
}

/** Qui reçoit le rappel et l'échéance : l'agent nommé et le service traitant ; sans service, le registre. */
function workers(m) {
  const ids = [];
  if (m.agent_id) ids.push(m.agent_id);
  if (m.service_id) ids.push(...attribution.memberIds(m.service_id, m.entity_id));
  return ids.length ? ids : attribution.registerMemberIds(m.entity_id);
}

/** Qui reçoit l'escalade : les responsables du service ; sans responsable ni service, le registre. */
function escalationTargets(m) {
  const chefs = m.service_id ? chefIds(m.service_id, m.entity_id) : [];
  return chefs.length ? chefs : attribution.registerMemberIds(m.entity_id);
}

/**
 * Passe en revue les courriers ouverts qui ont une échéance, à la date donnée, et envoie ce qui est dû. Rend le nombre de
 * notifications créées par nature. Rejouable sans doublon.
 */
function run(today = todayInInstance()) {
  const db = getDb();
  const open = db.prepare(`SELECT m.id, m.entity_id, m.service_id, m.agent_id, m.due_date FROM mails m
    WHERE m.due_date IS NOT NULL AND ${access.STATUS_SQL} IN ('enregistre', 'en_traitement') ORDER BY m.id`).all();
  const logged = db.prepare('SELECT 1 FROM reminder_log WHERE mail_id = ? AND kind = ?');
  const settings = new Map();
  const sent = { rappel: 0, echeance: 0, escalade: 0, escalade_secretariat: 0 };
  const send = (m, kind, ids) => {
    if (logged.get(m.id, kind)) return;
    notifications.notify(ids, m.id, kind, null);
    db.prepare('INSERT INTO reminder_log (mail_id, kind, day) VALUES (?, ?, ?)').run(m.id, kind, today);
    sent[kind] += 1;
  };
  db.transaction(() => {
    for (const m of open) {
      if (!settings.has(m.entity_id)) settings.set(m.entity_id, deadlines.settingsOf(m.entity_id));
      const st = settings.get(m.entity_id);
      if (st.reminder_days > 0 && today < m.due_date && today >= deadlines.addCal(m.due_date, -st.reminder_days)) send(m, 'rappel', workers(m));
      if (today >= m.due_date) send(m, 'echeance', workers(m));
      if (st.escalation_days > 0 && today >= deadlines.addCal(m.due_date, st.escalation_days)) send(m, 'escalade', escalationTargets(m));
      if (st.escalation2_days > 0 && today >= deadlines.addCal(m.due_date, st.escalation2_days)) send(m, 'escalade_secretariat', attribution.registerMemberIds(m.entity_id));
    }
  })();
  return { day: today, ...sent };
}

/** Une exécution par jour : la date de la dernière est gardée dans app_settings ; le serveur appelle cette fonction chaque heure. */
function runOncePerDay(today = todayInInstance(), channel = 'job') {
  const db = getDb();
  const last = db.prepare("SELECT value FROM app_settings WHERE key = 'jobs.reminders.last_day'").get();
  if (last && last.value === today) return null;
  const result = run(today);
  settingsWritten();
  db.prepare("INSERT INTO app_settings (key, value) VALUES ('jobs.reminders.last_day', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')").run(today);
  logAudit(null, 'job.reminders', 'job', null, result, channel);
  return result;
}

module.exports = { run, runOncePerDay, workers, escalationTargets };
