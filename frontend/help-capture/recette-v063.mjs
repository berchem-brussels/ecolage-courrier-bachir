/**
 * Recette de la version 0.6.3, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.6.3 ajoute : document final d'un courrier sortant (CE-103, E66) et envoi en série (CE-107, E89).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit tenir le registre de l'entité AC (secrétariat ou gestionnaire)
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance :
 *   - un contact fictif « Recette … », désactivé à la fin ;
 *   - deux courriers sortants fictifs, validés puis notés envoyés par la poste par l'envoi en série : leurs numéros de départ restent au
 *     registre de départ (un numéro donné n'est jamais repris), et un petit PDF fictif reste déposé sur le premier. Aucun courriel n'est envoyé.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v063.txt.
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
const PDF = `%PDF-1.4\n% document final fictif de recette ${TAG}\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`;

let browser;
const headless = process.env.RECETTE_HEADLESS === '1';
try { browser = await chromium.launch({ channel: 'chrome', headless }); } catch { browser = await chromium.launch({ headless }); }

const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
const page = await ctx.newPage();
/** Appel de l'API dans la page : statut, JSON ou, pour un fichier, type, taille et premiers octets. */
const api = (method, url, body) => page.evaluate(async ({ method, url, body }) => {
  const me = await (await fetch('/api/auth/me')).json();
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: body ? JSON.stringify(body) : undefined });
  const type = r.headers.get('content-type') || '';
  if (/json/.test(type)) return { status: r.status, body: await r.json().catch(() => null), type };
  const buf = new Uint8Array(await r.arrayBuffer());
  return { status: r.status, body: null, type, size: buf.length, head: String.fromCharCode(...buf.slice(0, 5)), disposition: r.headers.get('content-disposition') || '' };
}, { method, url, body });
/** Dépôt d'un fichier (multipart) dans la page, comme le bouton de l'écran. */
const upload = (url, text, name, type) => page.evaluate(async ({ url, text, name, type }) => {
  const me = await (await fetch('/api/auth/me')).json();
  const fd = new FormData();
  fd.append('file', new Blob([text], { type }), name);
  const r = await fetch(url, { method: 'POST', headers: { 'X-CSRF-Token': me.data.csrf_token }, body: fd });
  return { status: r.status, body: await r.json().catch(() => null) };
}, { url, text, name, type });

