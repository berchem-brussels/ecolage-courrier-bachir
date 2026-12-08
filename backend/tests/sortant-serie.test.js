/**
 * Courrier sortant, version 0.6.3 : document final déposé (CDC CE-103, E66) et envoi en série (CE-107, E89). Dépôt d'un PDF seulement,
 * remplacement sans effacement, lecture selon les droits du courrier sortant, envoi par courriel du document déposé ; série du jour, lettres en
 * un seul PDF, « envoyés par la poste » tout ou rien, liste de dépôt postal, réservés au registre de l'entité ; parité MCP. Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const { startServer, client } = require('./helpers');
const fakeSmtp = require('./fake-smtp');
const { getDb } = require('../src/database');
const { todayInInstance } = require('../src/instance');
const piecesSvc = require('../src/services/pieces');

const AC = 1;
const CPAS = 2;
let srv; let smtp; let admin; let secAC; let gestAC; let agentA; let agentA2; let agentB; let secCPAS; let svcA; let svcB; let cMail; let typeId;
const PDF = (tag = 'a') => Buffer.from(`%PDF-1.4\n% document final fictif ${tag}\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('IHDR fictif')]);
const TIF = Buffer.concat([Buffer.from([0x49, 0x49, 0x2a, 0x00]), Buffer.from('TIFF fictif')]);
const EXE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(64, 1)]);
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const pages = (buf) => (buf.toString('latin1').match(/\/Type \/Page\b/g) || []).length;
const parse = (r) => JSON.parse(r.body.result.content[0].text);
const tmpFiles = () => (fs.existsSync(piecesSvc.TMP_DIR) ? fs.readdirSync(piecesSvc.TMP_DIR) : []);

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}
async function upload(c, id, buffer, name = 'lettre signée.pdf', { type = 'application/pdf', csrf = true } = {}) {
  const fd = new FormData();
  if (buffer) fd.append('file', new Blob([buffer], { type }), name);
  const headers = {};
  if (c && c.cookie) headers.Cookie = c.cookie;
  if (c && csrf && c.csrf) headers['X-CSRF-Token'] = c.csrf;
  const res = await fetch(`${srv.base}/api/outgoing/${id}/document`, { method: 'POST', headers, body: fd });
  return { status: res.status, body: await res.json() };
}
async function raw(c, url) {
  const res = await fetch(`${srv.base}${url}`, { headers: c && c.cookie ? { Cookie: c.cookie } : {} });
  return { status: res.status, headers: res.headers, buf: Buffer.from(await res.arrayBuffer()) };
}
const draft = async (c, o = {}) => {
  const r = await c.post('/api/outgoing', { entity_id: AC, recipient_contact_id: cMail, subject: 'Objet fictif', body: 'Texte de la lettre fictive.', ...o });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return r.body.data;
};
const validated = async (c, o = {}) => {
  const d = await draft(c, o);
  const r = await c.post(`/api/outgoing/${d.id}/submit`);
  assert.equal(r.body.data.status, 'valide', JSON.stringify(r.body));
  return r.body.data;
};
const get = async (c, id) => (await c.get(`/api/outgoing/${id}`)).body.data;
const audits = (action, id) => getDb().prepare('SELECT details_json FROM audit_log WHERE action = ? AND entity_id = ?').all(action, id).map((r) => JSON.parse(r.details_json));

before(async () => {
  smtp = await fakeSmtp.start();
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  gestAC = await create([{ entity_id: AC, role: 'gestionnaire' }], 'gestac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentA2 = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta2');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  typeId = (await gestAC.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande' })).body.data.id;
  cMail = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Dupont', first_name: 'Marie', email: 'marie@exemple.test', street: 'Rue Fictive 1', postal_code: '1082', city: 'Berchem-Sainte-Agathe', lang: 'fr' })).body.data.id;
});
after(async () => { await srv.stop(); await smtp.close(); });

// ---------------------------------------------------------------- document final (CE-103)

test('l’auteur dépose le document final (PDF) : empreinte, taille, historique, journal ; il remplace un dépôt précédent sans l’effacer', async () => {
  const d = await draft(agentA);
  assert.equal(d.rights.document, true);
  assert.equal(d.document, null);
  const first = PDF('premier');
  const r = await upload(agentA, d.id, first, 'Lettre signée.pdf');
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.deepEqual([r.body.data.document.original_name, r.body.data.document.size_bytes, r.body.data.document.sha256, r.body.data.documents_count], ['Lettre signée.pdf', first.length, sha(first), 1]);
  assert.equal(r.body.data.timeline[0].type, 'document');
  assert.equal(r.body.data.timeline[0].reason, 'Lettre signée.pdf');
  const firstFile = getDb().prepare('SELECT storage_name FROM outgoing_documents WHERE outgoing_id = ?').get(d.id).storage_name;
  assert.match(firstFile, /^sortant\/\d{4}\/\d{2}\/[0-9a-f]{32}\.pdf$/, 'nom généré par le serveur');
  const second = PDF('second');
  const r2 = await upload(agentA, d.id, second, 'Version corrigée.pdf');
  assert.equal(r2.status, 201);
  assert.deepEqual([r2.body.data.document.original_name, r2.body.data.document.sha256, r2.body.data.documents_count], ['Version corrigée.pdf', sha(second), 2]);
  assert.equal(getDb().prepare('SELECT COUNT(*) AS n FROM outgoing_documents WHERE outgoing_id = ? AND is_current = 1').get(d.id).n, 1, 'un seul document en vigueur');
  assert.ok(fs.existsSync(piecesSvc.absolutePath(firstFile)), 'le premier dépôt reste sur le disque');
  const a = audits('outgoing.document', d.id);
  assert.deepEqual(a.map((x) => [x.replaced, x.sha256]), [[false, sha(first)], [true, sha(second)]]);
  assert.ok(a.every((x) => !('original_name' in x)), 'le journal ne garde pas le nom du fichier');
});

test('seul un PDF est accepté ; fichier vide ou absent refusé ; aucun fichier temporaire ne reste', async () => {
  const d = await draft(agentA);
  for (const [buf, name, type] of [[PNG, 'photo.pdf', 'application/pdf'], [TIF, 'scan.tif', 'image/tiff'], [EXE, 'lettre.pdf', 'application/pdf']]) {
    const r = await upload(agentA, d.id, buf, name, { type });
    assert.deepEqual([r.status, r.body.code], [415, 'FILE_PDF_ONLY'], name);
  }
  assert.equal((await upload(agentA, d.id, Buffer.alloc(0))).body.code, 'FILE_EMPTY');
  assert.equal((await upload(agentA, d.id, null)).body.code, 'FILE_MISSING');
  assert.equal((await upload(agentA, d.id, PDF(), 'x.pdf', { csrf: false })).status, 403, 'jeton anti-CSRF exigé');
  assert.equal((await get(agentA, d.id)).document, null);
  assert.deepEqual(tmpFiles().filter((f) => f.startsWith('up-')), []);
});

test('droits du dépôt : auteur, registre ; pas un autre membre du service ni un autre service ; plus après l’envoi ou l’abandon', async () => {
  const d = await draft(agentA);
  assert.equal((await get(agentA2, d.id)).rights.document, false, 'membre du service, lecteur seulement');
  assert.equal((await upload(agentA2, d.id, PDF())).status, 403);
  assert.equal((await upload(agentB, d.id, PDF())).status, 404, 'un autre service ne voit pas le courrier');
  assert.equal((await upload(secCPAS, d.id, PDF())).status, 404, 'l’autre entité non plus');
  assert.equal((await upload(secAC, d.id, PDF())).status, 201, 'le registre de l’entité dépose');
  const v = await validated(agentA);
  assert.equal((await upload(agentA, v.id, PDF())).status, 201, 'un courrier validé reçoit encore son document signé');
  assert.equal((await agentA.post(`/api/outgoing/${v.id}/send`, { mode: 'poste' })).status, 200);
  const after = await upload(agentA, v.id, PDF());
  assert.deepEqual([after.status, after.body.code], [409, 'TRANSITION'], 'envoyé : plus de dépôt');
  const ab = await draft(agentA);
  await agentA.post(`/api/outgoing/${ab.id}/abandon`, { reason: 'Sans suite' });
  assert.equal((await upload(agentA, ab.id, PDF())).status, 409);
});

test('lecture du document : qui lit le courrier sortant ; en ligne ou en téléchargement ; sans document, un refus clair', async () => {
  const d = await draft(agentA);
  const none = await agentA.get(`/api/outgoing/${d.id}/document`);
  assert.deepEqual([none.status, none.body.code], [404, 'NO_DOCUMENT']);
  const buf = PDF('lecture');
  await upload(agentA, d.id, buf, 'Réponse signée.pdf');
  const r = await raw(agentA2, `/api/outgoing/${d.id}/document`);
  assert.equal(r.status, 200, 'un membre du service lit');
  assert.ok(r.buf.equals(buf));
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  assert.match(r.headers.get('content-disposition'), /^inline; .*filename\*=UTF-8''R%C3%A9ponse%20sign%C3%A9e\.pdf/);
  assert.match(r.headers.get('cache-control'), /no-store/);
  assert.match((await raw(agentA, `/api/outgoing/${d.id}/document?telecharger=1`)).headers.get('content-disposition'), /^attachment;/);
  assert.equal((await raw(secAC, `/api/outgoing/${d.id}/document`)).status, 200, 'le registre lit');
  assert.equal((await raw(agentB, `/api/outgoing/${d.id}/document`)).status, 404);
  assert.equal((await raw(secCPAS, `/api/outgoing/${d.id}/document`)).status, 404);
  assert.equal((await raw(null, `/api/outgoing/${d.id}/document`)).status, 401);
});

test('envoi par courriel : le document final déposé part à la place de la lettre produite', async () => {
  await admin.put('/api/settings/mail', { transport: 'smtp', smtp_host: '127.0.0.1', smtp_port: smtp.port, smtp_secure: 'aucun', smtp_user: 'compte', smtp_password: 'secret-fictif', from_address: 'courrier@exemple.test', from_name: 'Courrier fictif' });
  const v = await validated(agentA);
  const buf = PDF('signé pour courriel');
  await upload(agentA, v.id, buf, 'Signée.pdf');
  smtp.messages.length = 0;
  const s = await agentA.post(`/api/outgoing/${v.id}/send`, { mode: 'courriel' });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  const msg = smtp.messages[0];
  assert.ok(msg.raw.includes(`filename=${v.number}.pdf`) || msg.raw.includes(`filename="${v.number}.pdf"`));
  const part = msg.raw.slice(msg.raw.search(/Content-Type: application\/pdf/i));
  const body = part.split(/\r?\n\r?\n/).slice(1).join('\n').split(/\r?\n--/)[0].replace(/\s+/g, '');
  assert.ok(Buffer.from(body, 'base64').equals(buf), 'la pièce jointe est le document déposé, octet pour octet');
});

test('MCP : dépôt et lecture du document final, mêmes droits et mêmes refus', async () => {
  const d = await draft(agentA);
  const buf = PDF('mcp');
  const dep = await agentA.mcp('tools/call', { name: 'deposit_outgoing_document', arguments: { id: d.id, file_name: 'Par assistant.pdf', content_base64: buf.toString('base64') } });
  assert.equal(dep.body.result.isError, undefined, JSON.stringify(dep.body));
  assert.equal(parse(dep).data.document.sha256, sha(buf));
  const rd = await agentA2.mcp('tools/call', { name: 'read_outgoing_document', arguments: { id: d.id } });
  assert.ok(Buffer.from(parse(rd).data.content_base64, 'base64').equals(buf));
  const png = await agentA.mcp('tools/call', { name: 'deposit_outgoing_document', arguments: { id: d.id, file_name: 'x.png', content_base64: PNG.toString('base64') } });
  assert.equal(png.body.result.isError, true);
  assert.match(png.body.result.content[0].text, /FILE_PDF_ONLY/);
  const other = await agentB.mcp('tools/call', { name: 'read_outgoing_document', arguments: { id: d.id } });
  assert.equal(other.body.result.isError, true);
});

// ---------------------------------------------------------------- envoi en série (CE-107)

test('la série du jour : validés à poster (document final signalé), sans brouillon ni courrier déjà envoyé ; registre seulement', async () => {
  const today = todayInInstance();
  const v1 = await validated(agentA);
  const v2 = await validated(agentA);
  await upload(agentA, v2.id, PDF('série'));
  const br = await draft(agentA);
  const sent = await validated(agentA);
  await agentA.post(`/api/outgoing/${sent.id}/send`, { mode: 'main' });
  const r = await secAC.get(`/api/outgoing/batch?entity_id=${AC}`);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.data.date, today);
  const ids = r.body.data.to_print.map((x) => x.id);
  assert.ok(ids.includes(v1.id) && ids.includes(v2.id));
  assert.ok(!ids.includes(br.id) && !ids.includes(sent.id));
  assert.equal(r.body.data.to_print.find((x) => x.id === v2.id).has_document, true);
  assert.equal(r.body.data.to_print.find((x) => x.id === v1.id).has_document, false);
  assert.equal(r.body.data.to_print.find((x) => x.id === v1.id).recipient_city, 'Berchem-Sainte-Agathe');
  assert.ok(!r.body.data.posted.some((x) => x.id === sent.id), 'remis en main propre : pas sur la liste postale');
  assert.equal((await gestAC.get(`/api/outgoing/batch?entity_id=${AC}`)).status, 200, 'le gestionnaire du registre aussi');
  assert.equal((await agentA.get(`/api/outgoing/batch?entity_id=${AC}`)).status, 403, 'un agent n’imprime pas la série');
  assert.equal((await secCPAS.get(`/api/outgoing/batch?entity_id=${AC}`)).status, 403, 'le registre du CPAS ne voit pas la série de l’AC');
  assert.equal((await admin.get(`/api/outgoing/batch?entity_id=${AC}`)).status, 403, 'l’administrateur sans rôle de registre non plus');
  assert.equal((await secAC.get(`/api/outgoing/batch?entity_id=${AC}&date=08-12-2026`)).status, 400);
  const yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
  assert.ok(!(await secAC.get(`/api/outgoing/batch?entity_id=${AC}&date=${yesterday}`)).body.data.to_print.some((x) => x.id === v1.id), 'un courrier validé aujourd’hui n’est pas dans la série d’hier');
});

test('les lettres de la série en un seul PDF, une lettre par page, sans les courriers qui ont un document final ; sélection par ids', async () => {
  await validated(agentA);
  await validated(agentA, { recipient_contact_id: cMail, subject: 'Deuxième objet fictif' });
  const day = (await secAC.get(`/api/outgoing/batch?entity_id=${AC}`)).body.data;
  const printable = day.to_print.filter((x) => !x.has_document);
  assert.ok(printable.length >= 2);
  const all = await raw(secAC, `/api/outgoing/batch/letters?entity_id=${AC}`);
  assert.equal(all.status, 200);
  assert.equal(all.headers.get('content-type'), 'application/pdf');
  assert.equal(all.buf.slice(0, 5).toString(), '%PDF-');
  assert.equal(pages(all.buf), printable.length, 'une page par lettre produite, aucune pour un document déposé');
  const one = await raw(secAC, `/api/outgoing/batch/letters?entity_id=${AC}&ids=${printable[0].id}`);
  assert.equal(pages(one.buf), 1);
  const withDoc = day.to_print.find((x) => x.has_document);
  const r = await secAC.get(`/api/outgoing/batch/letters?entity_id=${AC}&ids=${withDoc.id}`);
  assert.deepEqual([r.status, r.body.code], [409, 'NOTHING_TO_PRINT']);
  assert.equal((await raw(agentA, `/api/outgoing/batch/letters?entity_id=${AC}`)).status, 403);
  assert.equal((await secAC.get(`/api/outgoing/batch/letters?entity_id=${AC}&ids=1;2`)).status, 400);
  assert.ok(audits('outgoing.batch_print', AC).some((a) => a.count === printable.length));
});

test('une lettre avec pied de page tient sur une page (défaut de la 0.6.0 corrigé)', async () => {
  await gestAC.put(`/api/letter-templates/${AC}/fr`, { footer: 'Administration fictive · Rue Fictive 1 · 1082 Berchem-Sainte-Agathe' });
  const d = await draft(agentA);
  const r = await raw(agentA, `/api/outgoing/${d.id}/pdf`);
  assert.equal(pages(r.buf), 1);
  await gestAC.put(`/api/letter-templates/${AC}/fr`, { footer: '' });
});

test('« envoyés par la poste » en une fois : tout ou rien ; le courrier d’entrée passe à « répondu »', async () => {
  const m = (await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: cMail, type_id: typeId, subject: 'Question fictive', received_date: '2026-06-01' })).body.data;
  await secAC.put(`/api/mails/${m.id}/attribution`, { service_id: svcA });
  const reply = (await agentA.post('/api/outgoing', { in_reply_to: m.id, body: 'Réponse fictive.' })).body.data;
  await agentA.post(`/api/outgoing/${reply.id}/submit`);
  const v = await validated(agentA);
  const br = await draft(agentA);
  const bad = await secAC.post('/api/outgoing/batch/send', { entity_id: AC, ids: [reply.id, v.id, br.id] });
  assert.deepEqual([bad.status, bad.body.code], [409, 'TRANSITION']);
  assert.equal((await get(agentA, reply.id)).status, 'valide', 'tout ou rien : rien n’est parti');
  // Un courrier validé du CPAS ne part jamais par la série de l'AC (cloisonnement des entités).
  const cpasOut = (await secCPAS.post('/api/outgoing', { entity_id: CPAS, recipient_contact_id: cMail, subject: 'Objet fictif CPAS', body: 'Texte fictif.' })).body.data;
  assert.equal((await secCPAS.post(`/api/outgoing/${cpasOut.id}/submit`)).body.data.status, 'valide');
  const cross = await secAC.post('/api/outgoing/batch/send', { entity_id: AC, ids: [cpasOut.id] });
  assert.deepEqual([cross.status, cross.body.code], [409, 'REFERENCE_INVALID']);
  assert.equal((await get(secCPAS, cpasOut.id)).status, 'valide', 'le courrier du CPAS n’est pas parti');
  assert.equal((await agentA.post('/api/outgoing/batch/send', { entity_id: AC, ids: [v.id] })).status, 403, 'un agent n’envoie pas la série');
  assert.equal((await secAC.post('/api/outgoing/batch/send', { entity_id: AC, ids: [] })).status, 400);
  const ok = await secAC.post('/api/outgoing/batch/send', { entity_id: AC, ids: [reply.id, v.id] });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal(ok.body.data.sent, 2);
  for (const id of [reply.id, v.id]) {
    const o = await get(agentA, id);
    assert.deepEqual([o.status, o.send_mode, o.timeline[0].type], ['envoye', 'poste', 'envoi']);
  }
  assert.ok((await secAC.get(`/api/mails/${m.id}`)).body.data.answered_at, 'courrier d’entrée répondu');
  assert.equal((await secAC.post('/api/outgoing/batch/send', { entity_id: AC, ids: [v.id] })).status, 409, 'déjà envoyé');
});

test('liste de dépôt postal du jour : poste et recommandé envoyés ce jour, en français ou en néerlandais ; un jour vide se dit', async () => {
  const rec = await validated(agentA);
  await agentA.post(`/api/outgoing/${rec.id}/send`, { mode: 'recommande', tracking_number: 'RR000000001BE' });
  const day = (await secAC.get(`/api/outgoing/batch?entity_id=${AC}`)).body.data;
  assert.ok(day.posted.some((x) => x.id === rec.id && x.tracking_number === 'RR000000001BE'));
  assert.ok(day.posted.every((x) => ['poste', 'recommande'].includes(x.send_mode)));
  for (const lang of ['fr', 'nl']) {
    const r = await raw(secAC, `/api/outgoing/batch/deposit-list?entity_id=${AC}&lang=${lang}`);
    assert.equal(r.status, 200, lang);
    assert.equal(r.buf.slice(0, 5).toString(), '%PDF-');
    assert.ok(pages(r.buf) >= 1);
  }
  const tomorrow = new Date(Date.parse(`${todayInInstance()}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
  const empty = await secAC.get(`/api/outgoing/batch/deposit-list?entity_id=${AC}&date=${tomorrow}`);
  assert.deepEqual([empty.status, empty.body.code], [409, 'NOTHING_TO_PRINT']);
  assert.equal((await raw(agentA, `/api/outgoing/batch/deposit-list?entity_id=${AC}`)).status, 403);
  assert.ok(audits('outgoing.deposit_list', AC).length >= 2);
});

test('MCP : série du jour, lettres, liste de dépôt et envoi par la poste suivent les mêmes droits', async () => {
  const v = await validated(agentA);
  const day = await secAC.mcp('tools/call', { name: 'get_outgoing_batch', arguments: { entity_id: AC } });
  assert.ok(parse(day).data.to_print.some((x) => x.id === v.id));
  const pdf = await secAC.mcp('tools/call', { name: 'get_outgoing_batch_letters', arguments: { entity_id: AC, ids: String(v.id) } });
  assert.equal(Buffer.from(parse(pdf).data.content_base64, 'base64').slice(0, 5).toString(), '%PDF-');
  const no = await agentA.mcp('tools/call', { name: 'get_outgoing_batch', arguments: { entity_id: AC } });
  assert.equal(no.body.result.isError, true);
  const sent = await secAC.mcp('tools/call', { name: 'send_outgoing_batch', arguments: { entity_id: AC, ids: [v.id] } });
  assert.equal(parse(sent).data.sent, 1);
  const list = await secAC.mcp('tools/call', { name: 'get_outgoing_deposit_list', arguments: { entity_id: AC, lang: 'nl' } });
  assert.equal(Buffer.from(parse(list).data.content_base64, 'base64').slice(0, 5).toString(), '%PDF-');
});
