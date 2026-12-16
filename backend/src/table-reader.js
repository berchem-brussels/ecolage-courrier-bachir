/**
 * Lecture d'un tableau importé (version 0.8.0, étape 18, standard 17.6) : CSV ou classeur Excel (.xlsx), sans dépendance.
 * Le classeur est une archive ZIP de fichiers XML : l'archive est lue avec zlib (Node), le XML par recherche de balises, sans expression
 * régulière à retours arrière ni analyseur externe. Garde-fous : taille de l'archive et de chaque fichier décompressé plafonnées (bombe
 * de décompression), nombre d'entrées, de lignes et de colonnes plafonnés ; première feuille seulement ; aucune formule n'est évaluée.
 */
const zlib = require('zlib');
const { AppError } = require('./envelope');

const MAX_ENTRIES = 300;
const MAX_ENTRY_BYTES = 20 * 1024 * 1024;
const MAX_ROWS = 5000;
const MAX_COLS = 50;
const MAX_CELL = 500;

const bad = (detail) => new AppError(400, 'IMPORT_FILE', [detail]);

/** Entrées d'une archive ZIP : nom vers contenu décompressé (à la demande). */
function unzip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw bad('zip');
  const count = buf.readUInt16LE(eocd + 10);
  let offset = buf.readUInt32LE(eocd + 16);
  if (count > MAX_ENTRIES || offset >= buf.length) throw bad('zip');
  const entries = new Map();
  for (let n = 0; n < count; n += 1) {
    if (offset + 46 > buf.length || buf.readUInt32LE(offset) !== 0x02014b50) throw bad('zip');
    const flags = buf.readUInt16LE(offset + 8);
    const method = buf.readUInt16LE(offset + 10);
    const compressed = buf.readUInt32LE(offset + 20);
    const size = buf.readUInt32LE(offset + 24);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const local = buf.readUInt32LE(offset + 42);
    const name = buf.toString('utf8', offset + 46, offset + 46 + nameLen);
    offset += 46 + nameLen + extraLen + commentLen;
    // Chiffrement et ZIP64 refusés ; seules les méthodes « stocké » et « deflate » existent dans un classeur.
    if ((flags & 1) || compressed === 0xffffffff || size === 0xffffffff || (method !== 0 && method !== 8)) throw bad('zip');
    entries.set(name, { method, compressed, size, local });
  }
  return {
    has: (name) => entries.has(name),
    names: () => [...entries.keys()],
    read(name) {
      const e = entries.get(name);
      if (!e) return null;
      if (e.size > MAX_ENTRY_BYTES || e.local + 30 > buf.length || buf.readUInt32LE(e.local) !== 0x04034b50) throw bad('zip');
      const start = e.local + 30 + buf.readUInt16LE(e.local + 26) + buf.readUInt16LE(e.local + 28);
      const raw = buf.subarray(start, start + e.compressed);
      try {
        return (e.method === 0 ? raw : zlib.inflateRawSync(raw, { maxOutputLength: MAX_ENTRY_BYTES })).toString('utf8');
      } catch { throw bad('zip'); }
    },
  };
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) => s.replace(/&(amp|lt|gt|quot|apos|#\d{1,7}|#x[0-9a-fA-F]{1,6});/g, (m, e) => {
  if (ENT[e]) return ENT[e];
  const code = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
});

/** Éléments <tag ...>...</tag> (ou <tag .../>) d'un texte XML, dans l'ordre : { attrs, inner }. Recherche par indexOf, sans imbrication du même nom. */
function elements(xml, tag) {
  const out = [];
  const open = `<${tag}`;
  const close = `</${tag}>`;
  let i = 0;
  for (;;) {
    const a = xml.indexOf(open, i);
    if (a < 0) break;
    const next = xml[a + open.length];
    if (next !== ' ' && next !== '>' && next !== '/') { i = a + open.length; continue; }
    const gt = xml.indexOf('>', a);
    if (gt < 0) break;
    const attrs = xml.slice(a + open.length, gt);
    if (attrs.endsWith('/')) { out.push({ attrs, inner: '' }); i = gt + 1; continue; }
    const z = xml.indexOf(close, gt);
    if (z < 0) break;
    out.push({ attrs, inner: xml.slice(gt + 1, z) });
    i = z + close.length;
  }
  return out;
}

