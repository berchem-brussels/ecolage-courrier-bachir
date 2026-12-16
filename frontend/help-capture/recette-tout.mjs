/**
 * Lance les dix-sept scripts de recette à la suite avec UNE seule connexion du compte de recette (versions 0.6.2 à 0.10.2).
 * Variables : RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD (comme les autres scripts, jamais dans un fichier) ; RECETTE_HEADLESS.
 * La session est passée aux scripts par la variable RECETTE_SESSION de leur processus, puis fermée à la fin (déconnexion).
 * Résultat : la sortie de chaque script, puis un bilan ; code de sortie 1 si un script échoue.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD dans cette fenêtre PowerShell.'); process.exit(2); }
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = (process.env.RECETTE_SCRIPTS || 'recette.mjs,recette-faq.mjs,recette-e55.mjs,recette-agent.mjs,recette-confidentialite.mjs,recette-v060.mjs,recette-v063.mjs,recette-v064.mjs,recette-v065.mjs,recette-v066.mjs,recette-v067.mjs,recette-v070.mjs,recette-v080.mjs,recette-v090.mjs,recette-v091.mjs,recette-v093.mjs,recette-v0100.mjs').split(',').map((s) => s.trim()).filter(Boolean);

let browser;
try { browser = await chromium.launch({ channel: 'chrome', headless: true }); } catch { browser = await chromium.launch({ headless: true }); }
const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
const login = await ctx.request.post(`${BASE}/api/auth/login`, { data: { email: USER, password: PASSWORD } });
if (login.status() !== 200) { console.error(`ÉCHEC connexion du compte de recette (${login.status()})`); await browser.close(); process.exit(1); }
const cookies = await ctx.cookies(BASE);
console.log(`Session de recette ouverte (une connexion pour ${SCRIPTS.length} scripts).`);

const results = [];
for (const s of SCRIPTS) {
  console.log(`\n===== ${s} =====`);
  const r = spawnSync(process.execPath, [path.join(HERE, s)], { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8', env: { ...process.env, RECETTE_SESSION: JSON.stringify(cookies) } });
  process.stdout.write(r.stdout || '');
  const out = r.stdout || '';
  results.push({ s, code: r.status, ok: (out.match(/^OK /gm) || []).length, ko: (out.match(/ÉCHEC/g) || []).length });
}

const me = await ctx.request.get(`${BASE}/api/auth/me`).catch(() => null);
const csrf = me && me.status() === 200 ? (await me.json()).data.csrf_token : '';
await ctx.request.post(`${BASE}/api/auth/logout`, { headers: { 'X-CSRF-Token': csrf } }).catch(() => {});
await browser.close();

console.log('\n===== Bilan =====');
for (const r of results) console.log(`${r.code === 0 && r.ko === 0 ? 'OK   ' : 'ÉCHEC'} ${r.s} : ${r.ok} contrôles conformes, ${r.ko} en échec (code ${r.code})`);
const total = results.reduce((n, r) => n + r.ok, 0);
const bad = results.filter((r) => r.code !== 0 || r.ko > 0).length;
console.log(`${total} contrôles conformes ; ${bad} script(s) en échec.`);
process.exit(bad ? 1 : 0);
