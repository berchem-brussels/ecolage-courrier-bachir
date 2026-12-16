/**
 * Écrivain Excel maison, version 0.6.1 (CE-127). Depuis la 0.10.0, le fichier produit est relu sans `exceljs` (retiré des dépendances de
 * test) : chaque entrée du conteneur ZIP est décompressée et sa somme de contrôle CRC-32 vérifiée (tests/xlsx-lecteur.js), les cellules
 * sont lues par le lecteur de l'application. En-têtes en gras, première ligne figée, filtre, largeurs, texte jamais évalué comme formule,
 * caractères spéciaux et accents conservés, caractères interdits en XML retirés, colonnes au-delà de Z, fichier reproductible.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildXlsx, col } = require('../src/xlsx-writer');
const { readWorkbook, checkZip } = require('./xlsx-lecteur');

const read = (buf) => readWorkbook(buf);

test('noms de colonnes : A, Z, AA, AZ, BA, ZZ, AAA', () => {
  assert.deepEqual([1, 26, 27, 52, 53, 702, 703].map(col), ['A', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA']);
});

test('un classeur valide : feuille nommée, en-têtes en gras, première ligne figée, filtre, largeurs, lignes', () => {
  const buf = buildXlsx({ sheetName: 'Registre des entrées', headers: ['Numéro', 'Objet', 'Reçu le'], rows: [['AC-2026-000001', 'Demande', '2026-06-01'], ['AC-2026-000002', '', '2026-06-02']], widths: [18, 50, 12] });
  assert.equal(buf.subarray(0, 2).toString(), 'PK');
  const wb = read(buf);
  assert.deepEqual(wb.names.filter((n) => n.startsWith('xl/worksheets/')), ['xl/worksheets/sheet1.xml'], 'une seule feuille');
  assert.equal(wb.sheetName, 'Registre des entrées');
  assert.deepEqual(wb.rows[0], ['Numéro', 'Objet', 'Reçu le']);
  assert.equal(wb.bold('A1'), true);
  assert.equal(wb.bold('A2'), false, 'seule la première ligne est en gras');
  assert.deepEqual([wb.frozen.state, wb.frozen.ySplit], ['frozen', 1]);
  assert.equal(wb.autoFilter, 'A1:C1');
  assert.deepEqual([wb.widths[1], wb.widths[2], wb.widths[3]], [18, 50, 12]);
  assert.equal(wb.rows.length, 3);
  assert.equal(wb.rows[2][0], 'AC-2026-000002');
  assert.equal(wb.rows[2][2], '2026-06-02', 'une date reste le texte écrit, sans conversion');
});

test('le contrôle du conteneur détecte une entrée abîmée (somme de contrôle fausse)', () => {
  const buf = Buffer.from(buildXlsx({ headers: ['a'], rows: [['x']] }));
  assert.ok(checkZip(buf).length >= 5);
  // Un octet de données changé dans la première entrée : la décompression ou la somme de contrôle échoue.
  const i = buf.indexOf(Buffer.from('PK\u0003\u0004', 'latin1')) + 30 + buf.readUInt16LE(26) + 2;
  buf[i] ^= 0xff;
  assert.throws(() => checkZip(buf));
});

test('une cellule qui ressemble à une formule reste du texte, jamais une formule', () => {
  const pieges = ['=SUM(A1:A9)', '+1+1', '-2', '@cmd', '=HYPERLINK("http://exemple.test","x")', '=1+1'];
  const wb = read(buildXlsx({ headers: ['Piège'], rows: pieges.map((p) => [p]) }));
  pieges.forEach((p, i) => assert.equal(wb.rows[i + 1][0], p));
  assert.equal(wb.formulas, 0, 'aucune balise de formule');
  assert.equal(wb.inlineOnly, true, 'toutes les cellules sont du texte littéral');
});

test('accents, caractères réservés du XML, émoji, espaces et retours à la ligne sont conservés ; les caractères interdits sont retirés', () => {
  const valeurs = ['Élise & Zoë <b>"cité"</b> d\'août', '  deux espaces  ', 'ligne 1\nligne 2', 'émoji 📬 ok', 'nul\u0000 et cloche\u0007 retirés', ']]> fin de bloc'];
  const wb = read(buildXlsx({ headers: ['Valeur'], rows: valeurs.map((v) => [v]) }));
  const lus = valeurs.map((_, i) => wb.rows[i + 1][0]);
  assert.equal(lus[0], valeurs[0]);
  assert.equal(lus[1], '  deux espaces  ');
  assert.equal(lus[2], 'ligne 1\nligne 2');
  assert.equal(lus[3], 'émoji 📬 ok');
  assert.equal(lus[4], 'nul et cloche retirés');
  assert.equal(lus[5], ']]> fin de bloc');
});

test('nom de feuille avec des caractères réservés du XML : relu tel qu’écrit, sans double décodage (0.10.2)', () => {
  const wb = read(buildXlsx({ sheetName: 'A & B <C> &lt; "D"', headers: ['a'], rows: [['x']] }));
  assert.equal(wb.sheetName, 'A & B <C> &lt; "D"');
});

test('valeurs vides, nulles ou numériques : écrites comme du texte ; un nom de feuille trop long ou interdit est assaini', () => {
  const wb = read(buildXlsx({ sheetName: 'Nom/avec:des*caractères?[interdits] et beaucoup trop long pour Excel', headers: ['a', 'b', 'c', 'd'], rows: [[null, undefined, 42, 0]] }));
  assert.ok(wb.sheetName.length <= 31 && !/[\\/?*[\]:]/.test(wb.sheetName), wb.sheetName);
  assert.equal(wb.rows[1][2], '42');
  assert.equal(wb.rows[1][3], '0');
  assert.ok(!wb.rows[1][0], 'une valeur nulle donne une cellule vide');
  assert.equal(wb.inlineOnly, true);
});

test('trente colonnes et deux mille lignes : colonnes au-delà de Z, rien de perdu', () => {
  const headers = Array.from({ length: 30 }, (_, i) => `Colonne ${i + 1}`);
  const rows = Array.from({ length: 2000 }, (_, r) => headers.map((_, c) => `L${r + 1}C${c + 1}`));
  const wb = read(buildXlsx({ headers, rows }));
  assert.equal(wb.rows.length, 2001);
  assert.equal(wb.autoFilter, 'A1:AD1');
  assert.equal(wb.rows[2000][29], 'L2000C30');
  assert.equal(wb.rows[999][26], 'L999C27');
});

test('deux exports des mêmes données donnent le même fichier, octet pour octet', () => {
  const o = { headers: ['a'], rows: [['x'], ['y']] };
  assert.ok(buildXlsx(o).equals(buildXlsx(o)));
});

test('exceljs n’est plus une dépendance, ni de production ni de test (0.10.0)', () => {
  const pk = require('../package.json');
  assert.equal((pk.dependencies || {}).exceljs, undefined);
  assert.equal((pk.devDependencies || {}).exceljs, undefined);
  assert.equal(JSON.stringify(pk.overrides || {}).includes('exceljs'), false, 'plus de surcharge pour exceljs');
  const lock = require('../package-lock.json');
  assert.equal(Object.keys(lock.packages || {}).some((k) => k.endsWith('node_modules/exceljs')), false, 'absent du verrou');
});
