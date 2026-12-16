/**
 * Référence générée depuis le code (standard v3.3, section 14.5 : « ce qui se génère depuis le code doit l'être »).
 * Écrit docs/fr/REFERENCE.md, docs/nl/REFERENCE.md et docs/en/REFERENCE.md : migrations, tables, routes de l'API,
 * outils et invites du connecteur MCP, paramètres avec leur défaut, variables du fichier .env.
 *
 * Usage, dans backend/ :  npm run docs:reference
 * Le test tests/documentation.test.js compare les trois fichiers à ce que ce script produit : une route, un outil,
 * une table ou un paramètre ajouté sans régénérer la référence fait échouer la suite.
 *
 * Aucune valeur d'instance : le script démarre l'application sur une base neuve dans un dossier temporaire.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const LANGS = ['fr', 'nl', 'en'];

const T = {
  fr: {
    title: (v) => `Référence générée, version ${v}`,
    intro: 'Ce fichier est écrit par `npm run docs:reference` (dans `backend/`) à partir du code. Il ne se modifie pas à la main : un test compare son contenu à ce que le code produit.',
    figures: 'Chiffres',
    f_routes: 'Routes de l\'API (`/api/…`)', f_wk: 'Adresses de découverte OAuth (`/.well-known/…`)', f_public: 'Routes libres (sans session), en liste écrite',
    f_tools: 'Outils du connecteur MCP', f_exposed: 'Outils exposés (un outil en deux temps en expose deux)', f_prompts: 'Invites métier',
    f_migrations: 'Migrations', f_tables: 'Tables',
    migrations: 'Migrations', tables: 'Tables',
    tables_intro: 'Tables présentes après toutes les migrations, par ordre alphabétique.',
    routes: 'Routes de l\'API', routes_intro: '« Libre » : la route répond sans session ; toutes les autres exigent une session, sauf `/api/mcp` (session ou jeton OAuth) et `/api/integration` (jeton d\'application).',
    h_method: 'Méthode', h_path: 'Chemin', h_access: 'Accès', free: 'Libre', session: 'Session', app_token: 'Jeton d\'application', session_or_oauth: 'Session ou jeton OAuth',
    tools: 'Outils du connecteur MCP', tools_intro: 'Un outil « en deux temps » s\'expose sous `prepare_<nom>` puis `confirm_<nom>` : le premier décrit l\'action et rend un jeton de cinq minutes, le second l\'exécute.',
    h_tool: 'Outil', h_route: 'Route correspondante', h_kind: 'Nature', h_desc: 'Description servie',
    read: 'Lecture', write: 'Écriture', confirm: 'En deux temps',
    prompts: 'Invites métier', h_prompt: 'Invite', h_title: 'Titre', h_args: 'Arguments', none: 'Aucun', required: 'obligatoire', optional: 'facultatif',
    settings: 'Paramètres', settings_intro: 'Paramètres gardés en base (`app_settings`), avec leur défaut. Un secret est chiffré et n\'est jamais renvoyé.',
    h_key: 'Clé', h_default: 'Défaut', h_secret: 'Secret', yes: 'Oui', no: 'Non', empty: 'vide',
    instance: 'Défauts de l\'instance', instance_intro: 'Valeurs de `backend/config/instance.defaut.json`, que les paramètres en base remplacent.',
    env: 'Variables du fichier .env', env_intro: 'Noms lus dans `.env.example`. Les valeurs se posent sur le serveur, jamais dans le dépôt.',
  },
  nl: {
    title: (v) => `Gegenereerde referentie, versie ${v}`,
    intro: 'Dit bestand wordt door `npm run docs:reference` (in `backend/`) uit de code geschreven. Het wordt niet met de hand gewijzigd: een test vergelijkt de inhoud met wat de code voortbrengt.',
    figures: 'Cijfers',
    f_routes: 'Routes van de API (`/api/…`)', f_wk: 'OAuth-ontdekkingsadressen (`/.well-known/…`)', f_public: 'Vrije routes (zonder sessie), in een geschreven lijst',
    f_tools: 'Tools van de MCP-connector', f_exposed: 'Aangeboden tools (een tool in twee stappen biedt er twee aan)', f_prompts: 'Vakprompts',
    f_migrations: 'Migraties', f_tables: 'Tabellen',
    migrations: 'Migraties', tables: 'Tabellen',
    tables_intro: 'Tabellen die na alle migraties bestaan, in alfabetische volgorde.',
    routes: 'Routes van de API', routes_intro: '"Vrij": de route antwoordt zonder sessie; alle andere vereisen een sessie, behalve `/api/mcp` (sessie of OAuth-token) en `/api/integration` (toepassingstoken).',
    h_method: 'Methode', h_path: 'Pad', h_access: 'Toegang', free: 'Vrij', session: 'Sessie', app_token: 'Toepassingstoken', session_or_oauth: 'Sessie of OAuth-token',
    tools: 'Tools van de MCP-connector', tools_intro: 'Een tool "in twee stappen" wordt aangeboden als `prepare_<nom>` en daarna `confirm_<nom>`: de eerste beschrijft de actie en geeft een token van vijf minuten, de tweede voert ze uit.',
    h_tool: 'Tool', h_route: 'Overeenkomstige route', h_kind: 'Aard', h_desc: 'Aangeboden beschrijving',
    read: 'Lezen', write: 'Schrijven', confirm: 'In twee stappen',
    prompts: 'Vakprompts', h_prompt: 'Prompt', h_title: 'Titel', h_args: 'Argumenten', none: 'Geen', required: 'verplicht', optional: 'facultatief',
    settings: 'Parameters', settings_intro: 'Parameters die in de databank staan (`app_settings`), met hun standaardwaarde. Een geheim wordt versleuteld en nooit teruggegeven.',
    h_key: 'Sleutel', h_default: 'Standaard', h_secret: 'Geheim', yes: 'Ja', no: 'Nee', empty: 'leeg',
    instance: 'Standaardwaarden van de instantie', instance_intro: 'Waarden van `backend/config/instance.defaut.json`, die door de parameters in de databank worden vervangen.',
    env: 'Variabelen van het bestand .env', env_intro: 'Namen gelezen in `.env.example`. De waarden worden op de server gezet, nooit in de repository.',
  },
  en: {
    title: (v) => `Generated reference, version ${v}`,
    intro: 'This file is written by `npm run docs:reference` (in `backend/`) from the code. It is not edited by hand: a test compares its content with what the code produces.',
    figures: 'Figures',
    f_routes: 'API routes (`/api/…`)', f_wk: 'OAuth discovery addresses (`/.well-known/…`)', f_public: 'Open routes (no session), in a written list',
    f_tools: 'MCP connector tools', f_exposed: 'Exposed tools (a two-step tool exposes two)', f_prompts: 'Business prompts',
    f_migrations: 'Migrations', f_tables: 'Tables',
    migrations: 'Migrations', tables: 'Tables',
    tables_intro: 'Tables present after all migrations, in alphabetical order.',
    routes: 'API routes', routes_intro: '"Open": the route answers without a session; all others require a session, except `/api/mcp` (session or OAuth token) and `/api/integration` (application token).',
    h_method: 'Method', h_path: 'Path', h_access: 'Access', free: 'Open', session: 'Session', app_token: 'Application token', session_or_oauth: 'Session or OAuth token',
    tools: 'MCP connector tools', tools_intro: 'A "two-step" tool is exposed as `prepare_<nom>` then `confirm_<nom>`: the first describes the action and returns a five-minute token, the second executes it.',
    h_tool: 'Tool', h_route: 'Matching route', h_kind: 'Kind', h_desc: 'Description served',
    read: 'Read', write: 'Write', confirm: 'Two-step',
    prompts: 'Business prompts', h_prompt: 'Prompt', h_title: 'Title', h_args: 'Arguments', none: 'None', required: 'required', optional: 'optional',
    settings: 'Parameters', settings_intro: 'Parameters kept in the database (`app_settings`), with their default. A secret is encrypted and never returned.',
    h_key: 'Key', h_default: 'Default', h_secret: 'Secret', yes: 'Yes', no: 'No', empty: 'empty',
    instance: 'Instance defaults', instance_intro: 'Values of `backend/config/instance.defaut.json`, which the parameters in the database replace.',
    env: 'Variables of the .env file', env_intro: 'Names read from `.env.example`. Values are set on the server, never in the repository.',
  },
};

// Cellule d'un tableau Markdown : la barre oblique inverse est échappée d'abord, puis la barre verticale (sinon « \\| » resterait ambigu).
const cell = (v) => String(v).split('\\').join('\\\\').split('|').join('\\|').replace(/\s+/g, ' ').trim();
const code = (v) => `\`${String(v).replace(/`/g, '\'')}\``;

/** Tables réelles de la base ouverte, quel que soit le moteur (sql.js ou PostgreSQL). */
function tableNames(db) {
  const rows = process.env.DB_ENGINE === 'postgres'
    ? db.prepare("SELECT table_name AS name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'").all()
    : db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all();
  return rows.map((r) => r.name).sort();
}

