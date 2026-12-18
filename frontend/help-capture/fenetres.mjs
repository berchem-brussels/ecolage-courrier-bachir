/**
 * Fenêtres et tiroirs ouverts depuis un écran (0.11.7, E124, action 92) : fiche d'un courrier et ses fenêtres, fiche d'un contact,
 * d'un courrier sortant et d'un ticket, formulaires de création, fenêtres du menu de la personne et confirmations.
 * Catalogue commun à la mesure du contraste sur la démonstration (contraste.spec.ts) et au contrôle sur l'instance (recette-v0117.mjs).
 * Rien n'y écrit : chaque fenêtre est ouverte depuis son écran puis abandonnée en quittant l'écran (aucun bouton de la fenêtre n'est
 * cliqué, ni « Enregistrer », ni « Oui », ni « Annuler »). Libellés en français : le compte qui mesure est en français.
 *
 * Chaque entrée : { id, nom, ecran, genre, ouvrir(page, aller) } ; aller(chemin) ouvre un écran de l'application ; ouvrir rend le
 * sélecteur de la fenêtre ouverte (la dernière visible). genre : « tiroir », « fenêtre » ou « confirmation ». instance:false : jamais
 * ouverte sur une instance (une erreur de clic y aurait un effet réel) ; facultative:true : absente si le compte ou les données ne la
 * permettent pas, ce qui est dit sans échec.
 */

