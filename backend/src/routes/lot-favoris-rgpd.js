/**
 * Version 0.6.7, fin de l'étape 15 : traitement en lot (CE-154), favoris et filtres enregistrés (CE-155), écran RGPD (CG-014).
 * Les routes valident l'entrée et appellent le service, comme les outils MCP. « /api/mails/batch » est monté avant les routes génériques.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateParams, validateQuery, idParam } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const batch = require('../services/batch');
const favorites = require('../services/favorites');
const gdpr = require('../services/gdpr');

const forMail = express.Router();
forMail.use(authMiddleware);
forMail.post('/batch', validate(S.mailBatch), handle((req, res) => ok(res, batch.run(req.user, req.body), { resource: 'mails' })));
forMail.put('/:id/favorite', validateParams(idParam), validate(S.mailFavorite), handle((req, res) => ok(res, favorites.setFavorite(req.user, Number(req.params.id), req.body.favorite), { resource: 'mails' })));

const filters = express.Router();
filters.use(authMiddleware);
filters.get('/', validateQuery(S.savedFilterList), handle((req, res) => ok(res, favorites.listFilters(req.user, req.query), { resource: 'saved-filters' })));
filters.post('/', validate(S.savedFilterCreate), handle((req, res) => ok(res, favorites.createFilter(req.user, req.body), { resource: 'saved-filters' }, null, 201)));
filters.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, favorites.deleteFilter(req.user, Number(req.params.id)), { resource: 'saved-filters' })));

const rgpd = express.Router();
rgpd.use(authMiddleware);
rgpd.get('/', handle((req, res) => ok(res, gdpr.view(req.user), { resource: 'gdpr' })));
rgpd.put('/', validate(S.gdprTexts), handle((req, res) => ok(res, gdpr.updateTexts(req.user, req.body), { resource: 'gdpr' })));
rgpd.put('/retention/:id', validateParams(idParam), validate(S.gdprRetention), handle((req, res) => ok(res, gdpr.updateRetention(req.user, Number(req.params.id), req.body), { resource: 'gdpr' })));

module.exports = { forMail, filters, rgpd };
