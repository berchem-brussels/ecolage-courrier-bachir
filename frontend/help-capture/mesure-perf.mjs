/**
 * Mesure des temps de réponse (E64, E128). Écrit pour la bascule PostgreSQL de NIXUS (0.11.2, 17/12/2026), versé au dépôt en 0.11.3
 * pour comparer chaque version à la précédente.
 *
 * Depuis la 0.11.4 (E129) : chaque requête passe par le client HTTP de Playwright (`ctx.request`), avec les cookies de la connexion,
 * et non plus par un `fetch` lancé depuis une page de l'application. Une page peut changer d'adresse pendant une mesure (la mesure de
 * la 0.11.3 s'est arrêtée sur « Execution context was destroyed ») ; le client HTTP n'a ni page, ni navigation, ni règle CSP.
 * La page ne sert plus qu'à la dernière ligne, le temps d'affichage complet de l'écran Bannettes.
 *
 * Écritures : une seule, minimale et sans effet visible. La préférence de thème du compte est relue puis réenregistrée à l'identique
 * (PUT /api/auth/preferences) : la ligne « écriture minimale » chiffre le coût d'une validation en base, à comparer avec la lecture
 * simple de la ligne au-dessus (E128). Les fiches inscrivent aussi chacune une consultation au journal, comme dans l'application.
 *
 * Depuis la 0.11.6 (E64) : recherche d'un numéro exact dans le registre, et ouverture d'une pièce rattachée à un courrier du registre
 * (seuil de 2 s, CN-005) ; l'ouverture inscrit, elle aussi, une consultation au journal.
 *
 * Compte et mot de passe : variables d'environnement de la fenêtre PowerShell, jamais écrits dans le script.
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD, RECETTE_HEADLESS (comme recette.mjs)
 *   RECETTE_PERF_LABEL  nom de la mesure (avant-0114, apres-0114…) : rapport-perf-<nom>.txt
 * Chaque requête est jouée 7 fois ; le rapport donne le minimum, la médiane et le maximum en millisecondes. Une réponse 429 (limite
 * de l'instance) attend la fin de la fenêtre annoncée puis est rejouée, sans compter dans la mesure ; le rapport dit combien.
 * Seuils du cahier des charges (CN-005) : bannette sous 1 s, pièce sous 2 s.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import { waitSeconds } from './session.mjs';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
const LABEL = (process.env.RECETTE_PERF_LABEL || 'mesure').replace(/[^a-z0-9-]/gi, '');
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD.'); process.exit(2); }

const lines = [];
const say = (s) => { console.log(s); lines.push(s); };
const save = () => fs.writeFileSync(`rapport-perf-${LABEL}.txt`, lines.join('\n') + '\n');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const headless = process.env.RECETTE_HEADLESS === '1';
let browser;
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const http = ctx.request;
let replays = 0;

/** Une requête par le client HTTP ; une réponse 429 attend la fenêtre annoncée puis est rejouée (une fois par réponse 429). */
async function send(method, url, body) {
  for (;;) {
    const a = performance.now();
    const r = await http.fetch(`${BASE}${url}`, { method, headers: body && csrf ? { 'X-CSRF-Token': csrf } : {}, data: body || undefined, failOnStatusCode: false });
    const buf = await r.body();
    const ms = performance.now() - a;
    if (r.status() !== 429) return { r, buf, ms };
    replays += 1;
    const wait = waitSeconds(r.headers());
    console.log(`  limite de l'instance (429) sur ${method} ${url} : reprise dans ${wait + 1} s`);
    await pause((wait + 1) * 1000);
  }
}

// Connexion par le même client, avec la même reprise : la connexion compte parmi les écritures de l'instance.
let csrf = null;
const login = await send('POST', '/api/auth/login', { email: USER, password: PASSWORD });
if (login.r.status() !== 200) { say(`ÉCHEC connexion (${login.r.status()})`); save(); await browser.close(); process.exit(1); }
csrf = JSON.parse(login.buf.toString('utf8')).data.csrf_token;

