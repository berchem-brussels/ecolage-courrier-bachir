/**
 * Recette de la version 0.10.0, à lancer depuis un poste qui atteint l'instance (comme recette.mjs), seul ou par recette-tout.mjs.
 * Couvre ce que la 0.10.0 ajoute : transfert d'un courrier vers le registre de l'autre entité (étape 13, CDC CE-063), carte
 * « Sécurité » des paramètres et alertes de sécurité (E115 point 1), webhooks limités au https vers une adresse publique (E115 point 2).
 * Variables d'environnement de la fenêtre PowerShell, jamais écrites dans le script :
 *   RECETTE_URL, RECETTE_USER, RECETTE_PASSWORD  le compte doit être administrateur et tenir le registre de l'entité AC
 *   RECETTE_HEADLESS  1 pour ne pas afficher le navigateur
 * Ce que le script écrit sur l'instance, et défait à la fin même en cas d'échec :
 *   - un compte de test du secrétariat du CPAS (mot de passe aléatoire jamais affiché), désactivé à la fin ;
 *   - un courrier fictif de l'AC, transféré au CPAS (il y reçoit un numéro) : l'origine est annulée par le transfert, la copie du CPAS
 *     est annulée avec motif par le compte de test ; les deux numéros restent aux registres, marqués annulés ;
 *   - un jeton d'application fictif, révoqué aussitôt (il déclenche l'alerte « jeton » à contrôler).
 *   Les réglages de sécurité ne sont pas modifiés : seules des valeurs refusées par le serveur sont essayées.
 * Résultat : une ligne OK ou ÉCHEC par contrôle et un rapport rapport-v0100.txt.
 */
import { chromium } from 'playwright';
import { reuseSession } from './session.mjs';
import crypto from 'crypto';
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

/** Une identité = un contexte de navigateur (cookies propres) et une page. */
async function identity(email, password) {
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, locale: 'fr-BE' });
  const page = await ctx.newPage();
  const shared = await reuseSession(ctx, BASE, email);
  await page.goto(`${BASE}/login`);
  const login = shared ? 200 : await page.evaluate(async ({ email, password }) => {
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    return r.status;
  }, { email, password });
  if (login !== 200) throw new Error(`connexion refusée (${login}) pour ${email.replace(/@.*/, '@…')}`);
  const call = (method, url, body) => page.evaluate(async ({ method, url, body }) => {
    const me = await (await fetch('/api/auth/me')).json();
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.data.csrf_token }, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch { json = null; }
    return { status: r.status, body: json, text, reset: Number(r.headers.get('ratelimit-reset') || r.headers.get('retry-after') || 0) };
  }, { method, url, body });
  // 0.10.1 (E120) : lancé après seize scripts dans la même minute, ce script peut rencontrer la limite d'écritures de l'instance
  // (120 par minute et par adresse). Un 429 n'est pas un résultat : on attend la fin de la fenêtre, puis on rejoue l'appel une fois.
  const api = async (method, url, body) => {
    const r = await call(method, url, body);
    if (r.status !== 429) return r;
    const wait = Math.min(Math.max(r.reset || 60, 1), 65);
    say(`(limite d’écritures atteinte : reprise dans ${wait} s)`);
    await pause((wait + 1) * 1000);
    return call(method, url, body);
  };
  return { ctx, page, api };
}

const made = { user: null, mail: null, copy: null, contact: null, token: null };
let admin;
let cpasUser = null;

