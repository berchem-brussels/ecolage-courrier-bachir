/**
 * Construction de l'application Express, séparée du démarrage pour que les tests l'utilisent telle quelle.
 * Ordre : proxy, en-têtes, limites, routes libres, routes protégées, MCP, contrat, erreurs (standard v3.2, sections 6 et 10).
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const { authMiddleware, mcpAuth } = require('./auth');
const { ok, fail, AppError } = require('./envelope');
const { TEST_MODE, VERSION } = require('./config');

function buildApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Une capture de ticket (2 Mo, environ 2,8 Mo encodée) dépasse la limite générale : limite propre aux tickets, comme nginx.conf.
  app.use('/api/tickets', express.json({ limit: '4mb' }));
  // 0.9.0 : un fichier de configuration (CP-005) pèse jusqu'à 2 Mo ; limite propre, comme nginx.conf.
  app.use('/api/config-transfer', express.json({ limit: '2mb' }));
  app.use(express.json({ limit: '256kb' }));
  // 0.8.0 : le point d'accès des jetons OAuth reçoit un formulaire (RFC 6749), les autres routes du JSON.
  app.use('/api/oauth/token', express.urlencoded({ extended: false, limit: '16kb' }));
  // 0.11.3 (E128) : réglages de l'instance lus une fois par requête ; posé après la lecture du corps, pour que la suite de la requête
  // reste dans le même espace (instance.js).
  app.use(require('./instance').settingsScope);

  const limiter = (limit) => rateLimit({
    windowMs: 60 * 1000, limit: TEST_MODE ? 100000 : limit, standardHeaders: true, legacyHeaders: false,
    handler: (req, res) => fail(res, req, 429, 'TOO_MANY'),
  });
  const reads = limiter(3000);
  const writes = limiter(120);
  app.use('/api/', (req, res, next) => (req.method === 'GET' ? reads : writes)(req, res, next));

  const publicRouter = require('./routes/public');
  app.use('/api', publicRouter);
  app.use('/api', require('./routes/sso'));
  app.use('/api/auth', require('./routes/auth'));
  // Attribution et bannettes avant les routes génériques des courriers (« /api/mails/counts » n'est pas un identifiant).
  app.use('/api/mails', require('./routes/mail-export').exportRouter);
  app.use('/api/mails', require('./routes/lot-favoris-rgpd').forMail);
  // 0.8.0, étapes 18, 19 et 21 : import, webhooks, jetons d'application, liens, liste du Collège, intégration, OAuth du connecteur MCP.
  const v080 = require('./routes/connecteurs');
  for (const r of v080.PUBLIC_ROUTES) if (!publicRouter.PUBLIC_ROUTES.includes(r)) publicRouter.PUBLIC_ROUTES.push(r);
  app.get('/.well-known/oauth-authorization-server', v080.wellKnown.server);
  app.get('/.well-known/oauth-protected-resource', v080.wellKnown.resource);
  app.get('/.well-known/oauth-protected-resource/api/mcp', v080.wellKnown.resource);
  app.use('/api/oauth', v080.oauthOpen);
  app.use('/api/oauth', v080.oauthMine);
  app.use('/api/integration', v080.integration);
  app.use('/api/imports', v080.imp);
  app.use('/api/webhooks', v080.hooks);
  app.use('/api/api-tokens', v080.tokens);
  app.use('/api/college', v080.college);
  app.use('/api/mails', v080.forMail);
  // 0.9.0 : export et import de la configuration (CP-005, E62).
  app.use('/api/config-transfer', require('./routes/config-transfer'));
  const v070 = require('./routes/releve-circuits-stats');
  app.use('/api/mails', v070.forMail);
  app.use('/api/intake', v070.releve);
  app.use('/api/circuits', v070.circ);
  app.use('/api/proposal-rules', v070.rules);
  app.use('/api/stats', v070.st);
  app.use('/api/gdpr/retention-run', v070.ret);
  app.use('/api/contacts', v070.contactExport);
  app.use('/api/saved-filters', require('./routes/lot-favoris-rgpd').filters);
  app.use('/api/gdpr', require('./routes/lot-favoris-rgpd').rgpd);
  app.use('/api/dashboard', require('./routes/dashboard'));
  app.use('/api/outgoing', require('./routes/outgoing').router);
  app.use('/api/letter-templates', require('./routes/outgoing').tpl);
  app.use('/api/outgoing-settings', require('./routes/outgoing').settings);
  app.use('/api/substitutions', require('./routes/substitutions'));
  app.use('/api/mails', require('./routes/messages').forMail);
  app.use('/api/message-templates', require('./routes/messages').tpl);
  app.use('/api/settings/mail', require('./routes/messages').settings);
  app.use('/api/settings/security', require('./routes/securite'));
  app.use('/api/mails', require('./routes/tasks').forMail);
  app.use('/api/tasks', require('./routes/tasks').mine);
  app.use('/api/holidays', require('./routes/deadlines').holidays);
  app.use('/api/deadline-settings', require('./routes/deadlines').settings);
  app.use('/api/mails', require('./routes/deadlines').due);
  app.use('/api/jobs', require('./routes/deadlines').jobs);
  app.use('/api/search', require('./routes/mail-export').searchRouter);
  app.use('/api/mails', require('./routes/mail-confidentiality'));
  app.use('/api/mails', require('./routes/mail-transfer'));
  app.use('/api/mails', require('./routes/mail-attribution'));
  app.use('/api/mails', require('./routes/mail-processing'));
  app.use('/api/services', require('./routes/service-members'));
  app.use('/api/contacts', require('./routes/contacts-extra'));
  for (const [mount, router] of Object.entries(require('./routes/resources').RESOURCES)) app.use(mount, router);
  app.use('/api/users', require('./routes/users'));
  app.use('/api/pieces', require('./routes/pieces'));
  app.use('/api/consultations', require('./routes/consultations'));
  app.use('/api/tickets', require('./routes/tickets'));
  app.use('/api/faq', require('./routes/faq'));
  app.use('/api/notifications', require('./routes/notifications'));
  app.use('/api/settings', require('./routes/settings'));

  const { handleRpc } = require('./mcp');
  const mcpLimiter = rateLimit({
    windowMs: 60 * 1000, limit: Number(process.env.MCP_RATE_MAX || 60), standardHeaders: true, legacyHeaders: false,
    keyGenerator: (req) => `u${req.user.id}`, handler: (req, res) => fail(res, req, 429, 'TOO_MANY'),
  });
  app.post('/api/mcp', mcpAuth, mcpLimiter, async (req, res, next) => {
    try {
      const out = await handleRpc(req.body || {}, { user: req.user, version: VERSION });
      if (out === null) return res.status(202).end();
      res.json(out);
    } catch (e) { next(e); }
  });

  const { buildOpenApi } = require('./openapi');
  app.get('/api/openapi.json', authMiddleware, (req, res) => res.json(buildOpenApi(app, VERSION, publicRouter.PUBLIC_ROUTES)));

  app.use('/api', (req, res) => fail(res, req, 404, 'NOT_FOUND'));

  // Gestionnaire d'erreurs unique : code et libellé traduit, détail au journal seulement.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof AppError) return fail(res, req, err.status, err.code, err.details);
    if (err && err.type === 'entity.parse.failed') return fail(res, req, 400, 'BAD_JSON');
    if (err && err.type === 'entity.too.large') return fail(res, req, 413, 'PAYLOAD_TOO_LARGE');
    if (err && /FOREIGN KEY constraint failed/i.test(String(err.message))) return fail(res, req, 409, 'REFERENCE_INVALID');
    console.error('[ERREUR]', err && err.stack ? err.stack : err);
    fail(res, req, 500, 'INTERNAL');
  });

  return app;
}

module.exports = { buildApp, ok };
