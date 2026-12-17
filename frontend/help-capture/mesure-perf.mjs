/**
 * Mesure des temps de réponse (E64), en lecture seule. Écrit pour la bascule PostgreSQL de NIXUS (0.11.2, 17/12/2026), versé au dépôt
 * en 0.11.3 pour comparer chaque version à la précédente (E128 : fiche d'un courrier 609 ms en médiane avant la correction).
 * Compte et mot de passe : variables d'environnement de la fenêtre PowerShell, jamais écrits dans le script.
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD, RECETTE_HEADLESS (comme recette.mjs)
 *   RECETTE_PERF_LABEL  nom de la mesure (sqlite, postgresql) : rapport-perf-<nom>.txt
 * Chaque requête est jouée 7 fois ; le rapport donne la médiane et le maximum en millisecondes.
 * Seuils du cahier des charges (CN-005) : bannette sous 1 s, pièce sous 2 s.
 */
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
const LABEL = (process.env.RECETTE_PERF_LABEL || 'mesure').replace(/[^a-z0-9-]/gi, '');
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD.'); process.exit(2); }

const lines = [];
const say = (s) => { console.log(s); lines.push(s); };
const headless = process.env.RECETTE_HEADLESS === '1';
let browser;
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const page = await ctx.newPage();
await page.goto(`${BASE}/login`);
await page.fill('#email', USER);
await page.fill('#password', PASSWORD);
await page.click('button[type=submit]');
try { await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 }); }
catch { say('ÉCHEC connexion'); await browser.close(); process.exit(1); }
await page.waitForLoadState('networkidle');

const time = (url, n = 7) => page.evaluate(async ({ url, n }) => {
  const t = [];
  let status = 0; let size = 0; let total = null;
  for (let i = 0; i < n; i += 1) {
    const a = performance.now();
    const r = await fetch(url, { cache: 'no-store' });
    const buf = await r.arrayBuffer();
    t.push(performance.now() - a);
    status = r.status; size = buf.byteLength;
    if (i === 0 && (r.headers.get('content-type') || '').includes('json')) {
      try { const j = JSON.parse(new TextDecoder().decode(buf)); total = j.pagination ? j.pagination.total : (Array.isArray(j.data) ? j.data.length : null); } catch { /* contenu non JSON */ }
    }
  }
  t.sort((x, y) => x - y);
  return { status, size, total, med: Math.round(t[Math.floor(n / 2)]), max: Math.round(t[n - 1]) };
}, { url, n });
const json = (url) => page.evaluate(async (u) => (await fetch(u)).json(), url);

say(`Mesure ${LABEL} sur ${BASE}, ${new Date().toISOString()}`);
say('requête | statut | éléments | médiane ms | max ms');
const row = (name, r) => say(`${name} | ${r.status} | ${r.total ?? '-'} | ${r.med} | ${r.max}`);
row('compteurs des bannettes', await time('/api/mails/counts'));
for (const box of ['a_attribuer', 'mon_service', 'moi', 'en_copie', 'clos']) row(`bannette ${box}`, await time(`/api/mails?box=${box}`));
row('registre, 200 lignes', await time('/api/mails?limit=200'));
row('pièces à enregistrer', await time('/api/pieces?status=a_enregistrer'));
const mails = await json('/api/mails?limit=1');
if (mails.data && mails.data[0]) row('fiche d’un courrier', await time(`/api/mails/${mails.data[0].id}`));
const pieces = await json('/api/pieces?limit=20');
const p = (pieces.data || []).find((x) => x.id);
if (p) { row('fiche d’une pièce', await time(`/api/pieces/${p.id}`)); row('contenu d’une pièce', await time(`/api/pieces/${p.id}/contenu`)); }
const a = Date.now();
await page.goto(`${BASE}/bannettes`); await page.waitForSelector('h1'); await page.waitForLoadState('networkidle');
say(`écran Bannettes complet (navigation) | - | - | ${Date.now() - a} | -`);
await browser.close();
fs.writeFileSync(`rapport-perf-${LABEL}.txt`, lines.join('\n') + '\n');
