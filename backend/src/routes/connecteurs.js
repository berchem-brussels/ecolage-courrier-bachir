/**
 * Version 0.8.0, étapes 18, 19 et 21 : import des services et des agents, webhooks, jetons d'application et routes d'intégration,
 * liens d'un courrier, liste du Collège ou du Bureau permanent, serveur d'autorisation OAuth 2.1 du connecteur MCP.
 * Les routes valident l'entrée et appellent le service, comme les outils MCP (parité). Trois familles ont leurs propres règles :
 * - /api/integration : identité d'une application par son jeton (jamais une session), 60 appels par minute et par jeton ;
 * - /api/oauth/register et /api/oauth/token : sans session, réponses au format des RFC 7591 et 6749 (pas d'enveloppe) ;
 * - /.well-known/oauth-* : description du serveur d'autorisation, sans session, servie brute.
 */
const express = require('express');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const { authMiddleware } = require('../auth');
const { validate, validateParams, validateQuery, idParam } = require('../validation');
const { ok, fail, handle, AppError } = require('../envelope');
const { TEST_MODE } = require('../config');
const S = require('../schemas');
const imports = require('../services/imports');
const webhooks = require('../services/webhooks');
const apiTokens = require('../services/api-tokens');
const links = require('../services/links');
const oauth = require('../services/oauth');
const { readTable } = require('../table-reader');

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const sendFile = (res, f) => { res.setHeader('Content-Type', XLSX); res.setHeader('Content-Disposition', `attachment; filename="${f.name}"`); res.send(f.buffer); };

// ---------------------------------------------------------------- import (étape 18)

const IMPORT_MAX_BYTES = 2 * 1024 * 1024;
/** Fichier d'import en mémoire (2 Mo au plus), après le contrôle de la session et du jeton anti-CSRF. */
function receiveTable(req, res, next) {
  multer({ storage: multer.memoryStorage(), limits: { fileSize: IMPORT_MAX_BYTES, files: 1, fields: 4, fieldNameSize: 50, fieldSize: 4096, parts: 6 } }).single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return fail(res, req, 413, 'FILE_TOO_LARGE', ['max_mb: 2']);
    if (err instanceof multer.MulterError) return fail(res, req, 400, 'VALIDATION', [`${err.field || 'file'}: ${err.code}`]);
    return next(err);
  });
}
receiveTable.ajvContent = 'multipart/form-data';
const tableOf = (req) => { if (!req.file || !req.file.buffer) throw new AppError(400, 'IMPORT_FILE', ['absent']); return readTable(req.file.buffer); };
function mappingOf(req) {
  try { const m = JSON.parse(String((req.body && req.body.mapping) || '{}')); if (m && typeof m === 'object' && !Array.isArray(m)) return m; } catch { /* refusé plus bas */ }
  throw new AppError(400, 'IMPORT_MAPPING', ['mapping']);
}

const imp = express.Router();
imp.use(authMiddleware);
imp.get('/', handle((req, res) => ok(res, imports.history(req.user), { resource: 'imports' })));
// Les mêmes fonctions pour un assistant (MCP) : les lignes arrivent en JSON, sans fichier.
imp.post('/simulate', validate(S.importRows), handle((req, res) => ok(res, imports.run(req.user, req.body.resource, req.body.rows, { simulate: true }), { resource: 'imports' })));
imp.post('/rows', validate(S.importRows), handle((req, res) => ok(res, imports.run(req.user, req.body.resource, req.body.rows, { simulate: false }), { resource: 'imports' })));
imp.get('/:resource/template', validateParams(S.importResource), handle((req, res) => sendFile(res, imports.template(req.user, req.params.resource))));
imp.post('/:resource/analyse', validateParams(S.importResource), receiveTable, handle((req, res) => ok(res, imports.analyse(req.user, req.params.resource, tableOf(req)), { resource: 'imports' })));
imp.post('/:resource/run', validateParams(S.importResource), receiveTable, handle((req, res) => {
  const table = tableOf(req);
  const records = imports.toRecords(req.params.resource, table, mappingOf(req));
  const simulate = String((req.body && req.body.simulate) || '') === '1';
  ok(res, imports.run(req.user, req.params.resource, records, { simulate, fileName: req.file.originalname }), { resource: 'imports' });
}));

// ---------------------------------------------------------------- webhooks et jetons d'application (étapes 19 et 21)

