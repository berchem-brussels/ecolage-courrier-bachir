/**
 * Serveur d'autorisation OAuth 2.1 du connecteur MCP (standard 7.4 et 8.5, CDC CA-003), version 0.8.0, étape 21.
 * Écrit pour l'application, sans bibliothèque, sur la description que le standard donne du patron de PILOT (src/mcp/oauth.js, archive non
 * disponible) : découverte, enregistrement des clients, code d'autorisation avec PKCE (S256 obligatoire), jeton d'accès d'une heure,
 * jeton de rafraîchissement de 30 jours avec rotation. L'identité est celle de l'application : la personne se connecte comme d'habitude
 * (mot de passe ou Microsoft), puis accepte ou refuse l'assistant sur un écran de l'application. L'assistant agit alors sous son
 * identité et ses droits, sur /api/mcp seulement.
 * Garde-fous :
 * - clients publics seulement (pas de secret), adresse de retour exacte, https ou boucle locale (http://localhost, http://127.0.0.1) ;
 * - code à usage unique, 60 secondes, lié au client, à l'adresse de retour et au défi PKCE ; un code rejoué révoque les jetons émis ;
 * - jetons opaques aléatoires ; la base ne garde que leur empreinte HMAC ; un jeton de rafraîchissement rejoué après rotation révoque
 *   tous les jetons de la personne pour ce client (vol probable) ;
 * - compte désactivé : jetons refusés aussitôt ; la personne voit et révoque ses assistants connectés ; l'administrateur aussi.
 */
const crypto = require('crypto');
const { JWT_SECRET } = require('../config');
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const { assertAdmin } = require('../rights');
const { getSetting } = require('../settings');

const ACCESS_PREFIX = 'mcp_at_';
const REFRESH_PREFIX = 'mcp_rt_';
const CODE_TTL_S = 60;
const ACCESS_TTL_S = 3600;
const REFRESH_TTL_DAYS = 30;
const MAX_CLIENTS = 500;
const hash = (v) => crypto.createHmac('sha256', JWT_SECRET).update(String(v)).digest('hex');
const random = (n = 32) => crypto.randomBytes(n).toString('base64url');

/** Erreur au format OAuth (RFC 6749, section 5.2) : le code d'erreur voyage dans details[0]. */
const oauthError = (status, code) => new AppError(status, 'OAUTH', [code]);

/**
 * Hôte annoncé par le proxy de l'instance (en-tête X-Forwarded-Host posé par nginx.conf avec $http_host, port compris). L'en-tête Host que
 * nginx transmet ne porte que le nom : sans ceci, une instance servie sur un port non standard annonçait des adresses sans son port (E109).
 * La valeur vient de la requête : elle n'est reprise que si elle a la forme stricte d'un hôte, avec ou sans port ; sinon l'en-tête Host sert.
 */
