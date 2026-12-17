/**
 * Recette de la version 0.9.3, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Rejoue, sur l'instance installée et derrière son vrai nginx, les lignes de la grille de sécurité (standard, section 10.2) qui ne se
 * constatent qu'à l'écoute du serveur : fichiers cachés jamais servis, en-têtes, origine inconnue, routes fermées sans session,
 * erreur sans trace technique, attributs du cookie de session, jeton anti-CSRF, champ inconnu refusé, aucun secret dans une réponse,
 * redirection de HTTP vers HTTPS.
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit être administrateur
 *   RECETTE_HTTP_URL  facultatif : adresse HTTP de l'instance (port de redirection) ; sans elle, la redirection est dite « non jouée »
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance : rien. Les deux écritures qu'il tente sont refusées par le serveur, c'est ce qu'il contrôle.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v093.txt.
 */
import { chromium } from 'playwright';
import { reuseSession, waitSeconds } from './session.mjs';
import fs from 'fs';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const HTTP = (process.env.RECETTE_HTTP_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD dans cette fenêtre PowerShell.'); process.exit(2); }

const lines = [];
let failed = 0;
const say = (s) => { console.log(s); lines.push(s); };
const ok = (name, cond, detail = '') => { if (!cond) failed += 1; say(`${cond ? 'OK   ' : 'ÉCHEC'} ${name}${detail ? ' : ' + detail : ''}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { failed += 1; say(`ÉCHEC ${name} : ${String(e.message).split('\n')[0]}`); } };
const atLeast = (x, min) => { const a = String(x).split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; };
// Trace technique : pile d'exécution, chemin du conteneur, texte SQL.
const leaks = (text) => /\bat [\w.<>$]+ \(|\/app\/src\/|node_modules|SELECT .+ FROM|SQLITE_|syntax error/i.test(String(text));

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }

// Deux contextes : « anon » n'a aucun cookie (ce que voit un inconnu), « ctx » porte la session du compte de recette.
const anon = await browser.newContext({ ignoreHTTPSErrors: true });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const page = await ctx.newPage();
// 0.11.0 (E122) : ces appels passent par l'API de Playwright, pas par la page ; une écriture qui reçoit 429 (limite d'écritures de
// l'instance) attend la fin de la fenêtre et est rejouée une fois, comme le fait session.mjs pour les pages.
const raw = async (context, method, path, { headers = {}, data, base = BASE } = {}) => {
  const send = () => context.request.fetch(`${base}${path}`, { method, headers, data, maxRedirects: 0, failOnStatusCode: false });
  let r = await send();
  if (r.status() === 429 && method !== 'GET' && method !== 'HEAD') {
    const wait = waitSeconds(r.headers());
    console.log(`  (limite d'écritures de l'instance atteinte : ${method} ${path} rejoué dans ${wait} s)`);
    await new Promise((res) => setTimeout(res, (wait + 1) * 1000));
    r = await send();
  }
  let text = '';
  try { text = await r.text(); } catch { text = ''; }
  return { status: r.status(), headers: r.headers(), text };
};

try {
  const shared = await reuseSession(ctx, BASE, USER);
  if (!shared) {
    const login = await ctx.request.post(`${BASE}/api/auth/login`, { data: { email: USER, password: PASSWORD } });
    if (login.status() !== 200) throw new Error(`connexion refusée (${login.status()})`);
  }
  await page.goto(`${BASE}/login`);
  say(`Recette 0.9.3 (grille de sécurité à l'écoute) sur ${BASE}, ${new Date().toISOString()}`);
  const me = await raw(ctx, 'GET', '/api/auth/me');
  const meData = me.status === 200 ? JSON.parse(me.text).data : {};
  const csrf = meData.csrf_token || '';

  await step('Préparation', async () => {
    const v = await raw(anon, 'GET', '/api/version');
    const version = v.status === 200 ? JSON.parse(v.text).data.version : '';
    ok('0. L’instance répond en 0.9.0 ou plus récente', v.status === 200 && atLeast(version, '0.9.0'), version || `HTTP ${v.status}`);
    ok('0. Le compte de recette est administrateur', me.status === 200 && meData.user_role === 'admin', `HTTP ${me.status}`);
  });

  await step('Secrets : rien de caché n’est servi', async () => {
    for (const p of ['/.env', '/.git/config', '/.htpasswd']) {
      const r = await raw(anon, 'GET', p);
      ok(`1. ${p} n’est pas servi`, r.status === 404 && !/JWT_SECRET|\[core\]/.test(r.text), `HTTP ${r.status}`);
    }
    for (const p of ['/backup.zip', '/package.json', '/docker-compose.yml', '/app.db']) {
      const r = await raw(anon, 'GET', p);
      const page0 = /^\s*<!doctype html/i.test(r.text);
      ok(`1. ${p} ne rend jamais le fichier`, r.status === 404 || (r.status === 200 && page0 && /text\/html/.test(r.headers['content-type'] || '')), `HTTP ${r.status}, ${r.headers['content-type'] || 'sans type'}`);
    }
  });

  await step('En-têtes de sécurité', async () => {
    const home = await raw(anon, 'GET', '/');
    const csp = home.headers['content-security-policy'] || '';
    const script = (csp.match(/script-src([^;]*)/) || [null, ''])[1];
    ok('2. Page d’accueil : politique de contenu présente, scripts de l’application seulement', /default-src 'self'/.test(csp) && /'self'/.test(script) && !/unsafe-inline|unsafe-eval|\*/.test(script), script.trim() || 'absente');
    ok('2. Page d’accueil : cadre refusé, type imposé, référent limité', /DENY/i.test(home.headers['x-frame-options'] || '') && /nosniff/i.test(home.headers['x-content-type-options'] || '') && !!home.headers['referrer-policy'],
      `${home.headers['x-frame-options'] || '-'}, ${home.headers['x-content-type-options'] || '-'}, ${home.headers['referrer-policy'] || '-'}`);
    const v = await raw(anon, 'GET', '/api/version');
    ok('2. API : type imposé, politique de contenu, aucune mise en cache', /nosniff/i.test(v.headers['x-content-type-options'] || '') && !!v.headers['content-security-policy'] && /no-store/.test(v.headers['cache-control'] || ''),
      `${v.headers['x-content-type-options'] || '-'}, ${v.headers['cache-control'] || '-'}`);
    ok('2. Le serveur ne dit pas avec quoi il est construit', !v.headers['x-powered-by'], v.headers['x-powered-by'] || 'aucun en-tête X-Powered-By');
  });

  await step('Origine inconnue', async () => {
    const r = await raw(anon, 'GET', '/api/version', { headers: { Origin: 'https://origine-inconnue.invalid' } });
    ok('3. Une origine inconnue ne reçoit aucun Access-Control-Allow-Origin', r.status === 200 && !r.headers['access-control-allow-origin'], r.headers['access-control-allow-origin'] || 'aucun');
    const pre = await raw(anon, 'OPTIONS', '/api/mails', { headers: { Origin: 'https://origine-inconnue.invalid', 'Access-Control-Request-Method': 'POST' } });
    ok('3. Une demande préalable d’une origine inconnue n’est pas autorisée', !pre.headers['access-control-allow-origin'] && !pre.headers['access-control-allow-methods'], `HTTP ${pre.status}`);
  });

  await step('Sans session', async () => {
    for (const p of ['/api/mails', '/api/users', '/api/openapi.json', '/api/consultations', '/api/pieces/1/contenu']) {
      const r = await raw(anon, 'GET', p);
      ok(`4. ${p} sans session : 401`, r.status === 401, `HTTP ${r.status}`);
    }
    const mcp = await raw(anon, 'POST', '/api/mcp', { data: { jsonrpc: '2.0', id: 1, method: 'tools/list' } });
    ok('4. Connecteur MCP sans session : 401, avec l’adresse du serveur d’autorisation', mcp.status === 401 && /resource_metadata=/.test(mcp.headers['www-authenticate'] || ''), `HTTP ${mcp.status}`);
    const integ = await raw(anon, 'GET', '/api/integration/mails/AC-2026-000001', { headers: { Authorization: 'Bearer crt_jeton-invente' } });
    ok('4. Route d’intégration avec un jeton inventé : refusée', integ.status === 401 || integ.status === 403, `HTTP ${integ.status}`);
  });

  await step('Erreur sans trace technique', async () => {
    const cases = [['GET', '/api/mails/abc'], ['GET', '/api/mails?sort=;DROP'], ['GET', '/api/route-qui-n-existe-pas'], ['GET', '/api/pieces/999999999/contenu']];
    for (const [m, p] of cases) {
      const r = await raw(ctx, m, p);
      ok(`5. ${m} ${p} : refus codé, sans pile ni chemin ni SQL`, r.status >= 400 && r.status < 500 && !leaks(r.text), `HTTP ${r.status}`);
    }
    const bad = await raw(ctx, 'POST', '/api/mails', { headers: { 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' }, data: '{"objet": ' });
    ok('5. Corps JSON mal formé : refus codé, sans trace', bad.status >= 400 && bad.status < 500 && !leaks(bad.text), `HTTP ${bad.status}`);
  });

  await step('Cookie de session et jeton anti-CSRF', async () => {
    const c = (await ctx.cookies(BASE)).find((x) => x.name === 'app_session');
    ok('6. Cookie de session : HttpOnly, Secure, SameSite=Strict', !!c && c.httpOnly === true && c.secure === true && c.sameSite === 'Strict', c ? `httpOnly ${c.httpOnly}, secure ${c.secure}, sameSite ${c.sameSite}` : 'cookie absent');
    const js = await page.evaluate(() => document.cookie);
    ok('6. Le cookie de session est invisible du code de la page', !/app_session/.test(js));
    const w = await raw(ctx, 'POST', '/api/notifications/read', { headers: { 'Content-Type': 'application/json' }, data: '{}' });
    ok('6. Écriture par cookie sans jeton anti-CSRF : 403', w.status === 403 && /CSRF/.test(w.text), `HTTP ${w.status}`);
  });

  await step('Champ inconnu et secrets dans les réponses', async () => {
    const extra = await raw(ctx, 'PUT', '/api/auth/preferences', { headers: { 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' }, data: JSON.stringify({ user_role: 'admin', is_admin_local: true }) });
    ok('7. Un champ hors schéma (rôle dans la requête) est refusé : 400', extra.status === 400, `HTTP ${extra.status}`);
    const after = await raw(ctx, 'GET', '/api/auth/me');
    ok('7. Le compte n’a pas changé', after.status === 200 && JSON.parse(after.text).data.user_role === meData.user_role);
    for (const p of ['/api/users', '/api/auth/me', '/api/settings/auth', '/api/settings', '/api/api-tokens', '/api/webhooks']) {
      const r = await raw(ctx, 'GET', p);
      ok(`7. ${p} : ni empreinte de mot de passe, ni secret, ni jeton dans la réponse`, r.status === 200 && !/password_hash|"password"|token_hash|secret_enc|"client_secret"\s*:\s*"[^"]+"|"smtp_password"\s*:\s*"[^"]+"|crt_[A-Za-z0-9]{12}|whs_[A-Za-z0-9]{12}/.test(r.text), `HTTP ${r.status}`);
    }
  });

  await step('Redirection de HTTP vers HTTPS', async () => {
    if (!HTTP) { say('NON JOUÉ 8. Redirection de HTTP vers HTTPS : RECETTE_HTTP_URL n’est pas donnée'); return; }
    const r = await raw(anon, 'GET', '/login', { base: HTTP });
    ok('8. Une demande en HTTP est redirigée vers HTTPS (301)', r.status === 301 && /^https:\/\//.test(r.headers.location || ''), `HTTP ${r.status}`);
  });
} catch (e) {
  failed += 1;
  say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  say(failed ? `${failed} contrôle(s) en échec` : 'Tous les contrôles sont conformes');
  fs.writeFileSync('rapport-v093.txt', lines.join('\n') + '\n');
  await browser.close();
}
process.exit(failed ? 1 : 0);
