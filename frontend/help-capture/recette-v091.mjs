/**
 * Recette de la version 0.9.1, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre la correction de la 0.9.1 (E113) : à l'import d'une configuration, un texte en place qui ne diffère du fichier que par des espaces
 * en début ou en fin, ou par des fins de ligne Windows, n'est ni compté comme modifié ni réécrit. Constat de la recette de la 0.9.0.
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit être administrateur
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance :
 *   - une question fictive de la FAQ locale, créée avec des espaces de bord, puis désactivée à la fin ;
 *   - un export de la configuration et l'import de ce même fichier, qui ne change rien (deux lignes d'historique).
 * Le fichier exporté n'est ni affiché ni écrit sur le poste. Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v091.txt.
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
const atLeast = (x, min) => { const a = String(x).split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; };

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }

const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const page = await ctx.newPage();
const api = (method, url, body, { csrf = true } = {}) => page.evaluate(async ({ method, url, body, csrf }) => {
  const me = await (await fetch('/api/auth/me')).json();
  const headers = { 'Content-Type': 'application/json' };
  if (csrf) headers['X-CSRF-Token'] = me.data.csrf_token;
  const r = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const type = r.headers.get('content-type') || '';
  const text = await r.text();
  let json = null;
  if (/json/.test(type)) { try { json = JSON.parse(text); } catch { json = null; } }
  return { status: r.status, body: json, text, sha: r.headers.get('x-content-sha256') || '', disposition: r.headers.get('content-disposition') || '' };
}, { method, url, body, csrf });

let faqId = null;

try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.9.1 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let version = '';

  await step('Préparation', async () => {
    const v = await api('GET', '/api/version');
    version = v.body && v.body.data ? v.body.data.version : '';
    ok('0. L’instance répond en 0.9.1 ou plus récente', v.status === 200 && atLeast(version, '0.9.1'), version || `HTTP ${v.status}`);
    const me = await api('GET', '/api/auth/me');
    ok('0. Le compte de recette est administrateur', me.status === 200 && me.body.data.user_role === 'admin', `HTTP ${me.status}`);
    const n = await api('GET', '/api/auth/release-notes');
    // 0.10.1 (E120) : l'écran garde la note en service et les quatre précédentes ; depuis la 0.10.0, celle de la 0.9.0 n'en fait plus partie.
    ok('0. La note de la version en service est livrée, les précédentes restent lisibles (quatre au plus)', n.status === 200 && n.body.data.notes[0].version === version && n.body.data.notes.length >= 2 && n.body.data.notes.length <= 5, n.body && n.body.data ? n.body.data.notes.map((x) => x.version).join(', ') : `HTTP ${n.status}`);
  });

  await step('Import : texte en place avec des espaces de bord (E113)', async () => {
    // Une question fictive enregistrée avec des espaces de bord et une fin de ligne Windows, comme la recette de la 0.9.0 en a rencontré une.
    const q = `Question fictive de recette ${TAG} ?`;
    const stored = { question_nl: ` Fictieve vraag ${TAG}? `, answer_fr: 'Réponse fictive.\n', answer_nl: '\tFictief antwoord.\r\n' };
    const created = await api('POST', '/api/faq', { question_fr: q, ...stored });
    faqId = created.status === 201 ? created.body.data.id : null;
    const kept = faqId ? (await api('GET', `/api/faq/${faqId}`)).body.data : null;
    ok('1. Une question fictive s’enregistre avec ses espaces de bord (condition du contrôle)', !!kept && kept.question_nl === stored.question_nl && kept.answer_fr === stored.answer_fr && kept.answer_nl === stored.answer_nl, `HTTP ${created.status}`);
    const stamp = kept ? kept.updated_at : '';
    const ex = await api('GET', '/api/config-transfer/export');
    let config = null;
    try { config = JSON.parse(ex.text); } catch { config = null; }
    const line = config ? config.faq.find((f) => f.question_fr === q) : null;
    ok('1. Export : le fichier porte la question telle qu’elle est enregistrée', !!line && line.answer_nl === stored.answer_nl && line.question_nl === stored.question_nl, `HTTP ${ex.status}`);
    const sim = await api('POST', '/api/config-transfer/simulate', { config });
    const t = sim.body && sim.body.data ? sim.body.data.totals : null;
    ok('1. Simulation du fichier exporté : rien à créer, rien à changer, rien d’ignoré', sim.status === 200 && t.created === 0 && t.updated === 0 && t.skipped === 0, t ? `créés ${t.created}, mis à jour ${t.updated}, ignorés ${t.skipped}, inchangés ${t.unchanged}` : `HTTP ${sim.status}`);
    const done = await api('POST', '/api/config-transfer/import', { config, simulation_token: sim.body && sim.body.data ? sim.body.data.simulation_token : '' });
    const d = done.body && done.body.data ? done.body.data.totals : null;
    ok('1. Import du même fichier : terminé sans rien changer', done.status === 200 && d.created === 0 && d.updated === 0 && d.skipped === 0, d ? `créés ${d.created}, mis à jour ${d.updated}, ignorés ${d.skipped}, inchangés ${d.unchanged}` : `HTTP ${done.status}`);
    const after = faqId ? (await api('GET', `/api/faq/${faqId}`)).body.data : null;
    ok('1. La question n’a pas été réécrite (texte et date de modification inchangés)', !!after && after.updated_at === stamp && after.answer_nl === stored.answer_nl && after.question_nl === stored.question_nl && after.answer_fr === stored.answer_fr, after ? after.updated_at : '');
    // Une vraie différence reste vue (simulation seulement : rien n'est écrit).
    const changed = JSON.parse(JSON.stringify(config));
    changed.faq.find((f) => f.question_fr === q).answer_fr = 'Réponse fictive réellement changée.';
    const sim2 = await api('POST', '/api/config-transfer/simulate', { config: changed });
    ok('1. Une réponse réellement changée est annoncée comme mise à jour, et elle seule', sim2.status === 200 && sim2.body.data.totals.updated === 1 && sim2.body.data.totals.created === 0, sim2.body && sim2.body.data ? `mis à jour ${sim2.body.data.totals.updated}` : `HTTP ${sim2.status}`);
    const still = faqId ? (await api('GET', `/api/faq/${faqId}`)).body.data : null;
    ok('1. La simulation n’a rien écrit', !!still && still.answer_fr === stored.answer_fr && still.updated_at === stamp);
  });
} catch (e) {
  failed += 1;
  say(`ÉCHEC ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (faqId) {
      await page.goto(`${BASE}/aide`).catch(() => {});
      const r = await api('DELETE', `/api/faq/${faqId}`);
      ok('2. Nettoyage : la question fictive est désactivée', r.status === 200, `HTTP ${r.status}`);
    }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]}`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v091.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
