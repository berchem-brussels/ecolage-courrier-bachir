/**
 * Jours fériés, réglages de délais d'une entité et prolongation d'une échéance (version 0.6.0, CDC CE-075 à CE-078, CP-003).
 * Lecture : toute personne qui a un rôle dans l'entité. Écriture : gestionnaire du registre (ou administrateur) ; la prolongation
 * d'une échéance est ouverte au registre et au responsable du service traitant (services/deadlines.js).
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateQuery, validateParams, idParam, obj, T } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const deadlines = require('../services/deadlines');
const reminders = require('../services/reminders');
const corrections = require('../services/corrections');
const rights = require('../rights');

const holidays = express.Router();
holidays.use(authMiddleware);
holidays.get('/', validateQuery(S.holidayList), handle((req, res) => ok(res, deadlines.listHolidays(req.user, req.query), { resource: 'holidays' })));
holidays.post('/', validate(S.holidayCreate), handle((req, res) => ok(res, deadlines.createHoliday(req.user, req.body), { resource: 'holidays' }, null, 201)));
holidays.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, deadlines.deleteHoliday(req.user, Number(req.params.id)), { resource: 'holidays' })));

const settings = express.Router();
settings.use(authMiddleware);
const entityParam = obj({ entity_id: T.int(1) }, ['entity_id']);
settings.get('/:entity_id', validateParams(entityParam), handle((req, res) => ok(res, deadlines.getSettings(req.user, Number(req.params.entity_id)), { resource: 'deadline-settings' })));
settings.put('/:entity_id', validateParams(entityParam), validate(S.deadlineSettingsUpdate), handle((req, res) => ok(res, deadlines.updateSettings(req.user, Number(req.params.entity_id), req.body), { resource: 'deadline-settings' })));

const due = express.Router();
due.use(authMiddleware);
due.put('/:id/due', validateParams(idParam), validate(S.mailDue), handle((req, res) => ok(res, deadlines.extend(req.user, Number(req.params.id), req.body), { resource: 'mails' })));

due.put('/:id/received-date', validateParams(idParam), validate(S.mailReceivedDate), handle((req, res) => ok(res, corrections.correctReceivedDate(req.user, Number(req.params.id), req.body), { resource: 'mails' })));

const jobs = express.Router();
jobs.use(authMiddleware);
jobs.post('/reminders', handle((req, res) => {
  rights.assertAdmin(req.user);
  ok(res, reminders.run(), { resource: 'jobs' });
}));

module.exports = { holidays, settings, due, jobs };
