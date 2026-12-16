/**
 * Version 0.10.0 (standard 10.2, écart E115 point 3) : contrôle d'accès objet par objet (IDOR) généré route par route.
 * Des objets fictifs de l'AC portent une marque unique (courrier, commentaire, tâche, lien, courrier sortant, ticket, filtre enregistré).
 * Toutes les routes à identifiant de l'application, lues dans le routeur (aucune liste tenue à la main), sont appelées avec les identifiants
 * de ces objets par deux personnes qui n'y ont pas droit : le secrétariat du CPAS (autre entité) et un agent de l'AC d'un autre service.
 * Aucune réponse ne doit contenir la marque. Les écritures, appelées de même, ne doivent rien changer aux objets marqués.
 * Une nouvelle route à identifiant entre d'elle-même dans le contrôle.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client } = require('./helpers');
const { getDb } = require('../src/database');
const { collectRoutes } = require('../src/openapi');

const AC = 1; const CPAS = 2;
const MARK = 'IDOR-MARQUE-7f3a91';
let srv; let admin; let secAC; let agentA; let agentB; let secCPAS; let svcA; let svcB; let tAC; let sender;
const ids = {};

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.userId = r.body.data.id;
  return c;
}

/** Empreinte des objets marqués : une écriture d'une personne sans droit ne doit pas la changer. */
function fingerprint() {
  const db = getDb();
  return JSON.stringify({
    mail: db.prepare('SELECT * FROM mails WHERE id = ?').get(ids.mail),
    comments: db.prepare('SELECT * FROM mail_comments WHERE mail_id = ?').all(ids.mail),
    tasks: db.prepare('SELECT * FROM mail_tasks WHERE mail_id = ?').all(ids.mail),
    links: db.prepare('SELECT * FROM mail_links WHERE mail_id = ?').all(ids.mail),
    copies: db.prepare('SELECT * FROM mail_copies WHERE mail_id = ?').all(ids.mail),
    college: db.prepare('SELECT * FROM mail_college WHERE mail_id = ?').all(ids.mail),
    outgoing: db.prepare('SELECT * FROM outgoing_mails WHERE id = ?').get(ids.outgoing),
    ticket: db.prepare('SELECT * FROM tickets WHERE id = ?').get(ids.ticket),
    filter: db.prepare('SELECT * FROM saved_filters WHERE id = ?').get(ids.filter),
  });
}

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  svcA = (await admin.post('/api/services', { name_fr: 'Service A fictif', name_nl: 'Dienst A', entity_ids: [AC] })).body.data.id;
  svcB = (await admin.post('/api/services', { name_fr: 'Service B fictif', name_nl: 'Dienst B', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svcA] }], 'agenta');
  agentB = await create([{ entity_id: AC, role: 'agent', service_ids: [svcB] }], 'agentb');
  secCPAS = await create([{ entity_id: CPAS, role: 'secretariat' }], 'seccpas');
  tAC = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Type AC fictif', label_nl: 'Type AC' })).body.data.id;
  sender = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Expéditeur', first_name: 'Fictif', lang: 'fr' })).body.data.id;
  // Objets marqués de l'AC, lisibles par le secrétariat de l'AC et le service A seulement.
  const m = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: sender, type_id: tAC, subject: `Objet ${MARK}`, notes: `Note ${MARK}`, received_date: '2026-12-01', sender_reference: `REF-${MARK}` });
  assert.equal(m.status, 201, JSON.stringify(m.body));
  ids.mail = m.body.data.id;
  assert.equal((await secAC.put(`/api/mails/${ids.mail}/attribution`, { service_id: svcA, agent_id: agentA.userId })).status, 200);
  const cm = await agentA.post(`/api/mails/${ids.mail}/comments`, { scope: 'service', body: `Commentaire ${MARK}` });
  assert.equal(cm.status, 201, JSON.stringify(cm.body));
  ids.comment = cm.body.data.id;
  const tk = await secAC.post(`/api/mails/${ids.mail}/tasks`, { assignee_id: agentA.userId, instruction: `Tâche ${MARK}` });
  assert.equal(tk.status, 201, JSON.stringify(tk.body));
  ids.task = tk.body.data.id;
  const ln = await secAC.post(`/api/mails/${ids.mail}/links`, { kind: 'bos', reference: 'BOS-1', label: `Lien ${MARK}` });
  assert.equal(ln.status, 201, JSON.stringify(ln.body));
  ids.link = ln.body.data.id || (ln.body.data.links || []).slice(-1)[0]?.id;
  const o = await secAC.post('/api/outgoing', { entity_id: AC, recipient_contact_id: sender, subject: `Sortant ${MARK}`, body: `Texte ${MARK}`, in_reply_to: ids.mail });
  assert.equal(o.status, 201, JSON.stringify(o.body));
  ids.outgoing = o.body.data.id;
  const t = await agentA.post('/api/tickets', { type: 'question', title: `Ticket ${MARK}`, description: `Détail ${MARK}`, entity_id: AC });
  assert.equal(t.status, 201, JSON.stringify(t.body));
  ids.ticket = t.body.data.id;
  const f = await agentA.post('/api/saved-filters', { screen: 'registre', name: `Filtre ${MARK}`, query: 'q=x' });
  assert.equal(f.status, 201, JSON.stringify(f.body));
  ids.filter = f.body.data.id;
});
after(async () => { await srv.stop(); });

