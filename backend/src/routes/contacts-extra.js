/**
 * Contacts, version 0.6.6 (CDC CE-131, CE-133) : historique d'un contact et fusion de deux fiches en doublon. Monté sur /api/contacts
 * avant les routes génériques. Les routes valident l'entrée et appellent le service, comme les outils MCP.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateParams, idParam } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const contacts = require('../services/contacts');

const router = express.Router();
router.use(authMiddleware);

router.get('/:id/history', validateParams(idParam), handle((req, res) => ok(res, contacts.history(req.user, Number(req.params.id)), { resource: 'contacts' })));

router.post('/:id/merge', validateParams(idParam), validate(S.contactMerge), handle((req, res) => {
  ok(res, contacts.merge(req.user, Number(req.params.id), req.body.into_id, req.body.reason), { resource: 'contacts' });
}));

module.exports = router;
