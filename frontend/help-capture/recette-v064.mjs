/**
 * Recette de la version 0.6.4, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.6.4 ajoute : refus des paramètres répétés de l'envoi en série (E100) et assistant (chatbot) audité (E70).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit tenir le registre de l'entité AC (secrétariat ou gestionnaire)
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance : rien (lectures seulement ; l'assistant ne fait aucun appel au serveur).
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v064.txt.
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
  say(`Recette 0.6.4 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let ac;

  await step('Préparation', async () => {
    const v = await get('/api/version');
    const atLeast = (x, min) => { const a = String(x).split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; };
    ok('0. L’instance répond en 0.6.4 ou plus récente', v.status === 200 && atLeast(v.body.data.version, '0.6.4'), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
    ac = (await get('/api/entities?limit=50')).body.data.find((e) => e.code === 'AC');
  });

  await step('Paramètres répétés (E100)', async () => {
    const base = await get(`/api/outgoing/batch?entity_id=${ac.id}`);
    ok('1. La série du jour répond normalement (200)', base.status === 200, `HTTP ${base.status}`);
    const cases = [
      ['entité répétée', `/api/outgoing/batch?entity_id=${ac.id}&entity_id=${ac.id}`],
      ['date répétée', `/api/outgoing/batch?entity_id=${ac.id}&date=2026-12-09&date=2026-12-10`],
      ['date en liste', `/api/outgoing/batch?entity_id=${ac.id}&date[]=2026-12-09`],
      ['langue répétée', `/api/outgoing/batch/deposit-list?entity_id=${ac.id}&lang=fr&lang=nl`],
      ['ids répétés', `/api/outgoing/batch/letters?entity_id=${ac.id}&ids=1&ids=2`],
    ];
    for (const [name, url] of cases) {
      const r = await get(url);
      ok(`1. ${name} : refusé (400 VALIDATION)`, r.status === 400 && r.body && r.body.code === 'VALIDATION', `HTTP ${r.status} ${r.body && r.body.code}`);
    }
  });

  await step('Assistant (E70)', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(1000);
    let apiCalls = 0;
    const count = (r) => { if (r.url().includes('/api/')) apiCalls += 1; };
    await page.getByRole('button', { name: "Ouvrir l'assistant" }).click();
    const dialog = page.getByRole('dialog', { name: 'Assistant' });
    const ask = async (q) => { await dialog.getByLabel('Votre question').fill(q); await dialog.getByLabel('Votre question').press('Enter'); await pause(300); };
    page.on('request', count);
    await ask('où déposer un scan ?');
    let text = await dialog.innerText();
    ok('2. « où déposer un scan ? » : réponse « À enregistrer »', text.includes('Pour enregistrer un courrier scanné'));
    await ask('lijst van postafgifte');
    text = await dialog.innerText();
    ok('2. Question en néerlandais : réponse « Envoi en série »', text.includes('le registre ouvre « Envoi en série »'));
    await ask('pli confidentiel');
    text = await dialog.innerText();
    ok('2. « pli confidentiel » : réponse sur les niveaux', text.includes('Un courrier a un niveau'));
    await ask('zzz');
    text = await dialog.innerText();
    ok('2. Question inconnue : renvoi au mode d’emploi', text.includes("Je n'ai pas trouvé de réponse"));
    page.off('request', count);
    ok('2. Aucune question n’est envoyée au serveur', apiCalls === 0, `${apiCalls} appel(s)`);
    ok('2. Le compte du registre n’a pas la phrase « pas ouvert à votre rôle »', !text.includes('n’est pas ouvert à votre rôle'));
    const buttons = dialog.getByRole('button', { name: "Ouvrir l'écran" });
    ok('2. Les réponses avec écran ont leur bouton « Ouvrir l’écran »', (await buttons.count()) >= 2, `${await buttons.count()} bouton(s)`);
    await buttons.first().click();
    await page.waitForURL(/\/a-enregistrer/, { timeout: 10000 });
    ok('2. « Ouvrir l’écran » mène à « À enregistrer »', page.url().includes('/a-enregistrer'), page.url().replace(BASE, ''));
  });
} catch (e) {
  failed += 1; say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v064.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