export const TIROIR = '.ant-drawer-content-wrapper:visible';
export const FENETRE = '.ant-modal-content:visible';
export const BULLE = '.ant-popconfirm:visible';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Attend la fenêtre et la fin de son animation (une fenêtre qui s'ouvre est encore transparente). */
async function attendre(page, selecteur) {
  await page.locator(selecteur).last().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForFunction((s) => {
    const css = s.replace(/:visible/g, '');
    const els = [...document.querySelectorAll(css)].filter((e) => e.getClientRects().length > 0);
    const el = els[els.length - 1];
    if (!el) return false;
    for (let e = el; e; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 1) return false;
    return !el.closest('.ant-zoom-enter, .ant-zoom-appear, .ant-move-up-enter, .ant-move-up-appear, .ant-drawer-panel-motion-right-enter, .ant-drawer-panel-motion-right-appear');
  }, selecteur, { timeout: 15000 });
  await pause(300);
  return selecteur;
}

const premiereLigne = async (page) => {
  const row = page.locator('.ant-table-row').first();
  await row.waitFor({ timeout: 20000 });
  return row;
};

const enTete = (page) => page.locator('.page-header .ant-btn-primary').first();

async function fiche(page, aller, ligne = 0, ecran = '/registre') {
  if (ligne === 0) await aller(ecran);
  await premiereLigne(page);
  await page.locator('.ant-table-row').nth(ligne).click();
  await page.locator('.ant-drawer [data-fiche="complete"]').first().waitFor({ state: 'attached', timeout: 20000 });
  return attendre(page, TIROIR);
}

/**
 * Fenêtre ouverte depuis la fiche d'un courrier : le premier courrier du registre peut ne pas la proposer (courrier annulé, transféré,
 * confidentiel, comme ceux que les scripts de recette laissent). Le registre est filtré sur les courriers enregistrés, puis sur ceux en
 * traitement, et les huit premiers de chaque liste sont essayés jusqu'à en trouver un qui montre le bouton.
 */
async function depuisFiche(page, aller, bouton) {
  for (const ecran of ['/registre?statut=enregistre', '/registre?statut=en_traitement']) {
    for (let i = 0; i < 8; i += 1) {
      try { await fiche(page, aller, i, ecran); } catch { break; }
      const cible = page.locator(TIROIR).last().getByRole('button', { name: bouton });
      if (await cible.count()) { await cible.first().click(); return attendre(page, FENETRE); }
      await page.keyboard.press('Escape');
      await page.locator(TIROIR).last().waitFor({ state: 'hidden', timeout: 10000 }).catch(() => null);
      if (i + 1 >= await page.locator('.ant-table-row').count()) break;
    }
  }
  throw new Error(`aucun des premiers courriers enregistrés ou en traitement ne propose « ${bouton} »`);
}

async function menuPersonne(page, aller, libelle) {
  await aller('/registre');
  await page.locator('header .ant-dropdown-trigger').last().click();
  await page.locator('.ant-dropdown:not(.ant-dropdown-hidden) .ant-dropdown-menu-item').filter({ hasText: libelle }).first().click();
  return attendre(page, FENETRE);
}

export const FENETRES = [
  { id: 'fiche', nom: 'Fiche d’un courrier', ecran: '/registre', genre: 'tiroir', ouvrir: (page, aller) => fiche(page, aller) },
  { id: 'fiche-lien', nom: 'Fiche d’un courrier, « Ajouter un lien »', ecran: '/registre', genre: 'fenêtre', facultative: true,
    ouvrir: (page, aller) => depuisFiche(page, aller, 'Ajouter un lien') },
  { id: 'fiche-transfert', nom: 'Fiche d’un courrier, « Transférer à l’autre entité »', ecran: '/registre', genre: 'fenêtre', facultative: true,
    ouvrir: (page, aller) => depuisFiche(page, aller, 'Transférer à l’autre entité') },
  { id: 'contact', nom: 'Fiche d’un contact', ecran: '/contacts', genre: 'tiroir',
    ouvrir: async (page, aller) => {
      await aller('/contacts');
      await (await premiereLigne(page)).getByRole('button', { name: 'Fiche', exact: true }).first().click();
      return attendre(page, TIROIR);
    } },
  { id: 'contact-nouveau', nom: 'Nouveau contact', ecran: '/contacts', genre: 'fenêtre',
    ouvrir: async (page, aller) => { await aller('/contacts'); await enTete(page).click(); return attendre(page, FENETRE); } },
  { id: 'sortant-nouveau', nom: 'Nouveau courrier sortant', ecran: '/sortant', genre: 'tiroir',
    ouvrir: async (page, aller) => { await aller('/sortant'); await enTete(page).click(); return attendre(page, TIROIR); } },
  { id: 'sortant-fiche', nom: 'Fiche d’un courrier sortant', ecran: '/sortant', genre: 'tiroir', facultative: true,
    ouvrir: async (page, aller) => { await aller('/sortant'); await (await premiereLigne(page)).click(); return attendre(page, TIROIR); } },
  { id: 'ticket', nom: 'Fiche d’un ticket', ecran: '/tickets', genre: 'tiroir', facultative: true,
    ouvrir: async (page, aller) => { await aller('/tickets'); await (await premiereLigne(page)).click(); return attendre(page, TIROIR); } },
  { id: 'utilisateur-nouveau', nom: 'Nouvel utilisateur', ecran: '/admin/utilisateurs', genre: 'fenêtre',
    ouvrir: async (page, aller) => { await aller('/admin/utilisateurs'); await enTete(page).click(); return attendre(page, FENETRE); } },
  { id: 'utilisateur-desactiver', nom: 'Confirmation « Désactiver » un compte', ecran: '/admin/utilisateurs', genre: 'confirmation',
    ouvrir: async (page, aller) => {
      await aller('/admin/utilisateurs');
      await premiereLigne(page);
      await page.getByRole('button', { name: 'Désactiver', exact: true }).last().click();
      return attendre(page, BULLE);
    } },
  { id: 'service-nouveau', nom: 'Nouveau service', ecran: '/admin/services', genre: 'fenêtre',
    ouvrir: async (page, aller) => { await aller('/admin/services'); await enTete(page).click(); return attendre(page, FENETRE); } },
  { id: 'type-nouveau', nom: 'Nouveau type de courrier', ecran: '/admin/types', genre: 'fenêtre',
    ouvrir: async (page, aller) => { await aller('/admin/types'); await enTete(page).click(); return attendre(page, FENETRE); } },
  { id: 'circuit-nouveau', nom: 'Nouveau circuit de validation', ecran: '/admin/circuits', genre: 'fenêtre',
    ouvrir: async (page, aller) => {
      await aller('/admin/circuits');
      await page.getByRole('button', { name: 'Nouveau circuit', exact: true }).first().click();
      return attendre(page, FENETRE);
    } },
  { id: 'jeton-nouveau', nom: 'Nouveau jeton d’application', ecran: '/admin/connecteurs', genre: 'fenêtre',
    ouvrir: async (page, aller) => {
      await aller('/admin/connecteurs');
      await page.getByRole('tab', { name: 'Jetons d’application' }).click();
      await page.getByRole('button', { name: 'Nouveau jeton', exact: true }).first().click();
      return attendre(page, FENETRE);
    } },
  { id: 'signaler', nom: 'Signaler (ticket)', ecran: 'en-tête', genre: 'fenêtre',
    ouvrir: async (page, aller) => { await aller('/registre'); await page.locator('header button[aria-label="Signaler"]').click(); return attendre(page, FENETRE); } },
  { id: 'raccourcis', nom: 'Raccourcis clavier', ecran: 'menu de la personne', genre: 'fenêtre', ouvrir: (page, aller) => menuPersonne(page, aller, 'Raccourcis clavier') },
  { id: 'notifications', nom: 'Notifications par courriel', ecran: 'menu de la personne', genre: 'fenêtre', ouvrir: (page, aller) => menuPersonne(page, aller, 'Notifications par courriel') },
  { id: 'mot-de-passe', nom: 'Changer mon mot de passe', ecran: 'menu de la personne', genre: 'fenêtre', ouvrir: (page, aller) => menuPersonne(page, aller, 'Changer mon mot de passe') },
  { id: 'rgpd-appliquer', nom: 'Confirmation « Appliquer la conservation »', ecran: '/rgpd', genre: 'confirmation', instance: false,
    ouvrir: async (page, aller) => {
      await aller('/rgpd');
      await page.getByRole('tab', { name: 'Conservation' }).click();
      await page.getByRole('button', { name: 'Appliquer maintenant' }).click();
      return attendre(page, '.ant-modal-confirm .ant-modal-content:visible');
    } },
];

/** Marque la fenêtre ouverte (la dernière visible) pour la mesurer seule : axe-core reçoit un sélecteur CSS, pas un sélecteur Playwright. */
export async function marquer(page, selecteur) {
  await page.evaluate(() => document.querySelectorAll('[data-mesure]').forEach((e) => e.removeAttribute('data-mesure')));
  await page.locator(selecteur).last().evaluate((el) => el.setAttribute('data-mesure', '1'));
  return '[data-mesure="1"]';
}

/**
 * Contraste de chaque texte de la fenêtre, sans axe-core (le poste de recette n'a que Playwright) : couleur du texte posée sur le fond
 * composé de ses ancêtres, rapport WCAG 2.1, seuil 4,5:1 ou 3:1 pour un grand texte. Les commandes inactives sont exemptées (WCAG 1.4.3).
 */
export function contrasteTextes(page, selecteur) {
  return page.locator(selecteur).last().evaluate((root) => {
    const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
    const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
    const lum = (c) => { const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const page0 = parse(getComputedStyle(document.body).backgroundColor);
    const background = (el) => {
      const layers = [];
      for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
      let base = page0 && page0.a >= 1 ? page0 : { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i -= 1) base = over(layers[i], base);
      return base;
    };
    const inactive = (el) => !!el.closest('[disabled], [aria-disabled="true"], .ant-btn-disabled, .ant-select-disabled, .ant-input-disabled, .ant-picker-disabled, .ant-checkbox-wrapper-disabled, .ant-radio-wrapper-disabled, .ant-radio-button-wrapper-disabled, .ant-switch-disabled, .ant-tabs-tab-disabled');
    const out = [];
    const seen = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.nodeValue || '').trim();
      const el = n.parentElement;
      if (!text || !el || seen.has(el) || inactive(el)) continue;
      seen.add(el);
      if (el.getClientRects().length === 0 || el.closest('[aria-hidden="true"], .ant-select-selection-placeholder')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const bg = background(el);
      const fg = over(parse(cs.color) || { r: 0, g: 0, b: 0, a: 1 }, bg);
      const [hi, lo] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const ratio = Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
      const size = parseFloat(cs.fontSize); const bold = Number(cs.fontWeight) >= 700;
      const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      out.push({ text: text.slice(0, 40), ratio, need, color: cs.color });
    }
    return out;
  });
}
