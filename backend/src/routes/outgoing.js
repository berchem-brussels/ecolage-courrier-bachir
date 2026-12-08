/**
 * Courrier sortant (version 0.6.0, CDC CE-013, CE-014, CE-100 à CE-106), modèles de lettre et réglage du circuit de validation.
 * Les droits sont contrôlés par les services : auteur, registre de l'entité, membres du service ; validation par le responsable du service
 * ou le registre ; modèles et circuit par le gestionnaire.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateQuery, validateParams, idParam, obj, T } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const outgoing = require('../services/outgoing');
const letters = require('../services/letters');

const router = express.Router();
router.use(authMiddleware);
router.get('/', validateQuery(S.outgoingList), handle((req, res) => {
  const { rows, pagination } = outgoing.list(req.user, req.query);
  ok(res, rows, { resource: 'outgoing' }, pagination);
}));
router.post('/', validate(S.outgoingCreate), handle((req, res) => ok(res, outgoing.create(req.user, req.body), { resource: 'outgoing' }, null, 201)));
router.get('/:id', validateParams(idParam), handle((req, res) => ok(res, outgoing.view(req.user, Number(req.params.id)), { resource: 'outgoing' })));
router.put('/:id', validateParams(idParam), validate(S.outgoingUpdate), handle((req, res) => ok(res, outgoing.update(req.user, Number(req.params.id), req.body), { resource: 'outgoing' })));
router.post('/:id/submit', validateParams(idParam), handle((req, res) => ok(res, outgoing.submit(req.user, Number(req.params.id)), { resource: 'outgoing' })));
router.post('/:id/validate', validateParams(idParam), handle((req, res) => ok(res, outgoing.validate(req.user, Number(req.params.id)), { resource: 'outgoing' })));
router.post('/:id/return', validateParams(idParam), validate(S.outgoingReason), handle((req, res) => ok(res, outgoing.sendBack(req.user, Number(req.params.id), req.body), { resource: 'outgoing' })));
router.post('/:id/abandon', validateParams(idParam), validate(S.outgoingReason), handle((req, res) => ok(res, outgoing.abandon(req.user, Number(req.params.id), req.body), { resource: 'outgoing' })));
router.post('/:id/send', validateParams(idParam), validate(S.outgoingSend), handle(async (req, res) => ok(res, await outgoing.send(req.user, Number(req.params.id), req.body), { resource: 'outgoing' })));
router.get('/:id/pdf', validateParams(idParam), handle(async (req, res) => {
  const { filename, buffer } = await outgoing.pdf(req.user, Number(req.params.id));
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(buffer);
}));

const tpl = express.Router();
tpl.use(authMiddleware);
tpl.get('/', validateQuery(S.letterTemplateList), handle((req, res) => ok(res, letters.list(req.user, req.query), { resource: 'letter-templates' })));
const tplParams = obj({ entity_id: T.int(1), lang: T.en('fr', 'nl') }, ['entity_id', 'lang']);
tpl.put('/:entity_id/:lang', validateParams(tplParams), validate(S.letterTemplateUpdate), handle((req, res) => ok(res, letters.update(req.user, Number(req.params.entity_id), req.params.lang, req.body), { resource: 'letter-templates' })));

const settings = express.Router();
settings.use(authMiddleware);
const entityParam = obj({ entity_id: T.int(1) }, ['entity_id']);
settings.get('/:entity_id', validateParams(entityParam), handle((req, res) => ok(res, outgoing.getSettings(req.user, Number(req.params.entity_id)), { resource: 'outgoing-settings' })));
settings.put('/:entity_id', validateParams(entityParam), validate(S.outgoingSettingsUpdate), handle((req, res) => ok(res, outgoing.updateSettings(req.user, Number(req.params.entity_id), req.body), { resource: 'outgoing-settings' })));

module.exports = { router, tpl, settings };
