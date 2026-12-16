/**
 * Transfert d'un courrier vers le registre d'une autre entité (version 0.10.0, CDC CE-063).
 * Monté sur /api/mails avant les routes génériques. Les routes n'ont aucune règle métier : elles valident l'entrée et appellent le service.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateParams, idParam } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const transfer = require('../services/transfer');

const router = express.Router();
router.use(authMiddleware);

router.get('/:id/transfer', validateParams(idParam), handle((req, res) => ok(res, transfer.options(req.user, Number(req.params.id)), { resource: 'mails' })));
router.post('/:id/transfer', validateParams(idParam), validate(S.mailTransfer), handle((req, res) => {
  ok(res, transfer.transfer(req.user, Number(req.params.id), req.body), { resource: 'mails' });
}));

module.exports = router;
