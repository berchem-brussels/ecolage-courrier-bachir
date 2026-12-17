/**
 * Recette de la version 0.11.0 et suivantes (kit de Renaud : menu, style et aide), à lancer depuis un poste qui atteint l'instance.
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  comme recette.mjs ; compte administrateur qui tient le registre de l'entité AC
 *   RECETTE_VERSION   version attendue au bas du menu (0.11.5 par défaut)
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance d'acceptance, et défait à la fin même en cas d'échec :
 *   - trois comptes de test de l'AC (agent, secrétariat, auditeur), mot de passe aléatoire jamais affiché, désactivés à la fin ;
 *   - l'organisation du menu, le thème et le niveau de détail du compte de recette, remis à leur valeur de départ (« Par thèmes », clair
 *     et « Simple » s'ils n'avaient jamais été choisis).
 * Le mode d'emploi imprimable appelle l'impression du navigateur : le script la remplace par un compteur, sans fenêtre d'impression.
 * Résultat : une ligne OK ou ÉCHEC par contrôle, un rapport rapport-v0110.txt et des captures dans captures-v0110.
 */
import { chromium } from 'playwright';
import { guardWriteLimit, menuEntries, reuseSession } from './session.mjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD dans cette fenêtre PowerShell.'); process.exit(2); }

