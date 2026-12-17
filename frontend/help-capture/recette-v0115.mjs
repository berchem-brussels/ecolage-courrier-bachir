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
import fs from 'fs';
import path from 'path';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD dans cette fenêtre PowerShell.'); process.exit(2); }

/** Noms des icônes d'Ant Design (paquet @ant-design/icons 5.6.1, sans le suffixe Outlined, Filled ou TwoTone) : ce qu'un lecteur d'écran lit. */
const ICONS = new Set([
  'account-book aim alert alibaba align-center align-left align-right alipay alipay-circle alipay-square aliwangwang aliyun amazon amazon-circle',
  'amazon-square android ant-cloud ant-design apartment api apple appstore appstore-add area-chart arrow-down arrow-left arrow-right arrow-up arrows-alt',
  'audio audio-muted audit backward baidu bank bar-chart barcode bars behance behance-circle behance-square bell bg-colors bilibili block bold book',
  'border border-bottom border-horizontal border-inner border-left border-outer border-right border-top border-verticle borderless-table box-plot',
  'branches bug build bulb calculator calendar camera car caret-down caret-left caret-right caret-up carry-out check check-circle check-square chrome ci',
  'ci-circle clear clock-circle close close-circle close-square cloud cloud-download cloud-server cloud-sync cloud-upload cluster code code-sandbox',
  'code-sandbox-circle code-sandbox-square codepen codepen-circle codepen-square coffee column-height column-width comment compass compress console-sql',
  'contacts container control copy copyright copyright-circle credit-card crown customer-service dash dashboard database delete delete-column delete-row',
  'delivered-procedure deployment-unit desktop diff dingding dingtalk dingtalk-circle dingtalk-square disconnect discord dislike docker dollar',
  'dollar-circle dot-chart dot-net double-left double-right down down-circle down-square download drag dribbble dribbble-circle dribbble-square dropbox',
  'dropbox-circle dropbox-square edit ellipsis enter environment euro euro-circle exception exclamation exclamation-circle expand expand-alt experiment',
  'export eye eye-invisible facebook fall fast-backward fast-forward field-binary field-number field-string field-time file file-add file-done file-excel',
  'file-exclamation file-gif file-image file-jpg file-markdown file-pdf file-ppt file-protect file-search file-sync file-text file-unknown file-word',
  'file-zip filter fire flag folder folder-add folder-open folder-view font-colors font-size fork form format-painter forward frown fullscreen',
  'fullscreen-exit function fund fund-projection-screen fund-view funnel-plot gateway gif gift github gitlab global gold golden google google-circle',
  'google-plus google-plus-circle google-plus-square google-square group harmony-os hdd heart heat-map highlight history holder home hourglass html5',
  'idcard ie ie-circle ie-square import inbox info info-circle insert-row-above insert-row-below insert-row-left insert-row-right instagram insurance',
  'interaction issues-close italic java java-script key kubernetes laptop layout left left-circle left-square like line line-chart line-height link',
  'linkedin linux loading loading3-quarters lock login logout mac-command mail man medicine-box medium medium-circle medium-square medium-workmark meh',
  'menu menu-fold menu-unfold merge merge-cells message minus minus-circle minus-square mobile money-collect monitor moon more muted node-collapse',
  'node-expand node-index notification number one-to-one open-ai ordered-list paper-clip partition pause pause-circle pay-circle percentage phone',
  'pic-center pic-left pic-right picture pie-chart pinterest play-circle play-square plus plus-circle plus-square pound pound-circle poweroff printer',
  'product profile project property-safety pull-request pushpin python qq qq-circle qq-square qrcode question question-circle radar-chart',
  'radius-bottomleft radius-bottomright radius-setting radius-upleft radius-upright read reconciliation red-envelope reddit reddit-circle reddit-square',
  'redo reload rest retweet right right-circle right-square rise robot rocket rollback rotate-left rotate-right ruby safety safety-certificate save scan',
  'schedule scissor search security-scan select send setting shake share-alt shop shopping shopping-cart shrink signal signature sisternode sketch',
  'sketch-circle sketch-square skin skype slack slack-circle slack-square sliders small-dash smile snippets solution sort-ascending sort-descending sound',
  'split-cells spotify star step-backward step-forward stock stop strikethrough subnode sun swap swap-left swap-right switcher sync table tablet tag tags',
  'taobao taobao-circle taobao-square team thunderbolt tik-tok to-top tool trademark trademark-circle transaction translation trophy truck twitch twitter',
  'twitter-circle twitter-square underline undo ungroup unlock unordered-list up up-circle up-square upload usb user user-add user-delete user-switch',
  'usergroup-add usergroup-delete verified vertical-align-bottom vertical-align-middle vertical-align-top vertical-left vertical-right video-camera',
  'video-camera-add wallet warning wechat wechat-work weibo weibo-circle weibo-square whats-app wifi windows woman x yahoo youtube yuque zhihu',
  'zhihu-circle zhihu-square zoom-in zoom-out',
].join(' ').split(' '));

