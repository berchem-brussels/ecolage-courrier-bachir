/**
 * Modèles de message, accusé de réception et messagerie sortante, version 0.6.0 (CDC CE-090, CE-091, CE-095, CL-005, CR-021).
 * Texte tiré du modèle de l'entité dans la langue de l'expéditeur ; un envoi réel par nodemailer contre un faux serveur SMTP ; lettre PDF
 * pour l'envoi postal ; registre de l'entité seulement ; mot de passe chiffré et jamais renvoyé ; aucune adresse ni texte au journal.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const fakeSmtp = require('./fake-smtp');
const { getDb } = require('../src/database');

const AC = 1;
const CPAS = 2;
let srv; let smtp;
let admin; let secAC; let gestAC; let gestCPAS; let agentA; let aud; let secCPAS;
let svcA; let tAck; let tNoAck; let cMail; let cNL; let cNoMail; let cOrg;
const parse = (r) => JSON.parse(r.body.result.content[0].text).data;
const rawParse = (r) => JSON.parse(r.body.result.content[0].text);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
const reg = async (o) => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: cMail, type_id: tAck, subject: 'Demande de prime fictive', received_date: '2026-06-01', ...o });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const attribute = async (m, svc = svcA) => assert.equal((await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svc })).status, 200);
const configure = (extra = {}) => admin.put('/api/settings/mail', { transport: 'smtp', smtp_host: '127.0.0.1', smtp_port: smtp.port, smtp_secure: 'aucun', smtp_user: 'compte-fictif', smtp_password: 'mot-de-passe-smtp-fictif', from_address: 'courrier@exemple.test', from_name: 'Courrier fictif', ...extra });

before(async () => {
  smtp = await fakeSmtp.start();
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service des Finances', name_nl: 'Dienst Financiën', entity_ids: [AC], contact: 'Tél. 02 000 00 00 (fictif)' })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  gestCPAS = await create([{ entity_id: CPAS, role: 'gestionnaire' }], 'gestcpas');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  tAck = (await gestAC.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande avec accusé', ack_required: true })).body.data.id;
  tNoAck = (await gestAC.post('/api/mail-types', { entity_id: AC, label_fr: 'Sans accusé' })).body.data.id;
  cMail = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Dupont', first_name: 'Marie', email: 'marie@exemple.test', street: 'Rue Fictive 1', postal_code: '1082', city: 'Berchem-Sainte-Agathe', country: 'Belgique' })).body.data.id;
  cNL = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Peeters', first_name: 'Jan', email: 'jan@exemple.test', lang: 'nl' })).body.data.id;
  cNoMail = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Sansmail', first_name: 'Paul', street: 'Rue Sans Courriel 2', postal_code: '1000', city: 'Bruxelles' })).body.data.id;
  cOrg = (await secAC.post('/api/contacts', { kind: 'organisation', name: 'Société Fictive SA', email: 'societe@exemple.test' })).body.data.id;
});
after(async () => { await srv.stop(); await smtp.close(); });

// ---------------------------------------------------------------- contact du service et de l'entité

test('le contact d’un service et celui d’une entité se saisissent et se lisent', async () => {
  const s = (await admin.get(`/api/services/${svcA}`)).body.data;
  assert.equal(s.contact, 'Tél. 02 000 00 00 (fictif)');
  assert.equal((await admin.put(`/api/services/${svcA}`, { contact: 'x'.repeat(301) })).status, 400);
  assert.equal((await admin.put('/api/entities/1', { contact: 'Accueil : 02 111 11 11 (fictif)' })).status, 200);
  assert.equal((await admin.get('/api/entities/1')).body.data.contact, 'Accueil : 02 111 11 11 (fictif)');
});

// ---------------------------------------------------------------- modèles

test('chaque entité reçoit ses huit modèles de départ (quatre usages, deux langues) ; lecture par le registre seulement', async () => {
  const l = (await gestAC.get('/api/message-templates?entity_id=1')).body.data;
  assert.equal(l.length, 8);
  assert.deepEqual([...new Set(l.map((t) => t.code))].sort(), ['accuse', 'pieces', 'transfert', 'transmission']);
  assert.ok(l.every((t) => t.is_default && t.subject && t.body && Array.isArray(t.fields)));
  assert.equal((await gestAC.get('/api/message-templates?entity_id=1')).body.data.length, 8, 'pas de doublon');
  assert.equal((await secAC.get('/api/message-templates?entity_id=1')).status, 200);
  assert.equal((await agentA.get('/api/message-templates?entity_id=1')).status, 403);
  assert.equal((await aud.get('/api/message-templates?entity_id=1')).status, 403);
  assert.equal((await gestCPAS.get('/api/message-templates?entity_id=1')).status, 403);
  assert.equal((await gestCPAS.get('/api/message-templates?entity_id=2')).body.data.length, 8, 'l’autre entité a les siens');
  assert.equal((await gestAC.get('/api/message-templates')).status, 400);
  assert.deepEqual(l.find((t) => t.code === 'accuse').fields.includes('pieces'), false, 'le champ « pieces » ne concerne pas l’accusé');
  assert.ok(l.find((t) => t.code === 'pieces').fields.includes('pieces'));
});

test('modifier un modèle : le gestionnaire seulement ; un champ inconnu est refusé et nommé ; rétablir le texte de départ', async () => {
  const t = (await gestAC.get('/api/message-templates?entity_id=1')).body.data.find((x) => x.code === 'accuse' && x.lang === 'fr');
  const body = 'Bonjour,\nVotre courrier {{numero}} du {{date_reception}} est bien reçu.\n{{entite}}';
  assert.equal((await secAC.put(`/api/message-templates/${t.id}`, { subject: 'Reçu {{numero}}', body })).status, 403, 'le secrétariat lit, ne modifie pas');
  assert.equal((await agentA.put(`/api/message-templates/${t.id}`, { subject: 'x', body })).status, 403);
  assert.equal((await gestCPAS.put(`/api/message-templates/${t.id}`, { subject: 'x', body })).status, 403, 'autre entité');
  const bad = await gestAC.put(`/api/message-templates/${t.id}`, { subject: 'Reçu {{numero}}', body: 'Texte {{numero}} et {{pieces}} et {{inconnu}}' });
  assert.equal(bad.status, 400);
  assert.match(JSON.stringify(bad.body.details), /\{\{pieces\}\}/);
  assert.match(JSON.stringify(bad.body.details), /\{\{inconnu\}\}/);
  assert.equal((await gestAC.put(`/api/message-templates/${t.id}`, { subject: '   ', body })).status, 400);
  assert.equal((await gestAC.put(`/api/message-templates/${t.id}`, { subject: 'Reçu {{numero}}', body, extra: 1 })).status, 400);
  const ok = await gestAC.put(`/api/message-templates/${t.id}`, { subject: 'Reçu {{numero}}', body });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.is_default, false);
  const m = await reg({});
  assert.match((await secAC.get(`/api/mails/${m.id}/message?code=accuse&lang=fr`)).body.data.body, /est bien reçu/);
  const back = await gestAC.del(`/api/message-templates/${t.id}`);
  assert.equal(back.status, 200);
  assert.equal(back.body.data.is_default, true);
  assert.doesNotMatch((await secAC.get(`/api/mails/${m.id}/message?code=accuse&lang=fr`)).body.data.body, /est bien reçu/);
  const log = getDb().prepare("SELECT details_json FROM audit_log WHERE action LIKE 'template.%'").all().map((r) => r.details_json).join(' ');
  assert.ok(!log.includes('Bonjour'), 'le texte du modèle ne s’écrit pas au journal');
});

// ---------------------------------------------------------------- aperçu et langue

test('accusé : numéro, date, service, contact du service, expéditeur ; l’objet pour un courrier normal ; lignes vides retirées', async () => {
  const m = await reg({});
  await attribute(m);
  const p = (await secAC.get(`/api/mails/${m.id}/message`)).body.data;
  assert.equal(p.lang, 'fr');
  assert.ok(p.subject.includes(m.number));
  for (const part of [m.number, '01/06/2026', 'Service des Finances', 'Tél. 02 000 00 00 (fictif)', 'Demande de prime fictive']) assert.ok(p.body.includes(part), part);
  assert.equal(p.to, 'marie@exemple.test');
  assert.equal(p.sender_name, 'Marie Dupont');
  assert.deepEqual(p.address, ['Rue Fictive 1', '1082 Berchem-Sainte-Agathe', 'Belgique']);
  assert.deepEqual([p.can_pdf, p.can_email, p.mail_ready, p.ack_status], [true, false, false, 'a_envoyer']);
  const free = await reg({});
  const q = (await secAC.get(`/api/mails/${free.id}/message`)).body.data;
  assert.ok(!q.body.includes('Il est confié à'), 'sans service, la ligne disparaît');
  assert.ok(q.body.includes('Contact : Accueil : 02 111 11 11 (fictif)'), 'sans service, le contact de l’entité sert de repli');
  assert.ok(!/\{\{|\}\}/.test(q.body + q.subject), 'aucun champ non rempli');
});

test('langue de l’accusé : celle du courrier reçu, sinon celle du contact, sinon le français ; modifiable à l’appel', async () => {
  const nl = await reg({ lang: 'nl', sender_contact_id: cNL });
  await attribute(nl);
  const p = (await secAC.get(`/api/mails/${nl.id}/message`)).body.data;
  assert.equal(p.lang, 'nl');
  assert.match(p.body, /Geachte mevrouw/);
  assert.ok(p.body.includes('Dienst Financiën'), 'le service dans sa langue');
  const other = await reg({ lang: 'autre', sender_contact_id: cNL });
  assert.equal((await secAC.get(`/api/mails/${other.id}/message`)).body.data.lang, 'nl', 'courrier d’une autre langue : langue du contact');
  const fr = await reg({ lang: 'autre', sender_contact_id: cMail });
  assert.equal((await secAC.get(`/api/mails/${fr.id}/message`)).body.data.lang, 'fr');
  assert.equal((await secAC.get(`/api/mails/${fr.id}/message?lang=nl`)).body.data.lang, 'nl', 'choix de l’agent');
  assert.equal((await secAC.get(`/api/mails/${fr.id}/message?lang=en`)).status, 400);
  const org = await reg({ sender_contact_id: cOrg });
  assert.equal((await secAC.get(`/api/mails/${org.id}/message`)).body.data.sender_name, 'Société Fictive SA');
});

test('un courrier restreint ou un pli confidentiel ne cite jamais son objet dans le message', async () => {
  const r = await reg({ confidentiality: 'restreint', designee_ids: [agentA.userId], subject: 'Objet restreint fictif' });
  const p = (await secAC.get(`/api/mails/${r.id}/message`)).body.data;
  assert.ok(!p.body.includes('Objet restreint fictif') && !p.subject.includes('Objet restreint fictif'));
  assert.ok(p.body.includes(r.number));
  const pli = await reg({ confidentiality: 'confidentiel', designee_ids: [agentA.userId] });
  const q = (await secAC.get(`/api/mails/${pli.id}/message`)).body.data;
  assert.ok(!q.body.includes('Pli confidentiel remis fermé'));
});

test('autres modèles : transfert, transmission et pièces complémentaires avec leurs champs ; une ligne sans valeur disparaît', async () => {
  const m = await reg({});
  const t = (await secAC.get(`/api/mails/${m.id}/message?code=transfert&destinataire=${encodeURIComponent('Service Population')}`)).body.data;
  assert.ok(t.body.includes('Destinataire : Service Population'));
  const t0 = (await secAC.get(`/api/mails/${m.id}/message?code=transfert`)).body.data;
  assert.ok(!t0.body.includes('Destinataire :'));
  const tr = (await secAC.get(`/api/mails/${m.id}/message?code=transmission&administration=${encodeURIComponent('la Région')}`)).body.data;
  assert.ok(tr.subject.includes('transmission à la Région'));
  const pi = (await secAC.get(`/api/mails/${m.id}/message?code=pieces&pieces=${encodeURIComponent('une copie de la carte d’identité')}`)).body.data;
  assert.ok(pi.body.includes('il nous manque : une copie de la carte d’identité'));
  assert.equal((await secAC.get(`/api/mails/${m.id}/message?code=inconnu`)).status, 400);
  assert.equal((await secAC.get(`/api/mails/${m.id}/message?pieces=${'x'.repeat(501)}`)).status, 400);
});

test('aperçu : registre de l’entité seulement ; un agent, un auditeur, l’autre entité et l’administrateur sans rôle sont refusés', async () => {
  const m = await reg({});
  await attribute(m);
  for (const c of [agentA, aud, secCPAS, gestCPAS, admin]) assert.equal((await c.get(`/api/mails/${m.id}/message`)).status, 403);
  assert.equal((await gestAC.get(`/api/mails/${m.id}/message`)).status, 200);
  assert.equal((await secAC.get('/api/mails/999999/message')).status, 404);
});

// ---------------------------------------------------------------- réglages de la messagerie

test('réglages : administrateur seulement ; le mot de passe est chiffré en base et jamais renvoyé ; vide, il est conservé', async () => {
  assert.equal((await secAC.get('/api/settings/mail')).status, 403);
  assert.equal((await gestAC.put('/api/settings/mail', { transport: 'smtp' })).status, 403);
  const before0 = (await admin.get('/api/settings/mail')).body.data;
  assert.deepEqual([before0.transport, before0.ready, before0.password_set], ['aucun', false, false]);
  assert.equal((await configure({ from_address: 'pas une adresse' })).status, 400);
  assert.equal((await configure({ smtp_port: 70000 })).status, 400);
  assert.equal((await configure({ smtp_secure: 'ssl' })).status, 400);
  const r = await configure();
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.data.transport, r.body.data.ready, r.body.data.password_set], ['smtp', true, true]);
  assert.ok(!JSON.stringify(r.body).includes('mot-de-passe-smtp-fictif'), 'le mot de passe ne revient jamais');
  const stored = getDb().prepare("SELECT value FROM app_settings WHERE key = 'mail.smtp_password'").get().value;
  assert.ok(stored.startsWith('enc:') && !stored.includes('mot-de-passe-smtp-fictif'));
  assert.equal((await admin.put('/api/settings/mail', { smtp_password: '' })).body.data.password_set, true, 'vide : conservé');
  const log = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'settings.mail'").all().map((x) => x.details_json).join(' ');
  assert.ok(!log.includes('mot-de-passe-smtp-fictif') && log.includes('***'));
});

test('« Tester » envoie un vrai message au faux serveur avec les identifiants réglés ; une panne se dit sans détail technique', async () => {
  smtp.messages.length = 0; smtp.logins.length = 0;
  assert.equal((await secAC.post('/api/settings/mail/test', {})).status, 403);
  assert.equal((await admin.post('/api/settings/mail/test', { to: 'pas-une-adresse' })).status, 400);
  const r = await admin.post('/api/settings/mail/test', { to: 'dest@exemple.test' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(smtp.messages.length, 1);
  assert.deepEqual(smtp.messages[0].to, ['dest@exemple.test']);
  assert.equal(smtp.messages[0].from, 'courrier@exemple.test');
  assert.match(smtp.messages[0].subject, /essai/i);
  assert.deepEqual(smtp.logins[0], { user: 'compte-fictif', pass: 'mot-de-passe-smtp-fictif' });
  smtp.state.reject = true;
  const bad = await admin.post('/api/settings/mail/test', { to: 'dest@exemple.test' });
  assert.equal(bad.status, 502);
  assert.equal(bad.body.code, 'MAIL_SEND_FAILED');
  assert.ok(!JSON.stringify(bad.body).includes('refused') && !JSON.stringify(bad.body).includes('550'));
  smtp.state.reject = false;
});

test('messagerie : une pièce jointe n’est jamais un chemin de fichier, seulement un contenu en mémoire', async () => {
  const mailer = require('../src/services/mailer');
  smtp.messages.length = 0;
  await assert.rejects(mailer.send({ to: 'x@exemple.test', subject: 'Essai', text: 'x', attachments: [{ filename: 'passwd', content: '/etc/passwd' }] }), (e) => e.status === 500 || e.code === 'INTERNAL');
  await assert.rejects(mailer.send({ to: 'x@exemple.test', subject: 'Essai', text: 'x', attachments: [{ filename: 'x', path: '/etc/passwd' }] }));
  assert.equal(smtp.messages.length, 0, 'rien n’est parti');
  await mailer.send({ to: 'x@exemple.test', subject: 'Essai', text: 'x', attachments: [{ filename: 'a.pdf', content: Buffer.from('%PDF-'), contentType: 'application/pdf' }] });
  assert.equal(smtp.messages.length, 1);
});

// ---------------------------------------------------------------- envoi de l'accusé

test('envoi par courriel : message reçu avec le bon texte, une seule fois, état et date notés, rien de sensible au journal', async () => {
  smtp.messages.length = 0;
  const m = await reg({});
  await attribute(m);
  const p = (await secAC.get(`/api/mails/${m.id}/message`)).body.data;
  assert.equal(p.can_email, true);
  const r = await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'email' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.data.ack_status, !!r.body.data.ack_at], ['envoye', true]);
  assert.equal(smtp.messages.length, 1);
  const got = smtp.messages[0];
  assert.deepEqual(got.to, ['marie@exemple.test']);
  assert.equal(got.subject, p.subject);
  assert.equal(got.text, p.body, 'le message reçu est exactement l’aperçu');
  assert.ok(got.text.includes(m.number) && got.text.includes('é'), 'accents conservés');
  assert.equal((await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'email' })).status, 409);
  assert.equal((await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'poste' })).status, 409, 'une fois par courrier');
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.ack_status, 'envoye');
  const log = getDb().prepare("SELECT details_json FROM audit_log WHERE action = 'mail.ack'").all().map((x) => x.details_json).join(' ');
  assert.ok(log.includes('email') && !log.includes('marie@exemple.test') && !log.includes('Merci de rappeler'));
});

test('envoi refusé : sans adresse, sans messagerie réglée, par un agent, courrier annulé ; une panne ne change pas l’état', async () => {
  const nm = await reg({ sender_contact_id: cNoMail });
  assert.equal(nm.ack_status, 'sans_adresse');
  assert.equal((await secAC.post(`/api/mails/${nm.id}/ack/send`, { channel: 'email' })).status, 409);
  const m = await reg({});
  assert.equal((await agentA.post(`/api/mails/${m.id}/ack/send`, { channel: 'email' })).status, 403);
  assert.equal((await aud.post(`/api/mails/${m.id}/ack/send`, { channel: 'email' })).status, 403);
  assert.equal((await secCPAS.post(`/api/mails/${m.id}/ack/send`, { channel: 'email' })).status, 403);
  assert.equal((await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'fax' })).status, 400);
  smtp.state.reject = true;
  const f = await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'email' });
  assert.equal(f.status, 502);
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.ack_status, 'a_envoyer', 'l’échec ne marque rien comme envoyé');
  smtp.state.reject = false;
  assert.equal((await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'email' })).status, 200, 'réessai possible');
  const x = await reg({});
  await secAC.del(`/api/mails/${x.id}`, { reason: 'Essai' });
  assert.equal((await secAC.post(`/api/mails/${x.id}/ack/send`, { channel: 'email' })).status, 409);
  await admin.put('/api/settings/mail', { transport: 'aucun' });
  const y = await reg({});
  assert.equal((await secAC.post(`/api/mails/${y.id}/ack/send`, { channel: 'email' })).status, 409);
  assert.equal((await secAC.get(`/api/mails/${y.id}/message`)).body.data.can_email, false);
  await configure();
});

test('accusé postal : « poste » note que la lettre est partie ; une fois par courrier', async () => {
  const m = await reg({ sender_contact_id: cNoMail });
  const r = await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'poste' });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.ack_status, 'pdf');
  assert.equal((await secAC.post(`/api/mails/${m.id}/ack/send`, { channel: 'poste' })).status, 409);
});

// ---------------------------------------------------------------- lettre PDF

test('lettre PDF : un vrai PDF, nommé d’après le numéro, dans la langue demandée, pour le registre seulement', async () => {
  const m = await reg({});
  await attribute(m);
  const r = await secAC.get(`/api/mails/${m.id}/ack.pdf`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /application\/pdf/);
  assert.match(r.headers.get('content-disposition'), new RegExp(`filename="accuse-${m.number}\\.pdf"`));
  assert.equal(r.buffer.subarray(0, 5).toString(), '%PDF-');
  assert.ok(r.buffer.length > 1500);
  assert.equal(r.buffer.subarray(-6).toString().includes('%%EOF'), true);
  const nl = await secAC.get(`/api/mails/${m.id}/ack.pdf?lang=nl`);
  assert.equal(nl.status, 200);
  assert.notDeepEqual(nl.buffer, r.buffer);
  assert.equal((await agentA.get(`/api/mails/${m.id}/ack.pdf`)).status, 403);
  assert.equal((await secCPAS.get(`/api/mails/${m.id}/ack.pdf`)).status, 403);
  assert.equal((await secAC.get(`/api/mails/${m.id}/ack.pdf?lang=fr&x=1`)).status, 400);
});

// ---------------------------------------------------------------- assistants

test('MCP : aperçu, PDF, envoi, modèles et réglages suivent les mêmes droits', async () => {
  smtp.messages.length = 0;
  const m = await reg({});
  await attribute(m);
  const p = parse(await secAC.mcp('tools/call', { name: 'preview_mail_message', arguments: { id: m.id } }));
  assert.ok(p.body.includes(m.number));
  const pdf = parse(await secAC.mcp('tools/call', { name: 'get_mail_ack_pdf', arguments: { id: m.id } }));
  assert.equal(Buffer.from(pdf.content_base64, 'base64').subarray(0, 4).toString(), '%PDF');
  assert.equal(pdf.filename, `accuse-${m.number}.pdf`);
  assert.match(JSON.stringify((await agentA.mcp('tools/call', { name: 'preview_mail_message', arguments: { id: m.id } })).body), /FORBIDDEN|interdit|autoris/i);
  const sent = parse(await secAC.mcp('tools/call', { name: 'send_mail_ack', arguments: { id: m.id, channel: 'email' } }));
  assert.equal(sent.ack_status, 'envoye');
  assert.equal(smtp.messages.length, 1);
  const again = rawParse(await secAC.mcp('tools/call', { name: 'send_mail_ack', arguments: { id: m.id, channel: 'email' } }));
  assert.equal(again.code, 'ACK_ALREADY_SENT');
  const tpls = parse(await gestAC.mcp('tools/call', { name: 'list_message_templates', arguments: { entity_id: 1 } }));
  assert.equal(tpls.length, 8);
  const bad = rawParse(await gestAC.mcp('tools/call', { name: 'update_message_template', arguments: { id: tpls[0].id, subject: 'S', body: 'Corps {{inconnu}}' } }));
  assert.equal(bad.code, 'TEMPLATE_FIELD');
  assert.equal(parse(await gestAC.mcp('tools/call', { name: 'reset_message_template', arguments: { id: tpls[0].id } })).is_default, true);
  assert.equal(parse(await admin.mcp('tools/call', { name: 'get_mail_settings', arguments: {} })).password_set, true);
  assert.ok(!JSON.stringify(await admin.mcp('tools/call', { name: 'get_mail_settings', arguments: {} })).includes('mot-de-passe-smtp-fictif'));
  assert.equal(rawParse(await secAC.mcp('tools/call', { name: 'get_mail_settings', arguments: {} })).code, 'FORBIDDEN');
  smtp.messages.length = 0;
  assert.equal(parse(await admin.mcp('tools/call', { name: 'test_mail_settings', arguments: { to: 'mcp@exemple.test' } })).sent, true);
  assert.equal(smtp.messages.length, 1);
  assert.equal(parse(await admin.mcp('tools/call', { name: 'update_mail_settings', arguments: { from_name: 'Autre nom' } })).from_name, 'Autre nom');
});