// Version attendue au bas du menu (RECETTE_VERSION, comme recette.mjs).
const VERSION = process.env.RECETTE_VERSION || '0.11.5';
const TAG = Date.now().toString(36);
const OUT = path.resolve('captures-v0110');
fs.mkdirSync(OUT, { recursive: true });
const lines = [];
let failed = 0;
const say = (s) => { console.log(s); lines.push(s); };
const ok = (name, cond, detail = '') => { if (!cond) failed += 1; say(`${cond ? 'OK   ' : 'ÉCHEC'} ${name}${detail ? ' : ' + detail : ''}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { failed += 1; say(`ÉCHEC ${name} : ${String(e.message).split('\n')[0]}`); } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const THEMES = ['Mon travail', 'Réception du courrier', 'Envoi du courrier', 'Suivi et contrôle', 'Administration', 'Aide'];
const JOURNEY = ['Recevoir', 'Répartir', 'Traiter', 'Répondre', 'Suivre', 'Paramétrer', 'Aide'];
const VIEW_STORE = 'courrier.menu_view';
const MENU_BUTTON = 'header button[aria-label="Ouvrir ou fermer le menu"]';

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }

/** Une identité = un contexte de navigateur (cookies propres) et une page ; l'impression du navigateur y est remplacée par un compteur. */
async function identity(email, password) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
  await ctx.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
  const page = await ctx.newPage();
  const shared = await reuseSession(ctx, BASE, email);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => {
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    return r.status;
  }, { email, password });
  if (login !== 200) throw new Error(`connexion refusée (${login}) pour ${email.replace(/@.*/, '@…')}`);
  const api = (method, url, body) => page.evaluate(async ({ method, url, body }) => {
    const me = await (await fetch('/api/auth/me')).json();
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json().catch(() => null) };
  }, { method, url, body });
  return { ctx, page, api };
}

/** Titres des groupes du menu latéral, dans l'ordre ; groupes ouverts ; entrée choisie. */
const groupTitles = (page) => page.locator('.app-nav > .ant-menu-submenu > .ant-menu-submenu-title').allInnerTexts().then((a) => a.map((s) => s.trim()));
const openTitles = (page) => page.locator('.app-nav > .ant-menu-submenu-open > .ant-menu-submenu-title').allInnerTexts().then((a) => a.map((s) => s.trim()));
const selectedEntry = (page) => page.locator('.app-nav .ant-menu-item-selected').first().innerText().then((s) => s.trim()).catch(() => '');
/** Les groupes présents sont dans l'ordre attendu (un groupe vide disparaît). */
const inOrder = (got, expected) => got.every((g, i) => i === 0 || expected.indexOf(got[i - 1]) < expected.indexOf(g)) && got.every((g) => expected.includes(g));

/** Contraste WCAG des éléments visés, mesuré dans la page (couleur du texte sur le fond réel, transparences comprises). */
const contrastOf = (page, selectors) => page.evaluate((sels) => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const lum = (c) => { const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const background = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i -= 1) base = over(layers[i], base);
    return base;
  };
  const out = [];
  for (const sel of sels) {
    const els = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null && (e.textContent || '').trim()).slice(0, 6);
    if (!els.length) { out.push({ sel, missing: true }); continue; }
    for (const el of els) {
      const cs = getComputedStyle(el);
      const bg = background(el);
      const fg = over(parse(cs.color) || { r: 0, g: 0, b: 0, a: 1 }, bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const ratio = (hi + 0.05) / (lo + 0.05);
      const size = parseFloat(cs.fontSize); const bold = Number(cs.fontWeight) >= 700;
      const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      out.push({ sel, text: (el.textContent || '').trim().slice(0, 30), ratio: Math.round(ratio * 100) / 100, need });
    }
  }
  return out;
}, selectors);

const made = { users: [] };
let admin;
let start = { theme: null, ui_menu_view: null, ui_mode: null };
const shot = async (page, name) => { await page.screenshot({ path: path.join(OUT, `${name}.png`) }); };

try {
  admin = await identity(USER, PASSWORD);
  const page = admin.page;
  say(`Recette ${VERSION} (kit) ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  const me0 = (await admin.api('GET', '/api/auth/me')).body.data;
  start = { theme: me0.theme || null, ui_menu_view: me0.ui_menu_view || null, ui_mode: me0.ui_mode || null };
  await admin.api('PUT', '/api/auth/preferences', { theme: 'clair', ui_menu_view: 'themes', preferred_lang: 'fr' });

  // ------------------------------------------------------------------ 1. menu à groupes repliables
  await step('Menu', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(800);
    const titles = await groupTitles(page);
    ok('1. Groupes par thèmes dans l’ordre du kit, « Aide » en dernier', inOrder(titles, THEMES) && titles[titles.length - 1] === 'Aide' && ['Mon travail', 'Réception du courrier', 'Administration'].every((g) => titles.includes(g)), titles.join(' | '));
    const open = await openTitles(page);
    ok('1. Un seul groupe ouvert, celui de l’écran affiché (« Réception du courrier »)', open.length === 1 && open[0] === 'Réception du courrier', open.join(' | '));
    ok('1. Entrée choisie : « Registre des entrées »', (await selectedEntry(page)) === 'Registre des entrées', await selectedEntry(page));
    ok('1. Groupes et entrées se lisent par leur libellé seul, sans le nom anglais de leur icône (0.11.1)', (await page.getByRole('menuitem', { name: 'Mon travail', exact: true }).count()) === 1 && (await page.getByRole('menuitem', { name: 'Registre des entrées', exact: true }).count()) === 1 && (await page.locator('nav[aria-label="Menu principal"]').getByRole('img').count()) === 0);
    const style = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.app-nav .ant-menu-item-selected')); return { bg: s.backgroundColor, shadow: s.boxShadow, weight: s.fontWeight }; });
    ok('1. Entrée choisie : fond teinté, trait vertical à droite, texte gras', !/rgba\(0, 0, 0, 0\)|transparent/.test(style.bg) && /inset/.test(style.shadow) && /-3px/.test(style.shadow) && Number(style.weight) >= 600, `${style.bg} ; ${style.shadow} ; ${style.weight}`);
    const all = await menuEntries(page);
    const entries = Object.values(all).flat();
    ok('1. Chaque écran une seule fois dans le menu', entries.length > 10 && new Set(entries).size === entries.length, `${entries.length} entrées`);
    ok('1. Groupe « Aide » : mode d’emploi, tickets, accessibilité', JSON.stringify(all.Aide) === JSON.stringify(['Mode d\'emploi et FAQ', 'Tickets', 'Accessibilité']), (all.Aide || []).join(' | '));
    ok('1. Après la lecture de tous les groupes, le groupe de l’écran est rouvert seul', JSON.stringify(await openTitles(page)) === JSON.stringify(['Réception du courrier']), (await openTitles(page)).join(' | '));
    await page.locator('.app-nav > .ant-menu-submenu > .ant-menu-submenu-title', { hasText: 'Administration' }).click(); await pause(500);
    ok('1. Ouvrir « Administration » ferme « Réception du courrier »', JSON.stringify(await openTitles(page)) === JSON.stringify(['Administration']), (await openTitles(page)).join(' | '));
    await page.locator('.app-nav .ant-menu-submenu-open .ant-menu-item', { hasText: 'Utilisateurs' }).click();
    await page.waitForURL(/\/admin\/utilisateurs/); await page.waitForSelector('h1'); await pause(500);
    ok('1. Un clic sur « Utilisateurs » ouvre l’écran ; l’entrée est choisie dans le groupe ouvert', (await selectedEntry(page)) === 'Utilisateurs' && JSON.stringify(await openTitles(page)) === JSON.stringify(['Administration']));
    ok(`1. Version affichée au bas du menu : v${VERSION}`, (await page.locator('.app-sider-version').innerText()).trim() === `v${VERSION}`, await page.locator('.app-sider-version').innerText());
    await shot(page, '01-menu-themes');
  });

  // ------------------------------------------------------------------ 2. « Trouver un écran »
  await step('Trouver un écran', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(500);
    const input = page.locator('.app-menu-find input');
    await input.fill('scan'); await pause(300);
    const first = (await page.locator('.app-menu-found [role=option]').first().innerText()).split('\n')[0].trim();
    ok('2. « scan » propose d’abord « À enregistrer » ; le menu laisse la place à la liste', first === 'À enregistrer' && /app-menu-hidden/.test(await page.locator('.app-nav').getAttribute('class')), first);
    await shot(page, '02-trouver-un-ecran');
    await input.press('Enter');
    await page.waitForURL(/\/a-enregistrer/); await pause(400);
    ok('2. Entrée ouvre le premier écran proposé et vide le champ', (await input.inputValue()) === '' && (await selectedEntry(page)) === 'À enregistrer');
    await input.fill('PARAMETRES'); await pause(300);
    const p = page.locator('.app-menu-found [role=option]').first();
    ok('2. Sans accents ni majuscules : « PARAMETRES » propose « Paramètres »', (await p.innerText()).split('\n')[0].trim() === 'Paramètres');
    await p.click(); await page.waitForURL(/\/admin\/parametres/); await pause(300);
    ok('2. Un clic sur une proposition ouvre l’écran', /\/admin\/parametres$/.test(page.url()));
    await input.fill('zzzz'); await pause(300);
    ok('2. Aucun écran : « Aucun écran ne correspond. »', (await page.locator('.app-menu-found').innerText()).includes('Aucun écran ne correspond.'));
    await input.press('Escape'); await pause(200);
    ok('2. Échap vide le champ et rend le menu', (await input.inputValue()) === '' && !/app-menu-hidden/.test(await page.locator('.app-nav').getAttribute('class')));
  });

  // ------------------------------------------------------------------ 3. Par thèmes / Par parcours, gardé sur le compte
  await step('Par parcours', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(500);
    await page.locator('.app-menu-view .ant-segmented-item', { hasText: 'Par parcours' }).click(); await pause(1200);
    const titles = await groupTitles(page);
    ok('3. Par parcours : Recevoir, Répartir, Traiter, Répondre, Suivre, Paramétrer, Aide', inOrder(titles, JOURNEY) && titles.length >= 6 && titles[titles.length - 1] === 'Aide', titles.join(' | '));
    ok('3. Par parcours : le groupe ouvert est « Répartir », avec « Registre des entrées »', JSON.stringify(await openTitles(page)) === JSON.stringify(['Répartir']) && (await selectedEntry(page)) === 'Registre des entrées');
    const me = (await admin.api('GET', '/api/auth/me')).body.data;
    const stored = await page.evaluate((k) => localStorage.getItem(k), VIEW_STORE);
    ok('3. Le choix est gardé sur le compte et dans le navigateur', me.ui_menu_view === 'journey' && stored === 'journey', `compte : ${me.ui_menu_view}, navigateur : ${stored}`);
    await shot(page, '03-menu-parcours');
    // Autre poste : mêmes cookies, navigateur vierge (aucun choix dans son stockage).
    const other = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
    try {
      await guardWriteLimit(other, BASE);
      await other.addCookies(await admin.ctx.cookies());
      const p2 = await other.newPage();
      await p2.goto(`${BASE}/registre`); await p2.waitForSelector('h1'); await pause(1000);
      ok('3. Sur un autre poste, le menu s’ouvre « Par parcours »', (await p2.locator('.app-menu-view .ant-segmented-item-selected').innerText()).trim() === 'Par parcours' && (await groupTitles(p2))[0] === 'Recevoir');
    } finally { await other.close(); }
    await page.locator('.app-menu-view .ant-segmented-item', { hasText: 'Par thèmes' }).click(); await pause(1200);
    ok('3. Retour « Par thèmes » enregistré sur le compte', (await admin.api('GET', '/api/auth/me')).body.data.ui_menu_view === 'themes' && (await groupTitles(page))[0] === 'Mon travail');
  });

  // ------------------------------------------------------------------ 4. barre repliée
  await step('Barre repliée', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(500);
    await page.locator(MENU_BUTTON).click(); await pause(500);
    ok('4. Barre repliée : icônes des groupes, sans champ de recherche ni version', (await page.locator('.app-nav.ant-menu-inline-collapsed').count()) === 1 && (await page.locator('.app-menu-find').count()) === 0 && (await page.locator('.app-sider-version').count()) === 0);
    await page.locator('.app-nav > .ant-menu-submenu').nth(1).hover();
    const popup = page.locator('.ant-menu-submenu-popup:not(.ant-menu-submenu-hidden)');
    await popup.first().waitFor({ timeout: 5000 });
    ok('4. Au survol d’un groupe, ses entrées s’ouvrent à côté de la barre', (await popup.first().innerText()).includes('Registre des entrées'), (await popup.first().innerText()).replace(/\n/g, ' | ').slice(0, 120));
    await shot(page, '04-barre-repliee');
    await page.mouse.move(1300, 700); await pause(400);
    await page.locator(MENU_BUTTON).click(); await pause(500);
    ok('4. Barre dépliée de nouveau : recherche et groupe ouvert', (await page.locator('.app-menu-find').count()) === 1 && JSON.stringify(await openTitles(page)) === JSON.stringify(['Réception du courrier']));
  });

  // ------------------------------------------------------------------ 5. style du kit, contraste en clair et en sombre
  await step('Style', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('.ant-table-thead th'); await pause(800);
    const sider = await page.evaluate(() => getComputedStyle(document.querySelector('.app-sider')).backgroundColor);
    const light = (sider.match(/\d+/g) || []).slice(0, 3).map(Number);
    ok('5. Barre latérale claire', light.length === 3 && light.every((v) => v >= 240), sider);
    const th = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.ant-table-thead th')); return { bg: s.backgroundColor, weight: s.fontWeight }; });
    ok('5. En-tête de tableau : fond #fafafa, texte gras', th.bg === 'rgb(250, 250, 250)' && Number(th.weight) >= 600, `${th.bg} ; ${th.weight}`);
    await page.goto(`${BASE}/bannettes`); await page.waitForSelector('.ant-tabs-tab-active'); await pause(500);
    ok('5. Onglet actif en gras (600)', Number(await page.evaluate(() => getComputedStyle(document.querySelector('.ant-tabs-tab-active .ant-tabs-tab-btn')).fontWeight)) >= 600);
    const SELS = ['.app-nav .ant-menu-submenu-title', '.app-nav .ant-menu-item', '.app-nav .ant-menu-item-selected', '.app-menu-view .ant-segmented-item', '.app-sider-version', 'main h1'];
    const HELP = ['.app-help-menu .ant-menu-item', '.app-help-menu .ant-menu-item-group-title', '.app-help-menu .ant-menu-item-selected', '.app-help-main h2', '.app-help-main .ant-btn-link'];
    for (const theme of ['clair', 'sombre']) {
      await admin.api('PUT', '/api/auth/preferences', { theme });
      const low = [];
      for (const [url, sels] of [['/registre', SELS], ['/help', HELP], ['/help?topic=register', ['.app-help-main .help-mark', '.app-help-main .help-where', '.app-help-main .help-ui']]]) {
        await page.goto(`${BASE}${url}`); await page.waitForSelector('h1'); await pause(900);
        for (const r of await contrastOf(page, sels)) {
          if (r.missing) low.push(`${url} ${r.sel} introuvable`);
          else if (r.ratio < r.need) low.push(`${url} ${r.sel} « ${r.text} » ${r.ratio} < ${r.need}`);
        }
      }
      ok(`5. Contraste AA du menu, de l’en-tête et du centre d’aide en ${theme}`, low.length === 0, low.join(' ; ') || 'tous les éléments mesurés passent');
      await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(600);
      await shot(page, `05-${theme}`);
    }
    await admin.api('PUT', '/api/auth/preferences', { theme: 'clair' });
  });

  // ------------------------------------------------------------------ 6. aide de l'écran et centre d'aide
  await step('Aide de l’écran', async () => {
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(500);
    await page.click('header button[aria-label="Aide"]'); await page.waitForSelector('.ant-drawer .help-topic'); await pause(800);
    const d = await page.locator('.ant-drawer').innerText();
    ok('6. Panneau : « Où le trouver » d’après le menu, dans les deux vues', d.includes('Menu Réception du courrier, Registre des entrées (vue Par parcours : Répartir).'));
    ok('6. Panneau : lien vers la fiche dans le mode d’emploi complet', (await page.locator('.ant-drawer a', { hasText: 'Mode d\'emploi complet' }).getAttribute('href')) === '/help?topic=register');
    await page.locator('.ant-drawer .ant-collapse-header', { hasText: 'Retrouver un courrier' }).first().click(); await pause(600);
    const proc = await page.locator('.ant-drawer .help-procedure').first().innerText();
    ok('6. Procédure : « Quand », étapes numérotées, « Résultat : »', proc.includes('Quand') && proc.includes('Résultat :') && (await page.locator('.ant-drawer .help-procedure .help-steps li').count()) >= 2);
    await shot(page, '06-panneau');
    await page.keyboard.press('Escape'); await pause(300);
  });

  await step('Centre d’aide', async () => {
    await page.goto(`${BASE}/help`); await page.waitForSelector('.app-help-menu'); await pause(800);
    const groups = (await page.locator('.app-help-menu .ant-menu-item-group-title').allInnerTexts()).map((s) => s.trim());
    ok('6. Centre d’aide : parcours d’abord, fiches rangées comme le menu, questions générales, informations en dernier', groups[0] === 'Parcours pas à pas' && groups[groups.length - 2] === 'Questions générales' && groups[groups.length - 1] === 'Informations' && inOrder(groups.slice(1, -2), THEMES), groups.join(' | '));
    ok('6. Administrateur : six parcours, vingt-sept fiches', (await page.locator('.app-help-menu .ant-menu-item-group').first().locator('.ant-menu-item').count()) === 6 && (await page.locator('.app-help-menu .ant-menu-item').count()) === 6 + 27 + 3);
    ok('6. Le premier parcours s’affiche à l’ouverture', (await page.locator('.app-help-main .help-journey h2').innerText()) === 'Enregistrer et répartir le courrier du jour');
    ok('6. Recherche, impression et ajout d’une question dans la colonne de gauche', (await page.locator('.app-help-side input[name=help-q]').count()) === 1 && (await page.locator('.app-help-side button', { hasText: 'Imprimer le mode d\'emploi' }).count()) === 1 && (await page.locator('.app-help-side button', { hasText: 'Ajouter une question' }).count()) === 1);
    await page.locator('.app-help-side input[name=help-q]').fill('recommande'); await pause(500);
    const hit = page.locator('.app-help-result', { hasText: 'Enregistrer un courrier : Enregistrer un recommandé' });
    ok('6. Recherche sans accent : « recommande » trouve la procédure « Enregistrer un recommandé »', (await hit.count()) === 1);
    await hit.click(); await pause(900);
    ok('6. Un résultat ouvre la fiche, procédure dépliée', (await page.locator('.app-help-main .help-topic h2').innerText()) === 'Enregistrer un courrier' && (await page.locator('.app-help-main .ant-collapse-content-active #proc-registration-enregistrer-un-recommande').count()) === 1);
    await shot(page, '07-centre-recherche');
    await page.getByRole('menuitem', { name: 'Toutes les questions', exact: true }).click(); await pause(500);
    ok('6. Questions générales : au moins huit questions', (await page.locator('.app-help-main .ant-collapse-item').count()) >= 8);
    await page.getByRole('menuitem', { name: 'Nouveautés', exact: true }).click(); await pause(900);
    ok(`6. Informations › Nouveautés : note de la ${VERSION}`, (await page.locator('.app-help-main').innerText()).includes(`Ce qui change dans la version ${VERSION}`));
    await page.getByRole('menuitem', { name: 'Contact', exact: true }).click(); await pause(400);
    ok('6. Informations › Contact : contact du support', (await page.locator('.app-help-main').innerText()).trim().length > 'Contact'.length + 5);
    const [printed] = await Promise.all([admin.ctx.waitForEvent('page'), page.locator('.app-help-side button', { hasText: 'Imprimer le mode d\'emploi' }).click()]);
    try {
      await printed.waitForSelector('.help-topics .help-topic'); await printed.waitForTimeout(2000);
      ok('6. Impression : un onglet avec les parcours et les fiches de la personne, impression lancée', /\/help\?print=1/.test(printed.url()) && (await printed.locator('.help-topics .help-topic').count()) === 27 && (await printed.locator('.help-journey').count()) === 6 && (await printed.evaluate(() => window.__printed || 0)) === 1);
      ok('6. Impression : aucune clé brute', !/\{\{|\[\[/.test(await printed.locator('.app-help-print').innerText()));
    } finally { await printed.close(); }
  });

  // ------------------------------------------------------------------ 7. chaque personne ne voit que les écrans de son rôle
  let ac;
  const accounts = {};
  await step('Comptes de test', async () => {
    ac = (await admin.api('GET', '/api/entities?limit=50')).body.data.find((e) => e.code === 'AC');
    const services = (await admin.api('GET', `/api/services?entity_id=${ac.id}&is_active=1&limit=200`)).body.data;
    const pw = () => `${crypto.randomBytes(12).toString('base64url')}aA1!`;
    for (const role of ['agent', 'secretariat', 'auditeur']) {
      const email = `recette-${role}-${TAG}@exemple.test`;
      const password = pw();
      const r = await admin.api('POST', '/api/users', { email, first_name: 'Recette', last_name: role, password_mode: 'manual', password, must_change_password: false, entity_roles: [{ entity_id: ac.id, role, ...(role === 'agent' ? { service_ids: [services[0].id] } : {}) }] });
      ok(`7. Compte de test ${role} créé`, r.status === 201, `HTTP ${r.status}`);
      if (r.status === 201) { made.users.push(r.body.data.id); accounts[role] = { email, password }; }
    }
  });
  const EXPECT = {
    agent: { has: ['Bannettes', 'Mes tâches', 'Courrier sortant', 'Mode d\'emploi et FAQ'], not: ['Registre des entrées', 'À enregistrer', 'Envoi en série', 'Utilisateurs', 'Statistiques', 'Consultations', 'RGPD', 'Accueil'], groups: ['Mon travail', 'Envoi du courrier', 'Aide'] },
    secretariat: { has: ['Bannettes', 'Registre des entrées', 'À enregistrer', 'Enregistrer un courrier', 'Envoi en série', 'Statistiques'], not: ['Utilisateurs', 'Types de courrier', 'Consultations', 'RGPD', 'Accueil'], groups: ['Mon travail', 'Réception du courrier', 'Envoi du courrier', 'Suivi et contrôle', 'Aide'] },
    auditeur: { has: ['Accueil', 'Consultations', 'Statistiques', 'RGPD'], not: ['Bannettes', 'Registre des entrées', 'Courrier sortant', 'Utilisateurs'], groups: ['Mon travail', 'Suivi et contrôle', 'Aide'] },
  };
  for (const role of Object.keys(EXPECT)) {
    await step(`Menu ${role}`, async () => {
      if (!accounts[role]) throw new Error('compte de test absent');
      const who = await identity(accounts[role].email, accounts[role].password);
      try {
        await who.page.goto(`${BASE}/`); await who.page.waitForSelector('h1'); await pause(1000);
        const menu = await menuEntries(who.page);
        const entries = Object.values(menu).flat();
        const e = EXPECT[role];
        ok(`7. ${role} : groupes ${e.groups.join(', ')}`, JSON.stringify(Object.keys(menu)) === JSON.stringify(e.groups), Object.keys(menu).join(' | '));
        ok(`7. ${role} : ses écrans, et seulement eux`, e.has.every((x) => entries.includes(x)) && !e.not.some((x) => entries.includes(x)), entries.join(', '));
        await who.page.goto(`${BASE}/help?topic=users`); await who.page.waitForSelector('.app-help-menu'); await pause(800);
        const helpMenu = await who.page.locator('.app-help-menu').innerText();
        ok(`7. ${role} : le mode d’emploi n’ouvre pas la fiche « Utilisateurs » ni le parcours de mise en place`, (await who.page.locator('.app-help-main .help-topic').count()) === 0 && !helpMenu.includes('Utilisateurs') && !helpMenu.includes('Mettre l\'application en place'));
        await shot(who.page, `08-menu-${role}`);
      } finally { await who.ctx.close(); }
    });
  }

  // ------------------------------------------------------------------ 8. en-tête adaptatif ; téléphone (360 px) et tablette (768 px)
  await step('En-tête adaptatif', async () => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(600);
    ok('8. 1440 px, barre dépliée : « Simple / Complet » et la langue quittent l’en-tête', (await page.locator('header .ant-segmented').count()) === 0 && (await page.locator('header input[aria-label="Langue"]').count()) === 0);
    await page.locator('header .ant-dropdown-trigger').last().click(); await pause(500);
    const menu = page.locator('.ant-dropdown:not(.ant-dropdown-hidden)');
    ok('8. … et se retrouvent dans le menu de la personne', (await menu.innerText()).includes('Niveau de détail') && (await menu.innerText()).includes('NL · Nederlands'));
    // 0.11.1 : chaque entrée se lit par son libellé, sans le nom anglais de son icône ; le choix actif est dit « (choix actuel) ».
    const current = (await admin.api('GET', '/api/auth/me')).body.data.ui_mode || 'simple';
    const label = { simple: 'Simple', complet: 'Complet' };
    const other = current === 'complet' ? 'simple' : 'complet';
    ok('8. Menu de la personne : le niveau de détail actif se lit « (choix actuel) », sans nom d’icône', (await menu.getByRole('menuitem', { name: `${label[current]} (choix actuel)`, exact: true }).count()) === 1 && (await menu.getByRole('menuitem', { name: label[other], exact: true }).count()) === 1 && (await menu.getByRole('menuitem', { name: 'Se déconnecter', exact: true }).count()) === 1);
    await menu.getByRole('menuitem', { name: label[other], exact: true }).click(); await pause(800);
    ok(`8. « ${label[other]} » choisi depuis le menu de la personne est gardé sur le compte`, (await admin.api('GET', '/api/auth/me')).body.data.ui_mode === other);
    await admin.api('PUT', '/api/auth/preferences', { ui_mode: start.ui_mode || 'simple' });
    await page.locator(MENU_BUTTON).click(); await pause(600);
    ok('8. 1440 px, barre repliée : la place revient, « Simple / Complet » et la langue reviennent dans l’en-tête', (await page.locator('header .ant-segmented').count()) === 1 && (await page.locator('header input[aria-label="Langue"]').count()) === 1);
    await page.locator(MENU_BUTTON).click(); await pause(400);
    const searchWidth = await page.evaluate(() => Math.round(document.querySelector('input[name=q-global]').closest('.ant-input-group-wrapper').getBoundingClientRect().width));
    ok('8. Le champ de recherche garde sa largeur (210 px)', searchWidth >= 200, `${searchWidth} px`);
  });

  await step('Petits écrans', async () => {
    for (const w of [360, 768, 1280]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto(`${BASE}/registre`); await page.waitForSelector('h1'); await pause(800);
      if (w < 768) {
        ok('8. 360 px : la recherche de l’en-tête devient une loupe qui ouvre le champ', (await page.locator('header button[aria-label="Recherche globale"]').count()) === 1);
        await page.locator(MENU_BUTTON).click(); await page.waitForSelector('.ant-drawer .app-nav'); await pause(600);
      }
      const root = w < 768 ? '.ant-drawer ' : '';
      ok(`8. ${w} px : menu complet (recherche, vue, un seul groupe ouvert)`, (await page.locator(`${root}.app-menu-find`).count()) === 1 && (await page.locator(`${root}.app-menu-view`).count()) === 1 && (await page.locator(`${root}.app-nav > .ant-menu-submenu-open`).count()) === 1);
      await shot(page, `09-${w}-menu`);
      if (w < 768) { await page.keyboard.press('Escape'); await pause(400); }
      for (const url of ['/registre', '/help', '/bannettes']) {
        await page.goto(`${BASE}${url}`); await page.waitForSelector('h1'); await pause(800);
        const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        ok(`8. ${w} px : pas de défilement horizontal sur ${url}`, o <= 1, `${o} px`);
      }
      await shot(page, `09-${w}-aide`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  });
} catch (e) {
  failed += 1; say(`ÉCHEC recette interrompue : ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (admin) {
      for (const id of made.users) { const r = await admin.api('DELETE', `/api/users/${id}`); ok(`9. Nettoyage : compte de test ${id} désactivé`, r.status === 200, `HTTP ${r.status}`); }
      const back = { theme: start.theme || 'clair', ui_menu_view: start.ui_menu_view || 'themes', ui_mode: start.ui_mode || 'simple' };
      const r = await admin.api('PUT', '/api/auth/preferences', back);
      ok('9. Nettoyage : thème, organisation du menu et niveau de détail du compte de recette remis', r.status === 200, `${back.theme}, ${back.ui_menu_view}, ${back.ui_mode}`);
    }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]} : désactivez à la main les comptes « recette-…-${TAG}@exemple.test »`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v0110.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
