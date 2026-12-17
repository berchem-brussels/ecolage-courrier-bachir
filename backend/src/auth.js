/**
 * Session et contrôle d'accès (standard v3.2, section 8.3, modèle SAGA 0.91.0).
 * - Session : jeton opaque de 32 octets aléatoires ; la base n'en garde que l'empreinte HMAC-SHA256 (clé JWT_SECRET).
 * - Cookie HttpOnly, SameSite=Strict, Secure en HTTPS, 8 heures.
 * - Jeton anti-CSRF propre à chaque session, rendu à la connexion et par /api/auth/me,
 *   exigé dans l'en-tête X-CSRF-Token de toute écriture par cookie, sinon 403 CSRF.
 * - Le même jeton de session est accepté en Authorization: Bearer pour les clients machine et le MCP (pas de CSRF).
 * - Déconnexion et désactivation suppriment la ligne de session : le jeton ne vaut plus rien.
 */
const crypto = require('crypto');
const { JWT_SECRET, SESSION_HOURS } = require('./config');
const { getDb } = require('./database');
const { fail } = require('./envelope');

const COOKIE = 'app_session';
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const fingerprint = (token) => crypto.createHmac('sha256', JWT_SECRET).update(String(token)).digest('hex');

function readCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

const isHttps = (req) => req.secure || req.headers['x-forwarded-proto'] === 'https';

/** Ajoute un cookie à la réponse sans écraser ceux déjà posés (session et état OpenID Connect). */
function appendCookie(res, value) {
  const prev = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', prev ? [].concat(prev, value) : value);
}

function cookie(req, value, maxAge) {
  const parts = [`${COOKIE}=${value}`, 'Path=/', `Max-Age=${maxAge}`, 'SameSite=Strict', 'HttpOnly'];
  if (isHttps(req)) parts.push('Secure');
  return parts.join('; ');
}

/** Ouvre une session : ligne en base (empreintes seules), cookie posé. Renvoie le jeton et le jeton anti-CSRF. */
function openSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('base64url');
  const csrf = crypto.randomBytes(24).toString('base64url');
  getDb().prepare(`INSERT INTO sessions (id, user_id, csrf_token, expires_at) VALUES (?, ?, ?, datetime('now', ?))`)
    .run(fingerprint(token), user.id, csrf, `+${SESSION_HOURS} hours`);
  appendCookie(res, cookie(req, token, SESSION_HOURS * 3600));
  return { token, csrf };
}

function closeSession(req, res) {
  if (req.user && req.user.sid) getDb().prepare('DELETE FROM sessions WHERE id = ?').run(req.user.sid);
  appendCookie(res, cookie(req, '', 0));
}

function csrfOf(sid) {
  const row = getDb().prepare('SELECT csrf_token FROM sessions WHERE id = ?').get(sid);
  return row ? row.csrf_token : null;
}

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

/**
 * 0.11.3 (E128) : une vingtaine de routeurs sont montés sur le même préfixe (`/api/mails` surtout) et chacun pose ce contrôle ; une requête
 * le traversait jusqu'à douze fois, et relisait autant de fois la session, les rôles, les suppléances et les réglages. Dans une même requête,
 * le résultat ne change pas (mêmes en-têtes, même cookie) : il est calculé une fois et gardé sur la requête, sous une clé que le client
 * ne peut pas poser. Seul un contrôle réussi est gardé ; un refus arrête la requête.
 */
const CHECKED = Symbol('session-controlee');

function authMiddleware(req, res, next) {
  if (req[CHECKED] === true && req.user) return next();
  const hdr = req.headers.authorization || '';
  let token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  let byCookie = false;
  if (!token) {
    token = readCookies(req)[COOKIE] || null;
    byCookie = !!token;
  }
  if (!token) return fail(res, req, 401, 'NO_TOKEN');
  const sid = fingerprint(token);
  const row = getDb().prepare(`SELECT u.id, u.email, u.user_role, u.preferred_lang, s.csrf_token
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.id = ? AND s.expires_at > datetime('now') AND u.is_active = 1`).get(sid);
  if (!row) return fail(res, req, 401, 'BAD_TOKEN');
  if (byCookie && WRITE_METHODS.has(req.method) && !sameSecret(req.headers['x-csrf-token'], row.csrf_token)) {
    return fail(res, req, 403, 'CSRF');
  }
  req.user = { ...rolesOf(row.id), id: row.id, email: row.email, role: row.user_role, lang: row.preferred_lang, sid };
  req[CHECKED] = true;
  next();
}

/** Rôles d'une personne, y compris ceux qu'elle tient en suppléance aujourd'hui (CE-003) : même calcul pour une requête et pour un envoi planifié. */
function rolesOf(userId) {
  const roles = getDb().prepare('SELECT entity_id, role FROM user_roles WHERE user_id = ?').all(userId);
  const { acting, borrowed } = require('./services/substitutions').activeFor(userId);
  return { roles: [...roles, ...borrowed.filter((b) => !roles.some((r) => r.entity_id === b.entity_id && r.role === b.role))], acting };
}

/**
 * Accès au connecteur MCP (0.8.0, standard 7.4) : jeton d'accès OAuth 2.1 de la personne, ou sa session comme avant. Sans identité valable,
 * la réponse 401 porte l'en-tête WWW-Authenticate qui indique à l'assistant où lire la description du serveur d'autorisation.
 */
function mcpAuth(req, res, next) {
  const oauth = require('./services/oauth');
  res.setHeader('WWW-Authenticate', `Bearer resource_metadata="${oauth.baseUrl(req)}/.well-known/oauth-protected-resource"`);
  const hdr = req.headers.authorization || '';
  const bearer = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
  if (bearer.startsWith(oauth.ACCESS_PREFIX)) {
    const row = oauth.userForAccessToken(bearer);
    if (!row) return fail(res, req, 401, 'BAD_TOKEN');
    res.removeHeader('WWW-Authenticate');
    req.user = { ...rolesOf(row.id), id: row.id, email: row.email, role: row.user_role, lang: row.preferred_lang, oauth_client: row.client_id };
    return next();
  }
  return authMiddleware(req, res, () => { res.removeHeader('WWW-Authenticate'); next(); });
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return fail(res, req, 403, 'FORBIDDEN');
    next();
  };
}

module.exports = { rolesOf, COOKIE, readCookies, isHttps, appendCookie, openSession, closeSession, csrfOf, authMiddleware, mcpAuth, requireRole, fingerprint };