function flatten(obj, prefix = '') {
  const out = [];
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) out.push(...flatten(v, `${prefix}${k}.`));
    else out.push([`${prefix}${k}`, v]);
  }
  return out;
}

/** Relève tout ce que la référence décrit. L'application doit être construite sur une base initialisée. */
function collect(app) {
  const { getDb, MIGRATIONS } = require('../src/database');
  const { collectRoutes } = require('../src/openapi');
  const { TOOLS, exposedTools, PROMPTS } = require('../src/mcp');
  const settings = require('../src/settings');
  const publicRoutes = require('../src/routes/public').PUBLIC_ROUTES;
  const settingsSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'settings.js'), 'utf8');
  const secretList = (settingsSrc.match(/const SECRETS = new Set\(\[([^\]]*)\]\)/) || [null, ''])[1];
  const secrets = new Set([...secretList.matchAll(/'([^']+)'/g)].map((m) => m[1]));
  const routes = collectRoutes(app).map((r) => ({ method: r.method, path: r.path, tag: r.tag }))
    .sort((a, b) => { const x = `${a.path} ${a.method}`; const y = `${b.path} ${b.method}`; return x < y ? -1 : (x > y ? 1 : 0); });
  const wellKnown = [];
  for (const layer of app._router.stack) {
    if (layer.route && String(layer.route.path).startsWith('/.well-known/')) wellKnown.push(layer.route.path);
  }
  const envNames = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8').split('\n')
    .map((l) => (l.match(/^([A-Z][A-Z0-9_]*)=/) || [])[1]).filter(Boolean);
  return {
    version: require('../package.json').version,
    migrations: MIGRATIONS.map((m) => m[0]),
    tables: tableNames(getDb()),
    routes,
    wellKnown: wellKnown.sort(),
    isPublic: (r) => publicRoutes.includes(`${r.method} ${r.path}`),
    publicCount: routes.filter((r) => publicRoutes.includes(`${r.method} ${r.path}`)).length,
    tools: TOOLS.map((t) => ({ name: t.name, route: t.route || '', read: !!t.read, confirm: !!t.confirm, fr: t.fr, nl: t.nl })),
    exposed: exposedTools().length,
    prompts: PROMPTS.map((p) => ({ name: p.name, fr: p.fr[0], nl: p.nl[0], args: p.args.map((a) => ({ name: a.name, required: !!a.required })) })),
    settings: Object.keys(settings.DEFAULTS).sort().map((k) => ({ key: k, def: settings.DEFAULTS[k], secret: secrets.has(k) })),
    instance: flatten(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'instance.defaut.json'), 'utf8'))),
    env: envNames,
  };
}