const hooks = express.Router();
hooks.use(authMiddleware);
hooks.get('/', handle((req, res) => ok(res, webhooks.list(req.user), { resource: 'webhooks' })));
hooks.get('/:id', validateParams(idParam), handle((req, res) => ok(res, webhooks.get(req.user, Number(req.params.id)), { resource: 'webhooks' })));
hooks.post('/', validate(S.webhookCreate), handle((req, res) => ok(res, webhooks.create(req.user, req.body), { resource: 'webhooks' }, null, 201)));
hooks.put('/:id', validateParams(idParam), validate(S.webhookUpdate), handle((req, res) => ok(res, webhooks.update(req.user, Number(req.params.id), req.body), { resource: 'webhooks' })));
hooks.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, webhooks.cancel(req.user, Number(req.params.id)), { resource: 'webhooks' })));
hooks.post('/:id/test', validateParams(idParam), validate(S.empty), handle(async (req, res) => ok(res, await webhooks.test(req.user, Number(req.params.id)), { resource: 'webhooks' })));

const tokens = express.Router();
tokens.use(authMiddleware);
tokens.get('/', handle((req, res) => ok(res, apiTokens.list(req.user), { resource: 'api-tokens' })));
tokens.get('/:id', validateParams(idParam), handle((req, res) => ok(res, apiTokens.get(req.user, Number(req.params.id)), { resource: 'api-tokens' })));
tokens.post('/', validate(S.apiTokenCreate), handle((req, res) => ok(res, apiTokens.create(req.user, req.body), { resource: 'api-tokens' }, null, 201)));
tokens.delete('/:id', validateParams(idParam), handle((req, res) => ok(res, apiTokens.revoke(req.user, Number(req.params.id)), { resource: 'api-tokens' })));

// ---------------------------------------------------------------- liens et liste du Collège (étape 19)

const forMail = express.Router();
forMail.use(authMiddleware);
forMail.get('/:id/links', validateParams(idParam), handle((req, res) => ok(res, links.view(req.user, Number(req.params.id)), { resource: 'mails' })));
forMail.post('/:id/links', validateParams(idParam), validate(S.linkCreate), handle((req, res) => ok(res, links.add(req.user, Number(req.params.id), req.body), { resource: 'mails' }, null, 201)));
forMail.delete('/:id/links/:linkId', validateParams(S.linkParams), handle((req, res) => ok(res, links.remove(req.user, Number(req.params.id), Number(req.params.linkId)), { resource: 'mails' })));
forMail.put('/:id/college', validateParams(idParam), validate(S.collegeSet), handle((req, res) => ok(res, links.setCollege(req.user, Number(req.params.id), req.body), { resource: 'mails' })));

const college = express.Router();
college.use(authMiddleware);
college.get('/', validateQuery(S.collegeList), handle((req, res) => ok(res, links.college(req.user, req.query), { resource: 'college' })));
college.get('/export', validateQuery(S.collegeList), handle((req, res) => sendFile(res, links.collegeExport(req.user, req.query))));

// ---------------------------------------------------------------- intégration : une application métier et son jeton (CI-025, CA-008)

function appAuth(req, res, next) {
  const hdr = req.headers.authorization || '';
  const bearer = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
  if (!bearer) return fail(res, req, 401, 'NO_TOKEN');
  const app = apiTokens.authenticate(bearer);
  if (!app) return fail(res, req, 401, 'BAD_TOKEN');
  req.appToken = app;
  return next();
}
const integration = express.Router();
integration.use(appAuth);
integration.use(rateLimit({ windowMs: 60 * 1000, limit: TEST_MODE ? 100000 : 60, standardHeaders: true, legacyHeaders: false, keyGenerator: (req) => `t${req.appToken.id}`, handler: (req, res) => fail(res, req, 429, 'TOO_MANY') }));
integration.get('/mails/:number', validateParams(S.integrationNumber), handle((req, res) => ok(res, apiTokens.readMail(req.appToken, req.params.number), { resource: 'integration' })));
integration.post('/mails/:number/comments', validateParams(S.integrationNumber), validate(S.integrationComment), handle((req, res) => ok(res, apiTokens.note(req.appToken, req.params.number, 'commentaire', req.body.text), { resource: 'integration' }, null, 201)));
integration.post('/mails/:number/treated', validateParams(S.integrationNumber), validate(S.integrationTreated), handle((req, res) => ok(res, apiTokens.note(req.appToken, req.params.number, 'traite', req.body.note), { resource: 'integration' }, null, 201)));
integration.post('/mails/:number/links', validateParams(S.integrationNumber), validate(S.integrationLink), handle((req, res) => ok(res, apiTokens.link(req.appToken, req.params.number, req.body), { resource: 'integration' }, null, 201)));

