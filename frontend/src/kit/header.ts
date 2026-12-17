/**
 * En-tête adaptatif (0.11.0, contrôle du kit de Renaud : aucun défilement horizontal à 360, 768 et 1280 px). Depuis la 0.1.0, l'en-tête
 * gardait tous ses éléments jusqu'à 992 px : sous environ 1 300 px de largeur utile, il débordait ou écrasait le champ de recherche.
 * La largeur utile est celle de la fenêtre moins la barre latérale (230 px dépliée, 80 px repliée, rien sur téléphone). Les seuils
 * viennent des largeurs mesurées des éléments (français et néerlandais), avec une marge ; un élément qui quitte l'en-tête passe dans
 * le menu de la personne (niveau de détail, langue, thème) ou garde son icône (Aide, Signaler, recherche).
 */
export interface HeaderFit {
  /** « Simple / Complet » et la langue dans l'en-tête ; sinon dans le menu de la personne. */
  modeLang: boolean;
  /** Nom de la personne à côté de son avatar. */
  name: boolean;
  /** Libellés « Aide » et « Signaler » ; sinon l'icône seule (le nom reste pour le lecteur d'écran). */
  labels: boolean;
  /** Bascule clair / sombre dans l'en-tête ; sinon dans le menu de la personne. */
  theme: boolean;
  /** Étiquette d'environnement (acceptance, test). */
  tag: boolean;
  /** Champ de recherche ; sinon une loupe qui l'ouvre. */
  searchBox: boolean;
}

/** Largeur utile minimale de chaque élément, du plus large au plus étroit à retirer, étiquette d'environnement comprise. */
export const HEADER_ROOM = { modeLang: 1300, name: 1080, labels: 920, theme: 820, tag: 780, searchBox: 560 } as const;
/** Place de l'étiquette d'environnement (185 px mesurés, plus l'espace) : sans elle (production), les autres éléments restent plus longtemps. */
export const TAG_ROOM = 200;

export function headerFit(room: number, withTag = true): HeaderFit {
  const r = withTag ? room : room + TAG_ROOM;
  return {
    modeLang: r >= HEADER_ROOM.modeLang,
    name: r >= HEADER_ROOM.name,
    labels: r >= HEADER_ROOM.labels,
    theme: r >= HEADER_ROOM.theme,
    tag: withTag && room >= HEADER_ROOM.tag,
    searchBox: room >= HEADER_ROOM.searchBox,
  };
}

/** Largeur utile de l'en-tête : fenêtre moins la barre latérale. */
export const headerRoom = (viewport: number, mobile: boolean, collapsed: boolean) => viewport - (mobile ? 0 : collapsed ? 80 : 230);
