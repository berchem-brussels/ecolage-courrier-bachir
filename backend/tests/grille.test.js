/**
 * Version 0.9.3 : lignes de la grille de sécurité (standard v3.3, section 10.2) qui n'avaient pas de contrôle automatique propre.
 * La grille a été rejouée en entier ; ces tests couvrent ce que la relecture a trouvé sans preuve rejouable :
 *  - API, exposition excessive : aucune réponse de lecture ne porte une empreinte de mot de passe, un secret ni un jeton, route par route ;
 *  - LLM et MCP, épuisement de budget : la limite du connecteur vaut par personne, le dépassement répond 429 sans bloquer une autre personne ;
 *  - Autorisation et validation : toute écriture à corps JSON a un schéma fermé ; toute route à identifiant contrôle ses paramètres ;
 *  - Authentification, mot de passe : hachage bcrypt à dix tours partout, aucun md5 ni sha1 sur un mot de passe ;
 *  - Dépendances, verrou : npm ci seulement dans les Dockerfile ; images à version fixée ;
 *  - Infrastructure, ports : seuls les ports de l'interface sont publiés ; l'API et la base restent internes ; conteneur non root.
 * Données fictives.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, client } = require('./helpers');
const { collectRoutes } = require('../src/openapi');

const ROOT = path.join(__dirname, '..', '..');
const AC = 1;
let srv; let admin; let secAC; let agentA; let other;
const SECRET_SMTP = 'mot-de-passe-smtp-fictif-0-9-3';

async function create(entityRoles, name) {
  const email = `${name}@exemple.test`;
  const r = await admin.post('/api/users', { email, first_name: name, last_name: 'Fictif', entity_roles: entityRoles });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  const c = client(srv.base);
  assert.equal((await c.post('/api/auth/login', { email, password: r.body.data.generated_password })).status, 200);
  c.generated = r.body.data.generated_password;
  return c;
}

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin.post('/api/install', { email: 'admin@exemple.test', first_name: 'A', last_name: 'A', password: 'mot-de-passe-solide-1' });
  const svc = (await admin.post('/api/services', { name_fr: 'Service fictif', name_nl: 'Dienst', entity_ids: [AC] })).body.data.id;
  secAC = await create([{ entity_id: AC, role: 'secretariat' }], 'secac');
  agentA = await create([{ entity_id: AC, role: 'agent', service_ids: [svc] }], 'agenta');
  other = await create([{ entity_id: AC, role: 'agent', service_ids: [svc] }], 'autre');
  const type = (await admin.post('/api/mail-types', { entity_id: AC, label_fr: 'Demande fictive', label_nl: 'Aanvraag' })).body.data.id;
  const sender = (await secAC.post('/api/contacts', { kind: 'personne', name: 'Expéditeur', first_name: 'Fictif', lang: 'fr' })).body.data.id;
  const m = await secAC.post('/api/mails', { entity_id: AC, channel: 'courrier', sender_contact_id: sender, type_id: type, subject: 'Objet fictif de la grille' });
  assert.equal(m.status, 201, JSON.stringify(m.body));
});
after(async () => { await srv.stop(); });

test('Grille, API : aucune réponse de lecture ne porte une empreinte de mot de passe, un secret ni un jeton', async () => {
  // Des secrets existent en base : un mot de passe de messagerie, un jeton d'application, un secret de webhook, des sessions.
  assert.equal((await admin.put('/api/settings/mail', { transport: 'smtp', smtp_host: '127.0.0.1', smtp_port: 2525, smtp_secure: 'aucun', smtp_user: 'compte-fictif', smtp_password: SECRET_SMTP, from_address: 'courrier@exemple.test', from_name: 'Courrier fictif' })).status, 200);
  const tok = await admin.post('/api/api-tokens', { name: 'Application fictive', entity_id: AC, scopes: ['mails:read'] });
  assert.equal(tok.status, 201, JSON.stringify(tok.body));
  const hook = await admin.post('/api/webhooks', { name: 'Application fictive', url: 'https://application-fictive.exemple.test/recoit', entity_id: AC, events: ['mail.created'] });
  assert.equal(hook.status, 201, JSON.stringify(hook.body));
  const shown = [tok.body.data.token, hook.body.data.secret, SECRET_SMTP, secAC.generated, 'mot-de-passe-solide-1'].filter(Boolean);
  assert.ok(shown.length >= 4, 'le jeton et le secret sont montrés une fois, à la création');

  const routes = collectRoutes(srv.app).filter((r) => r.method === 'GET' && !r.path.includes(':') && r.path !== '/api/openapi.json');
  assert.ok(routes.length > 60, `routes de lecture sans identifiant : ${routes.length}`);
  const forbidden = /password_hash|"password"\s*:|token_hash|access_hash|refresh_hash|secret_hash|secret_enc|code_hash|"csrf_hash"|\$2[aby]\$\d\d\$/;
  let read = 0;
  for (const who of [admin, secAC, agentA]) {
    for (const r of routes) {
      const res = await who.get(r.path);
      if (res.status !== 200) continue;
      read += 1;
      assert.doesNotMatch(res.raw, forbidden, `${r.path} rend une empreinte ou un secret`);
      for (const s of shown) assert.ok(!res.raw.includes(s), `${r.path} rend un secret montré une seule fois ou un mot de passe`);
    }
  }
  assert.ok(read > 80, `réponses lues : ${read}`);
});

// Écritures sans corps : la route ne lit aucun champ de la requête (action sur un identifiant contrôlé), ou reçoit un fichier,
// ou applique un format imposé par une norme et contrôlé par son service. Toute autre écriture doit avoir un schéma de corps.
const NO_BODY = [
  'POST /api/auth/logout', 'POST /api/jobs/reminders',
  'POST /api/mails/:id/take', 'POST /api/mails/:id/handover', 'POST /api/outgoing/:id/submit', 'POST /api/outgoing/:id/validate', 'PUT /api/tasks/:id/done',
  'DELETE /api/oauth/grants/all/:clientId/:userId', 'DELETE /api/oauth/grants/:clientId', 'DELETE /api/webhooks/:id', 'DELETE /api/api-tokens/:id',
  'DELETE /api/mails/:id/links/:linkId', 'DELETE /api/proposal-rules/:id', 'DELETE /api/saved-filters/:id', 'DELETE /api/substitutions/:id',
  'DELETE /api/message-templates/:id', 'DELETE /api/tasks/:id', 'DELETE /api/holidays/:id', 'DELETE /api/entities/:id', 'DELETE /api/registers/:id',
  'DELETE /api/users/:id', 'DELETE /api/faq/:id',
  // Fichier en multipart : le fichier est contrôlé par le service (type réel, taille).
  'POST /api/imports/:resource/analyse', 'POST /api/imports/:resource/run',
  // OAuth 2.1 (RFC 7591 et 6749) : format imposé, contrôlé champ par champ par services/oauth.js.
  'POST /api/oauth/register', 'POST /api/oauth/token',
  // JSON-RPC : chaque outil contrôle ses arguments par son propre schéma.
  'POST /api/mcp',
];
// Objets imbriqués laissés ouverts à dessein : leurs clés sont contrôlées par le service contre une liste fermée ou ne sont que lues.
const OPEN_NESTED = ['POST /api/imports/simulate body.rows[]', 'POST /api/imports/rows body.rows[]', 'POST /api/config-transfer/simulate body.config.settings',
  'POST /api/config-transfer/simulate body.config.omitted', 'POST /api/config-transfer/import body.config.settings', 'POST /api/config-transfer/import body.config.omitted',
  'POST /api/tickets body.context'];

test('Grille, validation : toute écriture à corps JSON a un schéma fermé ; toute route à identifiant contrôle ses paramètres', () => {
  const routes = collectRoutes(srv.app);
  const writes = routes.filter((r) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(r.method));
  const noBody = writes.filter((r) => !r.schemas.body).map((r) => `${r.method} ${r.path}`).sort();
  assert.deepStrictEqual(noBody, [...NO_BODY].sort(), 'une écriture sans schéma de corps doit figurer dans la liste écrite, avec sa raison');
  const open = [];
  const walk = (schema, where, route) => {
    if (!schema || typeof schema !== 'object') return;
    if (schema.type === 'object' && schema.additionalProperties !== false) open.push(`${route} ${where}`);
    for (const k of Object.keys(schema.properties || {})) walk(schema.properties[k], `${where}.${k}`, route);
    if (schema.items) walk(schema.items, `${where}[]`, route);
    for (const k of ['oneOf', 'anyOf', 'allOf']) (schema[k] || []).forEach((x, i) => walk(x, `${where}|${i}`, route));
  };
  for (const r of writes) if (r.schemas.body) walk(r.schemas.body, 'body', `${r.method} ${r.path}`);
  assert.deepStrictEqual(open.sort(), [...OPEN_NESTED].sort(), 'un objet qui admet des champs inconnus doit figurer dans la liste écrite');
  assert.ok(writes.length - noBody.length >= 99, `écritures à schéma fermé : ${writes.length - noBody.length}`);
  const withId = routes.filter((r) => r.path.includes(':'));
  assert.deepStrictEqual(withId.filter((r) => !r.schemas.params).map((r) => `${r.method} ${r.path}`), [], 'route à identifiant sans schéma de paramètres');
  assert.ok(withId.length >= 100, `routes à identifiant : ${withId.length}`);
});

test('Grille, MCP : la limite vaut par personne ; le dépassement répond 429 sans bloquer une autre personne', async () => {
  const max = Number(process.env.MCP_RATE_MAX || 60);
  let last = null;
  for (let i = 0; i < max; i += 1) {
    last = await other.mcp('ping', {});
    assert.equal(last.status, 200, `appel ${i + 1} sur ${max}`);
  }
  const over = await other.mcp('ping', {});
  assert.equal(over.status, 429);
  assert.equal(over.body.code, 'TOO_MANY');
  const tools = await other.mcp('tools/list', {});
  assert.equal(tools.status, 429, 'tout appel suivant est refusé, quel que soit l\'outil');
  assert.equal((await agentA.mcp('ping', {})).status, 200, 'une autre personne n\'est pas bloquée');
});

test('Grille, mot de passe : bcrypt à dix tours partout ; ni md5 ni sha1 sur un mot de passe', () => {
  const dir = path.join(__dirname, '..', 'src');
  const files = [];
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.isDirectory()) walk(path.join(d, f.name)); else if (f.name.endsWith('.js')) files.push(path.join(d, f.name)); } };
  walk(dir);
  let hashes = 0;
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/bcrypt\.hash(?:Sync)?\(([^)]*)\)/g)) {
      hashes += 1;
      assert.match(m[1], /,\s*10\s*$/, `${path.relative(dir, f)} : hachage sans dix tours (${m[0]})`);
    }
    assert.doesNotMatch(src, /createHash\(\s*['"](md5|sha1)['"]\s*\)/, `${path.relative(dir, f)} : md5 ou sha1`);
  }
  assert.ok(hashes >= 3, `hachages de mot de passe trouvés : ${hashes}`);
  const row = require('../src/database').getDb().prepare("SELECT password_hash FROM users WHERE email = 'secac@exemple.test'").get();
  assert.match(row.password_hash, /^\$2[aby]\$10\$/, 'mot de passe généré : bcrypt, dix tours');
});

test('Grille, construction : npm ci seulement, images à version fixée, conteneur non root, seule l\'interface publie des ports', () => {
  const back = fs.readFileSync(path.join(ROOT, 'backend', 'Dockerfile'), 'utf8');
  const front = fs.readFileSync(path.join(ROOT, 'frontend', 'Dockerfile'), 'utf8');
  for (const [name, text] of [['backend/Dockerfile', back], ['frontend/Dockerfile', front]]) {
    const run = text.split('\n').filter((l) => /^\s*RUN\b/.test(l)).join('\n');
    assert.doesNotMatch(run, /npm (install|i)\b/, `${name} : npm install`);
    assert.match(run, /npm ci\b/, `${name} : npm ci attendu`);
    for (const from of text.split('\n').filter((l) => /^FROM\b/.test(l))) {
      assert.match(from, /^FROM \S+:\d+\.\d+(\.\d+)?\S*( AS \w+)?$/, `${name} : image sans version fixée (${from})`);
      assert.doesNotMatch(from, /:latest\b/, `${name} : image « latest »`);
    }
  }
  assert.match(back, /^USER appuser$/m, 'le serveur ne tourne pas en root');
  assert.match(back, /adduser[^\n]*-u 10001/, 'utilisateur 10001');
  assert.doesNotMatch(front, /npm run dev|vite(\s|$)(?!build)/, 'aucun serveur de développement dans l\'image');

  const compose = fs.readFileSync(path.join(ROOT, 'docker-compose.yml'), 'utf8');
  const service = (name) => { const m = compose.match(new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  \\w[\\w-]*:\\n|\\nvolumes:)`)); assert.ok(m, `service ${name} introuvable`); return m[1]; };
  assert.doesNotMatch(service('backend'), /\n\s+ports:/, 'l\'API ne publie aucun port');
  assert.doesNotMatch(service('db'), /\n\s+ports:/, 'la base ne publie aucun port');
  assert.match(service('frontend'), /\n\s+ports:/, 'l\'interface publie ses ports');
  assert.match(service('db'), /image: postgres:16\.\d+/, 'PostgreSQL 16, version fixée');
  // Aucun secret ni port par défaut dans le compose : une variable absente arrête « docker compose ».
  for (const v of ['JWT_SECRET', 'CONFIG_ENC_KEY', 'HTTPS_PORT', 'HTTP_PORT', 'APP_ENVIRONMENT']) assert.match(compose, new RegExp(`\\$\\{${v}:\\?`), `${v} sans valeur de repli`);
});
