/**
 * Connexion locale, session (jeton opaque et jeton anti-CSRF par session), profil. Le SSO Entra ID (mode préconisé) se branche sur le patron
 * OpenID Connect côté serveur de PILOT (src/lib/oidc.js) : non inclus dans ce gabarit (README, « À construire »).
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { getDb } = require('../database');
const { openSession, closeSession, authMiddleware, csrfOf } = require('../auth');
const { validate } = require('../validation');
const { ok, fail, handle } = require('../envelope');
const { logAudit } = require('../audit');
const { TEST_MODE } = require('../config');
const S = require('../schemas');
const { getSetting } = require('../settings');

const router = express.Router();

/**
 * Limite des connexions par adresse : 15 par quart d'heure (standard). Sur une instance d'acceptance seulement, LOGIN_RATE_MAX peut la
 * relever le temps des recettes par scripts (0.6.1, écart E96) ; en production, le réglage est ignoré et la limite reste 15.
 */
function loginLimit(env = process.env, testMode = TEST_MODE) {
  if (testMode) return 1000;
  const n = Number(env.LOGIN_RATE_MAX);
  if (env.APP_ENVIRONMENT === 'acceptance' && Number.isInteger(n) && n >= 15 && n <= 100000) return n;
  return 15;
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: loginLimit(),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => fail(res, req, 429, 'TOO_MANY'),
});

const PROFILE = 'id, email, first_name, last_name, user_role, preferred_lang, ui_mode, theme, ui_menu_view, notify_email, must_change_password';

/** Profil rendu à l'interface : identité, préférences et rôles par entité (pour les menus ; le serveur recontrôle tout). */
function profile(id) {
  const db = getDb();
  const roles = db.prepare(`SELECT r.entity_id, e.code AS entity_code, r.role FROM user_roles r JOIN entities e ON e.id = r.entity_id
    WHERE r.user_id = ? ORDER BY r.entity_id`).all(id);
  // Services de la personne par entité : l'interface sait ainsi si une bannette de service peut se remplir.
  const services = db.prepare('SELECT service_id FROM user_services WHERE user_id = ? AND entity_id = ? ORDER BY service_id');
  const withServices = roles.map((r) => ({ ...r, service_ids: services.all(id, r.entity_id).map((x) => x.service_id) }));
  // Suppléances en cours (CE-003) : l'interface sait que la personne remplace quelqu'un et peut le dire ; elle reçoit pour ces entités le rôle d'agent.
  const subs = require('./../services/substitutions');
  const substituting = subs.currentFor(id);
  for (const s of substituting) {
    if (!withServices.some((r) => r.entity_id === s.entity_id && r.role === 'agent')) withServices.push({ entity_id: s.entity_id, entity_code: s.entity_code, role: 'agent', service_ids: [] });
  }
  // mail_ready : la messagerie sortante est réglée ; sinon l'écran dit que le choix de notification par courriel n'a pas encore d'effet.
  // release_note_pending (0.9.0, E18) : la note de la version en service n'a pas encore été lue par cette personne.
  return { ...db.prepare(`SELECT ${PROFILE} FROM users WHERE id = ?`).get(id), entity_roles: withServices, substituting, mail_ready: require('../services/mailer').isReady(),
    release_note_pending: require('../services/release-notes').isPending(id) };
}

router.post('/login', loginLimiter, validate(S.login), handle((req, res) => {
  const db = getDb();
  const u = db.prepare('SELECT id, password_hash, is_admin_local FROM users WHERE email = ? AND is_active = 1').get(req.body.email.trim());
  if (!u || !u.password_hash || !u.password_hash.startsWith('$2') || !bcrypt.compareSync(req.body.password, u.password_hash)) {
    logAudit(u ? u.id : null, 'login.failure', 'user', u ? u.id : null, null);
    return fail(res, req, 401, 'LOGIN_FAILED');
  }
  // Mode « sso » : le mot de passe ne sert qu'à l'accès de secours des administrateurs marqués (standard 8.1 et 8.6).
  if (getSetting('auth.mode') === 'sso' && !u.is_admin_local) return fail(res, req, 403, 'LOCAL_LOGIN_DISABLED');
  const { token, csrf } = openSession(req, res, u);
  logAudit(u.id, 'login.success', 'user', u.id, { method: 'local' });
  ok(res, { user: profile(u.id), token, csrf_token: csrf }, { resource: 'session' });
}));

router.post('/logout', authMiddleware, handle((req, res) => {
  logAudit(req.user.id, 'logout', 'user', req.user.id, null);
  closeSession(req, res);
  ok(res, { closed: true }, { resource: 'session' });
}));

router.get('/me', authMiddleware, handle((req, res) => {
  ok(res, { ...profile(req.user.id), csrf_token: csrfOf(req.user.sid) }, { resource: 'session' });
}));

router.put('/password', authMiddleware, validate(S.changePassword), handle((req, res) => {
  const db = getDb();
  const u = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!u.password_hash || !bcrypt.compareSync(req.body.current_password, u.password_hash)) return fail(res, req, 400, 'BAD_PASSWORD');
  db.prepare("UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = datetime('now') WHERE id = ?")
    .run(bcrypt.hashSync(req.body.new_password, 10), req.user.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?').run(req.user.id, req.user.sid);
  logAudit(req.user.id, 'password.change', 'user', req.user.id, null);
  ok(res, { changed: true }, { resource: 'session' });
}));

/**
 * Préférences par utilisateur, en base (patron PILOT pref_utilisateur) : langue, niveau de détail, thème et, depuis la 0.6.5, la
 * notification par courriel (CE-141). Un changement de cette dernière note sa date : seules les notifications créées après partent,
 * pour que choisir « immédiate » n'envoie pas d'un coup les notifications anciennes. Il entre au journal d'audit (sans adresse).
 * Depuis la 0.11.0 : l'organisation du menu (`ui_menu_view`, « themes » ou « journey »).
 */
router.put('/preferences', authMiddleware, validate(S.preferences), handle((req, res) => {
  const db = getDb();
  const before = db.prepare('SELECT notify_email FROM users WHERE id = ?').get(req.user.id);
  for (const [k, v] of Object.entries(req.body)) {
    if (k === 'notify_email') continue;
    db.prepare(`UPDATE users SET ${k} = ?, updated_at = datetime('now') WHERE id = ?`).run(v, req.user.id);
  }
  if (req.body.notify_email && req.body.notify_email !== before.notify_email) {
    db.prepare("UPDATE users SET notify_email = ?, notify_email_since = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(req.body.notify_email, req.user.id);
    logAudit(req.user.id, 'user.notify_email', 'user', req.user.id, { from: before.notify_email, to: req.body.notify_email });
  }
  ok(res, profile(req.user.id), { resource: 'session' });
}));

/** Note de version (0.9.0, E18) : lecture des dernières notes ; « lue » pour ne plus la montrer d'elle-même avant la prochaine mise à jour. */
router.get('/release-notes', authMiddleware, handle((req, res) => ok(res, require('../services/release-notes').view(req.user), { resource: 'session' })));
router.post('/release-notes/seen', authMiddleware, validate(S.empty), handle((req, res) => ok(res, require('../services/release-notes').markSeen(req.user), { resource: 'session' })));

router.loginLimit = loginLimit;
module.exports = router;
