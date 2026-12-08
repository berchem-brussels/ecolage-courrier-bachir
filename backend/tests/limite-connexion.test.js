/**
 * Limite des connexions, version 0.6.1 (standard : 15 par quart d'heure et par adresse ; écart E96). LOGIN_RATE_MAX ne relève la limite que
 * sur une instance d'acceptance ; en production il est ignoré, quelle que soit sa valeur ; une valeur absurde ou plus basse que 15 aussi.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./helpers');
const { loginLimit } = require('../src/routes/auth');

const L = (env) => loginLimit(env, false);

test('sans réglage : 15, en acceptance comme en production', () => {
  assert.equal(L({ APP_ENVIRONMENT: 'acceptance' }), 15);
  assert.equal(L({ APP_ENVIRONMENT: 'production' }), 15);
  assert.equal(L({}), 15);
  assert.equal(L({ APP_ENVIRONMENT: 'acceptance', LOGIN_RATE_MAX: '' }), 15);
});

test('en acceptance, LOGIN_RATE_MAX relève la limite', () => {
  assert.equal(L({ APP_ENVIRONMENT: 'acceptance', LOGIN_RATE_MAX: '1000' }), 1000);
  assert.equal(L({ APP_ENVIRONMENT: 'acceptance', LOGIN_RATE_MAX: '15' }), 15);
});

test('en production, LOGIN_RATE_MAX est ignoré : la limite reste 15', () => {
  assert.equal(L({ APP_ENVIRONMENT: 'production', LOGIN_RATE_MAX: '1000' }), 15);
  assert.equal(L({ APP_ENVIRONMENT: 'production', LOGIN_RATE_MAX: '100000' }), 15);
  assert.equal(L({ LOGIN_RATE_MAX: '1000' }), 15, 'environnement non déclaré : comme la production');
  assert.equal(L({ APP_ENVIRONMENT: 'Acceptance', LOGIN_RATE_MAX: '1000' }), 15, 'une autre écriture ne compte pas');
});

test('une valeur plus basse que 15, nulle, négative, décimale, démesurée ou non numérique est refusée : 15', () => {
  for (const v of ['14', '0', '-1', '12.5', '100001', 'illimité', 'Infinity', '1e9', ' ']) assert.equal(L({ APP_ENVIRONMENT: 'acceptance', LOGIN_RATE_MAX: v }), 15, v);
});

test('le mode test garde sa propre limite, sans effet sur une instance réelle (il est refusé en production)', () => {
  assert.equal(loginLimit({ APP_ENVIRONMENT: 'production' }, true), 1000);
});
