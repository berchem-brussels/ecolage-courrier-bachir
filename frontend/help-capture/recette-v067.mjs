/**
 * Recette de la version 0.6.7, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.6.7 ajoute : traitement en lot (CE-154), favoris et filtres enregistrés (CE-155), écran RGPD (CG-014).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit tenir le registre de l'entité AC (secrétariat ou gestionnaire)
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance :
 *   - un contact fictif « Recette … » et deux courriers fictifs de l'AC, attribués en lot à un service, puis annulés avec motif et le contact
 *     désactivé (les deux numéros restent au registre, marqués annulés : un numéro donné n'est jamais repris) ;
 *   - une étoile posée puis retirée, un filtre enregistré puis supprimé ;
 *   - l'écran RGPD est seulement lu : aucun texte ni aucune durée n'est modifié.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v067.txt.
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
  const type = r.headers.get('content-type') || '';
  return { status: r.status, body: /json/.test(type) ? await r.json().catch(() => null) : null, text: /json/.test(type) ? '' : await r.text() };
}, { method, url, body });

const made = { contact: null, mails: [], filter: null, star: null, starWasOn: false };
try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.6.7 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let ac; let serviceId; let typeId; const year = new Date().getFullYear();

  await step('Préparation', async () => {
    const v = await api('GET', '/api/version');
    ok('0. L’instance répond en 0.6.7 ou plus récente', v.status === 200 && atLeast(v.body.data.version, '0.6.7'), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
    ac = (await api('GET', '/api/entities?limit=50')).body.data.find((e) => e.code === 'AC');
    serviceId = (await api('GET', `/api/services?entity_id=${ac.id}&is_active=1&limit=200`)).body.data[0].id;
    typeId = (await api('GET', `/api/mail-types?entity_id=${ac.id}&is_active=1&limit=1`)).body.data[0].id;
    const c = await api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG}`, first_name: 'Lot', lang: 'fr' });
    ok('0. Contact fictif créé', c.status === 201, `HTTP ${c.status}`);
    made.contact = c.body.data.id;
    for (const n of [1, 2]) {
      const m = await api('POST', '/api/mails', { entity_id: ac.id, channel: 'courrier', sender_contact_id: made.contact, type_id: typeId, subject: `Courrier fictif de recette du lot ${TAG} (${n})` });
      if (m.status === 201) made.mails.push(m.body.data);
    }
    ok('0. Deux courriers fictifs enregistrés', made.mails.length === 2, made.mails.map((m) => m.number).join(', '));
  });

  await step('Traitement en lot', async () => {
    const ids = made.mails.map((m) => m.id);
    const bad = await api('POST', '/api/mails/batch', { action: 'attribute', ids });
    ok('1. Une attribution en lot sans service est refusée (400)', bad.status === 400, `HTTP ${bad.status}`);
    const r = await api('POST', '/api/mails/batch', { action: 'attribute', ids: [...ids, 999999999], service_id: serviceId });
    ok('1. Attribution en lot : les deux courriers fictifs sont attribués', r.status === 200 && r.body.data.done === 2, r.body && r.body.data ? `${r.body.data.done} / ${r.body.data.total}` : `HTTP ${r.status}`);
    const missing = r.body.data.results.find((x) => x.id === 999999999);
    ok('1. Un identifiant inconnu est refusé sans arrêter le lot, sans numéro', missing && !missing.ok && missing.code === 'NOT_FOUND' && missing.number === null, missing ? missing.code : 'absent');
    const exp = await api('GET', `/api/mails/export?entity_id=${ac.id}&year=${year}&format=csv&ids=${ids.join(',')}`);
    const rows = exp.text.trim().split('\n');
    ok('2. Export de la sélection : l’en-tête et les deux courriers seulement', exp.status === 200 && rows.length === 3 && made.mails.every((m) => exp.text.includes(m.number)), `HTTP ${exp.status}, ${rows.length} lignes`);
  });

  await step('Favoris', async () => {
    const m = made.mails[0];
    const on = await api('PUT', `/api/mails/${m.id}/favorite`, { favorite: true });
    made.star = m.id;
    ok('3. Étoile posée sur un courrier lisible', on.status === 200 && on.body.data.favorite === true, `HTTP ${on.status}`);
    const box = await api('GET', `/api/mails?box=favoris&entity_id=${ac.id}&limit=200`);
    ok('3. La bannette « favoris » contient le courrier', box.status === 200 && box.body.data.some((x) => x.id === m.id && x.favorite === true), `HTTP ${box.status}`);
    const counts = await api('GET', `/api/mails/counts?entity_id=${ac.id}`);
    ok('3. Le compteur « favoris » existe et compte le courrier', counts.status === 200 && counts.body.data.favoris >= 1, counts.body && counts.body.data ? String(counts.body.data.favoris) : '');
  });

  await step('Filtres enregistrés et écran', async () => {
    const f = await api('POST', '/api/saved-filters', { screen: 'registre', name: `Recette ${TAG}`, query: `q=${TAG}&annee=toutes&page=4` });
    ok('4. Filtre enregistré, sans le numéro de page', f.status === 201 && f.body.data.query === `q=${TAG}&annee=toutes`, f.body && f.body.data ? f.body.data.query : `HTTP ${f.status}`);
    made.filter = f.body.data.id;
    await page.goto(`${BASE}/registre?entite=AC`); await page.waitForSelector('h1'); await pause(1200);
    await page.getByRole('combobox', { name: 'Filtres enregistrés' }).click();
    await page.locator('.ant-select-item-option', { hasText: `Recette ${TAG}` }).click();
    await pause(1500);
    ok('5. Choisir le filtre à l’écran règle la liste', page.url().includes(`q=${TAG}`) && page.url().includes('annee=toutes'), page.url().replace(BASE, ''));
    const rowsShown = await page.locator('.ant-table-row').count();
    ok('5. La liste filtrée montre les deux courriers fictifs', rowsShown === 2, `${rowsShown} lignes`);
    await page.locator('.ant-table-row .ant-checkbox-input').first().check();
    await pause(400);
    ok('5. Cocher une ligne fait paraître la barre de traitement en lot', await page.getByText('1 courrier(s) sélectionné(s)').isVisible());
    ok('5. La barre propose « Attribuer la sélection »', await page.getByRole('button', { name: /Attribuer la sélection/ }).isVisible());
    const star = page.locator('.ant-table-row').first().getByRole('button', { name: /favoris/ });
    ok('5. Chaque ligne a son étoile', await star.isVisible());
  });

  await step('Écran RGPD (lecture seule)', async () => {
    const g = await api('GET', '/api/gdpr');
    if (g.status === 403) { ok('6. Écran RGPD fermé à un compte sans rôle d’administrateur ni d’auditeur (403)', true, 'compte de recette sans ces rôles'); return; }
    ok('6. L’écran RGPD répond', g.status === 200, `HTTP ${g.status}`);
    ok('6. Tiers destinataires tenus avec le code (messagerie, Microsoft, assistant)', ['smtp', 'entra', 'mcp'].every((k) => g.body.data.recipients.some((r) => r.key === k)));
    ok('6. Les types de courrier ont leur ligne de conservation', Array.isArray(g.body.data.retention) && g.body.data.retention.length > 0, `${g.body.data.retention.length} types`);
    await page.goto(`${BASE}/rgpd`); await page.waitForSelector('h1'); await pause(800);
    const tabs = await page.getByRole('tab').allInnerTexts();
    ok('6. L’écran montre ses six onglets', ['Conservation', 'Droits des personnes', 'Registre article 30', 'AIPD et DPO', 'Tiers destinataires', 'Journal et anonymisations'].every((x) => tabs.includes(x)), tabs.join(', '));
    ok('6. Le bandeau dit où en est l’application des durées (0.7.0 : appliquées chaque nuit)', await page.getByText(/ne sont pas encore appliquées|appliquée chaque nuit/).isVisible());
  });
} catch (e) {
  failed += 1; say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (made.star) { const r = await api('PUT', `/api/mails/${made.star}/favorite`, { favorite: false }); ok('7. Nettoyage : étoile retirée', r.status === 200, `HTTP ${r.status}`); }
    if (made.filter) { const r = await api('DELETE', `/api/saved-filters/${made.filter}`); ok('7. Nettoyage : filtre supprimé', r.status === 200, `HTTP ${r.status}`); }
    for (const m of made.mails) { const r = await api('DELETE', `/api/mails/${m.id}`, { reason: 'Recette automatique : courrier fictif' }); ok(`7. Nettoyage : courrier fictif ${m.number} annulé avec motif`, r.status === 200, `HTTP ${r.status}`); }
    if (made.contact) { const r = await api('DELETE', `/api/contacts/${made.contact}`, { reason: 'Recette automatique : contact fictif' }); ok('7. Nettoyage : contact fictif désactivé', r.status === 200, `HTTP ${r.status}`); }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]}`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v067.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
