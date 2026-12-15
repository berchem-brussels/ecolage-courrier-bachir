/**
 * Recette de la version 0.6.6, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.6.6 ajoute aux contacts : numéro BCE contrôlé (CE-132, E59), personne reliée à une organisation (CE-130, E57),
 * fiche et historique d'un contact (CE-133, E58), fusion d'un doublon (CE-131).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit tenir un registre (secrétariat ou gestionnaire)
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance : trois contacts fictifs « Recette … » (deux organisations et une personne), la fusion de la
 * seconde organisation dans la première, puis la désactivation des deux contacts restants. Aucun courrier n'est créé ni déplacé.
 * Les lignes correspondantes restent au journal d'audit.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v066.txt.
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
  return { status: r.status, body: await r.json().catch(() => null) };
}, { method, url, body });

const ids = { orgA: null, orgB: null, person: null };
try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.6.6 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);

  await step('Préparation', async () => {
    const v = await api('GET', '/api/version');
    ok('0. L’instance répond en 0.6.6 ou plus récente', v.status === 200 && atLeast(v.body.data.version, '0.6.6'), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
  });

  await step('Numéro BCE', async () => {
    const bad = await api('POST', '/api/contacts', { kind: 'organisation', name: `Recette ${TAG} BCE faux`, lang: 'fr', company_number: '0123.456.748' });
    ok('1. Un numéro BCE à la clé fausse est refusé (400)', bad.status === 400, `HTTP ${bad.status}`);
    const a = await api('POST', '/api/contacts', { kind: 'organisation', name: `Recette ${TAG} Organisation A`, lang: 'fr', company_number: 'BE 0123 456 749' });
    ok('1. Un numéro BCE juste est accepté et mis en forme', a.status === 201 && a.body.data.company_number === '0123.456.749', a.body && a.body.data ? a.body.data.company_number : `HTTP ${a.status}`);
    ids.orgA = a.body.data.id;
    const b = await api('POST', '/api/contacts', { kind: 'organisation', name: `Recette ${TAG} Organisation B doublon`, lang: 'fr' });
    ok('1. Seconde organisation fictive créée (le doublon)', b.status === 201, `HTTP ${b.status}`);
    ids.orgB = b.body.data.id;
  });

  await step('Personne reliée', async () => {
    const p = await api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG}`, first_name: 'Personne', lang: 'fr', organisation_id: ids.orgB });
    ok('2. Une personne est reliée à une organisation', p.status === 201 && p.body.data.organisation_id === ids.orgB, `HTTP ${p.status}`);
    ids.person = p.body.data.id;
    const wrong = await api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG} lien faux`, lang: 'fr', organisation_id: ids.person });
    ok('2. Relier une personne à une autre personne est refusé (409)', wrong.status === 409, `HTTP ${wrong.status}`);
    const h = await api('GET', `/api/contacts/${ids.orgB}/history`);
    ok('2. L’historique de l’organisation montre la personne reliée', h.status === 200 && h.body.data.members.some((m) => m.id === ids.person), `HTTP ${h.status}`);
    ok('2. L’historique compte les courriers reçus et envoyés', h.status === 200 && h.body.data.incoming.total === 0 && h.body.data.outgoing.total === 0, h.body && h.body.data ? `${h.body.data.incoming.total} reçus, ${h.body.data.outgoing.total} envoyés` : '');
  });

  await step('Fiche et fusion à l’écran', async () => {
    await page.goto(`${BASE}/contacts`); await page.waitForSelector('h1'); await pause(800);
    await page.locator('.ant-layout-content .ant-input-search input').fill(`Recette ${TAG} Organisation B`);
    await page.locator('.ant-layout-content .ant-input-search input').press('Enter');
    await pause(1200);
    await page.locator('.ant-table-row', { hasText: 'Organisation B doublon' }).filter({ hasNotText: 'Personne' }).getByRole('button', { name: 'Fiche' }).click();
    const drawer = page.locator('.ant-drawer-content');
    await drawer.getByText('Courriers reçus de ce contact').waitFor();
    ok('3. Le bouton « Fiche » ouvre la fiche avec l’historique', await drawer.getByText('Courriers envoyés à ce contact').isVisible());
    ok('3. La fiche montre la personne reliée', await drawer.getByRole('button', { name: `Recette ${TAG} Personne` }).isVisible());
    await drawer.getByRole('button', { name: 'Fusionner ce doublon dans un autre contact' }).click();
    const modal = page.locator('.ant-modal-content', { hasText: 'Contact à garder' });
    await modal.waitFor();
    await modal.getByRole('combobox', { name: 'Contact à garder' }).fill(`Recette ${TAG} Organisation A`);
    await page.locator('.ant-select-item-option', { hasText: 'Organisation A' }).first().click({ timeout: 5000 });
    await modal.getByRole('textbox', { name: /Motif/ }).fill('Recette automatique : doublon fictif');
    await modal.getByRole('button', { name: 'Fusionner' }).click();
    await pause(1500);
    const b = (await api('GET', `/api/contacts/${ids.orgB}`)).body.data;
    ok('4. Le doublon est désactivé et renvoie au contact gardé', b.is_active === 0 && b.merged_into === ids.orgA, `actif ${b.is_active}, gardé ${b.merged_into}`);
    const p = (await api('GET', `/api/contacts/${ids.person}`)).body.data;
    ok('4. La personne reliée passe sur l’organisation gardée', p.organisation_id === ids.orgA, `organisation ${p.organisation_id}`);
    ok('4. La fiche ouverte est celle du contact gardé', await page.locator('.ant-drawer-content').getByText('0123.456.749').isVisible());
    const again = await api('POST', `/api/contacts/${ids.orgB}/merge`, { into_id: ids.orgA, reason: 'Recette : seconde fusion' });
    ok('4. Un contact déjà fusionné ne se fusionne pas une seconde fois (409)', again.status === 409, `HTTP ${again.status}`);
  });
} catch (e) {
  failed += 1; say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  for (const [k, id] of [['personne', ids.person], ['organisation A', ids.orgA], ['organisation B', ids.orgB]]) {
    if (!id) continue;
    try {
      const c = (await api('GET', `/api/contacts/${id}`)).body.data;
      if (c && c.is_active) { const r = await api('DELETE', `/api/contacts/${id}`, { reason: 'Recette automatique : contact fictif' }); ok(`5. Nettoyage : ${k} fictive désactivée`, r.status === 200, `HTTP ${r.status}`); }
    } catch (e) { failed += 1; say(`ÉCHEC nettoyage ${k} : ${String(e.message).split('\n')[0]}`); }
  }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v066.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
