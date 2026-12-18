/**
 * Recette de la version 0.11.5 (E125, action 81) : sur chaque écran, ce que lit un lecteur d'écran. Aucune icône n'y est lue par son nom
 * anglais (« plus », « search », « check »…), seule ou devant le libellé d'une commande, et chaque bouton a un nom. Le script lit l'arbre
 * d'accessibilité de Chrome (ariaSnapshot de Playwright), écran par écran, puis la fiche d'un courrier et ses onglets.
 * Lecture seule : il n'écrit rien sur l'instance (la session vient de recette-tout.mjs ou d'une connexion du compte de recette).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  comme recette.mjs ; compte administrateur qui tient le registre de l'entité AC
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Résultat : une ligne OK ou ÉCHEC par écran et un rapport rapport-v0115.txt avec les noms en cause.
 */
import { chromium } from 'playwright';
import { ficheChargee, reuseSession } from './session.mjs';
import { audit } from './noms-lus.mjs';
import fs from 'fs';
import path from 'path';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD dans cette fenêtre PowerShell.'); process.exit(2); }

/** Écrans du compte de recette (administrateur, registre de l'AC) ; un écran que le compte ne voit pas est dit tel quel, sans échec. */
const SCREENS = ['/accueil', '/tableau-de-bord', '/bannettes', '/taches', '/suppleances', '/a-enregistrer', '/enregistrer', '/registre', '/college', '/contacts',
  '/sortant', '/sortant/serie', '/recherche', '/statistiques', '/consultations', '/rgpd', '/admin/utilisateurs', '/admin/registres', '/admin/services',
  '/admin/types', '/admin/circuits', '/admin/parametres', '/admin/import', '/admin/connecteurs', '/help', '/tickets', '/accessibility'];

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

try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => {
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    return r.status;
  }, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  const me = await page.evaluate(async () => (await (await fetch('/api/auth/me')).json()).data);
  const lang = me.preferred_lang || 'fr';
  say(`Recette 0.11.5 (E125, noms lus) sur ${BASE}, ${new Date().toISOString()}, langue du compte : ${lang}`);

  let total = 0;
  for (const screen of SCREENS) {
    await step(screen, async () => {
      await page.goto(`${BASE}${screen}`);
      await page.waitForSelector('h1', { timeout: 20000 }).catch(() => null);
      await pause(900);
      if (!page.url().includes(screen)) { say(`—     ${screen} : écran hors des droits du compte (redirigé vers ${new URL(page.url()).pathname})`); return; }
      const r = await audit(page);
      total += r.named;
      ok(`2. ${screen} : aucun nom anglais lu (icône ou commande), chaque bouton a un nom (${r.named} commandes nommées)`, r.bad.length === 0, r.bad.slice(0, 8).join(' | '));
    });
  }

  await step('Fiche', async () => {
    await page.goto(`${BASE}/registre`);
    await page.locator('.ant-table-row').first().click();
    await page.waitForSelector('.ant-drawer:visible');
    await ficheChargee(page);
    await pause(600);
    const tabs = page.locator('.ant-drawer:visible [role="tab"]');
    const n = await tabs.count();
    const names = [];
    for (let i = 0; i < n; i += 1) {
      const tab = tabs.nth(i);
      names.push((await tab.innerText()).trim());
      await tab.click(); await pause(500);
      const r = await audit(page, '.ant-drawer:visible');
      total += r.named;
      ok(`3. Fiche d’un courrier, onglet « ${names[i]} » : aucun nom anglais lu (icône ou commande), chaque bouton a un nom (${r.named} commandes nommées)`, r.bad.length === 0, r.bad.slice(0, 8).join(' | '));
    }
    if (n === 0) {
      const r = await audit(page, '.ant-drawer:visible');
      ok(`3. Fiche d’un courrier : aucun nom anglais lu (${r.named} commandes nommées)`, r.bad.length === 0, r.bad.slice(0, 8).join(' | '));
    }
    await page.keyboard.press('Escape');
  });

  await step('Menu de la personne', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1');
    await page.locator('header .app-user, header [data-user-menu], header .ant-dropdown-trigger').last().click().catch(() => null);
    await pause(500);
    const r = await audit(page);
    ok('4. En-tête et menu de la personne ouverts : aucun nom anglais lu', r.bad.length === 0, r.bad.slice(0, 8).join(' | '));
    await page.keyboard.press('Escape');
  });
  say(`${total} commandes nommées relues.`);
} catch (e) {
  failed += 1;
  say(`ÉCHEC recette interrompue : ${String(e.message).split('\n')[0]}`);
} finally {
  await browser.close();
  say(`Bilan : ${failed === 0 ? 'tous les contrôles sont conformes' : `${failed} contrôle(s) en échec`}.`);
  fs.writeFileSync(path.resolve('rapport-v0115.txt'), lines.join('\n') + '\n');
  process.exit(failed ? 1 : 0);
}
