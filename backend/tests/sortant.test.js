/**
 * Courrier sortant, version 0.6.0 (CDC CE-013, CE-014, CE-100 à CE-106, CR-008, CR-021). Brouillon sans numéro, réponse liée, circuit de
 * validation (vide par défaut), numéro de départ attribué à la validation seulement et sans trou, envoi réel par courriel avec la lettre PDF en
 * pièce jointe, courrier d'entrée « répondu », droits par rôle. Données fictives fabriquées ici.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { startServer, client } = require('./helpers');
const fakeSmtp = require('./fake-smtp');
const { getDb } = require('../src/database');
const { todayInInstance } = require('../src/instance');

const AC = 1;
const CPAS = 2;
let srv; let smtp; let YEAR;
let admin; let secAC; let gestAC; let chefA; let agentA; let agentA2; let agentB; let chefB; let aud; let secCPAS; let agentCPAS;
let svcA; let svcB; let svcCPAS; let cMail; let cNoMail; let cNL; let typeId;
const parse = (r) => JSON.parse(r.body.result.content[0].text);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
const draft = async (c, o = {}) => {
  const r = await c.post('/api/outgoing', { entity_id: AC, recipient_contact_id: cMail, subject: 'Objet fictif', body: 'Texte de la lettre fictive.', ...o });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const incoming = async ({ service = svcA, ...o } = {}) => {
  const r = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: cMail, type_id: typeId, subject: 'Question du citoyen', received_date: '2026-06-01', sender_reference: 'REF-123', ...o });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const m = r.body.data;
  if (service !== null) await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: service });
  return m;
};
const get = async (c, id) => (await c.get(`/api/outgoing/${id}`)).body.data;
const configureSmtp = () => admin.put('/api/settings/mail', { transport: 'smtp', smtp_host: '127.0.0.1', smtp_port: smtp.port, smtp_secure: 'aucun', smtp_user: 'compte', smtp_password: 'secret-fictif', from_address: 'courrier@exemple.test', from_name: 'Courrier fictif' });
const seqOf = (n) => Number(n.split('-').pop());

before(async () => {
  smtp = await fakeSmtp.start();
  srv = await startServer();
  YEAR = Number(todayInInstance().slice(0, 4));
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  svcCPAS = (await admin.post('/api/services', { name_fr: 'Service CPAS fictif', entity_ids: [CPAS] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  chefA = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcA] }], 'chefa');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentA2 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta2');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  chefB = await create([{ entity_id: AC, role: 'chef_service', service_ids: [svcB] }], 'chefb');
  aud = await create([{ entity_id: AC, role: 'auditeur' }], 'aud');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  agentCPAS = await create([{ entity_id: CPAS, role: 'agent', service_ids: [svcCPAS] }], 'agentcpas');
  typeId = (await gestAC.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande' })).body.data.id;
  cMail = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Dupont', first_name: 'Marie', email: 'marie@exemple.test', street: 'Rue Fictive 1', postal_code: '1082', city: 'Berchem-Sainte-Agathe', lang: 'fr' })).body.data.id;
  cNoMail = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Sansmail', first_name: 'Paul' })).body.data.id;
  cNL = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Peeters', first_name: 'Jan', email: 'jan@exemple.test', lang: 'nl' })).body.data.id;
});
after(async () => { await srv.stop(); await smtp.close(); });

// ---------------------------------------------------------------- brouillon

test('un agent crée un brouillon sans numéro, dans son service ; le registre peut n’en choisir aucun', async () => {
  const d = await draft(agentA);
  assert.deepEqual([d.status, d.number, d.service_id, d.author_id, d.lang, d.in_reply_to], ['brouillon', null, svcA, agentA.userId, 'fr', null]);
  assert.equal(d.rights.edit && d.rights.submit && d.rights.abandon, true);
  assert.equal(d.timeline[0].type, 'creation');
  const r = await draft(secAC);
  assert.equal(r.service_id, null);
  assert.equal((await draft(agentB)).service_id, svcB, 'son propre service par défaut');
});

test('création refusée : sans destinataire ni objet, contact inconnu, service d’autrui, auditeur, autre entité, champs inconnus', async () => {
  const post = (c, b) => c.post('/api/outgoing', b);
  assert.equal((await post(agentA, { entity_id: AC, subject: 'Sans destinataire' })).status, 400);
  assert.equal((await post(agentA, { entity_id: AC, recipient_contact_id: cMail })).status, 400, 'objet obligatoire');
  assert.equal((await post(agentA, { entity_id: AC, recipient_contact_id: cMail, subject: '   ' })).status, 400);
  assert.equal((await post(agentA, { recipient_contact_id: cMail, subject: 'Sans entité' })).status, 400);
  assert.equal((await post(agentA, { entity_id: AC, recipient_contact_id: 999999, subject: 'x' })).status, 409);
  assert.equal((await post(agentA, { entity_id: AC, recipient_contact_id: cMail, subject: 'x', service_id: svcB })).status, 403, 'le service d’un autre');
  assert.equal((await post(agentA, { entity_id: AC, recipient_contact_id: cMail, subject: 'x', service_id: svcCPAS })).status, 409, 'un service qui ne sert pas cette entité');
  assert.equal((await post(aud, { entity_id: AC, recipient_contact_id: cMail, subject: 'x' })).status, 403);
  assert.equal((await post(agentCPAS, { entity_id: AC, recipient_contact_id: cMail, subject: 'x' })).status, 403);
  assert.equal((await post(agentA, { entity_id: AC, recipient_contact_id: cMail, subject: 'x', inconnu: 1 })).status, 400);
  assert.equal((await post(agentA, { entity_id: AC, recipient_contact_id: cMail, subject: 'x', lang: 'en' })).status, 400);
});

test('réponse liée : le destinataire, la langue, la référence et l’objet sont repris ; le service du courrier d’entrée si la personne en est membre', async () => {
  const m = await incoming({ lang: 'nl', sender_contact_id: cNL, sender_reference: 'KENMERK-9' });
  const r = await agentA.post('/api/outgoing', { in_reply_to: m.id, body: 'Antwoord.' });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const d = r.body.data;
  assert.deepEqual([d.recipient_contact_id, d.lang, d.your_reference, d.subject, d.service_id, d.in_reply_to, d.in_reply_to_number, d.entity_id], [cNL, 'nl', 'KENMERK-9', 'Question du citoyen', svcA, m.id, m.number, AC]);
  const o = await agentA.post('/api/outgoing', { in_reply_to: m.id, subject: 'Autre objet', lang: 'fr' });
  assert.deepEqual([o.body.data.subject, o.body.data.lang], ['Autre objet', 'fr'], 'les choix de la personne priment');
});

test('réponse liée refusée : courrier que la personne ne lit pas, annulé, restreint non désigné ; un pli ne livre pas son objet', async () => {
  const m = await incoming();
  assert.equal((await agentB.post('/api/outgoing', { in_reply_to: m.id })).status, 403, 'le service B ne lit pas ce courrier');
  assert.equal((await agentB.post('/api/outgoing', { in_reply_to: 999999 })).status, 404);
  const x = await incoming();
  assert.equal((await secAC.del(`/api/mails/${x.id}`, { reason: 'Essai' })).status, 200);
  assert.equal((await secAC.post('/api/outgoing', { in_reply_to: x.id })).status, 409, 'courrier annulé');
  const r = await incoming({ confidentiality: 'restreint', designee_ids: [agentA.userId] });
  assert.equal((await agentA2.post('/api/outgoing', { in_reply_to: r.id })).status, 403, 'restreint : seul le désigné lit, donc répond');
  assert.equal((await agentA.post('/api/outgoing', { in_reply_to: r.id })).status, 201);
  const pli = await incoming({ confidentiality: 'confidentiel', designee_ids: [agentA.userId], service: null });
  const sansObjet = await secAC.post('/api/outgoing', { in_reply_to: pli.id });
  assert.equal(sansObjet.status, 400, 'l’objet d’un pli n’est pas repris : à écrire');
  const ok = await secAC.post('/api/outgoing', { in_reply_to: pli.id, subject: 'Votre pli' });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.data.subject, 'Votre pli', 'l’objet écrit par la personne, jamais l’objet fixe du pli');
  assert.equal((await secAC.post('/api/outgoing', { in_reply_to: m.id, entity_id: CPAS })).status, 409, 'entité incohérente');
});

// ---------------------------------------------------------------- lecture et modification

test('qui lit et qui modifie : l’auteur et le registre modifient ; le service lit ; un autre service et un auditeur n’en savent rien', async () => {
  const d = await draft(agentA);
  assert.equal((await agentA2.get(`/api/outgoing/${d.id}`)).status, 200, 'même service : lit');
  assert.equal((await get(agentA2, d.id)).rights.edit, false);
  assert.equal((await agentA2.put(`/api/outgoing/${d.id}`, { body: 'Non' })).status, 403);
  for (const c of [agentB, aud, agentCPAS, secCPAS]) assert.equal((await c.get(`/api/outgoing/${d.id}`)).status, 404, 'on ne révèle pas son existence');
  const ed = await agentA.put(`/api/outgoing/${d.id}`, { subject: 'Objet corrigé', body: 'Nouveau texte', signer: 'Le Secrétaire', your_reference: 'R-1', lang: 'nl' });
  assert.equal(ed.status, 200, JSON.stringify(ed.body));
  assert.deepEqual([ed.body.data.subject, ed.body.data.body, ed.body.data.signer, ed.body.data.your_reference, ed.body.data.lang], ['Objet corrigé', 'Nouveau texte', 'Le Secrétaire', 'R-1', 'nl']);
  assert.equal((await secAC.put(`/api/outgoing/${d.id}`, { body: 'Le registre corrige' })).status, 200);
  assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { subject: '   ' })).status, 400);
  assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { service_id: svcB })).status, 403);
  assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { recipient_contact_id: 999999 })).status, 409);
  assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { statut: 'valide' })).status, 400, 'jamais le statut par ce chemin');
});

// ---------------------------------------------------------------- validation sans circuit (par défaut)

test('sans circuit : soumettre valide tout de suite et attribue le numéro de départ ; le brouillon n’en consomme pas', async () => {
  const a = await draft(agentA);
  const aband = await draft(agentA);
  assert.equal((await agentA.post(`/api/outgoing/${aband.id}/abandon`, { reason: 'Sans suite' })).status, 200);
  const v = await agentA.post(`/api/outgoing/${a.id}/submit`, {});
  assert.equal(v.status, 200, JSON.stringify(v.body));
  assert.equal(v.body.data.status, 'valide');
  assert.match(v.body.data.number, new RegExp(`^D-AC-${YEAR}-\\d{6}$`));
  const b = await draft(agentA);
  const w = await agentA.post(`/api/outgoing/${b.id}/submit`, {});
  assert.equal(seqOf(w.body.data.number), seqOf(v.body.data.number) + 1, 'registre sans trou : ni brouillon ni abandon ne consomment un numéro');
  assert.deepEqual(v.body.data.timeline.map((e) => e.type).reverse(), ['creation', 'validation']);
});

test('un texte vide ne se valide pas ; un courrier validé ne se modifie plus et ne se soumet pas une seconde fois', async () => {
  const e = await draft(agentA, { body: '' });
  assert.equal((await agentA.post(`/api/outgoing/${e.id}/submit`, {})).status, 400);
  assert.equal((await get(agentA, e.id)).status, 'brouillon');
  const d = await draft(agentA);
  await agentA.post(`/api/outgoing/${d.id}/submit`, {});
  assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { body: 'Trop tard' })).status, 409);
  assert.equal((await agentA.post(`/api/outgoing/${d.id}/submit`, {})).status, 409);
  assert.equal((await agentA.post(`/api/outgoing/${d.id}/abandon`, { reason: 'Trop tard' })).status, 409);
  assert.equal((await secAC.post(`/api/outgoing/${d.id}/validate`, {})).status, 409, 'déjà validé');
});

test('la numérotation est propre à chaque entité et à chaque année', async () => {
  const ac = await draft(secAC);
  const cp = (await secCPAS.post('/api/outgoing', { entity_id: CPAS, recipient_contact_id: cMail, subject: 'Courrier du CPAS', body: 'Texte' })).body.data;
  const nAc = (await secAC.post(`/api/outgoing/${ac.id}/submit`, {})).body.data.number;
  const nCp = (await secCPAS.post(`/api/outgoing/${cp.id}/submit`, {})).body.data.number;
  assert.match(nAc, /^D-AC-/);
  assert.match(nCp, new RegExp(`^D-CPAS-${YEAR}-000001$`));
  assert.ok(getDb().prepare('SELECT COUNT(*) AS n FROM outgoing_mails WHERE number IS NOT NULL').get().n >= 3);
  const dup = getDb().prepare('SELECT number, COUNT(*) AS n FROM outgoing_mails WHERE number IS NOT NULL GROUP BY number HAVING COUNT(*) > 1').all();
  assert.deepEqual(dup, [], 'jamais deux courriers sous le même numéro');
});

// ---------------------------------------------------------------- avec circuit de validation

test('réglage du circuit : le gestionnaire seulement ; lisible par les rôles de l’entité', async () => {
  assert.equal((await agentA.get('/api/outgoing-settings/1')).body.data.validation_required, false, 'vide par défaut');
  assert.equal((await secAC.put('/api/outgoing-settings/1', { validation_required: true })).status, 403);
  assert.equal((await agentA.put('/api/outgoing-settings/1', { validation_required: true })).status, 403);
  assert.equal((await gestAC.put('/api/outgoing-settings/2', { validation_required: true })).status, 403, 'autre entité');
  assert.equal((await aud.get('/api/outgoing-settings/1')).status, 403);
  assert.equal((await gestAC.put('/api/outgoing-settings/1', { validation_required: 'oui' })).status, 400);
  assert.equal((await gestAC.put('/api/outgoing-settings/1', { validation_required: true })).body.data.validation_required, true);
  assert.equal((await gestAC.put('/api/outgoing-settings/1', { validation_required: false })).body.data.validation_required, false);
});

test('avec circuit : soumettre met « en validation » sans numéro ; le responsable du service ou le registre valide ; pas l’auteur simple, pas un autre service', async () => {
  await gestAC.put('/api/outgoing-settings/1', { validation_required: true });
  try {
    const d = await draft(agentA);
    const s = await agentA.post(`/api/outgoing/${d.id}/submit`, {});
    assert.equal(s.status, 200);
    assert.deepEqual([s.body.data.status, s.body.data.number], ['en_validation', null]);
    assert.equal(s.body.data.rights.validate, false, 'l’auteur simple ne valide pas son courrier');
    assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { body: 'Modifié en validation' })).status, 409, 'plus modifiable pendant la validation');
    assert.equal((await agentA.post(`/api/outgoing/${d.id}/validate`, {})).status, 403);
    assert.equal((await agentA2.post(`/api/outgoing/${d.id}/validate`, {})).status, 403, 'un collègue non responsable');
    assert.equal((await chefB.post(`/api/outgoing/${d.id}/validate`, {})).status, 404, 'le responsable d’un autre service ne le voit même pas');
    assert.equal((await aud.post(`/api/outgoing/${d.id}/validate`, {})).status, 404);
    const ok = await chefA.post(`/api/outgoing/${d.id}/validate`, {});
    assert.equal(ok.status, 200, JSON.stringify(ok.body));
    assert.deepEqual([ok.body.data.status, !!ok.body.data.number], ['valide', true]);
    assert.deepEqual(ok.body.data.timeline.map((e) => e.type).reverse(), ['creation', 'soumission', 'validation']);
    const e2 = await draft(agentA);
    await agentA.post(`/api/outgoing/${e2.id}/submit`, {});
    assert.equal((await secAC.post(`/api/outgoing/${e2.id}/validate`, {})).status, 200, 'le registre valide aussi');
  } finally { await gestAC.put('/api/outgoing-settings/1', { validation_required: false }); }
});

test('renvoi en brouillon : motif obligatoire, visible, et le brouillon se corrige puis se soumet de nouveau', async () => {
  await gestAC.put('/api/outgoing-settings/1', { validation_required: true });
  try {
    const d = await draft(agentA);
    await agentA.post(`/api/outgoing/${d.id}/submit`, {});
    assert.equal((await chefA.post(`/api/outgoing/${d.id}/return`, {})).status, 400);
    assert.equal((await chefA.post(`/api/outgoing/${d.id}/return`, { reason: '   ' })).status, 400);
    assert.equal((await agentA.post(`/api/outgoing/${d.id}/return`, { reason: 'Je ne peux pas' })).status, 403);
    const r = await chefA.post(`/api/outgoing/${d.id}/return`, { reason: 'Reformuler le second paragraphe' });
    assert.equal(r.status, 200);
    assert.deepEqual([r.body.data.status, r.body.data.return_reason, r.body.data.number], ['brouillon', 'Reformuler le second paragraphe', null]);
    assert.equal(r.body.data.timeline[0].type, 'renvoi');
    assert.equal(r.body.data.timeline[0].reason, 'Reformuler le second paragraphe');
    assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { body: 'Paragraphe reformulé' })).status, 200);
    assert.equal((await agentA.post(`/api/outgoing/${d.id}/submit`, {})).body.data.status, 'en_validation');
    assert.equal((await get(agentA, d.id)).return_reason, null, 'le motif d’un renvoi disparaît à la nouvelle soumission');
  } finally { await gestAC.put('/api/outgoing-settings/1', { validation_required: false }); }
});

test('un courrier sans service (rédigé par le registre) est validé tout de suite, même avec circuit : il n’a pas de responsable', async () => {
  await gestAC.put('/api/outgoing-settings/1', { validation_required: true });
  try {
    const d = await draft(secAC);
    assert.equal((await secAC.post(`/api/outgoing/${d.id}/submit`, {})).body.data.status, 'valide');
  } finally { await gestAC.put('/api/outgoing-settings/1', { validation_required: false }); }
});

test('abandon : brouillon seulement, motif obligatoire, auteur ou registre ; sans numéro ; plus rien après', async () => {
  const d = await draft(agentA);
  assert.equal((await agentA.post(`/api/outgoing/${d.id}/abandon`, {})).status, 400);
  assert.equal((await agentA2.post(`/api/outgoing/${d.id}/abandon`, { reason: 'Pas le mien' })).status, 403);
  assert.equal((await agentB.post(`/api/outgoing/${d.id}/abandon`, { reason: 'x' })).status, 404);
  const a = await agentA.post(`/api/outgoing/${d.id}/abandon`, { reason: 'Plus nécessaire' });
  assert.deepEqual([a.body.data.status, a.body.data.number, a.body.data.abandon_reason], ['abandonne', null, 'Plus nécessaire']);
  assert.equal((await agentA.post(`/api/outgoing/${d.id}/submit`, {})).status, 409);
  assert.equal((await agentA.put(`/api/outgoing/${d.id}`, { body: 'x' })).status, 409);
  assert.equal((await secAC.post(`/api/outgoing/${(await draft(agentA)).id}/abandon`, { reason: 'Le registre' })).status, 200);
});

// ---------------------------------------------------------------- envoi

async function validated(c, o = {}) { const d = await draft(c, o); return (await c.post(`/api/outgoing/${d.id}/submit`, {})).body.data; }

test('envoi par la poste, en main propre, recommandé avec suivi : la date et le mode sont notés ; eBox n’est pas disponible', async () => {
  const p = await validated(agentA);
  assert.equal((await agentA2.post(`/api/outgoing/${p.id}/send`, { mode: 'poste' })).status, 403, 'un collègue non auteur n’envoie pas');
  assert.equal((await agentA.post(`/api/outgoing/${p.id}/send`, { mode: 'telegraphe' })).status, 400);
  assert.equal((await agentA.post(`/api/outgoing/${p.id}/send`, { mode: 'ebox' })).status, 409);
  const s = await agentA.post(`/api/outgoing/${p.id}/send`, { mode: 'poste' });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  assert.deepEqual([s.body.data.status, s.body.data.send_mode, !!s.body.data.sent_at], ['envoye', 'poste', true]);
  assert.equal((await agentA.post(`/api/outgoing/${p.id}/send`, { mode: 'poste' })).status, 409, 'une seule fois');
  const r = await validated(agentA);
  assert.equal((await agentA.post(`/api/outgoing/${r.id}/send`, { mode: 'recommande' })).status, 400, 'numéro de suivi obligatoire');
  const rr = await agentA.post(`/api/outgoing/${r.id}/send`, { mode: 'recommande', tracking_number: ' RR123456789BE ' });
  assert.deepEqual([rr.body.data.send_mode, rr.body.data.tracking_number], ['recommande', 'RR123456789BE']);
  const m = await validated(secAC);
  assert.equal((await secAC.post(`/api/outgoing/${m.id}/send`, { mode: 'main' })).body.data.send_mode, 'main');
  const brouillon = await draft(agentA);
  assert.equal((await agentA.post(`/api/outgoing/${brouillon.id}/send`, { mode: 'poste' })).status, 409, 'un brouillon ne part pas');
});

test('envoi par courriel : la lettre PDF part en pièce jointe, à l’adresse du destinataire ; refus sans adresse ou sans messagerie réglée', async () => {
  const v = await validated(agentA);
  assert.equal((await agentA.post(`/api/outgoing/${v.id}/send`, { mode: 'courriel' })).status, 409, 'messagerie non réglée');
  await configureSmtp();
  smtp.messages.length = 0;
  const noAddr = await validated(agentA, { recipient_contact_id: cNoMail });
  assert.equal((await agentA.post(`/api/outgoing/${noAddr.id}/send`, { mode: 'courriel' })).status, 409, 'le destinataire n’a pas d’adresse');
  const s = await agentA.post(`/api/outgoing/${v.id}/send`, { mode: 'courriel' });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  assert.equal(smtp.messages.length, 1);
  const msg = smtp.messages[0];
  assert.deepEqual(msg.to, ['marie@exemple.test']);
  assert.ok(msg.subject.startsWith(v.number), 'le numéro de départ dans le sujet');
  assert.match(msg.raw, /Content-Type: application\/pdf/i);
  assert.ok(msg.raw.includes(`filename=${v.number}.pdf`) || msg.raw.includes(`filename="${v.number}.pdf"`), 'la pièce jointe porte le numéro');
  // La pièce jointe : après les en-têtes de sa partie MIME (leur ordre n'est pas garanti), jusqu'à la frontière suivante.
  const part = msg.raw.slice(msg.raw.search(/Content-Type: application\/pdf/i));
  const encoded = part.split(/\r?\n\r?\n/)[1].split(/\r?\n--/)[0];
  assert.match(part.slice(0, part.indexOf('\n\n') > 0 ? part.search(/\r?\n\r?\n/) : 400), /base64/i, 'pièce jointe en base64');
  assert.equal(Buffer.from(encoded.replace(/\s+/g, ''), 'base64').subarray(0, 5).toString(), '%PDF-');
  smtp.state.reject = true;
  const f = await validated(agentA);
  assert.equal((await agentA.post(`/api/outgoing/${f.id}/send`, { mode: 'courriel' })).status, 502);
  assert.equal((await get(agentA, f.id)).status, 'valide', 'une panne ne marque rien comme envoyé');
  smtp.state.reject = false;
  assert.equal((await agentA.post(`/api/outgoing/${f.id}/send`, { mode: 'courriel' })).status, 200, 'réessai possible');
  await admin.put('/api/settings/mail', { transport: 'aucun' });
});

test('« répondu » : l’envoi d’une réponse liée marque le courrier d’entrée et l’inscrit à son historique ; une réponse non envoyée ne marque rien', async () => {
  const m = await incoming();
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.answered_at, null);
  const d = (await agentA.post('/api/outgoing', { in_reply_to: m.id, body: 'Voici la réponse.' })).body.data;
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.answered_at, null, 'un brouillon ne répond pas encore');
  await agentA.post(`/api/outgoing/${d.id}/submit`, {});
  assert.equal((await secAC.get(`/api/mails/${m.id}`)).body.data.answered_at, null, 'ni un courrier validé non envoyé');
  const sent = await agentA.post(`/api/outgoing/${d.id}/send`, { mode: 'poste' });
  const num = sent.body.data.number;
  const g = (await secAC.get(`/api/mails/${m.id}`)).body.data;
  assert.ok(g.answered_at);
  const ev = g.timeline.filter((e) => e.type === 'reponse');
  assert.equal(ev.length, 1);
  assert.deepEqual([ev[0].number, ev[0].send_mode], [num, 'poste']);
  assert.ok((await agentA.get(`/api/mails/${m.id}`)).body.data.timeline.some((e) => e.type === 'reponse'), 'le service la lit aussi');
});

// ---------------------------------------------------------------- lettre PDF et modèles

test('lettre PDF : un vrai PDF pour qui lit le courrier ; un brouillon et un courrier validé diffèrent ; les autres n’y ont pas accès', async () => {
  const d = await draft(agentA);
  const pdf = await agentA.get(`/api/outgoing/${d.id}/pdf`);
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get('content-type'), /application\/pdf/);
  assert.match(pdf.headers.get('content-disposition'), /brouillon-\d+\.pdf/);
  assert.equal(pdf.buffer.subarray(0, 5).toString(), '%PDF-');
  assert.equal((await agentA2.get(`/api/outgoing/${d.id}/pdf`)).status, 200);
  for (const c of [agentB, aud, secCPAS]) assert.equal((await c.get(`/api/outgoing/${d.id}/pdf`)).status, 404);
  const v = (await agentA.post(`/api/outgoing/${d.id}/submit`, {})).body.data;
  const pdf2 = await agentA.get(`/api/outgoing/${d.id}/pdf`);
  assert.match(pdf2.headers.get('content-disposition'), new RegExp(`${v.number}\\.pdf`));
  assert.notEqual(crypto.createHash('sha256').update(pdf.buffer).digest('hex'), crypto.createHash('sha256').update(pdf2.buffer).digest('hex'));
});

test('modèles de lettre : texte de départ, modification par le gestionnaire seulement, effet sur la lettre', async () => {
  const l = (await secAC.get('/api/letter-templates?entity_id=1')).body.data;
  assert.deepEqual(l.map((t) => [t.lang, t.is_default]), [['fr', true], ['nl', true]]);
  assert.match(l[0].closing, /salutations/i);
  assert.equal((await agentA.get('/api/letter-templates?entity_id=1')).status, 200);
  assert.equal((await aud.get('/api/letter-templates?entity_id=1')).status, 403);
  assert.equal((await agentCPAS.get('/api/letter-templates?entity_id=1')).status, 403);
  assert.equal((await secAC.put('/api/letter-templates/1/fr', { footer: 'Non' })).status, 403);
  assert.equal((await agentA.put('/api/letter-templates/1/fr', { footer: 'Non' })).status, 403);
  assert.equal((await gestCPASlike()).status, 403);
  const d = await validated(secAC);
  const before0 = (await secAC.get(`/api/outgoing/${d.id}/pdf`)).buffer;
  const up = await gestAC.put('/api/letter-templates/1/fr', { header: 'Maison communale, Rue Fictive 1', footer: 'Pied de page fictif', closing: 'Cordialement,', signature: 'Le Collège' });
  assert.equal(up.status, 200, JSON.stringify(up.body));
  assert.equal(up.body.data.is_default, false);
  assert.notDeepEqual((await secAC.get(`/api/outgoing/${d.id}/pdf`)).buffer, before0, 'la lettre suit le modèle');
  assert.equal((await gestAC.put('/api/letter-templates/1/fr', { closing: 'x'.repeat(301) })).status, 400);
  assert.equal((await gestAC.put('/api/letter-templates/1/en', { closing: 'x' })).status, 400);
  assert.equal((await gestAC.get('/api/letter-templates?entity_id=1')).body.data.find((t) => t.lang === 'nl').is_default, true, 'l’autre langue ne bouge pas');
});
async function gestCPASlike() { const g = await create([{ entity_id: CPAS, role: 'gestionnaire' }], `gestcpas${Date.now()}`); return g.put('/api/letter-templates/1/fr', { footer: 'Non' }); }

// ---------------------------------------------------------------- liste

test('liste : le registre voit tout ; un agent voit les siens et ceux de son service ; filtres, recherche et page', async () => {
  const mine = await draft(agentA, { subject: 'Zéphyr unique' });
  const other = await draft(agentB, { subject: 'Courrier du service B' });
  const reg = (await secAC.get('/api/outgoing?limit=200')).body.data.map((o) => o.id);
  assert.ok(reg.includes(mine.id) && reg.includes(other.id));
  const a = (await agentA.get('/api/outgoing?limit=200')).body.data.map((o) => o.id);
  assert.ok(a.includes(mine.id) && !a.includes(other.id));
  assert.ok((await agentA2.get('/api/outgoing?limit=200')).body.data.some((o) => o.id === mine.id), 'un collègue du service la voit');
  assert.deepEqual((await secAC.get('/api/outgoing?q=Z%C3%A9phyr')).body.data.map((o) => o.id), [mine.id]);
  assert.deepEqual((await secAC.get('/api/outgoing?q=Dupont&status=brouillon&limit=200')).body.data.every((o) => o.status === 'brouillon'), true);
  assert.equal((await secAC.get('/api/outgoing?status=inconnu')).status, 400);
  assert.equal((await secAC.get('/api/outgoing?limit=1')).body.data.length, 1);
  assert.equal((await aud.get('/api/outgoing')).body.data.length, 0, 'un auditeur ne lit aucun courrier sortant');
  assert.equal((await agentA.get('/api/outgoing?entity_id=2')).status, 403);
  assert.equal((await agentCPAS.get('/api/outgoing?limit=200')).body.data.some((o) => o.id === mine.id), false);
  const slim = (await secAC.get('/api/outgoing?limit=1')).body.data[0];
  assert.ok(!('body' in slim), 'la liste ne porte pas le texte des lettres');
});

test('le journal d’audit garde les numéros et les modes, jamais l’objet ni le texte', async () => {
  const v = await validated(agentA, { subject: 'Objet très privé fictif', body: 'Corps très privé fictif' });
  await agentA.post(`/api/outgoing/${v.id}/send`, { mode: 'poste' });
  const rows = getDb().prepare("SELECT action, details_json FROM audit_log WHERE action LIKE 'outgoing.%'").all();
  assert.ok(rows.some((r) => r.action === 'outgoing.validate') && rows.some((r) => r.action === 'outgoing.send'));
  const all = rows.map((r) => r.details_json).join(' ');
  assert.ok(!all.includes('privé'));
  assert.ok(all.includes(v.number));
});

// ---------------------------------------------------------------- assistants

test('MCP : le courrier sortant suit les mêmes droits et les mêmes refus', async () => {
  const m = await incoming();
  const c = parse(await agentA.mcp('tools/call', { name: 'create_outgoing', arguments: { in_reply_to: m.id, body: 'Par assistant' } })).data;
  assert.equal(c.status, 'brouillon');
  assert.equal(parse(await agentB.mcp('tools/call', { name: 'get_outgoing', arguments: { id: c.id } })).code, 'NOT_FOUND');
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'update_outgoing', arguments: { id: c.id, subject: 'Corrigé' } })).data.subject, 'Corrigé');
  const v = parse(await agentA.mcp('tools/call', { name: 'submit_outgoing', arguments: { id: c.id } })).data;
  assert.equal(v.status, 'valide');
  const pdf = parse(await agentA.mcp('tools/call', { name: 'get_outgoing_pdf', arguments: { id: c.id } })).data;
  assert.equal(Buffer.from(pdf.content_base64, 'base64').subarray(0, 4).toString(), '%PDF');
  assert.equal(parse(await agentA2.mcp('tools/call', { name: 'send_outgoing', arguments: { id: c.id, mode: 'poste' } })).code, 'FORBIDDEN');
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'send_outgoing', arguments: { id: c.id, mode: 'poste' } })).data.status, 'envoye');
  assert.ok(parse(await secAC.mcp('tools/call', { name: 'list_outgoing', arguments: {} })).data.rows.length >= 1);
  const d2 = parse(await agentA.mcp('tools/call', { name: 'create_outgoing', arguments: { entity_id: 1, recipient_contact_id: cMail, subject: 'À abandonner' } })).data;
  assert.equal(parse(await agentA.mcp('tools/call', { name: 'abandon_outgoing', arguments: { id: d2.id, reason: 'Essai' } })).data.status, 'abandonne');
  assert.equal(parse(await gestAC.mcp('tools/call', { name: 'update_outgoing_settings', arguments: { entity_id: 1, validation_required: false } })).data.validation_required, false);
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'update_outgoing_settings', arguments: { entity_id: 1, validation_required: true } })).code, 'FORBIDDEN');
  assert.equal(parse(await gestAC.mcp('tools/call', { name: 'update_letter_template', arguments: { entity_id: 1, lang: 'nl', closing: 'Met vriendelijke groeten,' } })).data.closing, 'Met vriendelijke groeten,');
  assert.equal(parse(await secAC.mcp('tools/call', { name: 'list_letter_templates', arguments: { entity_id: 1 } })).data.length, 2);
});
