/**
 * Version 0.9.0 : export et import de la configuration en un fichier (CDC CP-005, E62). Administrateur seulement (contrôlé par le service).
 * Le fichier voyage en JSON : exporté en pièce jointe, renvoyé dans le corps de la simulation puis de l'import (2 Mo au plus, limite posée
 * dans app.js et dans nginx.conf). L'import exige le jeton de la simulation du même fichier.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const transfer = require('../services/config-transfer');

const router = express.Router();
router.use(authMiddleware);
router.get('/', handle((req, res) => ok(res, transfer.history(req.user), { resource: 'config-transfer' })));
router.get('/export', handle((req, res) => {
  const f = transfer.exportConfig(req.user);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${f.name}"`);
  res.setHeader('X-Content-SHA256', f.sha256);
  res.send(f.body);
}));
router.post('/simulate', validate(S.configSimulate), handle((req, res) => ok(res, transfer.simulate(req.user, req.body.config), { resource: 'config-transfer' })));
router.post('/import', validate(S.configImport), handle((req, res) => ok(res, transfer.importWithToken(req.user, req.body.config, req.body.simulation_token), { resource: 'config-transfer' })));

module.exports = router;
