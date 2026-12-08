/**
 * Contrôle d'adresse des réglages de messagerie, version 0.6.2 (E98). L'ancienne expression régulière
 * (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`) prenait un temps quadratique sur « !@! » suivi de nombreux « !. » (alerte CodeQL
 * « Polynomial regular expression »). Le contrôle se fait maintenant sans expression ambiguë : temps linéaire.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isEmail } = require('../src/services/mail-settings');

test('adresses valides acceptées', () => {
  for (const a of ['a@b.be', 'prenom.nom@exemple.test', 'secretariat+courrier@sous.domaine.exemple.be']) assert.equal(isEmail(a), true, a);
});

test('adresses invalides refusées', () => {
  for (const a of ['', 'a', 'a@b', '@b.be', 'a@.be', 'a@b.', 'a@b..be', 'a b@c.be', 'a@b@c.be', 'a@b.be ', null, undefined, 42, `${'a'.repeat(250)}@b.be`]) {
    assert.equal(isEmail(a), false, String(a));
  }
});

test('texte piégé de l\'alerte CodeQL : réponse immédiate, même très long', () => {
  const piege = `!@!${'!.'.repeat(50000)}`;
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 50; i += 1) isEmail(piege);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 200, `50 contrôles en ${ms.toFixed(1)} ms`);
  const ancien = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const court = `!@!${'!.'.repeat(5000)}`;
  const t1 = process.hrtime.bigint();
  ancien.test(court);
  const msAncien = Number(process.hrtime.bigint() - t1) / 1e6;
  const t2 = process.hrtime.bigint();
  isEmail(court);
  const msNouveau = Number(process.hrtime.bigint() - t2) / 1e6;
  assert.ok(msNouveau * 10 < msAncien, `nouveau ${msNouveau.toFixed(2)} ms, ancien ${msAncien.toFixed(2)} ms`);
});
