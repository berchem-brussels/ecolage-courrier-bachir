/**
 * Courrier sortant (version 0.6.0, CDC CE-013, CE-014, CE-100 à CE-106), modèles de lettre et réglage du circuit de validation.
 * Les droits sont contrôlés par les services : auteur, registre de l'entité, membres du service ; validation par le responsable du service
 * ou le registre ; modèles et circuit par le gestionnaire.
 * Version 0.6.3 : document final déposé (POST et GET /:id/document, CE-103) ; série du jour, lettres en un PDF, envoi par la poste en une fois
 * et liste de dépôt postal (/batch…, CE-107), réservés au registre de l'entité. Les routes /batch sont déclarées avant /:id.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateQuery, validateParams, idParam, obj, T } = require('../validation');
const { ok, handle, AppError } = require('../envelope');
const pieces = require('../services/pieces');
const S = require('../schemas');
const fs = require('fs');
const outgoing = require('../services/outgoing');
const batch = require('../services/outgoing-batch');
const letters = require('../services/letters');
const { receive } = require('../upload');

/** Envoi d'un PDF produit par le serveur, hors enveloppe. */
const sendPdf = (res, filename, buffer) => {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(buffer);
};

const router = express.Router();
router.use(authMiddleware);
router.get('/', validateQuery(S.outgoingList), handle((req, res) => {
  const { rows, pagination } = outgoing.list(req.user, req.query);
  ok(res, rows, { resource: 'outgoing' }, pagination);
}));
router.get('/batch', validateQuery(S.outgoingBatchDay), handle((req, res) => ok(res, batch.day(req.user, req.query), { resource: 'outgoing' })));
router.get('/batch/letters', validateQuery(S.outgoingBatchLetters), handle(async (req, res) => {
  const { filename, buffer } = await batch.lettersPdf(req.user, req.query);
  sendPdf(res, filename, buffer);
}));
router.get('/batch/deposit-list', validateQuery(S.outgoingBatchList), handle(async (req, res) => {
  const { filename, buffer } = await batch.depositListPdf(req.user, req.query);
  sendPdf(res, filename, buffer);
}));
router.post('/batch/send', validate(S.outgoingBatchSend), handle((req, res) => ok(res, batch.sendBatch(req.user, req.body), { resource: 'outgoing' })));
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
  sendPdf(res, filename, buffer);
}));
const documentFields = validate(S.outgoingDocument);
documentFields.ajvContent = 'multipart/form-data';
router.post('/:id/document', validateParams(idParam), receive, documentFields, handle((req, res) => {
  if (!req.file) throw new AppError(400, 'FILE_MISSING');
  ok(res, outgoing.depositDocument(req.user, Number(req.params.id), req.file.path, pieces.multipartName(req.file.originalname)), { resource: 'outgoing' }, null, 201);
}));
const docQuery = obj({ telecharger: { type: 'integer', enum: [0, 1] } });
router.get('/:id/document', validateParams(idParam), validateQuery(docQuery), handle((req, res) => {
  const d = outgoing.documentFile(req.user, Number(req.params.id));
  const ascii = d.original_name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Length', String(fs.statSync(d.file).size));
  res.setHeader('Content-Disposition', `${req.query.telecharger === 1 ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(d.original_name)}`);
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self'");
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Cache-Control', 'private, no-store');
  fs.createReadStream(d.file).on('error', (e) => { console.error('[SORTANT] Lecture impossible :', e.message); res.destroy(); }).pipe(res);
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
