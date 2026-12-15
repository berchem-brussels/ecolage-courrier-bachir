/**
 * Recette de la version 0.6.0, à lancer depuis un poste qui atteint l'instance (comme recette.mjs). Couvre ce que la 0.6.0 ajoute :
 * tableau de bord, recherche globale et export, jours fériés, tâches, correction de la date de réception, accusé de réception et modèles,
 * messagerie sortante (lecture seule), suppléance, courrier sortant de bout en bout et « répondu ».
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit être administrateur ET tenir le registre de l'entité AC
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance, et défait à la fin même en cas d'échec :
 *   - deux comptes de test (agent du service A, agent du service B), mot de passe aléatoire jamais affiché, désactivés à la fin ;
 *   - deux courriers d'entrée fictifs, annulés avec motif à la fin (leurs numéros restent au registre, marqués annulés) ;
 *   - une tâche et une suppléance, annulées à la fin ;
 *   - un courrier sortant fictif, validé puis noté envoyé par la poste : son numéro de départ reste au registre de départ (un numéro donné
 *     n'est jamais repris) ; un brouillon fictif, abandonné à la fin. Aucun courriel n'est envoyé.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v060.txt.
 */
import { chromium } from 'playwright';
import { reuseSession } from './session.mjs';
import crypto from 'crypto';
import fs from 'fs';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD dans cette fenêtre PowerShell.'); process.exit(2); }

