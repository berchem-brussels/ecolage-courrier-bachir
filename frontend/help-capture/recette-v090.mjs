/**
 * Recette de la version 0.9.0, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.9.0 ajoute : adresse annoncée au connecteur MCP avec son port (E109), note de version (E18), conservation étendue au
 * courrier sortant, au journal et aux tickets (E37, E103), export et import de la configuration (CP-005, E62).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit être administrateur
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance :
 *   - une durée générale des tickets posée à 100 ans le temps d'un contrôle, puis remise à sa valeur de départ (rien n'est jamais échu
 *     à 100 ans) ; le script ne lance jamais la conservation ;
 *   - un export de la configuration (une ligne d'historique) et l'import de ce même fichier, qui ne change rien (une ligne d'historique) ;
 *   - la note de version n'est pas inscrite comme lue : la fenêtre est fermée par sa croix.
 * Le fichier exporté n'est ni affiché ni écrit sur le poste. Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v090.txt.
 */
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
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
// Appel sans session : découverte OAuth et connecteur MCP.
const bare = (method, url, body) => page.evaluate(async ({ method, url, body }) => {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, credentials: 'omit', body: body ? JSON.stringify(body) : undefined });
  const type = r.headers.get('content-type') || '';
  return { status: r.status, challenge: r.headers.get('www-authenticate') || '', body: /json/.test(type) ? await r.json().catch(() => null) : null };
}, { method, url, body });

let ticketsYearsBefore;
let durationChanged = false;