try {
  admin = await identity(USER, PASSWORD);
  say(`Recette 0.10.0 (transfert entre entités, alertes de sécurité, webhooks) ${TAG} sur ${BASE}, ${new Date().toISOString()}`);
  let ac; let cpas; let typeId; let authMode = 'local';

  await step('Préparation', async () => {
    const v = await admin.api('GET', '/api/version');
    const version = v.status === 200 ? v.body.data.version : '';
    ok('0. L’instance répond en 0.10.0 ou plus récente', v.status === 200 && atLeast(version, '0.10.0'), version || `HTTP ${v.status}`);
    const me = await admin.api('GET', '/api/auth/me');
    ok('0. Le compte de recette est administrateur', me.status === 200 && me.body.data.user_role === 'admin', `HTTP ${me.status}`);
    const ents = (await admin.api('GET', '/api/entities?limit=50')).body.data;
    ac = ents.find((e) => e.code === 'AC');
    cpas = ents.find((e) => e.code === 'CPAS');
    ok('0. Entités AC et CPAS trouvées', !!ac && !!cpas);
    typeId = (await admin.api('GET', `/api/mail-types?entity_id=${ac.id}&is_active=1&limit=1`)).body.data[0].id;
    const auth = await admin.api('GET', '/api/settings/auth');
    authMode = auth.status === 200 ? auth.body.data.mode : 'local';
  });

  await step('Paramètres › Sécurité', async () => {
    const s = await admin.api('GET', '/api/settings/security');
    const d = s.status === 200 ? s.body.data : {};
    ok('1. Réglages de sécurité lus (adresses, seuil, hôtes admis, dernières alertes)', s.status === 200 && 'alert_emails' in d && Number.isInteger(d.login_fail_threshold) && 'webhook_allowed_hosts' in d && Array.isArray(d.last), `HTTP ${s.status}`);
    ok('1. La réponse ne porte aucun mot de passe ni secret', !/password|secret|smtp_pass/i.test(s.text), 'aucun champ sensible');
    const low = await admin.api('PUT', '/api/settings/security', { login_fail_threshold: 2 });
    ok('1. Un seuil inférieur à 3 est refusé (400)', low.status === 400, `HTTP ${low.status}`);
    const bad = await admin.api('PUT', '/api/settings/security', { alert_emails: 'pas-une-adresse' });
    ok('1. Une adresse d’alerte invalide est refusée (400)', bad.status === 400, `HTTP ${bad.status}`);
    const host = await admin.api('PUT', '/api/settings/security', { webhook_allowed_hosts: 'https://x/y' });
    ok('1. Un hôte admis qui n’est pas un nom d’hôte est refusé (400)', host.status === 400, `HTTP ${host.status}`);
    if (d.recipients === 0) {
      const t = await admin.api('POST', '/api/settings/security/test', {});
      ok('1. Essai sans adresse réglée : refus clair (409 ALERT_NO_RECIPIENT)', t.status === 409 && t.body && t.body.code === 'ALERT_NO_RECIPIENT', `HTTP ${t.status} ${t.body && t.body.code}`);
    } else say(`NON JOUÉ 1. Essai d’alerte : ${d.recipients} adresse(s) réglée(s), le script n’envoie pas de courriel`);
    await admin.page.goto(`${BASE}/admin/parametres`);
    await admin.page.waitForSelector('.ant-card-head-title', { timeout: 15000 });
    const titles = await admin.page.locator('.ant-card-head-title').allInnerTexts();
    ok('1. Écran « Paramètres » : carte « Sécurité » affichée', titles.some((x) => x.trim() === 'Sécurité'), titles.join(', '));
    ok('1. Bouton « Envoyer une alerte d’essai » affiché', (await admin.page.getByRole('button', { name: 'Envoyer une alerte d’essai' }).count()) === 1);
  });

  await step('Alerte de sécurité à la création d’un jeton', async () => {
    const before = (await admin.api('GET', '/api/settings/security')).body.data.last.map((a) => a.id);
    const t = await admin.api('POST', '/api/api-tokens', { name: `Recette alerte ${TAG}`, entity_id: ac.id, scopes: ['mails:read'] });
    ok('2. Jeton fictif créé', t.status === 201, `HTTP ${t.status}`);
    made.token = t.status === 201 ? t.body.data.id : null;
    const secret = t.status === 201 ? String(t.body.data.token || '') : '';
    const after = (await admin.api('GET', '/api/settings/security')).body.data.last;
    const fresh = after.filter((a) => !before.includes(a.id));
    ok('2. Une alerte « jeton » est enregistrée', fresh.some((a) => a.kind === 'jeton'), fresh.map((a) => a.kind).join(', ') || 'aucune');
    ok('2. L’alerte ne contient pas le jeton', !!secret && !JSON.stringify(after).includes(secret));
    if (made.token) { const r = await admin.api('DELETE', `/api/api-tokens/${made.token}`); ok('2. Jeton fictif révoqué', r.status === 200, `HTTP ${r.status}`); made.token = null; }
  });

  await step('Webhooks : https vers une adresse publique seulement', async () => {
    const http = await admin.api('POST', '/api/webhooks', { name: `Recette ${TAG}`, url: `http://recette-${TAG}.invalid/courrier`, events: ['mail.created'] });
    ok('3. Un webhook en http est refusé (400 WEBHOOK_URL)', http.status === 400 && http.body.code === 'WEBHOOK_URL', `HTTP ${http.status} ${http.body && http.body.code}`);
    for (const url of ['https://127.0.0.1/x', 'https://10.0.0.5/x', 'https://169.254.169.254/latest', 'https://[::1]/x', 'https://localhost/x', 'https://2130706433/x']) {
      const r = await admin.api('POST', '/api/webhooks', { name: `Recette ${TAG}`, url, events: ['mail.created'] });
      ok(`3. Webhook vers ${url} refusé (400 WEBHOOK_INTERNAL)`, r.status === 400 && r.body.code === 'WEBHOOK_INTERNAL', `HTTP ${r.status} ${r.body && r.body.code}`);
      if (r.status === 201) await admin.api('DELETE', `/api/webhooks/${r.body.data.id}`);
    }
  });

  await step('Transfert : préparation', async () => {
    const pw = `${crypto.randomBytes(12).toString('base64url')}aA1!`;
    const email = `recette-cpas-${TAG}@exemple.test`;
    const u = await admin.api('POST', '/api/users', { email, first_name: 'Recette', last_name: 'Secrétariat CPAS', password_mode: 'manual', password: pw, must_change_password: false, entity_roles: [{ entity_id: cpas.id, role: 'secretariat' }] });
    ok('4. Compte de test du secrétariat du CPAS créé', u.status === 201, `HTTP ${u.status}`);
    if (u.status === 201) { made.user = u.body.data.id; cpasUser = { email, password: pw }; }
    const c = await admin.api('POST', '/api/contacts', { kind: 'personne', name: `Recette ${TAG}`, first_name: 'Transfert', lang: 'fr', email: `recette-${TAG}@exemple.test` });
    made.contact = c.status === 201 ? c.body.data.id : null;
    const m = await admin.api('POST', '/api/mails', { entity_id: ac.id, channel: 'courrier', sender_contact_id: made.contact, type_id: typeId, subject: `Courrier fictif de recette du transfert ${TAG}` });
    ok('4. Courrier fictif de l’AC enregistré', m.status === 201, `HTTP ${m.status}`);
    if (m.status !== 201) throw new Error('courrier non enregistré');
    made.mail = m.body.data;
    const f = await admin.api('GET', `/api/mails/${made.mail.id}`);
    ok('4. La fiche ouvre le droit de transférer', f.status === 200 && f.body.data.rights && f.body.data.rights.transfer === true, `HTTP ${f.status}`);
  });

  await step('Transfert vers le CPAS', async () => {
    if (!made.mail) throw new Error('pas de courrier fictif');
    const o = await admin.api('GET', `/api/mails/${made.mail.id}/transfer`);
    const target = o.status === 200 ? o.body.data.targets.find((x) => x.id === cpas.id) : null;
    ok('5. Le CPAS est proposé comme destination, avec ses types de courrier', !!target && target.types.length > 0, `HTTP ${o.status}`);
    ok('5. L’AC n’est pas proposée comme destination', o.status === 200 && !o.body.data.targets.some((x) => x.id === ac.id));
    const typeCpas = target.proposed_type_id || target.types[0].id;
    const wrong = await admin.api('POST', `/api/mails/${made.mail.id}/transfer`, { entity_id: cpas.id, type_id: typeId });
    ok('5. Un type de l’AC est refusé pour le CPAS (409 TRANSFER_TARGET)', wrong.status === 409 && wrong.body.code === 'TRANSFER_TARGET', `HTTP ${wrong.status} ${wrong.body && wrong.body.code}`);
    const t = await admin.api('POST', `/api/mails/${made.mail.id}/transfer`, { entity_id: cpas.id, type_id: typeCpas, note: 'Recette automatique : transfert fictif' });
    ok('5. Transfert accepté', t.status === 200, `HTTP ${t.status} ${t.body && t.body.code}`);
    if (t.status !== 200) throw new Error('transfert refusé');
    made.copy = t.body.data.to;
    ok('5. Nouveau numéro au registre du CPAS', made.copy.entity_code === 'CPAS' && !!made.copy.number && made.copy.number !== made.mail.number, `${made.mail.number} → ${made.copy.number}`);
    const origin = t.body.data.mail;
    ok('5. L’origine est annulée avec le motif « Transféré » et le lien', origin.status === 'annule' && /Transféré/.test(origin.cancel_reason || '') && origin.transferred_to_number === made.copy.number, origin.cancel_reason || origin.status);
    ok('5. L’origine ne se transfère plus', origin.rights && origin.rights.transfer === false);
    ok('5. L’historique de l’origine montre le transfert', (origin.timeline || []).some((e) => e.type === 'transfert_envoye' && e.number === made.copy.number));
    const again = await admin.api('POST', `/api/mails/${made.mail.id}/transfer`, { entity_id: cpas.id, type_id: typeCpas });
    ok('5. Un deuxième transfert du même courrier est refusé', again.status === 409 || again.status === 400, `HTTP ${again.status} ${again.body && again.body.code}`);
    const read = await admin.api('GET', `/api/mails/${made.copy.id}`);
    const me = (await admin.api('GET', '/api/auth/me')).body.data;
    const cpasRole = (me.entity_roles || me.roles || []).some((r) => r.entity_id === cpas.id && ['secretariat', 'gestionnaire'].includes(r.role));
    ok('5. Sans rôle de registre au CPAS, le compte de l’AC ne lit pas la copie', cpasRole ? read.status === 200 : read.status === 403, `HTTP ${read.status}${cpasRole ? ' (le compte tient aussi le registre du CPAS)' : ''}`);
    await admin.page.goto(`${BASE}/bannettes?entite=AC&courrier=${made.mail.id}`);
    await admin.page.waitForSelector('.ant-drawer-body', { timeout: 15000 });
    await admin.page.getByText('Transféré au registre de', { exact: false }).first().waitFor({ timeout: 15000 });
    ok('5. Fiche de l’origine : cadre « Autre entité » avec le nouveau numéro', (await admin.page.getByText(made.copy.number, { exact: false }).count()) > 0);
  });

  await step('Réception au CPAS', async () => {
    if (!cpasUser || !made.copy) throw new Error('pas de compte de test ou pas de copie');
    if (authMode === 'sso') { say('NON JOUÉ 6. Réception au CPAS : mode de connexion « Microsoft seulement », le compte de test ne peut pas se connecter par mot de passe'); return; }
    const C = await identity(cpasUser.email, cpasUser.password);
    try {
      const r = await C.api('GET', `/api/mails/${made.copy.id}`);
      const d = r.status === 200 ? r.body.data : {};
      ok('6. Le secrétariat du CPAS lit la copie', r.status === 200, `HTTP ${r.status}`);
      ok('6. La copie garde l’objet, montre l’origine et la note', d.subject === `Courrier fictif de recette du transfert ${TAG}` && d.transferred_from_number === made.mail.number && d.transfer_note === 'Recette automatique : transfert fictif');
      ok('6. La copie arrive non attribuée, au statut « enregistré »', d.status === 'enregistre' && !d.service_id, d.status);
      const box = await C.api('GET', `/api/mails?box=a_attribuer&entity_id=${cpas.id}&limit=200`);
      const rows = box.status === 200 ? (box.body.data.rows || box.body.data) : [];
      ok('6. La copie est dans « À attribuer » du CPAS', rows.some((x) => x.id === made.copy.id), `HTTP ${box.status}`);
      const n = await C.api('GET', '/api/notifications?limit=50');
      const list = n.status === 200 ? (n.body.data.rows || n.body.data) : [];
      ok('6. Le secrétariat du CPAS est prévenu (notification « transfere »)', list.some((x) => x.kind === 'transfere' && x.mail_id === made.copy.id), `HTTP ${n.status}`);
      const origin = await C.api('GET', `/api/mails/${made.mail.id}`);
      ok('6. Le compte du CPAS ne lit pas l’origine de l’AC', origin.status === 403, `HTTP ${origin.status}`);
      await C.page.goto(`${BASE}/bannettes?entite=CPAS&courrier=${made.copy.id}`);
      await C.page.waitForSelector('.ant-drawer-body', { timeout: 15000 });
      await C.page.getByText('Reçu par transfert du courrier', { exact: false }).first().waitFor({ timeout: 15000 });
      ok('6. Fiche de la copie : « Reçu par transfert du courrier » et le numéro d’origine', (await C.page.getByText(made.mail.number, { exact: false }).count()) > 0);
      const del = await C.api('DELETE', `/api/mails/${made.copy.id}`, { reason: 'Recette automatique : courrier fictif transféré' });
      ok(`7. Nettoyage : copie fictive ${made.copy.number} annulée avec motif`, del.status === 200, `HTTP ${del.status}`);
      if (del.status === 200) made.copy = null;
    } finally { await C.ctx.close(); }
  });
} catch (e) {
  failed += 1; say(`ÉCHEC interruption avant la fin : ${String(e.message).split('\n')[0]}`);
} finally {
  try {
    if (admin) {
      if (made.token) { const r = await admin.api('DELETE', `/api/api-tokens/${made.token}`); ok('7. Nettoyage : jeton fictif révoqué', r.status === 200, `HTTP ${r.status}`); }
      if (made.mail) {
        const g = await admin.api('GET', `/api/mails/${made.mail.id}`);
        if (g.status === 200 && g.body.data.status !== 'annule') { const r = await admin.api('DELETE', `/api/mails/${made.mail.id}`, { reason: 'Recette automatique : courrier fictif' }); ok(`7. Nettoyage : courrier fictif ${made.mail.number} annulé avec motif`, r.status === 200, `HTTP ${r.status}`); }
      }
      if (made.copy) say(`À FAIRE 7. La copie fictive ${made.copy.number} reste dans « À attribuer » du CPAS : à annuler par le secrétariat du CPAS`);
      if (made.contact) { const r = await admin.api('DELETE', `/api/contacts/${made.contact}`, { reason: 'Recette automatique : contact fictif' }); ok('7. Nettoyage : contact fictif désactivé', r.status === 200, `HTTP ${r.status}`); }
      if (made.user) { const r = await admin.api('DELETE', `/api/users/${made.user}`); ok('7. Nettoyage : compte de test du CPAS désactivé', r.status === 200, `HTTP ${r.status}`); }
    }
  } catch (e) { failed += 1; say(`ÉCHEC nettoyage : ${String(e.message).split('\n')[0]} : désactivez à la main le compte « recette-cpas-${TAG}@exemple.test »`); }
  say(failed === 0 ? '\nTous les contrôles sont conformes.' : `\n${failed} contrôle(s) en échec : envoyez ce rapport.`);
  fs.writeFileSync('rapport-v0100.txt', lines.join('\n') + '\n');
  await browser.close();
  process.exit(failed === 0 ? 0 : 1);
}
