/**
 * Relecture d'un classeur produit par l'application, pour les tests (version 0.10.0 : remplace `exceljs`, dépendance de test retirée).
 * Le conteneur ZIP est parcouru entrée par entrée : chaque entrée est décompressée et sa somme de contrôle CRC-32 comparée à celle de
 * l'en-tête central ; les cellules sont lues par le lecteur de l'application (src/table-reader.js), les réglages de la feuille dans son XML.
 */
const zlib = require('zlib');
const { readXlsx, unzip } = require('../src/table-reader');

const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Vérifie toutes les entrées du ZIP (signatures, décompression, CRC-32, taille) ; rend leurs noms. */
function checkZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i -= 1) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('fin de ZIP introuvable');
  const count = buf.readUInt16LE(eocd + 10);
  let off = buf.readUInt32LE(eocd + 16);
  const names = [];
  for (let n = 0; n < count; n += 1) {
    if (buf.readUInt32LE(off) !== 0x02014b50) throw new Error('en-tête central invalide');
    const method = buf.readUInt16LE(off + 10);
    const crc = buf.readUInt32LE(off + 16);
    const csize = buf.readUInt32LE(off + 20);
    const usize = buf.readUInt32LE(off + 24);
    const nlen = buf.readUInt16LE(off + 28);
    const elen = buf.readUInt16LE(off + 30);
    const clen = buf.readUInt16LE(off + 32);
    const local = buf.readUInt32LE(off + 42);
    const name = buf.subarray(off + 46, off + 46 + nlen).toString('utf8');
    if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error(`en-tête local invalide : ${name}`);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + csize);
    const data = method === 8 ? zlib.inflateRawSync(raw) : raw;
    if (data.length !== usize) throw new Error(`taille fausse : ${name}`);
    if (crc32(data) !== crc) throw new Error(`CRC-32 faux : ${name}`);
    names.push(name);
    off += 46 + nlen + elen + clen;
  }
  return names;
}

const attrOf = (xml, tag, name) => { const m = new RegExp(`<${tag}\\b[^>]*\\b${name}="([^"]*)"`).exec(xml); return m ? m[1] : null; };

/** Classeur lu : nom de la feuille, lignes (texte), style des cellules, volet figé, filtre, largeurs, formules éventuelles. */
const XML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const unescapeXml = (v) => String(v).replace(/&(amp|lt|gt|quot|apos);/g, (m, e) => XML_ENTITIES[e]);

function readWorkbook(buf) {
  const names = checkZip(buf);
  const zip = unzip(buf);
  const sheet = zip.read('xl/worksheets/sheet1.xml');
  const workbook = zip.read('xl/workbook.xml');
  const styles = zip.read('xl/styles.xml');
  // Style 1 = police en gras : contrôlé dans styles.xml plutôt que supposé.
  const xfs = [...styles.slice(styles.indexOf('<cellXfs')).matchAll(/<xf\b[^>]*fontId="(\d+)"/g)].map((m) => Number(m[1]));
  const fonts = [...styles.matchAll(/<font>(.*?)<\/font>/g)].map((m) => m[1].includes('<b/>'));
  const styleOf = (ref) => {
    const tag = new RegExp(`<c r="${ref}"[^>]*>`).exec(sheet);
    const s = tag ? / s="(\d+)"/.exec(tag[0]) : null;
    return s ? Number(s[1]) : 0;
  };
  const widths = {};
  for (const m of sheet.matchAll(/<col min="(\d+)" max="\d+" width="([\d.]+)"/g)) widths[Number(m[1])] = Number(m[2]);
  return {
    names, sheetXml: sheet,
    // 0.10.2 (alerte CodeQL n° 34) : un seul passage, pour qu'un « &amp;lt; » écrit par l'application se relise « &lt; » et jamais « < ».
    sheetName: unescapeXml(attrOf(workbook, 'sheet', 'name') || ''),
    rows: readXlsx(buf),
    bold: (ref) => fonts[xfs[styleOf(ref)]] === true,
    frozen: { state: attrOf(sheet, 'pane', 'state'), ySplit: Number(attrOf(sheet, 'pane', 'ySplit')) },
    autoFilter: attrOf(sheet, 'autoFilter', 'ref'),
    widths,
    formulas: (sheet.match(/<f[ >]/g) || []).length,
    inlineOnly: !/<c [^>]*t="(?!inlineStr)/.test(sheet),
  };
}

module.exports = { readWorkbook, checkZip, crc32 };
