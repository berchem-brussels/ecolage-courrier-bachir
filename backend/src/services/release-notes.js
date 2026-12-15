/**
 * Note de version (standard 13.1 et 17.8, écart E18), version 0.9.0.
 * À la première connexion qui suit une mise à jour, l'interface montre à la personne ce qui change pour elle, une seule fois : le serveur
 * garde, par compte, la dernière version dont la note a été lue (users.last_seen_version). Les notes sont livrées avec le code, en français
 * et en néerlandais (config/notes-version.json) ; une ligne marquée « admin » n'est montrée qu'aux administrateurs. Aucune donnée de courrier.
 * Un compte créé reçoit la version du jour : sa première connexion n'affiche pas la note d'une mise à jour qu'il n'a pas connue.
 */
const fs = require('fs');
const path = require('path');
const { getDb } = require('../database');
const { VERSION } = require('../config');

const NOTES = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'config', 'notes-version.json'), 'utf8'));
const MAX_SHOWN = 5;

const noteOf = (version) => NOTES.find((n) => n.version === version) || null;

/** La note de la version en service attend-elle encore cette personne ? */
function isPending(userId) {
  if (!noteOf(VERSION)) return false;
  const row = getDb().prepare('SELECT last_seen_version FROM users WHERE id = ?').get(userId);
  return !!row && row.last_seen_version !== VERSION;
}

function forUser(user, n) {
  const admin = user.role === 'admin';
  const side = (lang) => ({ title: n[lang].title, items: n[lang].items.filter((i) => admin || !i.admin).map((i) => i.text) });
  return { version: n.version, date: n.date, fr: side('fr'), nl: side('nl') };
}

/** Notes des dernières versions (la plus récente d'abord) et état « à lire » de la version en service. */
function view(user) {
  return { current: VERSION, pending: isPending(user.id), notes: NOTES.slice(0, MAX_SHOWN).map((n) => forUser(user, n)) };
}

/** La personne a lu la note : elle ne lui sera plus montrée d'elle-même avant la prochaine mise à jour. */
function markSeen(user) {
  getDb().prepare('UPDATE users SET last_seen_version = ? WHERE id = ?').run(VERSION, user.id);
  return { current: VERSION, pending: false };
}

module.exports = { NOTES, view, markSeen, isPending, noteOf };
