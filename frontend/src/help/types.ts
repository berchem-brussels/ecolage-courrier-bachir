/**
 * Schéma des fiches d'aide (standard v3.3, section 13.1) : une fiche par écran, FR et NL côte à côte.
 * Dans les textes : {{clé}} affiche le libellé réel de l'interface, [[n]] le repère n de la capture, **texte** le gras.
 * Les rôles sont ceux de l'application : le rôle global « admin » et les rôles par entité.
 */
export interface L { fr: string; nl: string }

export type Role = 'agent' | 'chef_service' | 'secretariat' | 'gestionnaire' | 'auditeur' | 'admin';
export const ROLES: Role[] = ['agent', 'chef_service', 'secretariat', 'gestionnaire', 'auditeur', 'admin'];
/** Clé de traduction du nom d'un rôle : « admin » est le rôle global, les autres sont des rôles par entité. */
export const roleKey = (r: Role) => (r === 'admin' ? 'users.role.admin' : `role.${r}`);

export interface ShotAction { click?: string; clickSel?: string; scroll?: string; fill?: { sel: string; value: string }; wait?: number }

/** Capture produite par le script help-capture (version 0.2.8) : jamais à la main. */
export interface Shot {
  id: string;
  path: string;
  actions?: ShotAction[];
  clip?: 'page' | 'modal' | 'drawer';
  /** Repère : sélecteur CSS ; `text` (clé de traduction) retient, parmi les éléments trouvés, celui qui porte ce libellé. */
  marks?: { sel: string; text?: string }[];
  caption: L;
}

export interface Procedure {
  /** Identifiant stable (0.11.0) ; à défaut, tiré du titre français (procId). Sert aux parcours pas à pas et aux liens. */
  id?: string;
  title: L;
  when: L;
  steps: L[];
  result: L;
  errors?: { problem: L; solution: L }[];
  roles?: Role[];
  shots?: string[];
}

export interface HelpTopic {
  id: string;
  path: string;
  group: 'main' | 'admin' | 'help';
  titleKey: string;
  roles: Role[];
  purpose: L;
  /** Où trouver l'écran (0.11.0). Pour un écran du menu, il est tiré du menu lui-même (kit/menu.tsx) ; à écrire seulement pour un écran
   *  hors du menu. */
  where?: L;
  layout: L[];
  overviewShot?: string;
  procedures: Procedure[];
  faq: { q: L; a: L }[];
  seeAlso: string[];
  shots: Shot[];
}

/** Identifiant d'une procédure : le sien, sinon son titre français sans accents ni ponctuation (« retrouver-un-courrier »). */
export const procId = (p: Procedure) => p.id || p.title.fr.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Parcours pas à pas (0.11.0, kit de Renaud) : un enchaînement de procédures de plusieurs fiches, pour un travail complet
 * (enregistrer le courrier du jour, traiter un courrier, mettre l'application en place…). Remplace les parcours de lecture par rôle.
 */
export interface Journey {
  id: string;
  title: L;
  roles: Role[];
  intro: L;
  steps: { topic: string; procedure?: string; text: L }[];
}
