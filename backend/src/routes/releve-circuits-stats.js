/**
 * Version 0.7.0, étapes 12, 14 et 20 : relève du courrier électronique et des copieurs, circuits de visa et règles de proposition,
 * statistiques, rapport trimestriel, conservation appliquée, export des données d'un contact. Les routes valident l'entrée et appellent le
 * service, comme les outils MCP (parité). « /api/mails/proposal » et « /api/mails/:id/circuit » sont montés avant les routes génériques.
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateParams, validateQuery, idParam } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const intake = require('../services/intake');
const circuits = require('../services/circuits');
const stats = require('../services/stats');
const retention = require('../services/retention');
const contacts = require('../services/contacts');

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const sendFile = (res, f) => { res.setHeader('Content-Type', XLSX); res.setHeader('Content-Disposition', `attachment; filename="${f.name}"`); res.send(f.buffer); };

const releve = express.Router();
releve.use(authMiddleware);
releve.get('/', handle((req, res) => ok(res, intake.view(req.user), { resource: 'intake' })));
releve.put('/', validate(S.intakeSettings), handle((req, res) => ok(res, intake.update(req.user, req.body), { resource: 'intake' })));
releve.post('/test', validate(S.empty), handle(async (req, res) => ok(res, await intake.test(req.user), { resource: 'intake' })));
releve.post('/run', validate(S.empty), handle(async (req, res) => ok(res, await intake.runNow(req.user), { resource: 'intake' })));

const circ = express.Router();
circ.use(authMiddleware);
circ.get('/', validateQuery(S.circuitList), handle((req, res) => ok(res, circuits.list(req.user, req.query), { resource: 'circuits' })));
circ.get('/:id', validateParams(idParam), handle((req, res) => ok(res, circuits.get(req.user, Number(req.params.id)), { resource: 'circuits' })));
circ.post('/', validate(S.circuitCreate), handle((req, res) => ok(res, circuits.create(req.user, req.body), { resource: 'circuits' }, null, 201)));
circ.put('/:id', validateParams(idParam), validate(S.circuitUpdate), handle((req, res) => ok(res, circuits.update(req.user, Number(req.params.id), req.body), { resource: 'circuits' })));
circ.delete('/:id', validateParams(idParam), validate(S.cancelReason), handle((req, res) => ok(res, circuits.cancel(req.user, Number(req.params.id), req.body.reason), { resource: 'circuits' })));

const rules = express.Router();
rules.use(authMiddleware);
rules.get('/', validateQuery(S.ruleList), handle((req, res) => ok(res, circuits.listRules(req.user, req.query), { resource: 'proposal-rules' })));
rules.post('/', validate(S.ruleCreate), handle((req, res) => ok(res, circuits.createRule(req.user, req.body), { resource: 'proposal-rules' }, null, 201)));
rules.put('/:id', validateParams(idParam), validate(S.ruleUpdate), handle((req, res) => ok(res, circuits.updateRule(req.user, Number(req.params.id), req.body), { resource: 'proposal-rules' })));
rules.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, circuits.deleteRule(req.user, Number(req.params.id)), { resource: 'proposal-rules' })));

const forMail = express.Router();
forMail.use(authMiddleware);
forMail.get('/proposal', validateQuery(S.proposal), handle((req, res) => ok(res, circuits.propose(req.user, req.query), { resource: 'mails' })));
forMail.post('/:id/circuit', validateParams(idParam), validate(S.circuitAct), handle((req, res) => ok(res, circuits.act(req.user, Number(req.params.id), req.body), { resource: 'mails' })));

const st = express.Router();
st.use(authMiddleware);
st.get('/', validateQuery(S.statsQuery), handle((req, res) => ok(res, stats.view(req.user, req.query), { resource: 'stats' })));
st.get('/export', validateQuery(S.statsQuery), handle((req, res) => sendFile(res, stats.exportXlsx(req.user, req.query))));
st.get('/report', handle((req, res) => ok(res, stats.reportSettings(req.user), { resource: 'stats' })));
st.put('/report', validate(S.reportSettings), handle((req, res) => ok(res, stats.updateReportSettings(req.user, req.body), { resource: 'stats' })));
st.post('/report/send', validate(S.empty), handle(async (req, res) => ok(res, await stats.sendNow(req.user), { resource: 'stats' })));

const ret = express.Router();
ret.use(authMiddleware);
ret.get('/preview', handle((req, res) => ok(res, retention.preview(req.user), { resource: 'gdpr' })));
ret.post('/run', validate(S.empty), handle((req, res) => ok(res, retention.runNow(req.user), { resource: 'gdpr' })));

const contactExport = express.Router();
contactExport.use(authMiddleware);
contactExport.get('/:id/export', validateParams(idParam), handle((req, res) => sendFile(res, contacts.exportData(req.user, Number(req.params.id)))));

module.exports = { releve, circ, rules, forMail, st, ret, contactExport };