let contactId = null;
try {
  const shared = await reuseSession(ctx, BASE, USER);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => (await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) })).status, { email: USER, password: PASSWORD });
  if (login !== 200) throw new Error(`connexion refusée (${login})`);
  say(`Recette 0.6.3 ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let ac; let first; let second;

  await step('Préparation', async () => {
    const v = await api('GET', '/api/version');
    const atLeast = (x, min) => { const a = String(x).split('.').map(Number); const b = min.split('.').map(Number); for (let i = 0; i < 3; i += 1) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i]; return true; };
    ok('0. L’instance répond en 0.6.3 ou plus récente', v.status === 200 && atLeast(v.body.data.version, '0.6.3'), v.body && v.body.data ? v.body.data.version : `HTTP ${v.status}`);
    ac = (await api('GET', '/api/entities?limit=50')).body.data.find((e) => e.code === 'AC');
    const c = await api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG}`, first_name: 'Contact', street: 'Rue Fictive 1', postal_code: '1000', city: 'Bruxelles' });
    ok('0. Contact fictif créé', c.status === 201, `HTTP ${c.status}`);
    contactId = c.body.data.id;
  });

  await step('Document final', async () => {
    const d = await api('POST', '/api/outgoing', { entity_id: ac.id, recipient_contact_id: contactId, subject: `Courrier sortant de recette ${TAG} (1)`, body: 'Texte fictif de recette.' });
    ok('1. Brouillon fictif créé ; le dépôt d’un document final y est permis', d.status === 201 && d.body.data.rights.document === true && d.body.data.document === null, `HTTP ${d.status}`);
    first = d.body.data.id;
    const png = await upload(`/api/outgoing/${first}/document`, '\u0089PNG\r\n\u001a\nfictif', 'image.png', 'image/png');
    ok('1. Un fichier qui n’est pas un PDF est refusé (415 FILE_PDF_ONLY)', png.status === 415 && png.body.code === 'FILE_PDF_ONLY', `HTTP ${png.status} ${png.body && png.body.code}`);
    const dep = await upload(`/api/outgoing/${first}/document`, PDF, 'Lettre signée (recette).pdf', 'application/pdf');
    ok('1. Le PDF est déposé, avec son nom et son empreinte', dep.status === 201 && dep.body.data.document && dep.body.data.document.original_name === 'Lettre signée (recette).pdf' && /^[0-9a-f]{64}$/.test(dep.body.data.document.sha256), `HTTP ${dep.status}`);
    ok('1. L’historique cite le dépôt', dep.status === 201 && dep.body.data.timeline[0].type === 'document');
    const rd = await api('GET', `/api/outgoing/${first}/document`);
    ok('1. Le document se lit en PDF, en ligne', rd.status === 200 && rd.head === '%PDF-' && /^inline/.test(rd.disposition), `HTTP ${rd.status} ${rd.type}`);
    const sub = await api('POST', `/api/outgoing/${first}/submit`);
    ok('1. Validé et numéroté ; le document reste déposé', sub.status === 200 && sub.body.data.status === 'valide' && !!sub.body.data.document, sub.body && sub.body.data ? `${sub.body.data.status} ${sub.body.data.number}` : `HTTP ${sub.status}`);
    await page.goto(`${BASE}/sortant?ouvrir=${first}`); await page.waitForSelector('.ant-drawer');
    // 0.11.3 (E128) : on attend le cadre lui-même au lieu d'une pause fixe (fiche relue par le serveur).
    await page.getByText('Ouvrir le document').first().waitFor({ timeout: 20000 }).catch(() => {});
    const txt = await page.locator('.ant-drawer').innerText();
    ok('1. À l’écran, la fiche montre le cadre « Document final », le nom du fichier et le lien « Ouvrir le document »', txt.includes('Document final') && txt.includes('Lettre signée (recette).pdf') && txt.includes('Ouvrir le document'));
  });

  await step('Envoi en série', async () => {
    const d = await api('POST', '/api/outgoing', { entity_id: ac.id, recipient_contact_id: contactId, subject: `Courrier sortant de recette ${TAG} (2)`, body: 'Texte fictif de recette.' });
    second = d.body.data.id;
    const sub = await api('POST', `/api/outgoing/${second}/submit`);
    ok('2. Second courrier fictif validé', sub.status === 200 && sub.body.data.status === 'valide', sub.body && sub.body.data ? sub.body.data.number : `HTTP ${sub.status}`);
    const day = await api('GET', `/api/outgoing/batch?entity_id=${ac.id}`);
    const rows = day.status === 200 ? day.body.data.to_print : [];
    ok('2. La série du jour contient les deux courriers, le premier avec son document final', rows.some((r) => r.id === first && r.has_document) && rows.some((r) => r.id === second && !r.has_document), `HTTP ${day.status}, ${rows.length} à poster`);
    const letters = await api('GET', `/api/outgoing/batch/letters?entity_id=${ac.id}&ids=${second}`);
    ok('2. Les lettres de la série se téléchargent en un PDF', letters.status === 200 && letters.head === '%PDF-' && letters.size > 500, `HTTP ${letters.status}, ${letters.size} octets`);
    const none = await api('GET', `/api/outgoing/batch/letters?entity_id=${ac.id}&ids=${first}`);
    ok('2. Un courrier avec document final n’est pas dans le PDF de la série (409 NOTHING_TO_PRINT)', none.status === 409 && none.body.code === 'NOTHING_TO_PRINT', `HTTP ${none.status}`);
    await page.goto(`${BASE}/sortant/serie`); await page.waitForSelector('h1'); await pause(1500);
    const before = await page.locator('body').innerText();
    ok('2. À l’écran, « Envoi en série » liste les deux numéros et la mention du document final', before.includes('Envoi en série') && before.includes(sub.body.data.number) && before.includes('Document final, à imprimer depuis son lien'));
    const sent = await api('POST', '/api/outgoing/batch/send', { entity_id: ac.id, ids: [first, second] });
    ok('2. « Envoyés par la poste » : les deux courriers partent en une fois', sent.status === 200 && sent.body.data.sent === 2, `HTTP ${sent.status}`);
    const again = await api('POST', '/api/outgoing/batch/send', { entity_id: ac.id, ids: [first] });
    ok('2. Un courrier déjà envoyé ne repart pas (409)', again.status === 409);
    const after = await api('GET', `/api/outgoing/batch?entity_id=${ac.id}`);
    ok('2. Ils quittent la série et rejoignent « Postés ce jour », mode poste', after.status === 200 && !after.body.data.to_print.some((r) => [first, second].includes(r.id)) && [first, second].every((id) => after.body.data.posted.some((r) => r.id === id && r.send_mode === 'poste')));
    for (const lang of ['fr', 'nl']) {
      const list = await api('GET', `/api/outgoing/batch/deposit-list?entity_id=${ac.id}&lang=${lang}`);
      ok(`2. La liste de dépôt postal (${lang}) se télécharge en PDF`, list.status === 200 && list.head === '%PDF-', `HTTP ${list.status}, ${list.size} octets`);
    }
    await page.goto(`${BASE}/sortant/serie`); await page.waitForSelector('h1'); await pause(1500);
    // 0.11.0 : sur l'écran de la série, le groupe « Envoi du courrier » est le seul ouvert et propose « Envoi en série ».
    const open = page.locator('.app-nav > .ant-menu-submenu-open');
    ok('2. Le menu propose « Envoi en série » dans le groupe ouvert « Envoi du courrier »', (await open.count()) === 1 && (await open.locator(':scope > .ant-menu-submenu-title').innerText()).includes('Envoi du courrier') && (await open.locator('.ant-menu-item-selected').innerText()).includes('Envoi en série'));
  });
} catch (e) {
  failed += 1; say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (contactId) { const r = await api('DELETE', `/api/contacts/${contactId}`, { reason: 'Recette automatique : contact fictif' }); ok('3. Nettoyage : contact fictif désactivé', r.status === 200, `HTTP ${r.status}`); }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]} : désactivez à la main le contact « Recette ${TAG} »`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v063.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