const routes = () => collectRoutes(srv.app).filter((r) => r.path.startsWith('/api/') && r.path.includes('/:'));
const candidates = () => [...new Set(Object.values(ids).filter(Boolean))];
function fill(path, value) {
  return path.replace(/:([A-Za-z_]+)/g, (_, name) => (name === 'resource' ? 'services' : String(value)));
}

test('IDOR, lectures : aucune route à identifiant ne montre un objet de l’AC au CPAS ni à un agent d’un autre service', async () => {
  const reads = routes().filter((r) => r.method === 'GET');
  assert.ok(reads.length >= 30, `routes de lecture à identifiant : ${reads.length}`);
  // Le contrôle n'est pas vide : les personnes qui ont droit voient la marque par plusieurs routes.
  let seenByOwner = 0;
  for (const r of reads) for (const v of candidates()) {
    const res = await agentA.get(fill(r.path, v));
    if (res.raw.includes(MARK)) seenByOwner += 1;
  }
  assert.ok(seenByOwner >= 8, `la marque doit être lisible de qui y a droit (${seenByOwner} réponses)`);
  const leaks = [];
  let calls = 0;
  for (const [who, c] of [['secrétariat du CPAS', secCPAS], ['agent de l’AC, autre service', agentB]]) {
    for (const r of reads) for (const v of candidates()) {
      const url = fill(r.path, v);
      const res = await c.get(url);
      calls += 1;
      if (res.raw.includes(MARK)) leaks.push(`${who} : GET ${url} (${res.status})`);
    }
  }
  assert.ok(calls >= 60, `${calls} appels`);
  assert.deepEqual(leaks, [], 'aucune fuite d’un objet marqué');
});

test('IDOR, écritures : aucune écriture à identifiant d’une personne sans droit ne modifie un objet de l’AC', async () => {
  const writes = routes().filter((r) => r.method !== 'GET');
  assert.ok(writes.length >= 40, `routes d’écriture à identifiant : ${writes.length}`);
  const before = fingerprint();
  const accepted = [];
  for (const [who, c] of [['secrétariat du CPAS', secCPAS], ['agent de l’AC, autre service', agentB]]) {
    for (const r of writes) for (const v of candidates()) {
      const url = fill(r.path, v);
      const method = r.method.toLowerCase() === 'delete' ? 'del' : r.method.toLowerCase();
      // Corps vide, puis corps plausible : une validation qui refuse le corps vide ne doit pas masquer un défaut de droit.
      for (const body of [{}, { reason: 'Essai fictif', note: 'Essai fictif', body: 'Essai fictif', scope: 'entity', favorite: true, service_id: svcB, action: 'vise' }]) {
        const res = await c[method](url, body);
        if (res.status >= 200 && res.status < 300 && res.raw.includes(MARK)) accepted.push(`${who} : ${r.method} ${url} (${res.status})`);
      }
    }
  }
  assert.deepEqual(accepted, [], 'aucune écriture acceptée ne rend un objet marqué');
  assert.equal(fingerprint(), before, 'objets marqués inchangés');
});
