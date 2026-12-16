/**
 * Alertes de sécurité et exceptions des webhooks (version 0.10.0, standard 10.2, écart E115). Administrateur seulement.
 * Monté sur /api/settings/security avant les routes génériques des réglages. Les routes n'ont aucune règle métier.
 */
const express = require('express');
const { authMiddleware, requireRole } = require('../auth');
const { validate } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const alerts = require('../services/security-alerts');

const router = express.Router();
router.use(authMiddleware);

router.get('/', requireRole('admin'), handle((req, res) => ok(res, alerts.get(req.user), { resource: 'settings' })));
router.put('/', requireRole('admin'), validate(S.securitySettings), handle((req, res) => ok(res, alerts.update(req.user, req.body), { resource: 'settings' })));
router.post('/test', requireRole('admin'), validate(S.securityTest), handle(async (req, res) => ok(res, await alerts.test(req.user), { resource: 'settings' })));

module.exports = router;
