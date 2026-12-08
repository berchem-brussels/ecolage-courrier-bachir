/**
 * Suppléances (version 0.6.0, CDC CE-003) : liste, création, annulation, personnes à qui confier une suppléance. La personne règle ses
 * propres absences ; le gestionnaire de l'entité et l'administrateur règlent celles des autres. Droits contrôlés par services/substitutions.js.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateQuery, validateParams, idParam } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const subs = require('../services/substitutions');

const router = express.Router();
router.use(authMiddleware);
router.get('/candidates', validateQuery(S.substitutionCandidates), handle((req, res) => ok(res, subs.candidates(req.user, req.query), { resource: 'users' })));
router.get('/', validateQuery(S.substitutionList), handle((req, res) => ok(res, subs.list(req.user, req.query), { resource: 'substitutions' })));
router.post('/', validate(S.substitutionCreate), handle((req, res) => ok(res, subs.create(req.user, req.body), { resource: 'substitutions' }, null, 201)));
router.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, subs.cancel(req.user, Number(req.params.id)), { resource: 'substitutions' })));

module.exports = router;
