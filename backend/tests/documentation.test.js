/**
 * Documentation technique en français, néerlandais et anglais (standard v3.3, section 14.5 ; cahier des charges CN-007 ; écart E13).
 * Contrôles :
 *  - les trois dossiers docs/fr, docs/nl et docs/en portent les mêmes documents, et tous ceux que l'application doit avoir ;
 *  - la référence générée (REFERENCE.md) est exactement ce que le code produit : une route, un outil MCP, une table ou un
 *    paramètre ajouté sans régénérer la référence fait échouer ce test ;
 *  - une traduction ne perd rien : mêmes titres de section en nombre, mêmes lignes de tableau en nombre, mêmes termes de code ;
 *  - le README et la référence portent le numéro de version de l'application ; les traductions disent que le français fait foi.
 */
require('./helpers');
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { startServer } = require('./helpers');

const ROOT = path.join(__dirname, '..', '..');
const DOCS = path.join(ROOT, 'docs');
const LANGS = ['fr', 'nl', 'en'];
// Documents exigés par la section 14.5 du standard, tenus dans les trois langues. AIPD.md relève du DPO et CONFORMITE.md
// d'une application réglementée : leur absence est un écart consigné (ECARTS-CDC.md, E13), pas un oubli.
const REQUIRED = ['ACCESSIBILITE.md', 'ARCHITECTURE.md', 'CONTRIBUTING.md', 'EXPLOITATION.md', 'INSTALLATION.md', 'MCP.md',
  'PIEGES.md', 'REFERENCE.md', 'RETENTION.md', 'SECURITE.md', 'SSO.md'];
const GENERATED = 'REFERENCE.md';
const VERSION = require('../package.json').version;

const list = (lang) => fs.readdirSync(path.join(DOCS, lang)).filter((f) => f.endsWith('.md')).sort();
const read = (lang, name) => fs.readFileSync(path.join(DOCS, lang, name), 'utf8');
const count = (text, re) => (text.match(re) || []).length;
// Le numéro de version se cherche comme un mot entier, sans construire d'expression régulière à partir de lui.
const words = (text) => text.split(/[^0-9A-Za-z.]+/).map((w) => { let x = w; while (x.endsWith('.')) x = x.slice(0, -1); return x; });
const head = (text) => text.split('\n').slice(0, 6).join('\n');
const codeSpans = (text) => [...new Set([...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]))].sort();

let srv;
test.before(async () => { srv = await startServer(); });
test.after(async () => { await srv.stop(); });

test('Documentation : les trois langues portent les mêmes documents, et tous ceux qui sont exigés', () => {
  const fr = list('fr');
  for (const name of REQUIRED) assert.ok(fr.includes(name), `docs/fr/${name} manque`);
  assert.ok(!fr.includes('README.md'), 'le README français est à la racine du dépôt, pas dans docs/fr');
  // Le README français est à la racine ; ses traductions sont dans docs/nl et docs/en.
  for (const lang of ['nl', 'en']) {
    assert.deepStrictEqual(list(lang), [...fr, 'README.md'].sort(), `docs/${lang} ne porte pas les mêmes documents que docs/fr, plus README.md`);
  }
});

test('Documentation : la référence générée est celle que le code produit', () => {
  const { build } = require('../scripts/doc-reference');
  const expected = build(srv.app);
  for (const lang of LANGS) {
    assert.strictEqual(read(lang, GENERATED), expected[lang],
      `docs/${lang}/${GENERATED} n'est plus à jour : lancer « npm run docs:reference » dans backend/`);
  }
});

test('Documentation : une traduction garde les sections, les lignes de tableau et les termes de code du français', () => {
  // Le README français est à la racine : il se compare à ses traductions comme les autres documents.
  for (const name of [...list('fr'), 'README.md']) {
    if (name === GENERATED) continue;
    const fr = name === 'README.md' ? fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8') : read('fr', name);
    for (const lang of ['nl', 'en']) {
      const tr = read(lang, name);
      assert.strictEqual(count(tr, /^## /gm), count(fr, /^## /gm), `docs/${lang}/${name} : nombre de sections différent du français`);
      assert.strictEqual(count(tr, /^### /gm), count(fr, /^### /gm), `docs/${lang}/${name} : nombre de sous-sections différent du français`);
      assert.strictEqual(count(tr, /^\|/gm), count(fr, /^\|/gm), `docs/${lang}/${name} : nombre de lignes de tableau différent du français`);
      assert.deepStrictEqual(codeSpans(tr), codeSpans(fr), `docs/${lang}/${name} : termes de code différents du français`);
    }
  }
});

test('Documentation : version en tête du README et de la référence ; les traductions disent que le français fait foi', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  assert.ok(words(head(readme)).includes(VERSION) && /[Vv]ersion /.test(head(readme)), 'README.md ne porte pas la version en tête');
  const mark = { nl: /Het Frans is de referentie/, en: /The French version prevails/ };
  for (const lang of ['nl', 'en']) {
    const rm = read(lang, 'README.md');
    assert.ok(words(head(rm)).includes(VERSION), `docs/${lang}/README.md ne porte pas la version en tête`);
    for (const name of list(lang)) {
      if (name === GENERATED) continue;
      assert.match(read(lang, name), mark[lang], `docs/${lang}/${name} ne dit pas que le français fait foi`);
    }
  }
  for (const lang of LANGS) assert.ok(read(lang, GENERATED).split('\n')[0].endsWith(VERSION), `docs/${lang}/${GENERATED} ne porte pas la version`);
});

test('Documentation : aucun document ne renvoie à un fichier du dépôt qui n\'existe pas', () => {
  const missing = [];
  for (const lang of LANGS) {
    for (const name of list(lang)) {
      if (name === GENERATED) continue;
      for (const span of codeSpans(read(lang, name))) {
        if (!/^(backend|frontend|docs|\.github)\/[\w./-]+\.\w+$/.test(span)) continue;
        if (!fs.existsSync(path.join(ROOT, span))) missing.push(`docs/${lang}/${name} : ${span}`);
      }
    }
  }
  assert.deepStrictEqual(missing, [], 'fichiers cités mais absents du dépôt');
});

test('Documentation : une cellule de tableau échappe la barre oblique inverse avant la barre verticale (0.9.4, alerte CodeQL)', () => {
  const { cell } = require('../scripts/doc-reference');
  assert.strictEqual(cell('a|b'), 'a\\|b');
  assert.strictEqual(cell('a\\b'), 'a\\\\b');
  // Une barre verticale déjà précédée d'une barre oblique inverse : les deux sont échappées, la cellule ne se ferme pas.
  assert.strictEqual(cell('a\\|b'), 'a\\\\\\|b');
  assert.strictEqual(cell('  deux\n lignes  '), 'deux lignes');
});
