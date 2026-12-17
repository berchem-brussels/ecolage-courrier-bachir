/**
 * Noms lus des icônes et des commandes à icône seule (E125, action 81, version 0.11.5 ; standard 12, accessibilité AA).
 *
 * Une icône d'Ant Design porte le rôle « img » et, par défaut, son nom anglais (« plus », « search », « download »…) : un lecteur d'écran
 * le lit seul, ou devant le libellé de la commande (« plus Nouveau courrier »). La règle, pour toute l'application et pour les composants
 * d'Ant Design eux-mêmes (calendrier, pagination, champ de recherche…) :
 *   - une icône qui garde son nom anglais par défaut est décorative : elle est cachée au lecteur d'écran, la commande se lit par son libellé ;
 *   - une icône à laquelle l'application donne un nom français (aria-label) porte un sens et reste lue ;
 *   - une commande d'Ant Design dont le seul nom était celui de son icône reçoit un nom français ou néerlandais, celui de sa bulle (title)
 *     quand elle en a une, sinon celui de la table ci-dessous. Ce nom suit la langue de la personne.
 * Le fournisseur de langue (I18nContext) applique la règle au chargement et à chaque ajout dans la page (MutationObserver).
 */

type Translate = (key: string) => string;

/** Commandes d'Ant Design sans libellé, nommées par leur classe ; la clé renvoie au dictionnaire (i18n.ts). */
const CONTROLS: [selector: string, key: string, replace?: boolean][] = [
  ['.ant-input-search-button', 'a11y.control.search'],
  ['.ant-input-clear-icon', 'a11y.control.clear'],
  ['.ant-picker-clear', 'a11y.control.clear'],
  ['.ant-table-filter-trigger', 'a11y.control.filter'],
  // rc-input-number nomme ses flèches en anglais (« Increase Value », « Decrease Value ») : le nom est remplacé.
  ['.ant-input-number-handler-up', 'a11y.control.increase', true],
  ['.ant-input-number-handler-down', 'a11y.control.decrease', true],
  // Bouton « plus d'onglets » d'une barre d'onglets trop étroite : son seul nom était l'icône « ellipsis ».
  ['.ant-tabs-nav-more', 'a11y.control.more_tabs'],
  // Fermeture d'un panneau, d'une fenêtre ou d'une notification : Ant Design la nomme d'après sa langue (« Fermer ») ; rc-notification
  // et un composant rendu hors de la langue d'Ant Design la nomment « Close ». Le nom vient ici du dictionnaire de l'application.
  ['.ant-drawer-close', 'common.close', true],
  ['.ant-modal-close', 'common.close', true],
  ['.ant-notification-notice-close', 'common.close', true],
];

/**
 * Éléments décoratifs d'Ant Design qui portent un nom anglais écrit en dur : la flèche entre les deux dates d'une période (« to ») ; les
 * deux champs de la période ont chacun leur nom. Ils sont cachés au lecteur d'écran.
 */
const DECORATIVE = ['.ant-picker-separator'];

/** Marque d'un nom posé ici : il est recalculé quand la langue change. */
const AUTO = 'data-nom-auto';

/** Une icône d'Ant Design dont le nom est encore son nom anglais par défaut (classe « anticon-<nom> »). */
export function hasDefaultName(icon: Element): boolean {
  const label = icon.getAttribute('aria-label');
  return !!label && icon.classList.contains(`anticon-${label}`);
}

/** Texte lu d'un élément : son contenu, sans les parties cachées au lecteur d'écran. */
function visibleText(el: Element): string {
  let out = '';
  el.childNodes.forEach((n) => {
    if (n.nodeType === 3) out += n.textContent || '';
    else if (n.nodeType === 1 && (n as Element).getAttribute('aria-hidden') !== 'true') out += visibleText(n as Element);
  });
  return out.trim();
}

/** Nom d'une commande hors de ce que pose ce module : aria-label, aria-labelledby, texte lu. */
function ownName(el: Element): string {
  if (el.hasAttribute(AUTO)) return visibleText(el);
  const labelled = el.hasAttribute('aria-labelledby') || ((el as HTMLButtonElement).labels?.length ?? 0) > 0;
  return (el.getAttribute('aria-label') || '').trim() || (labelled ? 'étiquette' : '') || visibleText(el);
}

const each = (root: ParentNode, selector: string, fn: (el: Element) => void) => {
  if (root instanceof Element && root.matches(selector)) fn(root);
  root.querySelectorAll(selector).forEach(fn);
};

/** Applique la règle dans `root` (la page entière ou ce qui vient d'y entrer). */
export function nameIcons(root: ParentNode, t: Translate): void {
  each(root, '.anticon[role="img"]', (icon) => {
    if (hasDefaultName(icon) && icon.getAttribute('aria-hidden') !== 'true') icon.setAttribute('aria-hidden', 'true');
  });
  for (const selector of DECORATIVE) each(root, selector, (el) => { if (el.getAttribute('aria-hidden') !== 'true') el.setAttribute('aria-hidden', 'true'); });
  for (const [selector, key, replace] of CONTROLS) {
    each(root, selector, (el) => {
      if (!replace && !el.hasAttribute(AUTO) && ownName(el)) return;
      const label = t(key);
      if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
      el.setAttribute(AUTO, '');
    });
  }
  // Toute autre commande restée sans nom (bouton de pagination…) prend le texte de sa bulle, sur elle ou sur son parent direct.
  each(root, 'button, [role="button"]', (el) => {
    if (!el.hasAttribute(AUTO) && ownName(el)) return;
    const title = (el.getAttribute('title') || el.parentElement?.getAttribute('title') || '').trim();
    if (!title) return;
    if (el.getAttribute('aria-label') !== title) el.setAttribute('aria-label', title);
    el.setAttribute(AUTO, '');
  });
}

/**
 * Applique la règle à tout le document, puis à chaque ajout. Renvoie la fonction qui arrête l'observation (changement de langue,
 * démontage). Les attributs posés ici ne sont pas ceux que React gère : un nouveau rendu ne les efface pas, un nouvel élément est repris.
 */
export function watchIconNames(doc: Document, t: Translate): () => void {
  if (!doc.body) return () => {};
  nameIcons(doc.body, t);
  if (typeof MutationObserver === 'undefined') return () => {};
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'childList') r.addedNodes.forEach((n) => { if (n.nodeType === 1) nameIcons(n as Element, t); });
      else if (r.target.nodeType === 1) nameIcons(r.target as Element, t);
    }
  });
  // Les attributs suivis : un nom d'icône rendu de nouveau, une bulle ou une classe qui change (pagination, champ vidé…).
  observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'title', 'class'] });
  return () => observer.disconnect();
}