// ---------------------------------------------------------------- OAuth 2.1 du connecteur MCP (étape 21)

/** Réponse d'erreur au format OAuth ({ error }) pour les deux routes sans session lues par un programme. */
const oauthRaw = (fn, status = 200) => (req, res, next) => {
  res.setHeader('Pragma', 'no-cache');
  try { res.status(status).json(fn(req)); } catch (e) {
    if (e instanceof AppError && e.code === 'OAUTH') return res.status(e.status).json({ error: e.details[0] });
    return next(e);
  }
  return undefined;
};
// Enregistrement d'un client sans session : 20 par heure et par adresse.
const registerLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: TEST_MODE ? 100000 : 20, standardHeaders: true, legacyHeaders: false, handler: (req, res) => res.status(429).json({ error: 'too_many_requests' }) });

const oauthOpen = express.Router();
oauthOpen.post('/register', registerLimiter, oauthRaw((req) => oauth.register(req.body || {}), 201));
oauthOpen.post('/token', oauthRaw((req) => oauth.token(req.body || {})));
// Départ de l'autorisation, ouvert par le navigateur de la personne : la demande est contrôlée, puis l'écran de consentement de
// l'application prend la suite (il exige la connexion). Une demande invalide n'est jamais renvoyée vers l'adresse de retour.
oauthOpen.get('/authorize', validateQuery(S.oauthRequest), handle((req, res) => {
  try { oauth.consentInfo(null, req.query); } catch (e) {
    if (e instanceof AppError && e.code === 'OAUTH') return fail(res, req, 400, 'OAUTH_REQUEST', e.details);
    throw e;
  }
  // La demande voyage dans le chemin (base64url) : l'adresse survit ainsi au passage par l'écran de connexion, qui ne garde qu'un chemin
  // simple (standard 8.6). Elle est recontrôlée en entier quand la personne répond.
  const q = {};
  for (const k of ['client_id', 'redirect_uri', 'response_type', 'code_challenge', 'code_challenge_method', 'state']) if (req.query[k] !== undefined) q[k] = String(req.query[k]);
  return res.redirect(302, `/oauth/consent/${Buffer.from(JSON.stringify(q)).toString('base64url')}`);
}));

const oauthMine = express.Router();
oauthMine.use(authMiddleware);
const asRequest = (fn) => handle((req, res) => {
  try { return ok(res, fn(req), { resource: 'oauth' }); } catch (e) {
    if (e instanceof AppError && e.code === 'OAUTH') return fail(res, req, e.status === 429 ? 429 : 400, 'OAUTH_REQUEST', e.details);
    throw e;
  }
});
oauthMine.get('/consent', validateQuery(S.oauthRequest), asRequest((req) => oauth.consentInfo(req.user, req.query)));
oauthMine.post('/consent', validate(S.oauthDecision), asRequest((req) => oauth.decide(req.user, req.body, req.body.approve === true)));
oauthMine.get('/grants', handle((req, res) => ok(res, oauth.myGrants(req.user), { resource: 'oauth' })));
oauthMine.get('/grants/all', handle((req, res) => ok(res, oauth.allGrants(req.user), { resource: 'oauth' })));
oauthMine.delete('/grants/all/:clientId/:userId', validateParams(S.grantAnyParams), handle((req, res) => ok(res, oauth.revokeAny(req.user, req.params.clientId, req.params.userId), { resource: 'oauth' })));
oauthMine.delete('/grants/:clientId', validateParams(S.grantParams), handle((req, res) => ok(res, oauth.revokeMine(req.user, req.params.clientId), { resource: 'oauth' })));

const wellKnown = {
  server: (req, res) => res.json(oauth.metadata(req)),
  resource: (req, res) => res.json(oauth.resourceMetadata(req)),
};

const PUBLIC_ROUTES = ['POST /api/oauth/register', 'POST /api/oauth/token', 'GET /api/oauth/authorize',
  'GET /.well-known/oauth-authorization-server', 'GET /.well-known/oauth-protected-resource', 'GET /.well-known/oauth-protected-resource/api/mcp'];

module.exports = { imp, hooks, tokens, forMail, college, integration, oauthOpen, oauthMine, wellKnown, PUBLIC_ROUTES };
