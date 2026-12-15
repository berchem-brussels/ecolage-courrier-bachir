/**
 * Recette de la version 0.7.0, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.7.0 ajoute : relève (étape 12), circuits de visa et règles de proposition (étape 14), statistiques, conservation et
 * export des données d'un contact (étape 20).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit être administrateur et tenir le registre de l'entité AC
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance :
 *   - un contact fictif, un courrier fictif de l'AC, un circuit de visa et une règle de proposition fictifs ; le courrier est visé puis
 *     annulé avec motif, le circuit désactivé, la règle supprimée, le contact désactivé ;
 *   - la relève est seulement lue et testée sans réglage : aucune boîte n'est configurée ; la conservation est seulement simulée.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v070.txt.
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

const made = { contact: null, mail: null, circuit: null, rule: null };
try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.7.0 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let ac; let serviceId; let typeId;

  await step('Préparation', async () => {
    const v = await api('GET', '/api/version');
    ok('0. L’instance répond en 0.7.0 ou plus récente', v.status === 200 && atLeast(v.body.data.version, '0.7.0'), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
    ac = (await api('GET', '/api/entities?limit=50')).body.data.find((e) => e.code === 'AC');
    serviceId = (await api('GET', `/api/services?entity_id=${ac.id}&is_active=1&limit=200`)).body.data[0].id;
    typeId = (await api('GET', `/api/mail-types?entity_id=${ac.id}&is_active=1&limit=1`)).body.data[0].id;
    const c = await api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG}`, first_name: 'Visa', lang: 'fr', email: `recette-${TAG}@exemple.test` });
    ok('0. Contact fictif créé', c.status === 201, `HTTP ${c.status}`);
    made.contact = c.body.data.id;
  });

  await step('Relève', async () => {
    const r = await api('GET', '/api/intake');
    ok('1. Réglages de la relève lus, sans le secret', r.status === 200 && !('client_secret' in r.body.data) && typeof r.body.data.secret_set === 'boolean', `HTTP ${r.status}`);
    if (!r.body.data.client_id) {
      const t = await api('POST', '/api/intake/test', {});
      ok('1. Test de connexion sans réglage refusé (409 INTAKE_NOT_CONFIGURED)', t.status === 409 && t.body.code === 'INTAKE_NOT_CONFIGURED', `HTTP ${t.status} ${t.body && t.body.code}`);
    } else say('INFO 1. Une inscription Entra est réglée : test de connexion non joué par la recette.');
  });

  await step('Règle de proposition', async () => {
    const word = `Recette${TAG}`;
    const r = await api('POST', '/api/proposal-rules', { entity_id: ac.id, match_kind: 'subject', match_value: word, type_id: typeId, service_id: serviceId, position: 1 });
    ok('2. Règle de proposition créée', r.status === 201, `HTTP ${r.status}`);
    if (r.status === 201) made.rule = r.body.data.id;
    const p = await api('GET', `/api/mails/proposal?entity_id=${ac.id}&subject=${encodeURIComponent('Objet ' + word.toLowerCase() + ' fictif')}`);
    ok('2. La règle propose le type et le service pour un objet qui contient le mot', p.status === 200 && p.body.data && p.body.data.type_id === typeId && p.body.data.service_id === serviceId, `HTTP ${p.status}`);
    const n = await api('GET', `/api/mails/proposal?entity_id=${ac.id}&subject=${encodeURIComponent('Objet sans rapport ' + TAG)}`);
    ok('2. Aucune proposition pour un autre objet', n.status === 200 && (!n.body.data || !n.body.data.type_id), `HTTP ${n.status}`);
  });

  await step('Circuit de visa', async () => {
    const bad = await api('POST', '/api/circuits', { entity_id: ac.id, name_fr: `Recette ${TAG}`, steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'Visa' }] });
    ok('3. Un circuit sans type ni service est refusé (400)', bad.status === 400, `HTTP ${bad.status}`);
    const c = await api('POST', '/api/circuits', { entity_id: ac.id, name_fr: `Circuit de recette ${TAG}`, service_id: serviceId, steps: [{ kind: 'visa', actor: 'secretariat', label_fr: 'Visa du secrétariat' }] });
    ok('3. Circuit fictif créé sur un service', c.status === 201, `HTTP ${c.status}`);
    if (c.status === 201) made.circuit = c.body.data.id;
    const m = await api('POST', '/api/mails', { entity_id: ac.id, channel: 'courrier', sender_contact_id: made.contact, type_id: typeId, subject: `Courrier fictif de recette du visa ${TAG}` });
    ok('3. Courrier fictif enregistré', m.status === 201, `HTTP ${m.status}`);
    made.mail = m.body.data;
    const a = await api('PUT', `/api/mails/${made.mail.id}/attribution`, { service_id: serviceId });
    ok('3. Courrier attribué au service du circuit', a.status === 200, `HTTP ${a.status}`);
    const g = await api('GET', `/api/mails/${made.mail.id}`);
    ok('3. Le circuit a démarré sur le courrier', g.body.data.circuit && g.body.data.circuit.status === 'en_cours' && g.body.data.circuit.can_act === true, g.body.data.circuit ? g.body.data.circuit.status : 'aucun');
    const box = await api('GET', `/api/mails?box=a_viser&entity_id=${ac.id}&limit=100`);
    ok('3. Le courrier est dans « À viser »', box.status === 200 && box.body.data.some((x) => x.id === made.mail.id), `HTTP ${box.status}`);
    const nr = await api('POST', `/api/mails/${made.mail.id}/circuit`, { action: 'vise_remarque' });
    ok('3. Viser avec remarque sans remarque est refusé (400 REMARK_REQUIRED)', nr.status === 400 && nr.body.code === 'REMARK_REQUIRED', `HTTP ${nr.status} ${nr.body && nr.body.code}`);
    const v = await api('POST', `/api/mails/${made.mail.id}/circuit`, { action: 'vise_remarque', remark: 'Remarque de recette' });
    ok('3. Visa avec remarque enregistré, circuit terminé', v.status === 200 && (await api('GET', `/api/mails/${made.mail.id}`)).body.data.circuit.status === 'termine', `HTTP ${v.status}`);
    await page.goto(`${BASE}/bannettes`);
    await page.waitForSelector('.ant-tabs-tab', { timeout: 15000 });
    ok('3. Onglet « À viser » dans les bannettes', (await page.locator('.ant-tabs-tab', { hasText: 'À viser' }).count()) === 1);
    await page.goto(`${BASE}/admin/circuits`);
    await page.waitForSelector('.ant-tabs-tab', { timeout: 15000 });
    ok('3. Écran des circuits : onglets circuits et règles', (await page.locator('.ant-tabs-tab', { hasText: 'Règles de proposition' }).count()) === 1);
  });

  await step('Statistiques', async () => {
    const year = new Date().getFullYear();
    const s = await api('GET', `/api/stats?entity_id=${ac.id}&from=${year}-01-01&to=${year}-12-31&group=service`);
    ok('4. Statistiques de l’année par service', s.status === 200 && Array.isArray(s.body.data.rows) && s.body.data.totals.received >= 1, s.body && s.body.data && s.body.data.totals ? `${s.body.data.totals.received} reçus` : `HTTP ${s.status}`);
    const x = await api('GET', `/api/stats/export?entity_id=${ac.id}&from=${year}-01-01&to=${year}-12-31&group=type`);
    ok('4. Export Excel des statistiques', x.status === 200, `HTTP ${x.status}`);
    await page.goto(`${BASE}/statistiques`);
    await page.waitForSelector('.ant-table', { timeout: 15000 });
    ok('4. Écran des statistiques affiché', (await page.locator('body').innerText()).includes('Délai moyen (jours)') && (await page.getByRole('combobox', { name: 'Regrouper par' }).count()) === 1);
  });

  await step('Conservation et export', async () => {
    const p = await api('GET', '/api/gdpr/retention-run/preview');
    ok('5. Simulation de la conservation (rien n’est modifié)', p.status === 200 && typeof p.body.data.mails === 'number', p.body && p.body.data ? `${p.body.data.mails} courrier(s) échu(s)` : `HTTP ${p.status}`);
    const e = await api('GET', `/api/contacts/${made.contact}/export`);
    ok('5. Export des données du contact fictif (Excel)', e.status === 200, `HTTP ${e.status}`);
    const g = await api('GET', '/api/gdpr');
    ok('5. Écran RGPD : Microsoft 365 (relève) parmi les tiers destinataires', g.status === 200 && JSON.stringify(g.body.data).includes('"graph"'), `HTTP ${g.status}`);
  });
} catch (e) {
  failed += 1; say(`ÉCHEC ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (made.mail) { const r = await api('DELETE', `/api/mails/${made.mail.id}`, { reason: 'Recette automatique : courrier fictif' }); ok(`6. Nettoyage : courrier fictif ${made.mail.number} annulé avec motif`, r.status === 200, `HTTP ${r.status}`); }
    if (made.circuit) { const r = await api('DELETE', `/api/circuits/${made.circuit}`, { reason: 'Recette automatique : circuit fictif' }); ok('6. Nettoyage : circuit fictif désactivé', r.status === 200, `HTTP ${r.status}`); }
    if (made.rule) { const r = await api('DELETE', `/api/proposal-rules/${made.rule}`); ok('6. Nettoyage : règle fictive supprimée', r.status === 200, `HTTP ${r.status}`); }
    if (made.contact) { const r = await api('DELETE', `/api/contacts/${made.contact}`, { reason: 'Recette automatique : contact fictif' }); ok('6. Nettoyage : contact fictif désactivé', r.status === 200, `HTTP ${r.status}`); }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]}`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v070.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