const HOST_RE = /^(?:[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?|\[[0-9A-Fa-f:]{2,45}\])(?::[0-9]{1,5})?$/;
function requestHost(req) {
  const fwd = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const port = /:([0-9]{1,5})$/.exec(fwd);
  if (fwd && HOST_RE.test(fwd) && (!port || (Number(port[1]) >= 1 && Number(port[1]) <= 65535))) return fwd;
  return req.get('host');
}

/** Adresse publique de l'instance : le paramètre de l'administration, sinon celle de la requête (derrière le proxy de l'instance). */
function baseUrl(req) {
  const set = String(getSetting('auth.public_url') || '').replace(/\/+$/, '');
  if (set) return set;
  return `${req.protocol}://${requestHost(req)}`;
}

function metadata(req) {
  const base = baseUrl(req);
  return {
    issuer: base,
    authorization_endpoint: `${base}/api/oauth/authorize`,
    token_endpoint: `${base}/api/oauth/token`,
    registration_endpoint: `${base}/api/oauth/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['mcp'],
  };
}

const resourceMetadata = (req) => ({ resource: `${baseUrl(req)}/api/mcp`, authorization_servers: [baseUrl(req)], bearer_methods_supported: ['header'], scopes_supported: ['mcp'] });

function checkRedirect(value) {
  let u;
  try { u = new URL(String(value)); } catch { return null; }
  if (u.hash || u.username || u.password) return null;
  const loopback = u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
  // https, boucle locale, ou schéma propre à une application installée (pas de schéma de navigateur dangereux).
  const custom = /^[a-z][a-z0-9+.-]{2,40}:$/.test(u.protocol) && !['http:', 'https:', 'javascript:', 'data:', 'file:', 'vbscript:', 'blob:', 'about:'].includes(u.protocol);
  return (u.protocol === 'https:' || loopback || custom) ? String(value) : null;
}

/** Enregistrement dynamique d'un client (RFC 7591) : nom et adresses de retour ; client public, sans secret. */
function register(data) {
  const uris = Array.isArray(data.redirect_uris) ? data.redirect_uris : [];
  if (uris.length === 0 || uris.length > 5 || uris.some((u) => typeof u !== 'string' || u.length > 500 || !checkRedirect(u))) throw oauthError(400, 'invalid_redirect_uri');
  const name = String(data.client_name || 'Assistant').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80) || 'Assistant';
  const db = getDb();
  // Les clients jamais utilisés depuis 30 jours sont retirés ; plafond contre un enregistrement en masse (route sans session).
  db.prepare("DELETE FROM oauth_clients WHERE last_used_at IS NULL AND created_at < datetime('now', '-30 days')").run();
  if (db.prepare('SELECT COUNT(*) AS n FROM oauth_clients').get().n >= MAX_CLIENTS) throw oauthError(429, 'too_many_clients');
  const clientId = `mcpc_${random(18)}`;
  db.prepare('INSERT INTO oauth_clients (client_id, client_name, redirect_uris_json) VALUES (?, ?, ?)').run(clientId, name, JSON.stringify(uris));
  return { client_id: clientId, client_name: name, redirect_uris: uris, token_endpoint_auth_method: 'none', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'] };
}

function clientFor(clientId, redirectUri) {
  const c = getDb().prepare('SELECT client_id, client_name, redirect_uris_json FROM oauth_clients WHERE client_id = ?').get(String(clientId || ''));
  if (!c) throw oauthError(400, 'invalid_client');
  if (!JSON.parse(c.redirect_uris_json).includes(String(redirectUri || ''))) throw oauthError(400, 'invalid_redirect_uri');
  return c;
}

/** Demande d'autorisation contrôlée : client connu, adresse de retour exacte, code demandé, PKCE S256. */
function checkRequest(q) {
  const c = clientFor(q.client_id, q.redirect_uri);
  if (q.response_type !== 'code') throw oauthError(400, 'unsupported_response_type');
  if (q.code_challenge_method !== 'S256' || !/^[A-Za-z0-9_-]{43,128}$/.test(String(q.code_challenge || ''))) throw oauthError(400, 'invalid_request');
  if (q.state !== undefined && (typeof q.state !== 'string' || q.state.length > 500)) throw oauthError(400, 'invalid_request');
  return c;
}

/** Ce que l'écran de consentement montre : le nom déclaré par l'assistant et l'hôte où il sera renvoyé. */
function consentInfo(user, q) {
  const c = checkRequest(q);
  let host = '';
  try { host = new URL(q.redirect_uri).host || new URL(q.redirect_uri).protocol; } catch { host = ''; }
  return { client_name: c.client_name, redirect_host: host };
}

function redirectWith(redirectUri, params) {
  const u = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) u.searchParams.set(k, v);
  return u.toString();
}

/** Décision de la personne connectée : code à usage unique en cas d'accord, erreur « access_denied » sinon. Rend l'adresse de retour. */
function decide(user, q, approve, channel = 'api') {
  const c = checkRequest(q);
  if (!approve) {
    logAudit(user.id, 'oauth.deny', 'oauth_client', null, { client_id: c.client_id }, channel);
    return { redirect: redirectWith(q.redirect_uri, { error: 'access_denied', state: q.state }) };
  }
  const code = random(32);
  getDb().prepare("INSERT INTO oauth_codes (code_hash, client_id, user_id, redirect_uri, code_challenge, expires_at) VALUES (?, ?, ?, ?, ?, datetime('now', ?))")
    .run(hash(code), c.client_id, user.id, q.redirect_uri, q.code_challenge, `+${CODE_TTL_S} seconds`);
  logAudit(user.id, 'oauth.authorize', 'oauth_client', null, { client_id: c.client_id, client_name: c.client_name }, channel);
  return { redirect: redirectWith(q.redirect_uri, { code, state: q.state }) };
}

function issue(clientId, userId) {
  const access = `${ACCESS_PREFIX}${random(32)}`;
  const refresh = `${REFRESH_PREFIX}${random(32)}`;
  getDb().prepare("INSERT INTO oauth_tokens (client_id, user_id, access_hash, refresh_hash, access_expires_at, refresh_expires_at) VALUES (?, ?, ?, ?, datetime('now', ?), datetime('now', ?))")
    .run(clientId, userId, hash(access), hash(refresh), `+${ACCESS_TTL_S} seconds`, `+${REFRESH_TTL_DAYS} days`);
  getDb().prepare("UPDATE oauth_clients SET last_used_at = datetime('now') WHERE client_id = ?").run(clientId);
  return { access_token: access, token_type: 'Bearer', expires_in: ACCESS_TTL_S, refresh_token: refresh, scope: 'mcp' };
}

const revokeGrant = (clientId, userId) => getDb().prepare("UPDATE oauth_tokens SET revoked_at = datetime('now') WHERE client_id = ? AND user_id = ? AND revoked_at IS NULL").run(clientId, userId).changes;

const sameText = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

/** Point d'accès des jetons : échange du code (avec le vérifieur PKCE) ou rafraîchissement avec rotation. */
function token(body) {
  const db = getDb();
  const b = body || {};
  if (b.grant_type === 'authorization_code') {
    const row = db.prepare("SELECT code_hash, client_id, user_id, redirect_uri, code_challenge, used_at, (expires_at > datetime('now')) AS alive FROM oauth_codes WHERE code_hash = ?").get(hash(b.code || ''));
    if (!row) throw oauthError(400, 'invalid_grant');
    if (row.used_at) {
      // Code rejoué : les jetons obtenus avec lui sont révoqués (OAuth 2.1, section 4.1.3).
      revokeGrant(row.client_id, row.user_id);
      throw oauthError(400, 'invalid_grant');
    }
    const verifier = String(b.code_verifier || '');
    const challenge = /^[A-Za-z0-9._~-]{43,128}$/.test(verifier) ? crypto.createHash('sha256').update(verifier).digest('base64url') : '';
    if (!row.alive || row.client_id !== b.client_id || row.redirect_uri !== b.redirect_uri || !sameText(challenge, row.code_challenge)) throw oauthError(400, 'invalid_grant');
    if (!db.prepare('SELECT 1 FROM users WHERE id = ? AND is_active = 1').get(row.user_id)) throw oauthError(400, 'invalid_grant');
    db.prepare("UPDATE oauth_codes SET used_at = datetime('now') WHERE code_hash = ?").run(row.code_hash);
    db.prepare("DELETE FROM oauth_codes WHERE expires_at < datetime('now', '-1 day')").run();
    logAudit(row.user_id, 'oauth.token', 'oauth_client', null, { client_id: row.client_id }, 'api');
    return issue(row.client_id, row.user_id);
  }
  if (b.grant_type === 'refresh_token') {
    const row = db.prepare("SELECT id, client_id, user_id, rotated_at, revoked_at, (refresh_expires_at > datetime('now')) AS alive FROM oauth_tokens WHERE refresh_hash = ?").get(hash(b.refresh_token || ''));
    if (!row || row.client_id !== b.client_id) throw oauthError(400, 'invalid_grant');
    if (row.rotated_at || row.revoked_at) {
      revokeGrant(row.client_id, row.user_id);
      throw oauthError(400, 'invalid_grant');
    }
    if (!row.alive || !db.prepare('SELECT 1 FROM users WHERE id = ? AND is_active = 1').get(row.user_id)) throw oauthError(400, 'invalid_grant');
    db.prepare("UPDATE oauth_tokens SET rotated_at = datetime('now'), access_expires_at = datetime('now') WHERE id = ?").run(row.id);
    return issue(row.client_id, row.user_id);
  }
  throw oauthError(400, 'unsupported_grant_type');
}

/** Personne d'un jeton d'accès valide ; null sinon (inconnu, expiré, révoqué, remplacé, compte désactivé). */
function userForAccessToken(value) {
  if (typeof value !== 'string' || !value.startsWith(ACCESS_PREFIX) || value.length > 200) return null;
  const db = getDb();
  const row = db.prepare(`SELECT t.id AS token_id, t.client_id, u.id, u.email, u.user_role, u.preferred_lang FROM oauth_tokens t JOIN users u ON u.id = t.user_id
    WHERE t.access_hash = ? AND t.revoked_at IS NULL AND t.rotated_at IS NULL AND t.access_expires_at > datetime('now') AND u.is_active = 1`).get(hash(value));
  if (!row) return null;
  db.prepare("UPDATE oauth_tokens SET last_used_at = datetime('now') WHERE id = ?").run(row.token_id);
  return row;
}

const COLUMNS = 't.client_id, c.client_name, t.user_id, MIN(t.created_at) AS since, MAX(t.last_used_at) AS last_used_at, u.first_name, u.last_name, u.email';
const FROM = `FROM oauth_tokens t JOIN oauth_clients c ON c.client_id = t.client_id JOIN users u ON u.id = t.user_id
  WHERE t.revoked_at IS NULL AND t.rotated_at IS NULL AND t.refresh_expires_at > datetime('now')`;

/** Assistants connectés au compte de la personne. */
function myGrants(user) {
  return getDb().prepare(`SELECT ${COLUMNS} ${FROM} AND t.user_id = ? GROUP BY t.client_id, c.client_name, t.user_id, u.first_name, u.last_name, u.email ORDER BY since DESC`).all(user.id)
    .map((g) => ({ client_id: g.client_id, client_name: g.client_name, since: g.since, last_used_at: g.last_used_at }));
}

function revokeMine(user, clientId, channel = 'api') {
  const n = revokeGrant(String(clientId), user.id);
  if (!n) throw new AppError(404, 'NOT_FOUND');
  logAudit(user.id, 'oauth.revoke', 'oauth_client', null, { client_id: String(clientId) }, channel);
  return { revoked: true };
}

/** Pour l'administrateur : qui a connecté quel assistant (sans aucun jeton), et révocation. */
function allGrants(user) {
  assertAdmin(user);
  return getDb().prepare(`SELECT ${COLUMNS} ${FROM} GROUP BY t.client_id, c.client_name, t.user_id, u.first_name, u.last_name, u.email ORDER BY since DESC`).all();
}

function revokeAny(user, clientId, userId, channel = 'api') {
  assertAdmin(user);
  const n = revokeGrant(String(clientId), Number(userId));
  if (!n) throw new AppError(404, 'NOT_FOUND');
  logAudit(user.id, 'oauth.revoke', 'oauth_client', null, { client_id: String(clientId), user_id: Number(userId) }, channel);
  return { revoked: true };
}

module.exports = { ACCESS_PREFIX, baseUrl, requestHost, metadata, resourceMetadata, register, consentInfo, decide, token, userForAccessToken, myGrants, revokeMine, allGrants, revokeAny, checkRedirect };