function render(lang, d) {
  const t = T[lang];
  const L = [];
  L.push(`# ${t.title(d.version)}`, '', t.intro, '');
  L.push(`## ${t.figures}`, '', '| | |', '| --- | --- |');
  L.push(`| ${t.f_routes} | ${d.routes.length} |`, `| ${t.f_wk} | ${d.wellKnown.length} |`, `| ${t.f_public} | ${d.publicCount} |`);
  L.push(`| ${t.f_tools} | ${d.tools.length} |`, `| ${t.f_exposed} | ${d.exposed} |`, `| ${t.f_prompts} | ${d.prompts.length} |`);
  L.push(`| ${t.f_migrations} | ${d.migrations.length} |`, `| ${t.f_tables} | ${d.tables.length} |`, '');
  L.push(`## ${t.migrations}`, '', d.migrations.map(code).join(', '), '');
  L.push(`## ${t.tables}`, '', t.tables_intro, '', d.tables.map(code).join(', '), '');
  L.push(`## ${t.routes}`, '', t.routes_intro, '', `| ${t.h_method} | ${t.h_path} | ${t.h_access} |`, '| --- | --- | --- |');
  for (const p of d.wellKnown) L.push(`| GET | ${code(p)} | ${t.free} |`);
  const access = (r) => {
    if (d.isPublic(r)) return t.free;
    if (r.path.startsWith('/api/integration/')) return t.app_token;
    if (r.path === '/api/mcp') return t.session_or_oauth;
    return t.session;
  };
  for (const r of d.routes) L.push(`| ${r.method} | ${code(r.path)} | ${access(r)} |`);
  L.push('');
  L.push(`## ${t.tools}`, '', t.tools_intro, '');
  if (lang === 'en') {
    L.push(`| ${t.h_tool} | ${t.h_route} | ${t.h_kind} |`, '| --- | --- | --- |');
    for (const x of d.tools) L.push(`| ${code(x.name)} | ${x.route ? code(x.route) : ''} | ${x.confirm ? t.confirm : (x.read ? t.read : t.write)} |`);
  } else {
    L.push(`| ${t.h_tool} | ${t.h_route} | ${t.h_kind} | ${t.h_desc} |`, '| --- | --- | --- | --- |');
    for (const x of d.tools) L.push(`| ${code(x.name)} | ${x.route ? code(x.route) : ''} | ${x.confirm ? t.confirm : (x.read ? t.read : t.write)} | ${cell(x[lang])} |`);
  }
  L.push('');
  L.push(`## ${t.prompts}`, '', `| ${t.h_prompt} | ${t.h_title} | ${t.h_args} |`, '| --- | --- | --- |');
  for (const p of d.prompts) {
    const args = p.args.length ? p.args.map((a) => `${code(a.name)} (${a.required ? t.required : t.optional})`).join(', ') : t.none;
    L.push(`| ${code(p.name)} | ${cell(lang === 'nl' ? p.nl : p.fr)} | ${args} |`);
  }
  L.push('');
  L.push(`## ${t.settings}`, '', t.settings_intro, '', `| ${t.h_key} | ${t.h_default} | ${t.h_secret} |`, '| --- | --- | --- |');
  for (const s of d.settings) L.push(`| ${code(s.key)} | ${s.def === '' ? t.empty : code(cell(s.def))} | ${s.secret ? t.yes : t.no} |`);
  L.push('');
  L.push(`## ${t.instance}`, '', t.instance_intro, '', `| ${t.h_key} | ${t.h_default} |`, '| --- | --- |');
  for (const [k, v] of d.instance) L.push(`| ${code(k)} | ${code(v)} |`);
  L.push('');
  L.push(`## ${t.env}`, '', t.env_intro, '', d.env.map(code).join(', '), '');
  return L.join('\n');
}

function build(app) {
  const d = collect(app);
  const out = {};
  for (const lang of LANGS) out[lang] = render(lang, d);
  return out;
}

const target = (lang) => path.join(ROOT, 'docs', lang, 'REFERENCE.md');

module.exports = { build, collect, render, target, cell, LANGS };

if (require.main === module) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'courrier-reference-'));
  process.env.DB_PATH = path.join(dir, 'reference.db');
  process.env.NODE_ENV = 'test';
  process.env.APP_TEST_MODE = '1';
  delete process.env.DB_ENGINE;
  const log = console.log;
  console.log = () => {};
  console.warn = () => {};
  const { initDb } = require('../src/database');
  initDb().then(() => {
    const { buildApp } = require('../src/app');
    const out = build(buildApp());
    console.log = log;
    for (const lang of LANGS) {
      fs.mkdirSync(path.dirname(target(lang)), { recursive: true });
      fs.writeFileSync(target(lang), out[lang]);
      console.log(`[REFERENCE] ${path.relative(ROOT, target(lang))} : ${out[lang].split('\n').length} lignes`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
    process.exit(0);
  }).catch((e) => { console.log = log; console.error('[REFERENCE] Échec :', e.message); process.exit(1); });
}
