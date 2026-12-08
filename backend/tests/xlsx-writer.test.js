/**
 * Écrivain Excel maison, version 0.6.1 (CE-127). Le fichier produit est relu par `exceljs` (dépendance de test seulement), qui vérifie au
 * passage le conteneur ZIP et ses sommes de contrôle : en-têtes en gras, première ligne figée, filtre, largeurs, texte jamais évalué comme
 * formule, caractères spéciaux et accents conservés, caractères interdits en XML retirés, colonnes au-delà de Z, fichier reproductible.
 */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const ExcelJS = require('exceljs');
const { buildXlsx, col } = require('../src/xlsx-writer');

const read = async (buf) => { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf); return wb; };

test('noms de colonnes : A, Z, AA, AZ, BA, ZZ, AAA', () => {
  assert.deepEqual([1, 26, 27, 52, 53, 702, 703].map(col), ['A', 'Z', 'AA', 'AZ', 'BA', 'ZZ', 'AAA']);
});

test('un classeur valide : feuille nommée, en-têtes en gras, première ligne figée, filtre, largeurs, lignes', async () => {
  const buf = buildXlsx({ sheetName: 'Registre des entrées', headers: ['Numéro', 'Objet', 'Reçu le'], rows: [['AC-2026-000001', 'Demande', '2026-06-01'], ['AC-2026-000002', '', '2026-06-02']], widths: [18, 50, 12] });
  assert.equal(buf.subarray(0, 2).toString(), 'PK');
  const wb = await read(buf);
  assert.equal(wb.worksheets.length, 1);
  const ws = wb.worksheets[0];
  assert.equal(ws.name, 'Registre des entrées');
  assert.deepEqual([1, 2, 3].map((c) => ws.getRow(1).getCell(c).value), ['Numéro', 'Objet', 'Reçu le']);
  assert.equal(ws.getRow(1).getCell(1).font.bold, true);
  assert.notEqual(ws.getRow(2).getCell(1).font && ws.getRow(2).getCell(1).font.bold, true, 'seule la première ligne est en gras');
  assert.deepEqual([ws.views[0].state, ws.views[0].ySplit], ['frozen', 1]);
  assert.equal(ws.autoFilter, 'A1:C1');
  assert.deepEqual([ws.getColumn(1).width, ws.getColumn(2).width, ws.getColumn(3).width], [18, 50, 12]);
  assert.equal(ws.rowCount, 3);
  assert.equal(ws.getRow(3).getCell(1).value, 'AC-2026-000002');
  assert.equal(ws.getRow(3).getCell(3).value, '2026-06-02', 'une date reste le texte écrit, sans conversion');
});

test('une cellule qui ressemble à une formule reste du texte, jamais une formule', async () => {
  const pieges = ['=SUM(A1:A9)', '+1+1', '-2', '@cmd', '=HYPERLINK("http://exemple.test","x")', '=1+1'];
  const ws = (await read(buildXlsx({ headers: ['Piège'], rows: pieges.map((p) => [p]) }))).worksheets[0];
  pieges.forEach((p, i) => {
    const c = ws.getRow(i + 2).getCell(1);
    assert.equal(c.value, p);
    assert.equal(c.type, ExcelJS.ValueType.String, p);
    assert.equal(c.formula, undefined, p);
  });
});

test('accents, caractères réservés du XML, émoji, espaces et retours à la ligne sont conservés ; les caractères interdits sont retirés', async () => {
  const valeurs = ['Élise & Zoë <b>"cité"</b> d\'août', '  deux espaces  ', 'ligne 1\nligne 2', 'émoji 📬 ok', 'nul\u0000 et cloche\u0007 retirés', ']]> fin de bloc'];
  const ws = (await read(buildXlsx({ headers: ['Valeur'], rows: valeurs.map((v) => [v]) }))).worksheets[0];
  const lus = valeurs.map((_, i) => ws.getRow(i + 2).getCell(1).value);
  assert.equal(lus[0], valeurs[0]);
  assert.equal(lus[1], '  deux espaces  ');
  assert.equal(lus[2], 'ligne 1\nligne 2');
  assert.equal(lus[3], 'émoji 📬 ok');
  assert.equal(lus[4], 'nul et cloche retirés');
  assert.equal(lus[5], ']]> fin de bloc');
});

test('valeurs vides, nulles ou numériques : écrites comme du texte ; un nom de feuille trop long ou interdit est assaini', async () => {
  const wb = await read(buildXlsx({ sheetName: 'Nom/avec:des*caractères?[interdits] et beaucoup trop long pour Excel', headers: ['a', 'b', 'c', 'd'], rows: [[null, undefined, 42, 0]] }));
  const ws = wb.worksheets[0];
  assert.ok(ws.name.length <= 31 && !/[\\/?*[\]:]/.test(ws.name), ws.name);
  assert.equal(ws.getRow(2).getCell(3).value, '42');
  assert.equal(ws.getRow(2).getCell(4).value, '0');
  assert.ok(!ws.getRow(2).getCell(1).value, 'une valeur nulle donne une cellule vide');
});

test('trente colonnes et deux mille lignes : colonnes au-delà de Z, rien de perdu', async () => {
  const headers = Array.from({ length: 30 }, (_, i) => `Colonne ${i + 1}`);
  const rows = Array.from({ length: 2000 }, (_, r) => headers.map((_, c) => `L${r + 1}C${c + 1}`));
  const ws = (await read(buildXlsx({ headers, rows }))).worksheets[0];
  assert.equal(ws.rowCount, 2001);
  assert.equal(ws.autoFilter, 'A1:AD1');
  assert.equal(ws.getRow(2001).getCell(30).value, 'L2000C30');
  assert.equal(ws.getRow(1000).getCell(27).value, 'L999C27');
});

test('deux exports des mêmes données donnent le même fichier, octet pour octet', () => {
  const o = { headers: ['a'], rows: [['x'], ['y']] };
  assert.ok(buildXlsx(o).equals(buildXlsx(o)));
});

test('l’image de production ne dépend plus d’exceljs', () => {
  const pk = require('../package.json');
  assert.equal(pk.dependencies.exceljs, undefined);
  assert.ok(pk.devDependencies.exceljs);
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'services', 'exports.js'), 'utf8');
  assert.ok(!/require\(['"]exceljs['"]\)/.test(src));
});
