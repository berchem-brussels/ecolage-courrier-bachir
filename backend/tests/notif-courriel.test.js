/**
 * Notifications par courriel, version 0.6.5 (CDC CE-141, écart E92). Choix de chaque personne (aucune, immédiate, résumé quotidien) ;
 * vrai envoi par nodemailer contre un faux serveur SMTP ; le courriel ne porte que le numéro, le type, la nature et un lien, jamais
 * l'objet ni l'expéditeur ; une notification lue, devenue invisible, trop ancienne ou antérieure au choix ne part pas ; un refus du
 * serveur se retente ; rien ne part sans messagerie réglée. Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const fakeSmtp = require('./fake-smtp');
const { getDb } = require('../src/database');
const notifyMail = require('../src/services/notify-mail');

const AC = 1;
let srv; let smtp;
let admin; let secAC; let agentA; let agentA2; let agentB; let agentNL;
let svcA; let svcB; let tId; let cId;

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  c.email = email;
  return c;
}
const register = async (subject = 'Objet secret fictif') => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: cId, type_id: tId, subject, received_date: '2026-12-01' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const attribute = async (m, svc) => assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svc, ...(m.attributed ? { reason: 'Réattribution fictive' } : {}) })).status, 200);
const configure = () => admin.put('/api/settings/mail', { transport: 'smtp', smtp_host: '127.0.0.1', smtp_port: smtp.port, smtp_secure: 'aucun', from_address: 'courrier@exemple.test', from_name: 'Courrier fictif' });
const choose = async (c, v) => { const r = await c.put('/api/auth/preferences', { notify_email: v }); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.data; };
const notifsOf = (userId) => getDb().prepare('SELECT id, kind, emailed_at, email_state FROM notifications WHERE user_id = ? ORDER BY id').all(userId);
const sentTo = (email) => smtp.messages.filter((m) => m.to.includes(email));
const reset = () => { smtp.messages.length = 0; };

before(async () => {
  smtp = await fakeSmtp.start();
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', name_nl: 'Dienst A', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', name_nl: 'Dienst B', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentA2 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta2');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  agentNL = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentnl');
  await agentNL.put('/api/auth/preferences', { preferred_lang: 'nl' });
  tId = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande fictive', label_nl: 'Fictieve aanvraag' })).body.data.id;
  cId = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Expéditeurfictif', first_name: 'Marie' })).body.data.id;
});
after(async () => { await srv.stop(); await smtp.close(); });

test('le choix vaut « aucune » par défaut ; il se change, se relit, est contrôlé et entre au journal sans adresse', async () => {
  const me = (await agentA.get('/api/auth/me')).body.data;
  assert.equal(me.notify_email, 'aucune');
  assert.equal(me.mail_ready, false);
  assert.equal((await agentA.put('/api/auth/preferences', { notify_email: 'toujours' })).status, 400);
  assert.equal((await agentA.put('/api/auth/preferences', { notify_email: ['immediate'] })).status, 400);
  const p = await choose(agentA, 'immediate');
  assert.equal(p.notify_email, 'immediate');
  const row = getDb().prepare('SELECT notify_email, notify_email_since FROM users WHERE id = ?').get(agentA.userId);
  assert.equal(row.notify_email, 'immediate');
  assert.match(row.notify_email_since, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  const audit = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'user.notify_email' AND user_id = ?").all(agentA.userId);
  assert.equal(audit.length, 1);
  assert.deepEqual(JSON.parse(audit[0].details_json), { from: 'aucune', to: 'immediate' });
  assert.ok(!audit[0].details_json.includes('@'));
  // Le même choix une seconde fois ne réécrit ni la date ni le journal.
  await choose(agentA, 'immediate');
  assert.equal(getDb().prepare("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'user.notify_email' AND user_id = ?").get(agentA.userId).n, 1);
});

test('sans messagerie réglée, rien ne part et rien n’est marqué', async () => {
  const m = await register();
  await attribute(m, svcA);
  assert.equal(await notifyMail.flush('immediate'), null);
  assert.ok(notifsOf(agentA.userId).every((n) => n.emailed_at === null));
  assert.equal(smtp.messages.length, 0);
});

test('immédiate : un courriel réunit les notifications en attente ; numéro, type, nature, jamais l’objet ni l’expéditeur', async () => {
  assert.equal((await configure()).status, 200);
  assert.equal((await agentA.get('/api/auth/me')).body.data.mail_ready, true);
  reset();
  const m2 = await register('Deuxième objet secret fictif');
  await attribute(m2, svcA);
  const r = await notifyMail.flush('immediate');
  assert.equal(r.users, 1);
  assert.equal(r.sent, 2);
  const mails = sentTo(agentA.email);
  assert.equal(mails.length, 1);
  const msg = mails[0];
  assert.match(msg.subject, /2 notifications/);
  assert.match(msg.text, /Demande fictive/);
  assert.match(msg.text, /Courrier attribué à votre service/);
  assert.ok(msg.text.includes(m2.number));
  for (const secret of ['Objet secret fictif', 'Deuxième objet', 'Expéditeurfictif', 'Marie']) assert.ok(!msg.text.includes(secret) && !msg.subject.includes(secret), secret);
  assert.ok(notifsOf(agentA.userId).every((n) => n.email_state === 'envoye' && n.emailed_at));
  // Personne d'autre : agentA2, du même service, n'a rien choisi.
  assert.equal(sentTo(agentA2.email).length, 0);
  assert.ok(notifsOf(agentA2.userId).every((n) => n.emailed_at === null));
  // Rien ne repart au passage suivant.
  reset();
  const again = await notifyMail.flush('immediate');
  assert.equal(again.sent, 0);
  assert.equal(smtp.messages.length, 0);
  const audit = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'job.notify_email' ORDER BY id DESC LIMIT 1").get();
  assert.ok(!audit.details_json.includes('@') && !audit.details_json.includes(m2.number));
});

test('une notification déjà lue dans la cloche, ou antérieure au choix, ne part pas', async () => {
  reset();
  const m = await register();
  await attribute(m, svcA);
  const [n] = notifsOf(agentA.userId).filter((x) => !x.emailed_at);
  assert.equal((await agentA.post('/api/notifications/read', { ids: [n.id] })).status, 200);
  const r = await notifyMail.flush('immediate');
  assert.equal(r.sent, 0);
  assert.equal(r.ignored, 1);
  assert.equal(notifsOf(agentA.userId).find((x) => x.id === n.id).email_state, 'ignore');
  // agentA2 choisit l'immédiat après coup : ses notifications plus anciennes que son choix restent hors des courriels.
  getDb().prepare("UPDATE notifications SET created_at = datetime('now', '-1 hours') WHERE user_id = ?").run(agentA2.userId);
  await choose(agentA2, 'immediate');
  await notifyMail.flush('immediate');
  assert.equal(sentTo(agentA2.email).length, 0);
  assert.ok(notifsOf(agentA2.userId).every((x) => x.emailed_at === null));
});

test('un courrier que la personne ne voit plus ne part pas ; une notification trop ancienne non plus', async () => {
  reset();
  await choose(agentB, 'immediate');
  const m = await register();
  await attribute(m, svcB);
  await attribute({ ...m, attributed: true }, svcA);
  await notifyMail.flush('immediate');
  assert.equal(sentTo(agentB.email).length, 0, 'courrier passé à un autre service');
  assert.ok(notifsOf(agentB.userId).every((x) => x.email_state === 'ignore'));
  reset();
  const m2 = await register();
  await attribute(m2, svcA);
  const later = new Date(Date.now() + 25 * 3600 * 1000);
  const r = await notifyMail.flush('immediate', later);
  assert.equal(r.sent, 0);
  assert.ok(r.ignored >= 2);
  assert.equal(smtp.messages.length, 0);
});

test('un refus du serveur de messagerie ne marque rien ; le passage suivant envoie', async () => {
  reset();
  const m = await register();
  await attribute(m, svcA);
  smtp.state.reject = true;
  const r = await notifyMail.flush('immediate');
  assert.equal(r.failed, 2, 'agentA et agentA2, une notification chacun');
  assert.ok(notifsOf(agentA.userId).some((x) => x.emailed_at === null));
  smtp.state.reject = false;
  const r2 = await notifyMail.flush('immediate');
  assert.equal(r2.users, 2);
  assert.equal(r2.sent, r.failed);
  assert.equal(sentTo(agentA.email).length, 1);
});

test('résumé quotidien : rien avant 7 h 30, un courriel ensuite, une seule fois par jour, dans la langue de la personne', async () => {
  reset();
  await choose(agentNL, 'quotidien');
  const m = await register();
  await attribute(m, svcB);
  // Instant d'aujourd'hui à l'heure locale voulue de l'instance.
  const at = (hhmm) => {
    const now = new Date();
    const [h, mi] = notifyMail.timeInInstance(now).split(':').map(Number);
    const [th, tm] = hhmm.split(':').map(Number);
    return new Date(now.getTime() + ((th * 60 + tm) - (h * 60 + mi)) * 60000);
  };
  assert.equal(await notifyMail.runDigestOncePerDay(at('06:00'), '2099-01-01'), null);
  assert.equal(await notifyMail.runDigestOncePerDay(at('07:29'), '2099-01-01'), null);
  await notifyMail.flush('immediate');
  assert.equal(sentTo(agentNL.email).length, 0, 'le mode immédiat ne prend pas les personnes au résumé');
  const r = await notifyMail.runDigestOncePerDay(at('07:30'), '2099-01-01');
  assert.equal(r.users, 1);
  assert.equal(sentTo(agentNL.email).length, 1);
  assert.equal(await notifyMail.runDigestOncePerDay(at('09:00'), '2099-01-01'), null, 'déjà fait ce jour-là');
  const msg = sentTo(agentNL.email)[0];
  assert.match(msg.subject, /Briefwisseling: overzicht van de dag/);
  assert.match(msg.text, /Fictieve aanvraag/);
  assert.match(msg.text, /Brief aan uw dienst toegewezen/);
});

test('le texte : lien vers la fiche quand l’adresse publique est réglée ; un pli confidentiel ne montre pas son type', () => {
  const row = { number: 'AC-2026-000099', mail_id: 99, entity_code: 'AC', kind: 'demande_enregistrement', confidentiality: 'confidentiel', label_fr: 'Type révélateur', label_nl: 'Onthullend type' };
  let t = notifyMail.compose([row], 'fr', false);
  assert.ok(!t.text.includes('Type révélateur'));
  assert.match(t.text, /pli confidentiel/);
  assert.match(t.text, /Ouvrez l’application courrier/);
  getDb().prepare("INSERT INTO app_settings (key, value) VALUES ('auth.public_url', 'https://courrier.exemple.test') ON CONFLICT(key) DO UPDATE SET value = excluded.value").run();
  t = notifyMail.compose([{ ...row, confidentiality: 'normal' }], 'nl', false);
  assert.match(t.text, /Onthullend type/);
  assert.match(t.text, /https:\/\/courrier\.exemple\.test\/bannettes\?entite=AC&courrier=99/);
  assert.match(t.subject, /Briefwisseling: melding voor AC-2026-000099/);
});

test('chaque nature de notification de la base a son libellé FR et NL', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'database.js'), 'utf8');
  // Dernière définition de la table des notifications dans les migrations (016) : elle fait foi sur les deux moteurs.
  const defs = [...src.matchAll(/CREATE TABLE notifications\w* \(([\s\S]*?)\n\s*\);/g)];
  const sql = { sql: defs[defs.length - 1][1] };
  const kinds = /kind IN \(([^)]*)\)/.exec(sql.sql)[1].split(',').map((k) => k.trim().replace(/'/g, ''));
  for (const k of kinds) { assert.ok(notifyMail.KIND[k], k); assert.equal(notifyMail.KIND[k].length, 2); }
});
