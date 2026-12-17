/**
 * Session partagée des scripts de recette (version 0.6.2). Lancés un par un, les six scripts ouvraient chacun une session du compte
 * de recette : avec les comptes de test qu'ils créent, ils dépassaient la limite de 15 connexions par quart d'heure (E96).
 * `recette-tout.mjs` ouvre une seule session, la passe aux scripts par la variable RECETTE_SESSION (en mémoire, jamais dans un
 * fichier), puis la ferme. Un script lancé seul, sans cette variable, se connecte comme avant.
 *
 * 0.11.0 (E122) : l'instance limite les écritures à 120 par minute et par adresse. Enchaînés dans la même minute, les scripts
 * l'atteignent et reçoivent `429 TOO_MANY`, qui n'est pas un résultat. `guardWriteLimit` pose sur le contexte du navigateur une
 * reprise unique, valable pour tous les scripts et toutes leurs identités : une écriture vers l'API (tout sauf GET et HEAD) qui reçoit
 * 429 attend la fin de la fenêtre annoncée par l'instance (`ratelimit-reset` ou `retry-after`, 1 à 65 s), puis est rejouée une fois.
 * Les lectures passent sans intervention (limite de 3 000 par minute, jamais atteinte ; les téléchargements ne sont pas touchés), de même
 * qu'une écriture envoyée volontairement sans cookie.
 * `reuseSession` la pose toujours, que la session partagée serve ou non.
 */

const guarded = new WeakSet();
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Délai d'attente annoncé par une réponse 429, borné entre 1 et 65 secondes (60 si l'instance n'en dit rien). */
export function waitSeconds(headers = {}) {
  const raw = Number(headers['ratelimit-reset'] ?? headers['retry-after']);
  return Number.isFinite(raw) && raw > 0 ? Math.min(Math.max(Math.ceil(raw), 1), 65) : 60;
}

/** Pose la reprise après la limite d'écritures sur un contexte (une seule fois par contexte). */
export async function guardWriteLimit(ctx, base, log = (line) => console.log(line)) {
  if (!ctx || guarded.has(ctx)) return;
  guarded.add(ctx);
  const prefix = `${String(base).replace(/\/$/, '')}/api/`;
  await ctx.route((url) => url.href.startsWith(prefix), async (route) => {
    const request = route.request();
    const method = request.method();
    if (method === 'GET' || method === 'HEAD') return route.fallback();
    // Une requête envoyée volontairement sans cookie (essai « sans identité ») passe sans intervention : rejouée par Playwright,
    // elle recevrait les cookies du contexte et changerait de sens (403 au lieu de 401, constaté sur l'instance de démonstration).
    if (!('cookie' in (await request.allHeaders())) && (await ctx.cookies(request.url())).length > 0) return route.fallback();
    let response;
    try {
      response = await route.fetch({ maxRedirects: 0, timeout: 180000 });
    } catch {
      return route.continue().catch(() => {});
    }
    if (response.status() === 429) {
      const wait = waitSeconds(response.headers());
      log(`  (limite d'écritures de l'instance atteinte : ${method} ${new URL(request.url()).pathname} rejoué dans ${wait} s)`);
      await pause((wait + 1) * 1000);
      try {
        response = await route.fetch({ maxRedirects: 0, timeout: 180000 });
      } catch {
        return route.continue().catch(() => {});
      }
    }
    return route.fulfill({ response });
  });
}

/**
 * 0.11.3 (E127) : appel envoyé depuis la page sans cookie (essai « sans identité » : routes d'intégration, OAuth, connecteur MCP).
 * `guardWriteLimit` le laisse passer sans intervention (rejoué par Playwright, il recevrait les cookies du contexte) : un `429` de la
 * limite d'écritures arrivait donc tel quel au contrôle (recette de la 0.11.2 sur NIXUS). Ici, l'appel lui-même attend la fenêtre annoncée
 * puis se rejoue une fois, toujours sans cookie. Renvoie { status, type, challenge, body } ; `body` est le JSON de la réponse, ou null.
 * `send` : { method, url, headers, payload } ; `payload` est déjà un texte (JSON ou formulaire) ou absent.
 */