function attr(attrs, name) {
  const key = ` ${name}="`;
  const a = attrs.indexOf(key);
  if (a < 0) return null;
  const z = attrs.indexOf('"', a + key.length);
  return z < 0 ? null : attrs.slice(a + key.length, z);
}

const text = (inner) => elements(inner, 't').map((t) => decode(t.inner)).join('');

function colIndex(ref) {
  let n = 0;
  for (const ch of String(ref || '')) {
    const c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) n = n * 26 + (c - 64); else break;
  }
  return n - 1;
}

function readXlsx(buf) {
  const zip = unzip(buf);
  const sheets = zip.names().filter((n) => n.startsWith('xl/worksheets/sheet') && n.endsWith('.xml')).sort((a, b) => a.length - b.length || a.localeCompare(b));
  if (!sheets.length) throw bad('xlsx');
  const sharedXml = zip.read('xl/sharedStrings.xml');
  const shared = sharedXml ? elements(sharedXml, 'si').map((si) => text(si.inner)) : [];
  const rows = [];
  for (const r of elements(zip.read(sheets[0]), 'row')) {
    if (rows.length > MAX_ROWS) throw new AppError(400, 'IMPORT_TOO_LARGE', [`max_rows: ${MAX_ROWS}`]);
    const row = [];
    let auto = 0;
    for (const c of elements(r.inner, 'c')) {
      const ref = attr(c.attrs, 'r');
      const idx = ref ? colIndex(ref) : auto;
      auto = idx + 1;
      if (idx < 0 || idx >= MAX_COLS) continue;
      const type = attr(c.attrs, 't');
      const v = elements(c.inner, 'v')[0];
      let value = '';
      if (type === 's') value = shared[Number(v ? v.inner : -1)] || '';
      else if (type === 'inlineStr') value = text(c.inner);
      else if (v) value = decode(v.inner);
      row[idx] = value;
    }
    rows.push(Array.from(row, (x) => (x === undefined ? '' : x)));
  }
  return rows;
}

function readCsv(buf) {
  let s = buf.toString('utf8');
  // Un CSV enregistré par Excel en français est souvent en Windows-1252 : repli quand l'UTF-8 est invalide.
  if (s.includes('�')) s = buf.toString('latin1');
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  const firstLine = s.slice(0, s.indexOf('\n') < 0 ? s.length : s.indexOf('\n'));
  const sep = (firstLine.split(';').length >= firstLine.split(',').length) ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') { cell += '"'; i += 1; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ''; } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i += 1;
      row.push(cell); cell = '';
      rows.push(row); row = [];
      if (rows.length > MAX_ROWS) throw new AppError(400, 'IMPORT_TOO_LARGE', [`max_rows: ${MAX_ROWS}`]);
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Tableau lu : en-têtes (première ligne non vide) et lignes, cellules en texte nettoyé. Le type vient du contenu, pas du nom du fichier. */
function readTable(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) throw bad('vide');
  const isZip = buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50;
  if (!isZip && buf.includes(0)) throw bad('type');
  const raw = (isZip ? readXlsx(buf) : readCsv(buf))
    .map((r) => r.slice(0, MAX_COLS).map((c) => String(c == null ? '' : c).replace(/\s+/g, ' ').trim().slice(0, MAX_CELL)))
    .filter((r) => r.some((c) => c !== ''));
  if (raw.length < 1) throw bad('vide');
  const headers = raw[0];
  return { headers, rows: raw.slice(1).map((r) => headers.map((h, i) => r[i] || '')) };
}

module.exports = { readTable, readXlsx, unzip, MAX_ROWS };
