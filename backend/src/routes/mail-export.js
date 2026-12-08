/**
 * Export et recherche globale du courrier entrant (version A, CDC CE-122, CE-127).
 * « /api/mails/export » est monté avant les routes génériques : « export » n'est pas un identifiant.
 * Mêmes droits que la liste : un courrier invisible n'apparaît ni dans un fichier ni dans un résultat (CR-008).
 */
const express = require('express');
const { authMiddleware } = require('../auth');
const { validateQuery } = require('../validation');
const { ok, handle } = require('../envelope');
const S = require('../schemas');
const mails = require('../services/mails');
const exports_ = require('../services/exports');

const exportRouter = express.Router();
exportRouter.use(authMiddleware);
exportRouter.get('/export', validateQuery(S.mailExport), handle(async (req, res) => {
  const format = req.query.format || 'csv';
  const lang = req.query.lang || (req.user.preferred_lang === 'nl' ? 'nl' : 'fr');
  const rows = mails.exportRows(req.user, { ...req.query, format });
  const stamp = new Date().toISOString().slice(0, 10);
  const name = `registre-${stamp}.${format}`;
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.setHeader('Cache-Control', 'no-store');
  if (format === 'xlsx') {
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(await exports_.toXlsx(rows, lang));
  } else {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.send(exports_.toCsv(rows, lang));
  }
}));

const searchRouter = express.Router();
searchRouter.use(authMiddleware);
searchRouter.get('/', validateQuery(S.searchQuery), handle((req, res) => ok(res, mails.searchGlobal(req.user, req.query), { resource: 'mails' })));

module.exports = { exportRouter, searchRouter };
