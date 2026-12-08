/**
 * Modèles de message, accusés de réception et réglages de la messagerie (version 0.6.0, CDC CE-090, CE-091, CE-095).
 * Les droits sont contrôlés par les services : modèles (lecture : registre ; écriture : gestionnaire), accusé et messages (registre de
 * l'entité), réglages de messagerie (administrateur). « /api/settings/mail » se monte avant les routes génériques des réglages.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateQuery, validateParams, idParam } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const templates = require('../services/templates');
const acks = require('../services/acks');
const mailSettings = require('../services/mail-settings');

const tpl = express.Router();
tpl.use(authMiddleware);
tpl.get('/', validateQuery(S.templateList), handle((req, res) => ok(res, templates.list(req.user, req.query), { resource: 'message-templates' })));
tpl.put('/:id', validateParams(idParam), validate(S.templateUpdate), handle((req, res) => ok(res, templates.update(req.user, Number(req.params.id), req.body), { resource: 'message-templates' })));
tpl.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, templates.reset(req.user, Number(req.params.id)), { resource: 'message-templates' })));

const forMail = express.Router();
forMail.use(authMiddleware);
forMail.get('/:id/message', validateParams(idParam), validateQuery(S.mailMessage), handle((req, res) => ok(res, acks.preview(req.user, Number(req.params.id), req.query), { resource: 'mails' })));
forMail.get('/:id/ack.pdf', validateParams(idParam), validateQuery(S.mailAckPdf), handle(async (req, res) => {
  const { filename, buffer } = await acks.pdf(req.user, Number(req.params.id), req.query);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(buffer);
}));
forMail.post('/:id/ack/send', validateParams(idParam), validate(S.mailAckSend), handle(async (req, res) => ok(res, await acks.send(req.user, Number(req.params.id), req.body), { resource: 'mails' })));

const settings = express.Router();
settings.use(authMiddleware);
settings.get('/', handle((req, res) => ok(res, mailSettings.get(req.user), { resource: 'settings' })));
settings.put('/', validate(S.mailSettings), handle((req, res) => ok(res, mailSettings.update(req.user, req.body), { resource: 'settings' })));
settings.post('/test', validate(S.mailSettingsTest), handle(async (req, res) => ok(res, await mailSettings.test(req.user, req.body), { resource: 'settings' })));

module.exports = { tpl, forMail, settings };