export async function bareFetch(page, send, log = (line) => console.log(line)) {
  const once = () => page.evaluate(async ({ method, url, headers, payload }) => {
    const r = await fetch(url, { method, headers: headers || {}, credentials: 'omit', redirect: 'manual', body: payload === undefined ? undefined : payload });
    const type = r.headers.get('content-type') || '';
    return {
      status: r.status, type: r.type, challenge: r.headers.get('www-authenticate') || '',
      limit: { 'ratelimit-reset': r.headers.get('ratelimit-reset'), 'retry-after': r.headers.get('retry-after') },
      body: /json/.test(type) ? await r.json().catch(() => null) : null,
    };
  }, send);
  let r = await once();
  if (r.status === 429) {
    const wait = waitSeconds(Object.fromEntries(Object.entries(r.limit).filter(([, v]) => v !== null)));
    log(`  (limite de l'instance atteinte : ${send.method} ${new URL(send.url, 'http://x').pathname} sans session, rejoué dans ${wait} s)`);
    await pause((wait + 1) * 1000);
    r = await once();
  }
  const { limit, ...out } = r;
  return out;
}

/**
 * 0.11.3 (E128) : attend que la fiche d'un courrier ouverte dans un tiroir soit relue par le serveur (repère `data-fiche="complete"`
 * de MailDrawer), au lieu d'une pause fixe. Sur NIXUS en PostgreSQL, la fiche a mis plus de 1,5 s : le script lisait une fiche partielle.
 * Renvoie true si la fiche est complète dans le délai, false sinon (le contrôle qui suit échoue alors avec ce qu'il voit).
 */
export async function ficheChargee(page, timeout = 20000) {
  return page.locator('.ant-drawer [data-fiche="complete"]').first().waitFor({ state: 'attached', timeout }).then(() => true, () => false);
}

/** Pose la session partagée dans le contexte si elle vaut pour ce compte ; renvoie true si elle est valide. */
export async function reuseSession(ctx, base, email) {
  await guardWriteLimit(ctx, base);
  const raw = process.env.RECETTE_SESSION;
  if (!raw || !email || email !== process.env.RECETTE_USER) return false;
  try {
    await ctx.addCookies(JSON.parse(raw));
    const r = await ctx.request.get(`${base}/api/auth/me`);
    return r.status() === 200;
  } catch { return false; }
}

/**
 * Entrées du menu latéral, groupe par groupe (0.11.0, kit de Renaud) : un seul groupe est ouvert à la fois et les entrées d'un groupe
 * n'entrent dans la page qu'à sa première ouverture. On ouvre donc chaque groupe l'un après l'autre, puis on rouvre celui de départ.
 * Renvoie { « nom du groupe » : [« entrée », …] } dans l'ordre du menu.
 */
export async function menuEntries(page) {
  const groups = page.locator('.app-nav > .ant-menu-submenu');
  const n = await groups.count();
  const start = await page.locator('.app-nav > .ant-menu-submenu-open > .ant-menu-submenu-title').first().innerText().catch(() => '');
  const out = {};
  for (let i = 0; i < n; i += 1) {
    const title = groups.nth(i).locator(':scope > .ant-menu-submenu-title');
    if ((await title.getAttribute('aria-expanded')) !== 'true') await title.click();
    await page.waitForFunction((k) => document.querySelectorAll('.app-nav > .ant-menu-submenu')[k]?.classList.contains('ant-menu-submenu-open'), i);
    out[(await title.innerText()).trim()] = (await groups.nth(i).locator('.ant-menu-item').allTextContents()).map((s) => s.trim());
  }
  if (start) {
    const back = page.locator('.app-nav > .ant-menu-submenu > .ant-menu-submenu-title', { hasText: start.trim() }).first();
    if ((await back.getAttribute('aria-expanded')) !== 'true') await back.click();
  }
  return out;
}
