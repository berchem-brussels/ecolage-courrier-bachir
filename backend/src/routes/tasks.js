/**
 * Tâches liées à un courrier et personnes à qui les confier (version 0.6.0, CDC CE-072, CE-140).
 * « /api/mails/:id/tasks » et « /api/mails/:id/people » se montent avant les routes génériques des courriers.
 * Les droits sont contrôlés par services/tasks.js : une tâche ne se lit, ne se termine et ne s'annule que selon le rôle, et seulement
 * si la personne lit encore le courrier (CR-008).
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validate, validateQuery, validateParams, idParam } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const tasks = require('../services/tasks');

const forMail = express.Router();
forMail.use(authMiddleware);
forMail.get('/:id/tasks', validateParams(idParam), handle((req, res) => ok(res, tasks.list(req.user, Number(req.params.id)), { resource: 'tasks' })));
forMail.post('/:id/tasks', validateParams(idParam), validate(S.taskCreate), handle((req, res) => ok(res, tasks.create(req.user, Number(req.params.id), req.body), { resource: 'tasks' }, null, 201)));
forMail.get('/:id/people', validateParams(idParam), validateQuery(S.mailPeople), handle((req, res) => ok(res, tasks.people(req.user, Number(req.params.id), req.query.scope), { resource: 'users' })));

const mine = express.Router();
mine.use(authMiddleware);
mine.get('/', validateQuery(S.taskMine), handle((req, res) => {
  const { rows, pagination } = tasks.listMine(req.user, req.query);
  ok(res, rows, { resource: 'tasks' }, pagination);
}));
mine.put('/:id/done', validateParams(idParam), handle((req, res) => ok(res, tasks.done(req.user, Number(req.params.id)), { resource: 'tasks' })));
mine.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, tasks.cancel(req.user, Number(req.params.id)), { resource: 'tasks' })));

module.exports = { forMail, mine };
