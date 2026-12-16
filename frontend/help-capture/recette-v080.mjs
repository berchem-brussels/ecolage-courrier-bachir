/**
 * Recette de la version 0.8.0, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.8.0 ajoute : import des services et des agents (étape 18), webhooks, jetons d'application, liens et liste du
 * Collège et du Bureau permanent (étape 19), connecteur MCP complet : OAuth 2.1 et invites métier (étape 21).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit être administrateur et tenir le registre de l'entité AC
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance :
 *   - un contact et un courrier fictifs de l'AC ; un lien, une inscription à la liste du Collège (retirée), un jeton d'application
 *     (révoqué), un webhook vers une adresse qui n'existe pas (supprimé), un client OAuth fictif sans autorisation ;
 *   - l'import est seulement simulé : aucun service ni agent n'est créé. Le jeton et le secret créés ne sont ni affichés ni écrits.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v080.txt.
 */
import { chromium } from 'playwright';
import { reuseSession } from './session.mjs';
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
const atLeast = (x, min) => { const a = String(x).split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; };

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }

const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const page = await ctx.newPage();
const api = (method, url, body) => page.evaluate(async ({ method, url, body }) => {
  const me = await (await fetch('/api/auth/me')).json();
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: body ? JSON.stringify(body) : undefined });
  const type = r.headers.get('content-type') || '';
  return { status: r.status, body: /json/.test(type) ? await r.json().catch(() => null) : null, text: /json/.test(type) ? '' : await r.text() };
}, { method, url, body });

const made = { contact: null, mail: null, token: null, hook: null };
// Appel sans session, avec ou sans jeton : routes d'intégration, OAuth et connecteur MCP.
const bare = (method, url, { bearer, body, form } = {}) => page.evaluate(async ({ method, url, bearer, body, form }) => {
  const headers = {};
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  if (body) headers['Content-Type'] = 'application/json';
  if (form) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  const r = await fetch(url, { method, headers, credentials: 'omit', redirect: 'manual', body: body ? JSON.stringify(body) : form || undefined });
  const type = r.headers.get('content-type') || '';
  return { status: r.status, type: r.type, challenge: r.headers.get('www-authenticate') || '', body: /json/.test(type) ? await r.json().catch(() => null) : null };
}, { method, url, bearer, body, form });

