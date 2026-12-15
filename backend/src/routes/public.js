/**
 * Routes libres, sans session, en liste écrite et courte (standard v3.2, section 7.3) :
 * santé, version, paramètres publics de l'instance, assistant d'installation tant qu'aucun compte n'existe.
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../database');
const { validate } = require('../validation');
const { ok, fail, handle } = require('../envelope');
const { openSession } = require('../auth');
const { logAudit } = require('../audit');
const { VERSION, ENVIRONMENT } = require('../config');
const { instanceSettings } = require('../instance');
const S = require('../schemas');
const { getSetting } = require('../settings');

const router = express.Router();

const installed = () => getDb().prepare('SELECT COUNT(*) AS n FROM users').get().n > 0;

// Santé : l'API répond ET la base répond (une requête triviale) ; sinon 503, et le contrôle de santé de Docker relance le conteneur.
router.get('/health', (req, res) => {
  try { require('../database').getDb().prepare('SELECT 1 AS ok').get(); } catch (e) {
    console.error('[SANTÉ] Base injoignable :', e.message);
    return res.status(503).json({ error: true, code: 'DB_UNAVAILABLE', message: 'Base de données injoignable.' });
  }
  return ok(res, { status: 'ok', version: VERSION }, { version: VERSION });
});
router.get('/version', (req, res) => ok(res, { version: VERSION }, { version: VERSION }));

router.get('/settings/public', handle((req, res) => {
  const s = instanceSettings();
  ok(res, { ...s, auth: { mode: getSetting('auth.mode') }, installed: installed(), version: VERSION, environment: ENVIRONMENT }, { resource: 'settings' });
}));

/** Premier administrateur : possible une seule fois, tant que la base ne contient aucun compte. */
router.post('/install', validate(S.installation), handle((req, res) => {
  if (installed()) return fail(res, req, 409, 'INSTALL_CLOSED');
  const db = getDb();
  const r = db.prepare(`INSERT INTO users (email, first_name, last_name, user_role, password_hash, is_admin_local, last_seen_version) VALUES (?, ?, ?, 'admin', ?, 1, ?)`)
    .run(req.body.email.trim(), req.body.first_name, req.body.last_name, bcrypt.hashSync(req.body.password, 10), VERSION);
  logAudit(r.lastInsertRowid, 'install.first_admin', 'user', r.lastInsertRowid, { email: req.body.email });
  const { csrf } = openSession(req, res, { id: r.lastInsertRowid });
  ok(res, { installed: true, csrf_token: csrf }, { resource: 'install' }, null, 201);
}));

router.PUBLIC_ROUTES = ['GET /api/health', 'GET /api/version', 'GET /api/settings/public', 'POST /api/install', 'POST /api/auth/login',
  'GET /api/auth/config', 'GET /api/auth/sso/start', 'GET /api/auth/callback'];

module.exports = router;
