/**
 * Défense en profondeur de la version 0.6.4 (E100, et E25 pour les pièces) :
 * - le chemin d'un fichier temporaire n'est lu, déplacé ou effacé que s'il désigne un fichier au nom généré par le serveur, directement
 *   dans le dossier temporaire (pieces.tmpFile) ; un autre chemin vaut « fichier absent » et le fichier visé reste intact ;
 * - le service de l'envoi en série contrôle lui-même le type de ses paramètres : une liste à la place d'un texte ou d'un nombre (paramètre
 *   répété) est refusée en 400, même si elle n'est pas passée par la validation de la route.
 * Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { startServer, client } = require('./helpers');
const pieces = require('../src/services/pieces');
const outgoing = require('../src/services/outgoing');
const batch = require('../src/services/outgoing-batch');

const AC = 1;
let srv; let admin; let sec; let user; let contact; let outsideDir;
const PDF = Buffer.from('%PDF-1.4\n% fictif\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n');
const hex = () => crypto.randomBytes(12).toString('hex');
const expectCode = (fn, status, code) => assert.throws(fn, (e) => e.status === status && e.code === code);
const expectCodeAsync = (p, status, code) => assert.rejects(p, (e) => e.status === status && e.code === code);

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  const r = await admin.post('/api/users', { email: 'sec@exemple.test', first_name: 'Sec', last_name: 'Fictif', entity_roles: [{ entity_id: AC, role: 'secretariat' }] });
  sec = client(srv.base);
  await sec.post('/api/auth/login', { email: 'sec@exemple.test', password: r.body.data.generated_password });
  user = { id: r.body.data.id, role: 'user', roles: [{ entity_id: AC, role: 'secretariat' }] };
  contact = (await sec.post('/api/contacts', { kind: 'personne', name: 'Dupont', first_name: 'Marie', street: 'Rue Fictive 1', postal_code: '1082', city: 'Berchem-Sainte-Agathe', lang: 'fr' })).body.data.id;
  outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'e100-'));
});
after(async () => { await srv.stop(); fs.rmSync(outsideDir, { recursive: true, force: true }); });

test('tmpFile accepte un nom généré dans le dossier temporaire et refuse tout le reste', () => {
  const root = path.resolve(pieces.TMP_DIR);
  const up = `up-${hex()}`;
  assert.equal(pieces.tmpFile(path.join(pieces.TMP_DIR, up)), path.join(root, up));
  assert.equal(pieces.tmpFile(path.join(pieces.TMP_DIR, `mcp-${hex()}`)).startsWith(root + path.sep), true);
  for (const bad of [
    '/etc/passwd', path.join(outsideDir, up), path.join(pieces.TMP_DIR, '..', up), path.join(pieces.TMP_DIR, 'sous', up),
    path.join(pieces.TMP_DIR, 'up-court'), path.join(pieces.TMP_DIR, `up-${hex()}.pdf`), path.join(pieces.TMP_DIR, `UP-${hex()}`),
    path.join(pieces.TMP_DIR, `x-${hex()}`), '', null, undefined, 42, [path.join(pieces.TMP_DIR, up)], { path: up },
  ]) assert.equal(pieces.tmpFile(bad), null, String(bad));
});

test('pièce : un chemin hors du dossier temporaire vaut « fichier absent » et le fichier n’est ni lu ni effacé', () => {
  const victim = path.join(outsideDir, `up-${hex()}`);
  fs.writeFileSync(victim, PDF);
  expectCode(() => pieces.create(user, { entity_id: AC, file: { path: victim, originalname: 'a.pdf' } }), 400, 'FILE_MISSING');
  assert.equal(fs.existsSync(victim), true);
  assert.deepEqual(fs.readFileSync(victim), PDF);
});

test('pièce : un fichier au nom généré dans le dossier temporaire est accepté et ne survit pas au dépôt', () => {
  fs.mkdirSync(pieces.TMP_DIR, { recursive: true });
  const tmp = path.join(pieces.TMP_DIR, `up-${hex()}`);
  fs.writeFileSync(tmp, PDF);
  const p = pieces.create(user, { entity_id: AC, file: { path: tmp, originalname: 'a.pdf' } });
  assert.equal(p.mime, 'application/pdf');
  assert.equal(fs.existsSync(tmp), false);
});

test('document final : un chemin hors du dossier temporaire vaut « fichier absent » et le fichier reste intact', async () => {
  const d = (await sec.post('/api/outgoing', { entity_id: AC, recipient_contact_id: contact, subject: 'Objet fictif', body: 'Texte.' })).body.data;
  const victim = path.join(outsideDir, `up-${hex()}`);
  fs.writeFileSync(victim, PDF);
  expectCode(() => outgoing.depositDocument(user, d.id, victim, 'a.pdf'), 400, 'FILE_MISSING');
  expectCode(() => outgoing.depositDocument(user, d.id, path.join(pieces.TMP_DIR, '..', '..', path.relative(path.resolve(pieces.TMP_DIR, '..', '..'), victim)), 'a.pdf'), 400, 'FILE_MISSING');
  assert.deepEqual(fs.readFileSync(victim), PDF);
  const tmp = path.join(pieces.TMP_DIR, `up-${hex()}`);
  fs.writeFileSync(tmp, PDF);
  assert.equal(outgoing.depositDocument(user, d.id, tmp, 'a.pdf').document.original_name, 'a.pdf');
  assert.equal(fs.existsSync(tmp), false);
});

test('envoi en série : le service refuse un identifiant d’entité qui n’est pas un entier', () => {
  for (const bad of ['1', [1], ['1'], 1.5, 0, null, undefined, { 0: 1 }]) expectCode(() => batch.day(user, { entity_id: bad }), 400, 'VALIDATION');
  assert.equal(batch.day(user, { entity_id: AC }).entity_id, AC);
});

test('envoi en série : le service refuse une date qui n’est pas un texte AAAA-MM-JJ', () => {
  for (const bad of [['2026-12-09'], ['2026-12-09', '2026-12-10'], 20261209, '09/12/2026', '2026-12-09T00:00', { a: 1 }]) {
    expectCode(() => batch.day(user, { entity_id: AC, date: bad }), 400, 'VALIDATION');
  }
  assert.equal(batch.day(user, { entity_id: AC, date: '2026-12-09' }).date, '2026-12-09');
});

test('envoi en série : le service refuse des ids ou une langue d’un autre type', async () => {
  for (const bad of [['1'], [1, 2], '1;2', '1,,2', 'a', { 0: '1' }]) await expectCodeAsync(batch.lettersPdf(user, { entity_id: AC, ids: bad }), 400, 'VALIDATION');
  for (const bad of [['fr'], ['fr', 'nl'], 'de', 1, '']) await expectCodeAsync(batch.depositListPdf(user, { entity_id: AC, lang: bad }), 400, 'VALIDATION');
  for (const bad of ['1,2', 1, [], ['1'], [1.5], [0], [-1], Array(201).fill(1)]) expectCode(() => batch.sendBatch(user, { entity_id: AC, ids: bad }), 400, 'VALIDATION');
  await expectCodeAsync(batch.lettersPdf(user, { entity_id: AC, ids: '1,2' }), 409, 'NOTHING_TO_PRINT');
  await expectCodeAsync(batch.depositListPdf(user, { entity_id: AC, lang: 'nl' }), 409, 'NOTHING_TO_PRINT');
});

test('envoi en série : un paramètre répété dans l’adresse reste refusé en 400 par la route', async () => {
  for (const q of ['entity_id=1&entity_id=1', 'entity_id=1&date=2026-12-09&date=2026-12-10', 'entity_id=1&date[]=2026-12-09']) {
    assert.equal((await sec.get(`/api/outgoing/batch?${q}`)).status, 400, q);
  }
  assert.equal((await sec.get('/api/outgoing/batch/deposit-list?entity_id=1&lang=fr&lang=nl')).status, 400);
  assert.equal((await sec.get('/api/outgoing/batch/letters?entity_id=1&ids=1&ids=2')).status, 400);
});