/** Noms anglais écrits en dur dans Ant Design et ses briques (rc-table, rc-segmented, rc-input-number, rc-notification, rc-tree). */
const ENGLISH = new Set(['Select all', 'Custom selection', 'segmented control', 'Increase Value', 'Decrease Value', 'Close', 'for screen reader', 'Expand row', 'Collapse row']);

/** Écrans du compte de recette (administrateur, registre de l'AC) ; un écran que le compte ne voit pas est dit tel quel, sans échec. */
const SCREENS = ['/accueil', '/tableau-de-bord', '/bannettes', '/taches', '/suppleances', '/a-enregistrer', '/enregistrer', '/registre', '/college', '/contacts',
  '/sortant', '/sortant/serie', '/recherche', '/statistiques', '/consultations', '/rgpd', '/admin/utilisateurs', '/admin/registres', '/admin/services',
  '/admin/types', '/admin/circuits', '/admin/parametres', '/admin/import', '/admin/connecteurs', '/help', '/tickets', '/accessibility'];
const ROLES = new Set(['img', 'button', 'link', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'option', 'checkbox', 'radio', 'switch', 'combobox', 'columnheader', 'treeitem']);

const lines = [];
let failed = 0;
const say = (s) => { console.log(s); lines.push(s); };
const ok = (name, cond, detail = '') => { if (!cond) failed += 1; say(`${cond ? 'OK   ' : 'ÉCHEC'} ${name}${detail ? ' : ' + detail : ''}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { failed += 1; say(`ÉCHEC ${name} : ${String(e.message).split('\n')[0]}`); } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Lit l'arbre d'accessibilité de la page et renvoie les noms en cause : une icône exposée sous son nom anglais, une commande dont le nom
 * commence par un nom d'icône (« plus Nouveau courrier »), un bouton sans nom. Les autres nœuds sont comptés pour le rapport.
 */
async function audit(page, scope = 'body') {
  const tree = await page.locator(scope).first().ariaSnapshot();
  const bad = [];
  let named = 0;
  for (const line of tree.split('\n')) {
    const m = /^\s*- ([a-z]+)(?: "((?:[^"\\]|\\.)*)")?/.exec(line);
    if (!m) continue;
    const role = m[1];
    const name = (m[2] || '').replace(/\\"/g, '"').trim();
    if (ENGLISH.has(name)) { bad.push(`${role} lu en anglais « ${name} »`); continue; }
    if (!ROLES.has(role)) continue;
    // Un nom d'icône est en minuscules ; un libellé de l'application commence par une majuscule ou un chiffre.
    if (ICONS.has(name) || ICONS.has(name.split(/\s+/)[0])) bad.push(role === 'img' ? `icône lue « ${name} »` : `${role} lu « ${name} »`);
    else if (role === 'button' && !name) bad.push('bouton sans nom');
    else if (role !== 'img') named += 1;
  }
  return { bad: [...new Set(bad)], named };
}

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
