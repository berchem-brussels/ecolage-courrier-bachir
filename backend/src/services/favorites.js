/**
 * Favoris et filtres enregistrés de chaque personne (CDC CE-155), version 0.6.7.
 * - Favori : étoile posée sur un courrier que la personne lit ; la liste des favoris est la bannette « favoris » (services/attribution.js),
 *   recalculée avec les droits du jour. Une étoile ne donne aucun droit.
 * - Filtre enregistré : nom et paramètres d'adresse d'une liste (registre, bannettes, courrier sortant), propres à la personne ; au plus
 *   30 par écran. Les paramètres ne sont que des filtres d'adresse : ils ne contournent aucun droit, la liste les relit avec ses contrôles.
 * Chaque écriture s'inscrit au journal d'audit, sans objet ni expéditeur.
 */
const { getDb } = require('../database');
const { AppError } = require('../envelope');
const { logAudit } = require('../audit');
const access = require('./access');

const SCREENS = ['registre', 'bannettes', 'sortant'];
const MAX_FILTERS = 30;

function setFavorite(user, mailId, on, channel = 'api') {
  const m = access.mailForAccess(mailId);
  if (!m) throw new AppError(404, 'NOT_FOUND');
  if (!access.canSeeMail(user, m)) throw new AppError(403, 'FORBIDDEN');
  const db = getDb();
  const had = !!db.prepare('SELECT 1 AS x FROM mail_favorites WHERE user_id = ? AND mail_id = ?').get(user.id, mailId);
  if (on && !had) db.prepare('INSERT INTO mail_favorites (user_id, mail_id) VALUES (?, ?)').run(user.id, mailId);
  if (!on && had) db.prepare('DELETE FROM mail_favorites WHERE user_id = ? AND mail_id = ?').run(user.id, mailId);
  if (on !== had) logAudit(user.id, on ? 'mail.favorite' : 'mail.unfavorite', 'mail', mailId, null, channel);
  return { id: mailId, favorite: on };
}

/** Paramètres d'adresse sans le numéro de page ni l'ouverture d'une fiche ; les clés et valeurs gardent leur encodage. */
function cleanQuery(query) {
  const p = new URLSearchParams(String(query || '').replace(/^\?/, ''));
  p.delete('page');
  p.delete('courrier');
  return p.toString();
}

function listFilters(user, { screen } = {}) {
  const db = getDb();
  if (screen) return db.prepare('SELECT id, screen, name, query, created_at FROM saved_filters WHERE user_id = ? AND screen = ? ORDER BY name').all(user.id, screen);
  return db.prepare('SELECT id, screen, name, query, created_at FROM saved_filters WHERE user_id = ? ORDER BY screen, name').all(user.id);
}

function createFilter(user, data, channel = 'api') {
  if (!SCREENS.includes(data.screen)) throw new AppError(400, 'VALIDATION', ['screen']);
  const name = String(data.name || '').trim();
  if (!name) throw new AppError(400, 'VALIDATION', ['name']);
  const query = cleanQuery(data.query);
  const db = getDb();
  const n = db.prepare('SELECT COUNT(*) AS n FROM saved_filters WHERE user_id = ? AND screen = ?').get(user.id, data.screen).n;
  if (n >= MAX_FILTERS) throw new AppError(409, 'FILTERS_MAX');
  if (db.prepare('SELECT 1 AS x FROM saved_filters WHERE user_id = ? AND screen = ? AND lower(name) = lower(?)').get(user.id, data.screen, name)) throw new AppError(409, 'FILTER_NAME_TAKEN');
  const r = db.prepare('INSERT INTO saved_filters (user_id, screen, name, query) VALUES (?, ?, ?, ?)').run(user.id, data.screen, name, query);
  const id = Number(r.lastInsertRowid);
  logAudit(user.id, 'filter.save', 'saved_filter', id, { screen: data.screen }, channel);
  return getDb().prepare('SELECT id, screen, name, query, created_at FROM saved_filters WHERE id = ?').get(id);
}

function deleteFilter(user, id, channel = 'api') {
  const db = getDb();
  const f = db.prepare('SELECT id, user_id, screen FROM saved_filters WHERE id = ?').get(id);
  // Le filtre d'une autre personne n'existe pas pour celle-ci.
  if (!f || f.user_id !== user.id) throw new AppError(404, 'NOT_FOUND');
  db.prepare('DELETE FROM saved_filters WHERE id = ?').run(id);
  logAudit(user.id, 'filter.delete', 'saved_filter', id, { screen: f.screen }, channel);
  return { id, deleted: true };
}

module.exports = { setFavorite, listFilters, createFilter, deleteFilter, cleanQuery, SCREENS, MAX_FILTERS };
