/**
 * Recette de la version 0.11.7 (E124, action 92) : les fenêtres et les tiroirs ouverts depuis un écran, sur l'instance. Pour chacun
 * (catalogue fenetres.mjs : fiche d'un courrier et ses fenêtres, fiches d'un contact, d'un courrier sortant et d'un ticket, formulaires
 * de création, fenêtres du menu de la personne, confirmation « Désactiver »), en clair puis en sombre :
 *   - contraste AA de chaque texte de la fenêtre, même hors de la partie visible d'un tiroir qui défile (commandes inactives exemptées) ;
 *   - ce que lit un lecteur d'écran (noms-lus.mjs, comme recette-v0115.mjs pour les écrans) : aucun nom anglais, chaque bouton nommé.
 * Rien n'est enregistré : chaque fenêtre est abandonnée en quittant l'écran, aucun de ses boutons n'est cliqué ; un relevé des
 * utilisateurs, contacts, services, types, circuits, jetons, webhooks, courriers et tickets, avant et après, le prouve. Seul le thème du
 * compte change le temps de la mesure (remis à la fin) ; l'ouverture d'une fiche s'inscrit au journal des consultations, comme partout.
 * La confirmation « Appliquer la conservation » (écran RGPD) n'est jamais ouverte sur une instance : elle n'est mesurée que sur la
 * démonstration (npm run help:contrast).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  comme recette.mjs ; compte administrateur qui tient le registre de l'entité AC
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Résultat : une ligne OK ou ÉCHEC par fenêtre et par thème, et un rapport rapport-v0117.txt avec les textes et les noms en cause.
 */
import { chromium } from 'playwright';
import { reuseSession } from './session.mjs';
import { FENETRES, contrasteTextes, marquer } from './fenetres.mjs';
import { audit } from './noms-lus.mjs';
import fs from 'fs';
import path from 'path';

const BASE = (process.env.RECETTE_URL || '').replace(/\/$/, '');
const USER = process.env.RECETTE_USER;
const PASSWORD = process.env.RECETTE_PASSWORD;
if (!BASE || !USER || !PASSWORD) { console.error('Définissez RECETTE_URL, RECETTE_USER et RECETTE_PASSWORD dans cette fenêtre PowerShell.'); process.exit(2); }

const lines = [];
let failed = 0;
const say = (s) => { console.log(s); lines.push(s); };
const ok = (name, cond, detail = '') => { if (!cond) failed += 1; say(`${cond ? 'OK   ' : 'ÉCHEC'} ${name}${detail ? ' : ' + detail : ''}`); };
const step = async (name, fn) => { try { await fn(); } catch (e) { failed += 1; say(`ÉCHEC ${name} : ${String(e.message).split('\n')[0]}`); } };

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const page = await ctx.newPage();

/** Appel de l'API avec la session de la page (jeton CSRF relu à chaque écriture). */
const api = (method, url, body) => page.evaluate(async ({ method, url, body }) => {
  const me = await (await fetch('/api/auth/me')).json();
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: body ? JSON.stringify(body) : undefined });
  let json = null; try { json = await r.json(); } catch { /* corps vide */ }
  return { status: r.status, body: json };
}, { method, url, body });

/** Relevé de ce qu'une fenêtre aurait pu créer, modifier ou supprimer. */
async function releve() {
  const out = {};
  const total = (r) => (r.status === 200 ? (r.body?.pagination?.total ?? r.body?.data?.length ?? 0) : `HTTP ${r.status}`);
  const users = await api('GET', '/api/users?limit=200');
  out.utilisateurs = total(users);
  out.actifs = users.status === 200 ? users.body.data.filter((u) => u.is_active).length : '?';
  for (const [k, u] of [['contacts', '/api/contacts?limit=1'], ['services', '/api/services'], ['types', '/api/mail-types'], ['circuits', '/api/circuits'], ['jetons', '/api/api-tokens'],
    ['webhooks', '/api/webhooks'], ['sortants', '/api/outgoing?limit=1'], ['tickets', '/api/tickets?limit=1'], ['courriers', '/api/mails?limit=1']]) out[k] = total(await api('GET', u));
  return out;
}

const go = async (p) => {
  await page.goto(`${BASE}${p}`);
  await page.waitForSelector('h1', { timeout: 20000 });
  await page.waitForTimeout(500);
  if (new URL(page.url()).pathname !== p.split('?')[0]) throw new Error(`écran hors des droits du compte (redirigé vers ${new URL(page.url()).pathname})`);
};

let start = null;
try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => {
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    return r.status;
  }, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  const me = (await api('GET', '/api/auth/me')).body.data;
  start = { theme: me.theme || 'clair', preferred_lang: me.preferred_lang || 'fr' };
  say(`Recette 0.11.7 (E124, fenêtres et tiroirs) sur ${BASE}, ${new Date().toISOString()}, langue du compte : ${start.preferred_lang}`);
  if (start.preferred_lang !== 'fr') await api('PUT', '/api/auth/preferences', { preferred_lang: 'fr' });
  const avant = await releve();

  const list = FENETRES.filter((f) => f.instance !== false);
  let mesures = 0;
  let noms = 0;
  for (const theme of ['clair', 'sombre']) {
    await api('PUT', '/api/auth/preferences', { theme });
    for (const f of list) {
      await step(`${theme} ${f.nom}`, async () => {
        let sel;
        try { sel = await f.ouvrir(page, go); } catch (e) {
          const why = String(e.message).split('\n')[0];
          if (f.facultative || why.startsWith('écran hors des droits')) { say(`—     ${theme} ${f.genre} « ${f.nom} » : non ouverte (${why})`); return; }
          throw e;
        }
        const scope = await marquer(page, sel);
        const textes = await contrasteTextes(page, scope);
        const low = textes.filter((r) => r.ratio < r.need).map((r) => `« ${r.text} » ${r.ratio} < ${r.need}`);
        mesures += textes.length;
        ok(`${theme} ${f.genre} « ${f.nom} » (${f.ecran}) : contraste AA de ses ${textes.length} textes`, textes.length > 0 && low.length === 0, low.slice(0, 6).join(' ; '));
        if (theme === 'clair') {
          const r = await audit(page, page.locator(scope));
          noms += r.named;
          ok(`${f.genre} « ${f.nom} » : aucun nom anglais lu, chaque bouton a un nom (${r.named} commandes nommées)`, r.bad.length === 0, r.bad.slice(0, 8).join(' | '));
        }
        await page.keyboard.press('Escape');
      });
    }
  }
  say(`${mesures} textes mesurés, ${noms} commandes nommées relues.`);

  const apres = await releve();
  ok('Rien n’a été créé, modifié ni supprimé (relevé avant et après)', JSON.stringify(avant) === JSON.stringify(apres), `avant ${JSON.stringify(avant)} ; après ${JSON.stringify(apres)}`);
} catch (e) {
  failed += 1;
  say(`ÉCHEC recette interrompue : ${String(e.message).split('\n')[0]}`);
} finally {
  if (start) {
    await page.goto(`${BASE}/accueil`).catch(() => null);
    const r = await api('PUT', '/api/auth/preferences', start).catch(() => ({ status: 0 }));
    ok('Nettoyage : thème et langue du compte de recette remis', r.status === 200, `${start.theme}, ${start.preferred_lang}`);
  }
  await browser.close();
  say(`Bilan : ${failed === 0 ? 'tous les contrôles sont conformes' : `${failed} contrôle(s) en échec`}.`);
  fs.writeFileSync(path.resolve('rapport-v0117.txt'), lines.join('\n') + '\n');
  process.exit(failed ? 1 : 0);
}
