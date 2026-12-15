/**
 * Recette de la version 0.6.5, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.6.5 ajoute : le choix des notifications par courriel (CE-141, E92) dans le menu de la personne.
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte de recette
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance : le choix de notification du compte de recette, changé puis remis à sa valeur de départ
 * (deux lignes au journal d'audit). Aucun courriel ne part : le choix « résumé quotidien » n'envoie rien avant le lendemain matin, et il
 * est remis aussitôt.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v065.txt.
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

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }

const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const page = await ctx.newPage();
const get = (url) => page.evaluate(async (url) => { const r = await fetch(url); return { status: r.status, body: await r.json().catch(() => null) }; }, url);

try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.6.5 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  const put = (url, body) => page.evaluate(async ({ url, body }) => {
    const me = await (await fetch('/api/auth/me')).json();
    const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, { url, body });
  let start = 'aucune';
  let ready = false;

  await step('Préparation', async () => {
    const v = await get('/api/version');
    const atLeast = (x, min) => { const a = String(x).split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; };
    ok('0. L’instance répond en 0.6.5 ou plus récente', v.status === 200 && atLeast(v.body.data.version, '0.6.5'), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
    const me = (await get('/api/auth/me')).body.data;
    start = me.notify_email;
    ready = me.mail_ready === true;
    ok('1. Le profil porte le choix de notification par courriel', ['aucune', 'immediate', 'quotidien'].includes(me.notify_email), me.notify_email);
    ok('1. Le profil dit si la messagerie est réglée', typeof me.mail_ready === 'boolean', `messagerie réglée : ${me.mail_ready}`);
  });

  await step('Contrôle du choix', async () => {
    const bad = await put('/api/auth/preferences', { notify_email: 'toujours' });
    ok('2. Un choix inconnu est refusé (400)', bad.status === 400, `HTTP ${bad.status}`);
  });

  await step('Fenêtre du menu', async () => {
    await page.goto(`${BASE}/bannettes`); await page.waitForSelector('h1'); await pause(800);
    await page.locator('header button[aria-label]').last().click();
    await page.getByRole('menuitem', { name: 'Notifications par courriel' }).click();
    const dialog = page.getByRole('dialog', { name: 'Notifications par courriel' });
    await dialog.waitFor();
    ok('3. Le menu de la personne ouvre « Notifications par courriel »', await dialog.isVisible());
    const text = await dialog.innerText();
    ok('3. La fenêtre rappelle que le courriel ne porte ni l’objet ni l’expéditeur', text.includes('jamais l’objet ni l’expéditeur'));
    ok('3. L’avertissement « messagerie non réglée » suit l’état de l’instance', text.includes('pas encore réglée') === !ready, ready ? 'messagerie réglée : pas d’avertissement' : 'messagerie non réglée : avertissement affiché');
    const target = start === 'quotidien' ? 'immediate' : 'quotidien';
    await dialog.getByRole('radio', { name: target === 'quotidien' ? /résumé chaque matin/ : /Immédiatement/ }).check();
    await dialog.getByRole('button', { name: 'Enregistrer' }).click();
    await pause(800);
    const after = (await get('/api/auth/me')).body.data.notify_email;
    ok('4. Le choix fait à l’écran est enregistré', after === target, after);
    const back = await put('/api/auth/preferences', { notify_email: start });
    const restored = (await get('/api/auth/me')).body.data.notify_email;
    ok('5. Nettoyage : le choix de départ est remis', back.status === 200 && restored === start, restored);
  });
} catch (e) {
  failed += 1; say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v065.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
