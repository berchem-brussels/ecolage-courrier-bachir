/** Tableau de bord par rôle (version 0.6.0, CDC CE-125) : une seule route, les droits sont ceux des listes (services/dashboard.js). */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validateQuery } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const dashboard = require('../services/dashboard');

const router = express.Router();
router.use(authMiddleware);
router.get('/', validateQuery(S.dashboardQuery), handle((req, res) => ok(res, dashboard.build(req.user, req.query), { resource: 'dashboard' })));

module.exports = router;