const TAG = Date.now().toString(36);
const lines = [];
let failed = 0;
const say = (s) => { console.log(s); lines.push(s); };
const ok = (name, cond, detail = '') => { if (!cond) failed += 1; say(`${cond ? 'OK   ' : 'ÉCHEC'} ${name}${detail ? ' : ' + detail : ''}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { failed += 1; say(`ÉCHEC ${name} : ${String(e.message).split('\n')[0]}`); } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const today = new Date().toISOString().slice(0, 10);
const plusDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }

/** Une identité = un contexte de navigateur (cookies propres) et une page ; api() rend le statut, le JSON, le type et la taille. */
async function identity(email, password) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
  const page = await ctx.newPage();
  const shared = await reuseSession(ctx, BASE, email);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email, password });
  if (login !== 200) throw new Error(`connexion refusée (${login}) pour ${email.replace(/@.*/, '@…')}`);
  const api = (method, url, body) => page.evaluate(async ({ method, url, body }) => {
    const me = await (await fetch('/api/auth/me')).json();
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: body ? JSON.stringify(body) : undefined });
    const type = r.headers.get('content-type') || '';
    if (/json/.test(type)) return { status: r.status, body: await r.json().catch(() => null), type };
    const buf = new Uint8Array(await r.arrayBuffer());
    return { status: r.status, body: null, type, size: buf.length, head: String.fromCharCode(...buf.slice(0, 5)), text: /csv|text/.test(type) ? new TextDecoder().decode(buf) : '' };
  }, { method, url, body });
  return { ctx, page, api };
}

const made = { users: [], mails: [], tasks: [], subs: [], drafts: [] };
let admin;

try {
  admin = await identity(USER, PASSWORD);
  say(`Recette 0.6.0 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let ac; let svcA; let svcB; let contactId; let typeId; const accounts = {};
  const pw = () => `${crypto.randomBytes(12).toString('base64url')}aA1!`;

  await step('Préparation', async () => {
    const v = await admin.api('GET', '/api/version');
    ok('0. L’instance répond en 0.6.0 ou plus récente', v.status === 200 && /^0\.([6-9]|\d{2,})\./.test(v.body.data.version), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
    ac = (await admin.api('GET', '/api/entities?limit=50')).body.data.find((e) => e.code === 'AC');
    const services = (await admin.api('GET', `/api/services?entity_id=${ac.id}&is_active=1&limit=200`)).body.data;
    ok('0. Au moins deux services actifs servent l’entité AC', services.length >= 2, `${services.length} services`);
    [svcA, svcB] = [services[0], services[1]];
    typeId = (await admin.api('GET', `/api/mail-types?entity_id=${ac.id}&is_active=1&limit=1`)).body.data[0].id;
    const c = await admin.api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG}`, first_name: 'Contact', street: 'Rue Fictive 1', postal_code: '1000', city: 'Bruxelles' });
    ok('0. Contact fictif créé', c.status === 201, `HTTP ${c.status}`);
    contactId = c.body.data.id;
    for (const [key, service] of [['agentA', svcA], ['agentB', svcB]]) {
      const email = `recette-${key.toLowerCase()}-${TAG}@exemple.test`;
      const password = pw();
      const r = await admin.api('POST', '/api/users', { email, first_name: 'Recette', last_name: key, password_mode: 'manual', password, must_change_password: false, entity_roles: [{ entity_id: ac.id, role: 'agent', service_ids: [service.id] }] });
      ok(`0. Compte de test ${key} créé (agent)`, r.status === 201, `HTTP ${r.status}`);
      if (r.status !== 201) throw new Error(`compte ${key} non créé`);
      made.users.push(r.body.data.id);
      accounts[key] = { id: r.body.data.id, email, password };
    }
  });
  if (made.users.length < 2) throw new Error('préparation incomplète');
  const A = await identity(accounts.agentA.email, accounts.agentA.password);
  const B = await identity(accounts.agentB.email, accounts.agentB.password);

  const newMail = async (subject) => {
    const m = await admin.api('POST', '/api/mails', { entity_id: ac.id, channel: 'courrier', sender_contact_id: contactId, subject, type_id: typeId, received_date: today });
    if (m.status !== 201) throw new Error(`courrier non enregistré (HTTP ${m.status})`);
    made.mails.push(m.body.data.id);
    await admin.api('PUT', `/api/mails/${m.body.data.id}/attribution`, { service_id: svcA.id });
    return m.body.data;
  };
  let mail; let formula;
  await step('Courriers fictifs', async () => {
    mail = await newMail(`Courrier de recette ${TAG}`);
    formula = await newMail(`=1+1 recette ${TAG}`);
    ok('0. Deux courriers fictifs enregistrés et attribués au service A', !!mail && !!formula);
  });

  await step('1. Tableau de bord', async () => {
    const r = await admin.api('GET', `/api/dashboard?entity_id=${ac.id}`);
    ok('1. Le registre voit le tableau de l’entité (file « À enregistrer » et courriers sans service compris)', r.status === 200 && r.body.data.view === 'registre' && 'a_enregistrer' in r.body.data.counts);
    const a = await A.api('GET', `/api/dashboard?entity_id=${ac.id}`);
    ok('1. Un agent voit la vue de son service, sans la file « À enregistrer »', a.status === 200 && a.body.data.view === 'service' && !('a_enregistrer' in a.body.data.counts));
    await A.page.goto(`${BASE}/tableau-de-bord`); await A.page.waitForSelector('h1'); await pause(1200);
    ok('1. À l’écran, le tableau de bord de l’agent s’affiche avec « À traiter »', (await A.page.locator('h1').innerText()).includes('Tableau de bord') && (await A.page.locator('body').innerText()).includes('À traiter'));
  });

  await step('2. Recherche et export', async () => {
    const s = await admin.api('GET', `/api/search?q=${encodeURIComponent(TAG)}`);
    ok('2. La recherche globale trouve les courriers de recette', s.status === 200 && s.body.data.some((m) => m.id === mail.id));
    const b = await B.api('GET', `/api/search?q=${encodeURIComponent(TAG)}`);
    ok('2. L’agent d’un autre service ne les trouve pas', b.status === 200 && !b.body.data.some((m) => m.id === mail.id));
    const csv = await admin.api('GET', `/api/mails/export?entity_id=${ac.id}&format=csv&q=${encodeURIComponent(TAG)}`);
    ok('2. L’export CSV contient le numéro', csv.status === 200 && /csv/.test(csv.type) && csv.text.includes(mail.number), `HTTP ${csv.status}`);
    ok('2. Une formule de tableur est neutralisée dans l’export (apostrophe en tête)', csv.text.includes(`'=1+1 recette ${TAG}`));
    const xl = await admin.api('GET', `/api/mails/export?entity_id=${ac.id}&format=xlsx&q=${encodeURIComponent(TAG)}`);
    ok('2. L’export Excel est un vrai fichier .xlsx', xl.status === 200 && xl.head.startsWith('PK'), `HTTP ${xl.status}`);
  });

  await step('3. Jours fériés', async () => {
    const h = await admin.api('GET', `/api/holidays?entity_id=${ac.id}&year=${today.slice(0, 4)}`);
    ok('3. Les jours fériés belges de l’année sont connus (au moins 10)', h.status === 200 && h.body.data.length >= 10, `${h.body && h.body.data ? h.body.data.length : '?'} jours`);
  });

  await step('4. Tâches', async () => {
    const t = await admin.api('POST', `/api/mails/${mail.id}/tasks`, { assignee_id: accounts.agentA.id, instruction: 'Tâche de recette' });
    ok('4. Le registre confie une tâche à l’agent A', t.status === 201, `HTTP ${t.status}`);
    made.tasks.push(t.body.data.id);
    const mine = await A.api('GET', '/api/tasks?status=ouverte&limit=50');
    ok('4. L’agent A la voit dans « Mes tâches »', mine.status === 200 && JSON.stringify(mine.body.data).includes('Tâche de recette'));
    ok('4. L’agent B ne peut pas la marquer faite (403 ou 404)', [403, 404].includes((await B.api('PUT', `/api/tasks/${t.body.data.id}/done`)).status));
    ok('4. L’agent A la marque faite', (await A.api('PUT', `/api/tasks/${t.body.data.id}/done`)).status === 200);
  });

  await step('5. Correction de la date de réception', async () => {
    const yesterday = plusDays(-1);
    const sameYear = yesterday.slice(0, 4) === today.slice(0, 4);
    if (sameYear) {
      const r = await admin.api('PUT', `/api/mails/${mail.id}/received-date`, { received_date: yesterday, reason: 'Recette : date du cachet' });
      ok('5. Le registre corrige la date de réception avec un motif', r.status === 200, `HTTP ${r.status}`);
      const h = (await admin.api('GET', `/api/mails/${mail.id}`)).body.data.timeline;
      ok('5. L’historique garde l’ancienne et la nouvelle date', h.some((e) => e.type === 'date_reception'));
    } else say('—    5. Correction de date sautée : aujourd’hui est le 1er janvier');
    ok('5. Un agent ne corrige pas la date (403)', (await A.api('PUT', `/api/mails/${mail.id}/received-date`, { received_date: today, reason: 'Non' })).status === 403);
    ok('5. Une date future est refusée (400)', (await admin.api('PUT', `/api/mails/${mail.id}/received-date`, { received_date: plusDays(5), reason: 'Futur' })).status === 400);
  });

  await step('6. Accusé de réception et modèles', async () => {
    const p = await admin.api('GET', `/api/mails/${mail.id}/message`);
    ok('6. L’accusé de réception se prépare, avec le numéro', p.status === 200 && p.body.data.body.includes(mail.number));
    const pdf = await admin.api('GET', `/api/mails/${mail.id}/ack.pdf`);
    ok('6. La lettre PDF se télécharge', pdf.status === 200 && pdf.head === '%PDF-', `HTTP ${pdf.status}`);
    ok('6. Un agent ne prépare pas l’accusé (403)', (await A.api('GET', `/api/mails/${mail.id}/message`)).status === 403);
    const t = await admin.api('GET', `/api/message-templates?entity_id=${ac.id}`);
    ok('6. Huit modèles de message (quatre usages, deux langues)', t.status === 200 && t.body.data.length === 8);
    const s = await admin.api('GET', '/api/settings/mail');
    ok('6. Réglages de messagerie lisibles par l’administrateur, sans jamais le mot de passe', s.status === 200 && !('smtp_password' in s.body.data) && 'password_set' in s.body.data);
  });

  await step('7. Suppléance', async () => {
    ok('7. Avant : l’agent B ne lit pas le courrier du service A (403)', (await B.api('GET', `/api/mails/${mail.id}`)).status === 403);
    const s = await A.api('POST', '/api/substitutions', { entity_id: ac.id, substitute_id: accounts.agentB.id, starts_on: today, ends_on: plusDays(3) });
    ok('7. L’agent A désigne l’agent B comme suppléant', s.status === 201, `HTTP ${s.status}`);
    made.subs.push({ id: s.body.data.id, by: A });
    ok('7. Pendant la suppléance, l’agent B lit le courrier du service A', (await B.api('GET', `/api/mails/${mail.id}`)).status === 200);
    await B.page.goto(`${BASE}/bannettes`); await B.page.waitForSelector('h1'); await pause(1500);
    ok('7. À l’écran, le bandeau « Vous remplacez » s’affiche chez le suppléant', (await B.page.locator('body').innerText()).includes('Vous remplacez'));
    ok('7. Le suppléant n’annule pas la suppléance (403)', (await B.api('DELETE', `/api/substitutions/${s.body.data.id}`)).status === 403);
    ok('7. L’agent A l’annule', (await A.api('DELETE', `/api/substitutions/${s.body.data.id}`)).status === 200);
    made.subs = [];
    ok('7. Après : l’agent B ne lit plus le courrier (403)', (await B.api('GET', `/api/mails/${mail.id}`)).status === 403);
  });

  await step('8. Courrier sortant', async () => {
    const r = await A.api('POST', '/api/outgoing', { in_reply_to: mail.id, body: `Réponse de recette ${TAG}.` });
    ok('8. L’agent A crée une réponse liée, sans numéro', r.status === 201 && r.body.data.number === null && r.body.data.in_reply_to === mail.id, `HTTP ${r.status}`);
    const id = r.body.data.id;
    ok('8. L’agent B ne la voit pas (404)', (await B.api('GET', `/api/outgoing/${id}`)).status === 404);
    const v = await A.api('POST', `/api/outgoing/${id}/submit`, {});
    const circuit = v.body && v.body.data && v.body.data.status === 'en_validation';
    if (circuit) { const vv = await admin.api('POST', `/api/outgoing/${id}/validate`, {}); ok('8. Le registre valide (circuit actif)', vv.status === 200); }
    const cur = (await A.api('GET', `/api/outgoing/${id}`)).body.data;
    ok('8. Le courrier validé reçoit son numéro de départ D-AC-…', cur.status === 'valide' && /^D-AC-\d{4}-\d{6}$/.test(cur.number), cur.number || cur.status);
    const pdf = await A.api('GET', `/api/outgoing/${id}/pdf`);
    ok('8. La lettre PDF se télécharge', pdf.status === 200 && pdf.head === '%PDF-');
    ok('8. Un recommandé sans numéro de suivi est refusé (400)', (await A.api('POST', `/api/outgoing/${id}/send`, { mode: 'recommande' })).status === 400);
    const s = await A.api('POST', `/api/outgoing/${id}/send`, { mode: 'poste' });
    ok('8. Il est noté envoyé par la poste', s.status === 200 && s.body.data.status === 'envoye');
    const m = (await admin.api('GET', `/api/mails/${mail.id}`)).body.data;
    ok('8. Le courrier d’entrée est marqué « répondu » et son historique cite le numéro de départ', !!m.answered_at && m.timeline.some((e) => e.type === 'reponse' && e.number === cur.number));
    const d = await A.api('POST', '/api/outgoing', { entity_id: ac.id, recipient_contact_id: contactId, subject: `Brouillon de recette ${TAG}` });
    if (d.status === 201) made.drafts.push(d.body.data.id);
    await A.page.goto(`${BASE}/sortant`); await A.page.waitForSelector('h1'); await pause(1500);
    ok('8. À l’écran, la liste du courrier sortant montre le numéro de départ et le brouillon', (await A.page.locator('body').innerText()).includes(cur.number) && (await A.page.locator('body').innerText()).includes('Sans numéro'));
  });
} catch (e) {
  // Une interruption hors d'un contrôle (connexion refusée, limite de tentatives) est un échec, jamais un résultat conforme.
  failed += 1; say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (admin) {
      for (const d of made.drafts) { const r = await admin.api('POST', `/api/outgoing/${d}/abandon`, { reason: 'Recette automatique : brouillon fictif' }); ok(`9. Nettoyage : brouillon ${d} abandonné`, r.status === 200, `HTTP ${r.status}`); }
      for (const t of made.tasks) { const r = await admin.api('DELETE', `/api/tasks/${t}`); ok(`9. Nettoyage : tâche ${t} retirée ou déjà faite`, [200, 409].includes(r.status), `HTTP ${r.status}`); }
      for (const id of made.mails) { const r = await admin.api('DELETE', `/api/mails/${id}`, { reason: 'Recette automatique : courrier fictif' }); ok(`9. Nettoyage : courrier fictif ${id} annulé avec motif`, r.status === 200, `HTTP ${r.status}`); }
      for (const id of made.users) { const r = await admin.api('DELETE', `/api/users/${id}`); ok(`9. Nettoyage : compte de test ${id} désactivé`, r.status === 200, `HTTP ${r.status}`); }
    }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]} : désactivez à la main les comptes « recette-…-${TAG}@exemple.test » et annulez les courriers d'essai`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v060.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