try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.8.0 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let ac; let typeId; let token;

  await step('Préparation', async () => {
    const v = await api('GET', '/api/version');
    ok('0. L’instance répond en 0.8.0 ou plus récente', v.status === 200 && atLeast(v.body.data.version, '0.8.0'), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
    ac = (await api('GET', '/api/entities?limit=50')).body.data.find((e) => e.code === 'AC');
    typeId = (await api('GET', `/api/mail-types?entity_id=${ac.id}&is_active=1&limit=1`)).body.data[0].id;
    const c = await api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG}`, first_name: 'Connecteur', lang: 'fr', email: `recette-${TAG}@exemple.test` });
    ok('0. Contact fictif créé', c.status === 201, `HTTP ${c.status}`);
    made.contact = c.body.data.id;
    const m = await api('POST', '/api/mails', { entity_id: ac.id, channel: 'courrier', sender_contact_id: made.contact, type_id: typeId, subject: `Courrier fictif de recette des connecteurs ${TAG}` });
    ok('0. Courrier fictif enregistré', m.status === 201, `HTTP ${m.status}`);
    made.mail = m.body.data;
  });

  await step('Import', async () => {
    const before = (await api('GET', '/api/services?limit=1')).body.pagination.total;
    const s = await api('POST', '/api/imports/simulate', { resource: 'services', rows: [{ name_fr: `Service fictif de recette ${TAG}`, name_nl: `Fictieve dienst ${TAG}`, entities: 'AC' }, { name_fr: `Autre service fictif ${TAG}`, entities: 'ZZZ' }] });
    ok('1. Simulation d’import : une ligne à créer, une ligne ignorée avec sa raison', s.status === 200 && s.body.data.simulate === true && s.body.data.created === 1 && s.body.data.skipped === 1 && s.body.data.lines.some((l) => l.reason === 'ENTITY_UNKNOWN'), s.body && s.body.data ? `${s.body.data.created} créée, ${s.body.data.skipped} ignorée` : `HTTP ${s.status}`);
    const after = (await api('GET', '/api/services?limit=1')).body.pagination.total;
    ok('1. La simulation n’a rien écrit', before === after, `${before} service(s) avant, ${after} après`);
    const a = await api('POST', '/api/imports/simulate', { resource: 'agents', rows: [{ email: 'pas-une-adresse', first_name: 'Agent', last_name: 'Fictif', entity: 'AC', role: 'agent' }] });
    ok('1. Simulation d’import d’agents : adresse invalide ignorée', a.status === 200 && a.body.data.skipped === 1 && a.body.data.lines[0].reason === 'EMAIL_INVALID', `HTTP ${a.status}`);
    const t = await api('GET', '/api/imports/services/template');
    ok('1. Modèle Excel des services téléchargé', t.status === 200, `HTTP ${t.status}`);
    await page.goto(`${BASE}/admin/import`);
    await page.waitForSelector('.ant-upload-drag', { timeout: 15000 });
    ok('1. Écran d’import affiché : trois temps', (await page.locator('.ant-steps-item').count()) === 3);
  });

  await step('Liens et Collège', async () => {
    const bad = await api('POST', `/api/mails/${made.mail.id}/links`, { kind: 'bos', reference: `BOS-${TAG}`, url: 'javascript:alert(1)' });
    ok('2. Un lien dont l’adresse n’est pas http(s) est refusé (400 LINK_URL)', bad.status === 400 && bad.body.code === 'LINK_URL', `HTTP ${bad.status} ${bad.body && bad.body.code}`);
    const l = await api('POST', `/api/mails/${made.mail.id}/links`, { kind: 'bos', reference: `BOS-${TAG}`, label: 'Point fictif de recette', url: 'https://bos.exemple.test/recette' });
    ok('2. Dossier métier relié au courrier', l.status === 201 && l.body.data.links.length === 1, `HTTP ${l.status}`);
    const none = await api('POST', `/api/mails/${made.mail.id}/links`, { kind: 'courrier', reference: `AC-1999-${TAG}` });
    ok('2. Un lien vers un courrier inconnu est refusé (LINK_MAIL)', none.status >= 400 && none.body.code === 'LINK_MAIL', `HTTP ${none.status} ${none.body && none.body.code}`);
    const c = await api('PUT', `/api/mails/${made.mail.id}/college`, { status: 'a_soumettre', note: 'Note fictive de recette', bos_ref: `BOS-${TAG}` });
    ok('2. Courrier inscrit à la liste du Collège', c.status === 200 && c.body.data.college && c.body.data.college.status === 'a_soumettre', `HTTP ${c.status}`);
    const list = await api('GET', `/api/college?entity_id=${ac.id}`);
    ok('2. Le courrier figure dans la liste', list.status === 200 && list.body.data.some((x) => x.id === made.mail.id), `HTTP ${list.status}`);
    const x = await api('GET', `/api/college/export?entity_id=${ac.id}`);
    ok('2. Export Excel de la liste', x.status === 200, `HTTP ${x.status}`);
    await page.goto(`${BASE}/college`);
    await page.waitForSelector('.ant-table', { timeout: 15000 });
    // 0.9.4 (E116) : le tableau s'affiche vide avant l'arrivée de la liste ; on attend la ligne du courrier au lieu de lire la page aussitôt.
    const shown = await page.locator('.ant-table-row', { hasText: made.mail.number }).first().waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
    ok('2. Écran « Collège et Bureau permanent » : le courrier est à l’écran', shown);
    await page.goto(`${BASE}/registre`);
    await page.locator('.ant-table-row', { hasText: made.mail.number }).first().click({ timeout: 15000 });
    await page.waitForSelector('.ant-drawer-body', { timeout: 15000 });
    await page.getByText('Liens et applications').first().waitFor({ timeout: 15000 });
    ok('2. Fiche du courrier : cadre « Liens et applications » avec le dossier relié', (await page.locator('.ant-drawer-body').innerText()).includes(`BOS-${TAG}`));
  });

  await step('Jeton d’application', async () => {
    const no = await bare('GET', `/api/integration/mails/${made.mail.number}`);
    ok('3. Route d’intégration sans jeton : 401', no.status === 401, `HTTP ${no.status}`);
    const t = await api('POST', '/api/api-tokens', { name: `Recette ${TAG}`, entity_id: ac.id, scopes: ['mails:read', 'mails:comment'] });
    ok('3. Jeton d’application créé, valeur donnée une fois', t.status === 201 && /^crt_/.test(t.body.data.token || ''), `HTTP ${t.status}`);
    made.token = t.body.data.id; token = t.body.data.token;
    const again = await api('GET', `/api/api-tokens/${made.token}`);
    ok('3. Relu, le jeton ne porte plus sa valeur', again.status === 200 && !('token' in again.body.data) && !JSON.stringify(again.body.data).includes(token), `HTTP ${again.status}`);
    const r = await bare('GET', `/api/integration/mails/${made.mail.number}`, { bearer: token });
    ok('3. L’application lit l’état du courrier, sans objet ni expéditeur', r.status === 200 && r.body.data.number === made.mail.number && !('subject' in r.body.data) && !JSON.stringify(r.body.data).includes(TAG), `HTTP ${r.status}`);
    const c = await bare('POST', `/api/integration/mails/${made.mail.number}/comments`, { bearer: token, body: { text: 'Commentaire fictif de l’application de recette' } });
    ok('3. L’application ajoute un commentaire', c.status === 200 || c.status === 201, `HTTP ${c.status}`);
    const f = await bare('POST', `/api/integration/mails/${made.mail.number}/treated`, { bearer: token, body: {} });
    ok('3. Sans la portée « signaler traité » : 403', f.status === 403, `HTTP ${f.status}`);
    const s = await bare('GET', '/api/mails?limit=1', { bearer: token });
    ok('3. Le jeton n’ouvre pas le reste de l’API : 401', s.status === 401, `HTTP ${s.status}`);
    const v = await api('GET', `/api/mails/${made.mail.id}/links`);
    ok('3. Le commentaire de l’application est sur la fiche', v.status === 200 && v.body.data.notes.length === 1, `HTTP ${v.status}`);
    const d = await api('DELETE', `/api/api-tokens/${made.token}`);
    ok('3. Jeton révoqué', d.status === 200, `HTTP ${d.status}`);
    const after = await bare('GET', `/api/integration/mails/${made.mail.number}`, { bearer: token });
    ok('3. Jeton révoqué : 401', after.status === 401, `HTTP ${after.status}`);
    token = null;
  });

  await step('Webhook', async () => {
    const bad = await api('POST', '/api/webhooks', { name: `Recette ${TAG}`, url: 'ftp://exemple.test/x', events: ['mail.created'] });
    ok('4. Un webhook dont l’adresse n’est pas http(s) est refusé (400 WEBHOOK_URL)', bad.status === 400 && bad.body.code === 'WEBHOOK_URL', `HTTP ${bad.status} ${bad.body && bad.body.code}`);
    const h = await api('POST', '/api/webhooks', { name: `Recette ${TAG}`, url: `https://recette-${TAG}.invalid/courrier`, events: ['mail.closed'], entity_id: ac.id });
    ok('4. Webhook fictif créé, secret donné une fois', h.status === 201 && /^whs_/.test(h.body.data.secret || ''), `HTTP ${h.status}`);
    made.hook = h.body.data.id;
    const g = await api('GET', `/api/webhooks/${made.hook}`);
    ok('4. Relu, le webhook ne porte plus son secret', g.status === 200 && !('secret' in g.body.data), `HTTP ${g.status}`);
    const t = await api('POST', `/api/webhooks/${made.hook}/test`, {});
    ok('4. Essai vers une adresse qui n’existe pas : échec constaté, sans erreur de l’application', t.status === 200 && t.body.data.ok === false, t.body && t.body.data ? String(t.body.data.error || t.body.data.http_status) : `HTTP ${t.status}`);
    await page.goto(`${BASE}/admin/connecteurs`);
    await page.waitForSelector('.ant-tabs-tab', { timeout: 15000 });
    ok('4. Écran « API et connecteurs » : quatre onglets', (await page.locator('.ant-tabs-tab').count()) === 4);
  });

  await step('Connecteur MCP et OAuth', async () => {
    const no = await bare('POST', '/api/mcp', { body: { jsonrpc: '2.0', id: 1, method: 'tools/list' } });
    ok('5. Connecteur MCP sans identité : 401 qui indique où s’autoriser', no.status === 401 && /resource_metadata=/.test(no.challenge), `HTTP ${no.status}`);
    const rm = await bare('GET', '/.well-known/oauth-protected-resource');
    ok('5. Métadonnées de la ressource protégée', rm.status === 200 && Array.isArray(rm.body.authorization_servers), `HTTP ${rm.status}`);
    const md = await bare('GET', '/.well-known/oauth-authorization-server');
    ok('5. Métadonnées OAuth : code d’autorisation, PKCE S256 seulement', md.status === 200 && md.body.code_challenge_methods_supported.join() === 'S256' && md.body.grant_types_supported.includes('authorization_code'), `HTTP ${md.status}`);
    const reg = await bare('POST', '/api/oauth/register', { body: { client_name: `Assistant fictif de recette ${TAG}`, redirect_uris: ['http://127.0.0.1:7777/callback'] } });
    ok('5. Un assistant fictif s’inscrit', reg.status === 201 && /^mcpc_/.test(reg.body.client_id || ''), `HTTP ${reg.status}`);
    const evil = await bare('POST', '/api/oauth/register', { body: { client_name: 'x', redirect_uris: ['http://exemple.test/callback'] } });
    ok('5. Une adresse de retour http hors du poste est refusée', evil.status === 400, `HTTP ${evil.status}`);
    const tk = await bare('POST', '/api/oauth/token', { form: `grant_type=authorization_code&client_id=${reg.body.client_id}&code=inconnu&redirect_uri=${encodeURIComponent('http://127.0.0.1:7777/callback')}&code_verifier=${'a'.repeat(43)}` });
    ok('5. Un code inconnu ne donne aucun jeton (400 invalid_grant)', tk.status === 400 && tk.body.error === 'invalid_grant', `HTTP ${tk.status} ${tk.body && tk.body.error}`);
    const fake = await bare('POST', '/api/mcp', { bearer: 'mcp_at_inconnu', body: { jsonrpc: '2.0', id: 1, method: 'tools/list' } });
    ok('5. Un jeton d’accès inconnu est refusé (401)', fake.status === 401, `HTTP ${fake.status}`);
    const p = await api('POST', '/api/mcp', { jsonrpc: '2.0', id: 2, method: 'prompts/list' });
    ok('5. Cinq invites métier proposées à l’assistant', p.status === 200 && p.body.result.prompts.length === 5, `HTTP ${p.status}`);
    const g = await api('POST', '/api/mcp', { jsonrpc: '2.0', id: 3, method: 'prompts/get', params: { name: 'resumer_courrier', arguments: { numero: made.mail.number } } });
    ok('5. Une invite se lit avec son argument', g.status === 200 && g.body.result && JSON.stringify(g.body.result).includes(made.mail.number), `HTTP ${g.status}`);
    const c = await api('POST', '/api/mcp', { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'create_api_token', arguments: { name: 'x', entity_id: ac.id, scopes: ['mails:read'] } } });
    ok('5. Un assistant ne peut pas créer de jeton d’application (écran seulement)', c.status === 200 && JSON.stringify(c.body).includes('SCREEN_ONLY'), `HTTP ${c.status}`);
    const mine = await api('GET', '/api/oauth/grants');
    ok('5. « Assistants connectés » : aucune autorisation donnée par la recette', mine.status === 200 && !mine.body.data.some((x) => x.client_id === reg.body.client_id), `HTTP ${mine.status}`);
    const req = Buffer.from(JSON.stringify({ client_id: reg.body.client_id, redirect_uri: 'http://127.0.0.1:7777/callback', response_type: 'code', code_challenge: 'A'.repeat(43), code_challenge_method: 'S256', state: TAG })).toString('base64url');
    await page.goto(`${BASE}/oauth/consent/${req}`);
    await page.getByRole('button', { name: 'Autoriser' }).waitFor({ timeout: 15000 });
    ok('5. Écran de consentement : nom de l’assistant, boutons Autoriser et Refuser (aucun n’est cliqué)', (await page.locator('body').innerText()).includes(`Assistant fictif de recette ${TAG}`) && (await page.getByRole('button', { name: 'Refuser' }).count()) === 1);
  });
} catch (e) {
  failed += 1; say(`ÉCHEC ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    await page.goto(`${BASE}/aide`).catch(() => {});
    if (made.hook) { const r = await api('DELETE', `/api/webhooks/${made.hook}`); ok('6. Nettoyage : webhook fictif supprimé', r.status === 200, `HTTP ${r.status}`); }
    if (made.token) { const r = await api('GET', `/api/api-tokens/${made.token}`); if (r.status === 200 && !r.body.data.revoked_at) { const d = await api('DELETE', `/api/api-tokens/${made.token}`); ok('6. Nettoyage : jeton fictif révoqué', d.status === 200, `HTTP ${d.status}`); } }
    if (made.mail) {
      const c = await api('PUT', `/api/mails/${made.mail.id}/college`, { status: 'retire' }); ok('6. Nettoyage : courrier retiré de la liste du Collège', c.status === 200, `HTTP ${c.status}`);
      const r = await api('DELETE', `/api/mails/${made.mail.id}`, { reason: 'Recette automatique : courrier fictif' }); ok(`6. Nettoyage : courrier fictif ${made.mail.number} annulé avec motif`, r.status === 200, `HTTP ${r.status}`);
    }
    if (made.contact) { const r = await api('DELETE', `/api/contacts/${made.contact}`, { reason: 'Recette automatique : contact fictif' }); ok('6. Nettoyage : contact fictif désactivé', r.status === 200, `HTTP ${r.status}`); }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]}`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v080.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