try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.9.0 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let version = '';

  await step('Préparation', async () => {
    const v = await api('GET', '/api/version');
    version = v.body && v.body.data ? v.body.data.version : '';
    ok('0. L’instance répond en 0.9.0 ou plus récente', v.status === 200 && atLeast(version, '0.9.0'), version || `HTTP ${v.status}`);
    const me = await api('GET', '/api/auth/me');
    ok('0. Le compte de recette est administrateur', me.status === 200 && me.body.data.user_role === 'admin', `HTTP ${me.status}`);
  });

  await step('Adresse annoncée au connecteur (E109)', async () => {
    const auth = await api('GET', '/api/settings/auth');
    const set = auth.status === 200 ? String(auth.body.data.public_url || '').replace(/\/+$/, '') : '';
    const expected = set || BASE;
    const rm = await bare('GET', '/.well-known/oauth-protected-resource');
    ok(`1. La ressource annoncée garde l’adresse et le port de l’instance (${set ? 'adresse publique réglée' : 'adresse publique non réglée'})`, rm.status === 200 && rm.body.resource === `${expected}/api/mcp`, rm.body ? rm.body.resource : `HTTP ${rm.status}`);
    ok('1. Le serveur d’autorisation annoncé est la même adresse', rm.status === 200 && rm.body.authorization_servers.join() === expected, rm.body ? rm.body.authorization_servers.join() : '');
    const md = await bare('GET', '/.well-known/oauth-authorization-server');
    ok('1. Émetteur, autorisation et jetons à cette adresse', md.status === 200 && md.body.issuer === expected && md.body.authorization_endpoint.startsWith(`${expected}/`) && md.body.token_endpoint.startsWith(`${expected}/`), md.body ? md.body.issuer : `HTTP ${md.status}`);
    const no = await bare('POST', '/api/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    ok('1. Le 401 du connecteur renvoie à cette adresse', no.status === 401 && no.challenge.includes(`resource_metadata="${expected}/.well-known/oauth-protected-resource"`), no.challenge || `HTTP ${no.status}`);
  });

  await step('Note de version (E18)', async () => {
    const n = await api('GET', '/api/auth/release-notes');
    ok('2. Les notes de version se lisent ; la première est celle de la version en service', n.status === 200 && n.body.data.current === version && n.body.data.notes[0].version === version, n.body && n.body.data ? `${n.body.data.current} / ${n.body.data.notes[0] && n.body.data.notes[0].version}` : `HTTP ${n.status}`);
    const first = n.body.data.notes[0];
    ok('2. Même nombre de lignes en français et en néerlandais', first.fr.items.length >= 1 && first.fr.items.length === first.nl.items.length, `${first.fr.items.length} / ${first.nl.items.length}`);
    const pendingBefore = n.body.data.pending;
    const noCsrf = await api('POST', '/api/auth/release-notes/seen', {}, { csrf: false });
    ok('2. « Lue » sans jeton anti-CSRF est refusé (403)', noCsrf.status === 403, `HTTP ${noCsrf.status}`);
    await page.goto(`${BASE}/aide`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);
    ok('2. Sous un outil d’essai, la fenêtre ne s’ouvre pas d’elle-même', (await page.getByRole('dialog', { name: 'Nouveautés de l\'application' }).count()) === 0);
    await page.locator('header .ant-avatar').first().click();
    await page.getByRole('menuitem', { name: 'Nouveautés' }).click();
    const dialog = page.getByRole('dialog', { name: 'Nouveautés de l\'application' });
    await dialog.waitFor({ timeout: 15000 });
    const text = await dialog.innerText();
    ok('2. Menu du compte › « Nouveautés » : la note de la version s’affiche', text.includes(first.fr.title) && text.includes(first.fr.items[0].slice(0, 40)) && text.includes(`Version ${version}`), first.fr.title);
    ok('2. Bouton « J’ai compris » présent (non cliqué)', (await dialog.getByRole('button', { name: 'J\'ai compris' }).count()) === 1);
    await dialog.locator('.ant-modal-close').click();
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });
    const after = await api('GET', '/api/auth/release-notes');
    ok('2. Fermée par la croix, la note garde son état (elle n’est pas inscrite comme lue par la recette)', after.status === 200 && after.body.data.pending === pendingBefore, `à lire : ${after.body.data.pending}`);
  });

  await step('Conservation étendue (E37, E103)', async () => {
    const g = await api('GET', '/api/gdpr');
    ok('3. Écran RGPD : trois durées générales lues', g.status === 200 && ['retention_outgoing_years', 'retention_journal_years', 'retention_tickets_years'].every((k) => k in g.body.data), `HTTP ${g.status}`);
    ticketsYearsBefore = g.body.data.retention_tickets_years;
    const pv = await api('GET', '/api/gdpr/retention-run/preview');
    ok('3. La simulation compte aussi le courrier sortant, le journal et les tickets', pv.status === 200 && ['outgoing', 'journal', 'tickets'].every((k) => Number.isInteger(pv.body.data[k])) && pv.body.data.general, pv.body && pv.body.data ? `sortant ${pv.body.data.outgoing}, journal ${pv.body.data.journal}, tickets ${pv.body.data.tickets}` : `HTTP ${pv.status}`);
    for (const bad of [0, 101]) {
      const r = await api('PUT', '/api/gdpr', { retention_journal_years: bad });
      ok(`3. Une durée de ${bad} an(s) est refusée (400)`, r.status === 400, `HTTP ${r.status}`);
    }
    const up = await api('PUT', '/api/gdpr', { retention_tickets_years: 100 });
    durationChanged = up.status === 200;
    ok('3. Une durée générale s’enregistre (tickets : 100 ans, le temps du contrôle)', up.status === 200 && up.body.data.retention_tickets_years === 100, `HTTP ${up.status}`);
    const pv2 = await api('GET', '/api/gdpr/retention-run/preview');
    ok('3. La simulation reprend la durée et ne trouve aucun ticket échu à 100 ans', pv2.status === 200 && pv2.body.data.general.tickets_years === 100 && pv2.body.data.tickets === 0, pv2.body && pv2.body.data ? `tickets ${pv2.body.data.tickets}` : `HTTP ${pv2.status}`);
    await page.goto(`${BASE}/rgpd`);
    await page.getByRole('heading', { name: 'Durées générales' }).waitFor({ timeout: 15000 });
    const fields = await Promise.all(['Courrier sortant', 'Journal', 'Tickets terminés'].map((n) => page.getByRole('spinbutton', { name: n }).count()));
    ok('3. À l’écran : « Durées générales », trois champs et leur bouton', fields.every((n) => n === 1) && (await page.getByRole('button', { name: 'Enregistrer les durées générales' }).count()) === 1, fields.join(', '));
    ok('3. À l’écran : la durée des tickets posée par le contrôle s’affiche', (await page.getByRole('spinbutton', { name: 'Tickets terminés' }).inputValue()) === '100');
    await page.getByRole('tab', { name: 'Journal et anonymisations' }).click();
    const heads = await page.locator('.ant-tabs-tabpane-active th').allInnerTexts();
    ok('3. Historique des passages : colonnes du courrier sortant, du journal et des tickets', ['Courriers sortants', 'Lignes de journal', 'Tickets'].every((h) => heads.includes(h)), heads.join(' | '));
    const back = await api('PUT', '/api/gdpr', { retention_tickets_years: ticketsYearsBefore === undefined ? null : ticketsYearsBefore });
    durationChanged = back.status !== 200;
    ok('3. La durée des tickets est remise à sa valeur de départ', back.status === 200 && back.body.data.retention_tickets_years === (ticketsYearsBefore === undefined ? null : ticketsYearsBefore), `HTTP ${back.status}`);
  });

  await step('Export et import de la configuration (CP-005)', async () => {
    const ex = await api('GET', '/api/config-transfer/export');
    let config = null;
    try { config = JSON.parse(ex.text); } catch { config = null; }
    ok('4. Export : un fichier « courrier-configuration » en pièce jointe', ex.status === 200 && /^attachment; filename="courrier-configuration-\d{4}-\d{2}-\d{2}\.json"$/.test(ex.disposition) && !!config, `HTTP ${ex.status}`);
    ok('4. Export : format, version de l’instance et empreinte annoncée exacte', !!config && config.format === 'courrier-configuration' && config.format_version === 1 && config.app_version === version && createHash('sha256').update(ex.text).digest('hex') === ex.sha, config ? config.app_version : '');
    const sections = ['entities', 'registers', 'services', 'mail_types', 'close_reasons', 'holidays', 'deadline_settings', 'message_templates', 'letter_templates', 'outgoing_settings', 'circuits', 'proposal_rules', 'faq', 'settings'];
    ok('4. Export : les quatorze sections sont là', !!config && sections.every((s) => config[s] !== undefined), config ? sections.filter((s) => config[s] === undefined).join(', ') : '');
    const keys = config ? Object.keys(config.settings) : [];
    ok('4. Export : aucun secret ni réglage propre à l’instance parmi les paramètres', keys.length > 0 && !keys.some((k) => /secret|password|token|^auth\.|^mail\.|mailboxes|client_id|tenant/.test(k)), `${keys.length} paramètres`);
    ok('4. Export : ni compte, ni contact, ni courrier, ni identifiant de base', !!config && !('users' in config) && !('contacts' in config) && !('mails' in config) && !/"(id|[a-z_]+_id)"\s*:/.test(ex.text.replace(/"topic_id"/g, '"topic"')) && !/password_hash|\$2[aby]\$/.test(ex.text));
    const sim = await api('POST', '/api/config-transfer/simulate', { config });
    ok('4. Simulation du fichier exporté sur la même instance : rien à créer, rien à changer, rien d’ignoré', sim.status === 200 && sim.body.data.totals.created === 0 && sim.body.data.totals.updated === 0 && sim.body.data.totals.skipped === 0,
      sim.body && sim.body.data ? `créés ${sim.body.data.totals.created}, mis à jour ${sim.body.data.totals.updated}, ignorés ${sim.body.data.totals.skipped}, inchangés ${sim.body.data.totals.unchanged}` : `HTTP ${sim.status}`);
    // Une simulation avec des lignes nouvelles et interdites : le bilan les annonce, la base ne bouge pas.
    const faqBefore = (await api('GET', '/api/faq?limit=1')).body.pagination.total;
    const probe = { format: 'courrier-configuration', format_version: 1, faq: [{ question_fr: `Question fictive de recette ${TAG} ?`, question_nl: `Fictieve vraag ${TAG}?`, answer_fr: 'Réponse fictive.', answer_nl: 'Fictief antwoord.' }],
      mail_types: [{ entity: 'ZZZ', label_fr: `Type fictif ${TAG}` }], settings: { 'mail.smtp_password': 'valeur-fictive', 'auth.public_url': 'https://ailleurs.exemple.test' } };
    const sim2 = await api('POST', '/api/config-transfer/simulate', { config: probe });
    const reasons = sim2.status === 200 ? Object.fromEntries(sim2.body.data.sections.flatMap((s) => s.details.map((d) => [`${s.section}|${d.key}`, d.reason || d.action]))) : {};
    ok('4. Simulation : une question nouvelle serait créée', sim2.status === 200 && sim2.body.data.totals.created === 1, `HTTP ${sim2.status}`);
    ok('4. Simulation : une entité inconnue est ignorée et nommée', reasons[`mail_types|ZZZ · Type fictif ${TAG}`] === 'ENTITY_UNKNOWN', reasons[`mail_types|ZZZ · Type fictif ${TAG}`]);
    ok('4. Simulation : un secret et un réglage de connexion ne s’importent jamais', reasons['settings|mail.smtp_password'] === 'SETTING_NOT_TRANSFERABLE' && reasons['settings|auth.public_url'] === 'SETTING_NOT_TRANSFERABLE');
    ok('4. La simulation n’a rien écrit (la FAQ n’a pas bougé)', (await api('GET', '/api/faq?limit=1')).body.pagination.total === faqBefore);
    const noToken = await api('POST', '/api/config-transfer/import', { config: probe });
    ok('4. Import sans jeton de simulation refusé (400)', noToken.status === 400, `HTTP ${noToken.status}`);
    const forged = await api('POST', '/api/config-transfer/import', { config: probe, simulation_token: 'jeton-invente-de-recette' });
    ok('4. Import avec un jeton inventé refusé (409, simulez d’abord)', forged.status === 409 && forged.body.code === 'CONFIG_SIMULATION', `HTTP ${forged.status}`);
    const wrong = await api('POST', '/api/config-transfer/import', { config: probe, simulation_token: sim.body.data.simulation_token });
    ok('4. Le jeton d’un autre fichier ne vaut pas pour celui-ci (409)', wrong.status === 409, `HTTP ${wrong.status}`);
    const bad = await api('POST', '/api/config-transfer/simulate', { config: { format: 'autre-chose', format_version: 1 } });
    ok('4. Un fichier d’un autre format est refusé (400)', bad.status === 400 && bad.body.code === 'CONFIG_FORMAT', `HTTP ${bad.status}`);
    ok('4. La FAQ n’a toujours pas bougé après les refus', (await api('GET', '/api/faq?limit=1')).body.pagination.total === faqBefore);

    // À l'écran : le fichier exporté est choisi, simulé puis importé ; il ne change rien.
    await page.goto(`${BASE}/admin/parametres`);
    const card = page.locator('[data-testid="config-transfer"]');
    await card.waitFor({ timeout: 15000 });
    await card.scrollIntoViewIfNeeded();
    ok('4. À l’écran : carte « Configuration », boutons d’export et de choix du fichier', (await card.getByRole('button', { name: 'Exporter la configuration' }).count()) === 1 && (await card.getByRole('button', { name: 'Choisir un fichier à importer' }).count()) === 1);
    await card.locator('input[type="file"]').setInputFiles({ name: 'courrier-configuration-recette.json', mimeType: 'application/json', buffer: Buffer.from(ex.text) });
    await card.getByRole('button', { name: 'Simuler l\'import' }).waitFor({ timeout: 15000 });
    ok('4. À l’écran : « Importer » reste éteint avant la simulation', await card.getByRole('button', { name: 'Importer', exact: true }).isDisabled());
    await card.getByRole('button', { name: 'Simuler l\'import' }).click();
    await card.getByText(/Simulation, rien n'est écrit\./).waitFor({ timeout: 30000 });
    const banner = await card.getByText(/Simulation, rien n'est écrit\./).innerText();
    ok('4. À l’écran : le bilan de la simulation s’affiche, sans création ni refus', /Créés : 0 · Mis à jour : 0/.test(banner) && /Ignorés : 0/.test(banner), banner);
    await card.getByRole('button', { name: 'Importer', exact: true }).click();
    const confirm = page.getByRole('dialog').filter({ hasText: 'Importer cette configuration ?' });
    await confirm.waitFor({ timeout: 15000 });
    await confirm.getByRole('button', { name: 'Importer', exact: true }).click();
    await card.getByText(/Import terminé\./).waitFor({ timeout: 30000 });
    const done = await card.getByText(/Import terminé\./).innerText();
    ok('4. À l’écran : l’import du même fichier se termine sans rien changer', /Créés : 0 · Mis à jour : 0/.test(done) && /Ignorés : 0/.test(done), done);
    const hist = await api('GET', '/api/config-transfer');
    ok('4. Historique : l’import et l’export y sont, avec l’empreinte du fichier', hist.status === 200 && hist.body.data[0].direction === 'import' && /^[0-9a-f]{64}$/.test(hist.body.data[0].file_sha256) && hist.body.data.some((h) => h.direction === 'export' && h.file_sha256 === ex.sha), `HTTP ${hist.status}`);
    ok('4. La FAQ n’a pas bougé après l’import', (await api('GET', '/api/faq?limit=1')).body.pagination.total === faqBefore);
  });

  await step('Assistant (MCP)', async () => {
    const list = await api('POST', '/api/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' });
    const names = list.status === 200 ? list.body.result.tools.map((t) => t.name) : [];
    ok('5. Outils de configuration proposés à l’assistant, l’import en deux temps seulement', ['list_configuration_transfers', 'export_configuration', 'simulate_configuration_import', 'prepare_import_configuration', 'confirm_import_configuration'].every((n) => names.includes(n)) && !names.includes('import_configuration'), `${names.length} outils`);
    const call = await api('POST', '/api/mcp', { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'simulate_configuration_import', arguments: { config: { format: 'courrier-configuration', format_version: 1, settings: { 'mail.smtp_password': 'x' } } } } });
    const text = call.status === 200 ? call.body.result.content[0].text : '';
    ok('5. Un assistant simule un import : le secret est ignoré, aucun jeton d’écran ne lui est rendu', text.includes('SETTING_NOT_TRANSFERABLE') && !text.includes('simulation_token'), `HTTP ${call.status}`);
    const pv = await api('POST', '/api/mcp', { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'preview_retention', arguments: {} } });
    ok('5. Un assistant simule la conservation étendue', pv.status === 200 && pv.body.result.content[0].text.includes('"journal"'), `HTTP ${pv.status}`);
  });
} catch (e) {
  failed += 1; say(`ÉCHEC ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (durationChanged) {
      await page.goto(`${BASE}/aide`).catch(() => {});
      const r = await api('PUT', '/api/gdpr', { retention_tickets_years: ticketsYearsBefore === undefined ? null : ticketsYearsBefore });
      ok('6. Nettoyage : durée des tickets remise à sa valeur de départ', r.status === 200, `HTTP ${r.status}`);
    }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]}`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v090.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
