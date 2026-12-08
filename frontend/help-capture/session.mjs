/**
 * Session partagée des scripts de recette (version 0.6.2). Lancés un par un, les six scripts ouvraient chacun une session du compte
 * de recette : avec les comptes de test qu'ils créent, ils dépassaient la limite de 15 connexions par quart d'heure (E96).
 * `recette-tout.mjs` ouvre une seule session, la passe aux scripts par la variable RECETTE_SESSION (en mémoire, jamais dans un
 * fichier), puis la ferme. Un script lancé seul, sans cette variable, se connecte comme avant.
 */

/** Pose la session partagée dans le contexte si elle vaut pour ce compte ; renvoie true si elle est valide. */
export async function reuseSession(ctx, base, email) {
  const raw = process.env.RECETTE_SESSION;
  if (!raw || !email || email !== process.env.RECETTE_USER) return false;
  try {
    await ctx.addCookies(JSON.parse(raw));
    const r = await ctx.request.get(`${base}/api/auth/me`);
    return r.status() === 200;
  } catch { return false; }
}
