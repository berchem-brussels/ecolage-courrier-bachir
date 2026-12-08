/**
 * Délais, jours fériés et échéances, version 0.6.0 (CDC CE-074 à CE-078, CE-090, CP-004, CR-021, CR-008).
 * Calendrier légal belge proposé à chaque entité ; délai en jours calendrier (reporté au jour ouvrable suivant) ou ouvrables ;
 * échéance gardée sur le courrier (valeur de l'époque) ; prolongation avec motif, jamais en arrière ; retard, filtres et tri.
 * Les dates de 2026 sont vérifiées au calendrier : Pâques le 5 avril, Ascension le 14 mai, Noël un vendredi. Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const deadlines = require('../src/services/deadlines');
const { todayInInstance } = require('../src/instance');

const AC = 1;
const CPAS = 2;
let srv;
let admin; let secAC; let gestAC; let gestCPAS; let chefA; let agentA; let agentB; let agentCPAS; let aud;
let svcA; let svcB; let cMail; let cNoMail; let tCal30; let tOuv5; let tOuv2; let tNone;
const parse = (r) => JSON.parse(r.body.result.content[0].text).data;

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
const type = async (body) => {
  const r = await gestAC.post('/api/mail-types', { entity_id: AC, ...body });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data.id;
};
const reg = async (o) => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: cMail, type_id: tCal30, subject: 'Objet fictif', ...o });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const get = async (c, id) => (await c.get(`/api/mails/${id}`)).body.data;
const dueOf = async (o) => (await reg(o)).due_date;

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  gestCPAS = await create([{ entity_id: CPAS, role: 'gestionnaire' }], 'gestcpas');
  chefA = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcA] }], 'chefa');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  agentCPAS = await create([{ entity_id: CPAS, role: 'agent', service_ids: [] }], 'agentcpas');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  cMail = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Avec', first_name: 'Courriel', email: 'avec@exemple.test' })).body.data.id;
  cNoMail = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Sans', first_name: 'Courriel' })).body.data.id;
  tCal30 = await type({ label_fr: 'Demande 30 jours', deadline_days: 30, deadline_kind: 'calendrier', legal_ref: 'Référence fictive de 30 jours', ack_required: true });
  tOuv5 = await type({ label_fr: 'Demande 5 ouvrables', deadline_days: 5, deadline_kind: 'ouvrable' });
  tOuv2 = await type({ label_fr: 'Demande 2 ouvrables', deadline_days: 2, deadline_kind: 'ouvrable' });
  tNone = await type({ label_fr: 'Sans délai' });
});
after(() => srv.stop());

// ---------------------------------------------------------------- calendrier

test('Pâques et les dix jours fériés légaux belges de 2026 et 2027', () => {
  assert.equal(deadlines.easter(2026), '2026-04-05');
  assert.equal(deadlines.easter(2027), '2027-03-28');
  assert.deepEqual(deadlines.legalHolidays(2026).map((h) => h.day), ['2026-01-01', '2026-04-06', '2026-05-01', '2026-05-14', '2026-05-25', '2026-07-21', '2026-08-15', '2026-11-01', '2026-11-11', '2026-12-25']);
  assert.deepEqual(deadlines.legalHolidays(2027).map((h) => h.day).slice(0, 5), ['2027-01-01', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-17']);
  assert.ok(deadlines.legalHolidays(2026).every((h) => h.label_fr && h.label_nl));
});

test('chaque entité reçoit les jours fériés une seule fois ; ils se lisent selon le rôle dans l’entité', async () => {
  const a = (await gestAC.get('/api/holidays?entity_id=1&year=2026')).body.data;
  assert.equal(a.length, 10);
  assert.equal((await gestAC.get('/api/holidays?entity_id=1&year=2026')).body.data.length, 10, 'pas de doublon au second appel');
  assert.equal((await secAC.get('/api/holidays?entity_id=1&year=2026')).status, 200);
  assert.equal((await agentA.get('/api/holidays?entity_id=1&year=2026')).status, 200);
  assert.equal((await aud.get('/api/holidays?entity_id=1&year=2026')).status, 200);
  assert.equal((await agentCPAS.get('/api/holidays?entity_id=1&year=2026')).status, 403, 'aucun rôle dans l’AC');
  assert.equal((await gestCPAS.get('/api/holidays?entity_id=2&year=2026')).body.data.length, 10, 'chaque entité a ses propres jours');
  assert.equal((await gestAC.get('/api/holidays?year=2026')).status, 400);
});

test('le gestionnaire ajoute et retire un jour de fermeture ; ni le secrétariat, ni un agent, ni l’autre entité', async () => {
  const body = { entity_id: AC, day: '2026-05-15', label_fr: 'Pont de l’Ascension', label_nl: 'Brugdag', kind: 'fermeture' };
  assert.equal((await secAC.post('/api/holidays', body)).status, 403);
  assert.equal((await agentA.post('/api/holidays', body)).status, 403);
  assert.equal((await gestCPAS.post('/api/holidays', body)).status, 403);
  const r = await gestAC.post('/api/holidays', body);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.data.kind, 'fermeture');
  assert.equal((await gestAC.post('/api/holidays', body)).status, 409, 'jour déjà listé');
  assert.equal((await gestAC.post('/api/holidays', { ...body, day: '15/05/2026' })).status, 400);
  assert.equal((await gestCPAS.del(`/api/holidays/${r.body.data.id}`)).status, 403);
  assert.equal((await agentA.del(`/api/holidays/${r.body.data.id}`)).status, 403);
  assert.equal((await gestAC.del(`/api/holidays/${r.body.data.id}`)).status, 200);
  assert.equal((await gestAC.del(`/api/holidays/${r.body.data.id}`)).status, 404);
  const log = getDb().prepare("SELECT action FROM audit_log WHERE action IN ('holiday.create', 'holiday.delete')").all().map((x) => x.action);
  assert.deepEqual(log, ['holiday.create', 'holiday.delete']);
});

// ---------------------------------------------------------------- calcul de l'échéance

test('délai en jours calendrier : jour de réception exclu ; une échéance un jour non ouvrable passe au jour ouvrable suivant', async () => {
  assert.equal(await dueOf({ received_date: '2026-03-02' }), '2026-04-01', 'mercredi : tel quel');
  assert.equal(await dueOf({ received_date: '2026-03-05' }), '2026-04-07', 'samedi 4 avril, lundi de Pâques 6 avril : mardi 7');
  assert.equal(await dueOf({ received_date: '2026-03-06' }), '2026-04-07', 'dimanche 5 avril, lundi férié : mardi 7');
});

test('le report peut se désactiver par entité', async () => {
  assert.equal((await secAC.put('/api/deadline-settings/1', { rollover: false })).status, 403);
  assert.equal((await gestAC.put('/api/deadline-settings/1', { rollover: false })).status, 200);
  assert.equal(await dueOf({ received_date: '2026-03-05' }), '2026-04-04', 'samedi, sans report');
  assert.equal((await gestAC.put('/api/deadline-settings/1', { rollover: true })).body.data.rollover, 1);
  assert.equal(await dueOf({ received_date: '2026-03-05' }), '2026-04-07');
});

test('délai en jours ouvrables : week-ends, jours fériés et jours de fermeture exclus, y compris à cheval sur deux années', async () => {
  assert.equal(await dueOf({ received_date: '2026-05-08', type_id: tOuv5 }), '2026-05-18', 'jeudi 14 férié');
  const h = (await gestAC.post('/api/holidays', { entity_id: AC, day: '2026-05-15', label_fr: 'Pont', kind: 'fermeture' })).body.data;
  assert.equal(await dueOf({ received_date: '2026-05-08', type_id: tOuv5 }), '2026-05-19', 'vendredi 15 fermé');
  await gestAC.del(`/api/holidays/${h.id}`);
  assert.equal(await dueOf({ received_date: '2026-05-08', type_id: tOuv5 }), '2026-05-18', 'rétabli');
  // Les courriers de fin d'année ne s'enregistrent pas avant leur date (DATE_FUTURE) : le calcul se vérifie sur le service.
  assert.equal(deadlines.computeDue(AC, tOuv2, '2026-12-23'), '2026-12-28', '24 puis 28 : Noël et week-end exclus');
  assert.equal(deadlines.computeDue(AC, tOuv2, '2026-12-30'), '2027-01-04', 'jeudi 31 (1), vendredi 1er janvier férié, week-end, lundi 4 (2)');
  assert.equal(deadlines.computeDue(AC, tOuv2, '2027-03-26'), '2027-03-31', 'vendredi 26 mars 2027 : lundi 29 de Pâques férié, puis mardi 30 (1) et mercredi 31 (2)');
});

test('sans délai : pas d’échéance ; l’accusé de réception suit le type et l’adresse de l’expéditeur', async () => {
  const none = await reg({ type_id: tNone, received_date: '2026-03-02' });
  assert.equal(none.due_date, null);
  assert.equal(none.due_original, null);
  assert.equal(none.ack_status, null);
  assert.equal((await reg({ received_date: '2026-03-02' })).ack_status, 'a_envoyer');
  assert.equal((await reg({ received_date: '2026-03-02', sender_contact_id: cNoMail })).ack_status, 'sans_adresse');
  assert.equal((await reg({ type_id: tOuv5, received_date: '2026-03-02' })).ack_status, null, 'ce type ne prévoit pas d’accusé');
});

test('la référence légale et le délai du type se lisent et se corrigent ; valeurs hors limite refusées', async () => {
  const t = (await gestAC.get(`/api/mail-types/${tCal30}`)).body.data;
  assert.deepEqual([t.deadline_days, t.deadline_kind, t.legal_ref, t.ack_required], [30, 'calendrier', 'Référence fictive de 30 jours', 1]);
  assert.equal((await gestAC.put(`/api/mail-types/${tCal30}`, { deadline_days: 0 })).status, 400);
  assert.equal((await gestAC.put(`/api/mail-types/${tCal30}`, { deadline_days: 4000 })).status, 400);
  assert.equal((await gestAC.put(`/api/mail-types/${tCal30}`, { deadline_kind: 'lundi' })).status, 400);
  assert.equal((await agentA.put(`/api/mail-types/${tCal30}`, { deadline_days: 10 })).status, 403);
});

test('valeur de l’époque (CP-004) : changer le délai du type ne touche pas les courriers déjà enregistrés', async () => {
  const before0 = await reg({ received_date: '2026-03-02' });
  assert.equal((await gestAC.put(`/api/mail-types/${tCal30}`, { deadline_days: 10 })).status, 200);
  assert.equal((await get(secAC, before0.id)).due_date, '2026-04-01', 'inchangée');
  assert.equal(await dueOf({ received_date: '2026-03-02' }), '2026-03-12', 'le nouveau délai vaut pour les nouveaux');
  assert.equal((await gestAC.put(`/api/mail-types/${tCal30}`, { deadline_days: 30 })).status, 200);
});

test('changer le type d’un courrier recalcule l’échéance tant qu’elle n’a pas été prolongée', async () => {
  const m = await reg({ received_date: '2026-05-08' });
  assert.equal(m.due_date, '2026-06-08', '30 jours : lundi 8 juin');
  assert.equal((await secAC.put(`/api/mails/${m.id}`, { type_id: tOuv5 })).status, 200);
  const g = await get(secAC, m.id);
  assert.equal(g.due_date, '2026-05-18');
  assert.equal(g.due_original, '2026-05-18');
  assert.equal((await secAC.put(`/api/mails/${m.id}`, { type_id: tNone })).status, 200);
  assert.equal((await get(secAC, m.id)).due_date, null, 'plus de délai : plus d’échéance');
  const p = await reg({ received_date: '2026-05-08' });
  assert.equal((await secAC.put(`/api/mails/${p.id}/due`, { due_date: '2026-07-01', reason: 'Dossier complexe' })).status, 200);
  assert.equal((await secAC.put(`/api/mails/${p.id}`, { type_id: tOuv5 })).status, 200);
  assert.equal((await get(secAC, p.id)).due_date, '2026-07-01', 'une prolongation décidée reste');
});

// ---------------------------------------------------------------- prolongation (CE-078)

test('prolongation : le registre et le responsable du service traitant, avec motif ; l’agent non ; la date d’origine reste', async () => {
  const m = await reg({ received_date: '2026-05-08' });
  assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcA })).status, 200);
  const body = { due_date: '2026-06-30', reason: 'Pièces attendues du citoyen' };
  assert.equal((await agentA.put(`/api/mails/${m.id}/due`, body)).status, 403, 'un agent ne prolonge pas');
  assert.equal((await agentB.put(`/api/mails/${m.id}/due`, body)).status, 403);
  assert.equal((await aud.put(`/api/mails/${m.id}/due`, body)).status, 403);
  assert.equal((await gestCPAS.put(`/api/mails/${m.id}/due`, body)).status, 403);
  assert.equal((await chefA.put(`/api/mails/${m.id}/due`, { due_date: '2026-06-30' })).status, 400, 'motif obligatoire');
  assert.equal((await chefA.put(`/api/mails/${m.id}/due`, { due_date: '2026-06-30', reason: '   ' })).status, 400);
  const r = await chefA.put(`/api/mails/${m.id}/due`, body);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.data.due_date, r.body.data.due_original], ['2026-06-30', '2026-06-08']);
  const g = await get(secAC, m.id);
  assert.deepEqual([g.due_date, g.due_original], ['2026-06-30', '2026-06-08']);
  const ev = (await agentA.get(`/api/mails/${m.id}`)).body.data.timeline.filter((e) => e.type === 'echeance');
  assert.equal(ev.length, 1, 'le service traitant lit la prolongation et son motif');
  assert.deepEqual([ev[0].from_date, ev[0].to_date, ev[0].reason], ['2026-06-08', '2026-06-30', 'Pièces attendues du citoyen']);
  assert.equal((await secAC.put(`/api/mails/${m.id}/due`, { due_date: '2026-07-31', reason: 'Seconde prolongation' })).status, 200);
  assert.equal((await get(secAC, m.id)).due_original, '2026-06-08', 'toujours l’origine');
  const audit = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'mail.due'").all().map((x) => x.details_json).join(' ');
  assert.match(audit, /"from":"2026-06-08","to":"2026-06-30"/);
  assert.ok(!audit.includes('Pièces attendues'), 'le motif ne s’écrit pas au journal');
});

test('le droit « prolonger » n’est annoncé qu’à qui peut vraiment le faire', async () => {
  const m = await reg({ received_date: '2026-05-08' });
  assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcA })).status, 200);
  const rights = async (c) => (await get(c, m.id)).rights.extend_due;
  assert.equal(await rights(secAC), true);
  assert.equal(await rights(gestAC), true);
  assert.equal(await rights(chefA), true);
  assert.equal(await rights(agentA), false, 'l’agent lit, ne prolonge pas');
  const none = await reg({ type_id: tNone, received_date: '2026-05-08' });
  assert.equal((await get(secAC, none.id)).rights.extend_due, false, 'sans échéance');
  getDb().prepare("UPDATE mails SET processing = 'clos' WHERE id = ?").run(m.id);
  assert.equal(await rights(secAC), false, 'clos');
});

test('prolongation refusée : en arrière, à la même date, sans échéance, courrier clos, annulé, ou courrier que la personne ne lit pas', async () => {
  const m = await reg({ received_date: '2026-05-08' });
  assert.equal((await secAC.put(`/api/mails/${m.id}/due`, { due_date: '2026-06-08', reason: 'Même jour' })).status, 409);
  assert.equal((await secAC.put(`/api/mails/${m.id}/due`, { due_date: '2026-05-01', reason: 'Arrière' })).status, 409);
  assert.equal((await secAC.put(`/api/mails/${m.id}/due`, { due_date: 'demain', reason: 'Format' })).status, 400);
  const none = await reg({ type_id: tNone, received_date: '2026-05-08' });
  assert.equal((await secAC.put(`/api/mails/${none.id}/due`, { due_date: '2026-06-08', reason: 'Rien' })).status, 409);
  getDb().prepare("UPDATE mails SET processing = 'clos' WHERE id = ?").run(m.id);
  assert.equal((await secAC.put(`/api/mails/${m.id}/due`, { due_date: '2026-07-08', reason: 'Clos' })).status, 409);
  const n = await reg({ received_date: '2026-05-08' });
  assert.equal((await secAC.del(`/api/mails/${n.id}`, { reason: 'Essai' })).status, 200);
  assert.equal((await secAC.put(`/api/mails/${n.id}/due`, { due_date: '2026-07-08', reason: 'Annulé' })).status, 409);
  const r = await reg({ received_date: '2026-05-08', confidentiality: 'restreint', designee_ids: [agentA.userId] });
  assert.equal((await secAC.put(`/api/mails/${r.id}/attribution`, { service_id: svcA })).status, 200);
  assert.equal((await chefA.put(`/api/mails/${r.id}/due`, { due_date: '2026-07-08', reason: 'Non désigné' })).status, 403, 'le responsable ne lit pas ce courrier restreint');
  assert.equal((await secAC.put(`/api/mails/${r.id}/due`, { due_date: '2026-07-08', reason: 'Registre' })).status, 200);
});

test('prolonger remet les rappels et escalades à zéro', async () => {
  const m = await reg({ received_date: '2026-05-08' });
  getDb().prepare("INSERT INTO reminder_log (mail_id, kind, day) VALUES (?, 'rappel', '2026-06-05'), (?, 'echeance', '2026-06-08')").run(m.id, m.id);
  assert.equal((await secAC.put(`/api/mails/${m.id}/due`, { due_date: '2026-07-08', reason: 'Nouvelle date' })).status, 200);
  assert.equal(getDb().prepare('SELECT COUNT(*) AS n FROM reminder_log WHERE mail_id = ?').get(m.id).n, 0);
});

// ---------------------------------------------------------------- retard, filtres, tri

test('un courrier est en retard quand l’échéance est passée et qu’il n’est ni clos ni annulé ; liste, filtre et fiche concordent', async () => {
  const today = todayInInstance();
  const old = await reg({ received_date: deadlines.addCal(today, -90) });
  const fresh = await reg({ received_date: today });
  const closed = await reg({ received_date: deadlines.addCal(today, -90) });
  const cancelled = await reg({ received_date: deadlines.addCal(today, -90) });
  getDb().prepare("UPDATE mails SET processing = 'clos' WHERE id = ?").run(closed.id);
  await secAC.del(`/api/mails/${cancelled.id}`, { reason: 'Essai' });
  assert.equal((await get(secAC, old.id)).late, true);
  assert.equal((await get(secAC, fresh.id)).late, false);
  assert.equal((await get(secAC, closed.id)).late, false);
  assert.equal((await get(secAC, cancelled.id)).late, false);
  const late = (await secAC.get('/api/mails?entity_id=1&late=1&limit=200')).body.data;
  assert.ok(late.some((x) => x.id === old.id));
  assert.ok(late.every((x) => x.late === true), 'le filtre ne rend que des courriers en retard');
  assert.ok(!late.some((x) => [fresh.id, closed.id, cancelled.id].includes(x.id)));
  assert.equal((await secAC.get('/api/mails?entity_id=1&late=0')).status, 400);
});

test('filtres par plage d’échéance et tri par échéance : sans échéance toujours en dernier', async () => {
  const x = await reg({ received_date: '2026-09-01' });
  assert.equal(x.due_date, '2026-10-01');
  const range = (await secAC.get('/api/mails?entity_id=1&due_from=2026-09-25&due_to=2026-10-10')).body.data;
  assert.ok(range.some((m) => m.id === x.id));
  assert.ok(range.every((m) => m.due_date >= '2026-09-25' && m.due_date <= '2026-10-10'), 'seules les échéances de la plage');
  for (const order of ['asc', 'desc']) {
    const rows = (await secAC.get(`/api/mails?entity_id=1&sort=due&order=${order}&limit=200`)).body.data;
    const firstNull = rows.findIndex((m) => m.due_date === null);
    assert.ok(firstNull > 0);
    assert.ok(rows.slice(firstNull).every((m) => m.due_date === null), `${order} : les courriers sans échéance viennent à la suite`);
    const dates = rows.slice(0, firstNull).map((m) => m.due_date);
    assert.deepEqual(dates, [...dates].sort((a, b) => (order === 'asc' ? a.localeCompare(b) : b.localeCompare(a))));
  }
});

test('l’export CSV porte l’échéance et le retard', async () => {
  const today = todayInInstance();
  await reg({ received_date: deadlines.addCal(today, -90), subject: 'Retard exporté' });
  const csv = String((await secAC.get('/api/mails/export?format=csv&entity_id=1&q=Retard%20export')).raw);
  const lines = csv.replace(/^\uFEFF/, '').trim().split('\r\n');
  assert.ok(lines[0].includes('"Échéance";"En retard"'));
  assert.match(lines[1], /"\d{4}-\d{2}-\d{2}";"Oui"/);
});

// ---------------------------------------------------------------- réglages d'entité

test('réglages de délais : valeurs par défaut, lecture par tout rôle de l’entité, écriture par le gestionnaire seulement, bornes', async () => {
  const d = (await agentA.get('/api/deadline-settings/1')).body.data;
  assert.deepEqual([d.reminder_days, d.escalation_days, d.escalation2_days, d.rollover], [3, 2, 0, 1]);
  assert.equal((await agentCPAS.get('/api/deadline-settings/1')).status, 403);
  assert.equal((await agentA.put('/api/deadline-settings/1', { reminder_days: 5 })).status, 403);
  assert.equal((await gestCPAS.put('/api/deadline-settings/1', { reminder_days: 5 })).status, 403);
  const u = await gestAC.put('/api/deadline-settings/1', { reminder_days: 5, escalation_days: 3, escalation2_days: 10 });
  assert.equal(u.status, 200);
  assert.deepEqual([u.body.data.reminder_days, u.body.data.escalation_days, u.body.data.escalation2_days], [5, 3, 10]);
  assert.equal((await gestAC.put('/api/deadline-settings/1', { reminder_days: 99 })).status, 400);
  assert.equal((await gestAC.put('/api/deadline-settings/1', { escalation_days: -1 })).status, 400);
  assert.equal((await gestAC.put('/api/deadline-settings/1', { inconnu: 1 })).status, 400);
  const cp = (await gestCPAS.get('/api/deadline-settings/2')).body.data;
  assert.deepEqual([cp.reminder_days, cp.escalation_days], [3, 2], 'chaque entité a ses propres réglages');
  await gestAC.put('/api/deadline-settings/1', { reminder_days: 3, escalation_days: 2, escalation2_days: 0 });
});

// ---------------------------------------------------------------- assistants

test('MCP : jours fériés, réglages et prolongation suivent les mêmes droits', async () => {
  const h = parse(await gestAC.mcp('tools/call', { name: 'list_holidays', arguments: { entity_id: 1, year: 2026 } }));
  assert.equal(h.length >= 10, true);
  const c = parse(await gestAC.mcp('tools/call', { name: 'create_holiday', arguments: { entity_id: 1, day: '2026-09-28', label_fr: 'Fermeture fictive' } }));
  assert.equal(c.kind, 'fermeture');
  const forbidden = await secAC.mcp('tools/call', { name: 'create_holiday', arguments: { entity_id: 1, day: '2026-09-29', label_fr: 'Refusé' } });
  assert.match(JSON.stringify(forbidden.body), /FORBIDDEN|interdit|autoris/i);
  parse(await gestAC.mcp('tools/call', { name: 'delete_holiday', arguments: { id: c.id } }));
  const s = parse(await gestAC.mcp('tools/call', { name: 'update_deadline_settings', arguments: { entity_id: 1, reminder_days: 4 } }));
  assert.equal(s.reminder_days, 4);
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'get_deadline_settings', arguments: { entity_id: 1 } })).reminder_days, 4);
  await gestAC.put('/api/deadline-settings/1', { reminder_days: 3 });
  const m = await reg({ received_date: '2026-05-08' });
  const e = parse(await secAC.mcp('tools/call', { name: 'extend_mail_due', arguments: { id: m.id, due_date: '2026-09-01', reason: 'Par assistant' } }));
  assert.equal(e.due_date, '2026-09-01');
  assert.equal(e.due_original, '2026-06-08');
});