const time = async (method, url, body, n = 7) => {
  const t = []; let status = 0; let size = 0; let total = null;
  for (let i = 0; i < n; i += 1) {
    const { r, buf, ms } = await send(method, url, body);
    t.push(ms); status = r.status(); size = buf.length;
    if (i === 0 && (r.headers()['content-type'] || '').includes('json')) {
      try { const j = JSON.parse(buf.toString('utf8')); total = j.pagination ? j.pagination.total : (Array.isArray(j.data) ? j.data.length : null); } catch { /* contenu non JSON */ }
    }
  }
  t.sort((x, y) => x - y);
  return { status, size, total, min: Math.round(t[0]), med: Math.round(t[Math.floor(n / 2)]), max: Math.round(t[n - 1]) };
};
const json = async (url) => JSON.parse((await send('GET', url)).buf.toString('utf8'));
const row = (name, r) => say(`${name} | ${r.status} | ${r.total ?? '-'} | ${r.min} | ${r.med} | ${r.max}`);

try {
  say(`Mesure ${LABEL} sur ${BASE}, ${new Date().toISOString()} (client HTTP de Playwright, 7 passages par requête)`);
  say('requête | statut | éléments | min ms | médiane ms | max ms');
  row('version de l’application (sans base)', await time('GET', '/api/version'));
  row('lecture simple (session, /api/auth/me)', await time('GET', '/api/auth/me'));
  const me = await json('/api/auth/me');
  const theme = me.data && me.data.theme;
  if (theme === 'clair' || theme === 'sombre') row(`écriture minimale (thème « ${theme} » réenregistré)`, await time('PUT', '/api/auth/preferences', { theme }));
  else say('écriture minimale | - | - | - | - | - (thème du compte illisible : écriture non mesurée)');
  row('compteurs des bannettes', await time('GET', '/api/mails/counts'));
  for (const box of ['a_attribuer', 'mon_service', 'moi', 'en_copie', 'clos']) row(`bannette ${box}`, await time('GET', `/api/mails?box=${box}`));
  row('registre, 200 lignes', await time('GET', '/api/mails?limit=200'));
  row('pièces à enregistrer', await time('GET', '/api/pieces?status=a_enregistrer'));
  const mails = (await json('/api/mails?limit=5')).data || [];
  for (const [i, m] of mails.entries()) row(i === 0 ? 'fiche d’un courrier' : `fiche d’un courrier (${i + 1}e)`, await time('GET', `/api/mails/${m.id}`));
  if (mails[0]) row('registre, recherche d’un numéro exact', await time('GET', `/api/mails?q=${encodeURIComponent(mails[0].number)}`));
  // Pièce rattachée à un courrier (CN-005 : ouverture sous 2 s, E64) : la file « À enregistrer » est souvent vide, la pièce se cherche
  // donc parmi les courriers du registre qui en ont une (0.11.6 ; avant, la mesure prenait la file et ne mesurait aucune pièce).
  let avecPiece = null;
  for (const q of ['limit=200', 'limit=200&order=asc']) avecPiece = avecPiece || ((await json(`/api/mails?${q}`)).data || []).find((m) => m.files_count > 0);
  const p = avecPiece ? ((await json(`/api/mails/${avecPiece.id}`)).data.pieces || []).find((x) => x.id) : null;
  if (p) { row('fiche d’une pièce', await time('GET', `/api/pieces/${p.id}`)); row(`contenu d’une pièce (${p.mime}, ${p.size_bytes} octets)`, await time('GET', `/api/pieces/${p.id}/contenu`)); }
  else say('contenu d’une pièce | - | - | - | - | - (aucun courrier du registre n’a de pièce)');
  const page = await ctx.newPage();
  const a = Date.now();
  await page.goto(`${BASE}/bannettes`); await page.waitForSelector('h1'); await page.waitForLoadState('networkidle');
  say(`écran Bannettes complet (navigation) | - | - | - | ${Date.now() - a} | -`);
  say(`reprises après la limite de l’instance (429) : ${replays}`);
} catch (e) {
  say(`ARRÊT de la mesure : ${e.message.split('\n')[0]}`);
  process.exitCode = 1;
} finally {
  save();
  await browser.close();
}
