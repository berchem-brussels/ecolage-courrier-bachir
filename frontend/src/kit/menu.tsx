/**
 * Menu de l'application (0.11.0, kit de Renaud repris de SAGA 0.173.0 et de Stega 7.2.57), adapté au courrier.
 * Une seule définition sert au menu latéral (vue « Par thèmes » et vue « Par parcours »), à la recherche « Trouver un écran » et
 * au mode d'emploi (« Où le trouver », rangement des fiches). Chaque écran n'apparaît qu'une fois dans chaque vue ; le groupe « Aide »
 * ferme le menu dans les deux vues. Les entrées restent filtrées par rôle avant tout rangement : un écran que la personne n'ouvre pas
 * n'est ni au menu ni proposé par la recherche (le serveur recontrôle chaque appel, standard v3.2, section 8.4).
 * Rangement « Par parcours » proposé par Claude et validé par le conducteur du projet le 16/12/2026.
 */
import { cloneElement, isValidElement, type ReactNode } from 'react';
import {
  AppstoreOutlined, InboxOutlined, SendOutlined, BarChartOutlined, SettingOutlined, QuestionCircleOutlined, ForkOutlined,
  CheckSquareOutlined, LineChartOutlined, ToolOutlined, DashboardOutlined, FolderOpenOutlined, SwapOutlined, HomeOutlined,
  FormOutlined, BookOutlined, AuditOutlined, ContactsOutlined, PrinterOutlined, SafetyCertificateOutlined, TeamOutlined,
  NumberOutlined, ApartmentOutlined, TagsOutlined, ImportOutlined, ApiOutlined, CustomerServiceOutlined, EyeOutlined, NodeIndexOutlined,
} from '@ant-design/icons';

/** Ce que la personne peut ouvrir, d'après ses rôles. */
export interface MenuCaps {
  isAdmin: boolean;
  treats: boolean;          // registre ou agent / responsable de service dans une entité
  keepsRegister: boolean;   // secrétariat ou gestionnaire du registre
  audits: boolean;          // auditeur d'une entité
  managesTypes: boolean;    // administrateur ou gestionnaire du registre
  seesStats: boolean;       // administrateur, auditeur, secrétariat ou gestionnaire
}

export type ThemeKey = 'g-mon-travail' | 'g-reception' | 'g-envoi' | 'g-suivi' | 'g-administration' | 'g-aide';
export type JourneyKey = 'j-recevoir' | 'j-repartir' | 'j-traiter' | 'j-repondre' | 'j-suivre' | 'j-parametrer';
export type MenuView = 'themes' | 'journey';

export interface MenuEntry {
  path: string;
  labelKey: string;
  icon: ReactNode;
  theme: ThemeKey;
  journey: JourneyKey | 'g-aide';
  show: (c: MenuCaps) => boolean;
  /** Mots voisins pour « Trouver un écran », en français et en néerlandais, sans accents. */
  words: string;
}

export const HELP_GROUP_KEY: ThemeKey = 'g-aide';

/** Groupes de la vue « Par thèmes », dans l'ordre du menu. */
export const THEMES: { key: ThemeKey; labelKey: string; icon: ReactNode }[] = [
  { key: 'g-mon-travail', labelKey: 'nav.group.work', icon: <AppstoreOutlined /> },
  { key: 'g-reception', labelKey: 'nav.group.reception', icon: <InboxOutlined /> },
  { key: 'g-envoi', labelKey: 'nav.group.sending', icon: <SendOutlined /> },
  { key: 'g-suivi', labelKey: 'nav.group.follow', icon: <BarChartOutlined /> },
  { key: 'g-administration', labelKey: 'nav.group.admin', icon: <SettingOutlined /> },
  { key: 'g-aide', labelKey: 'nav.group.help', icon: <QuestionCircleOutlined /> },
];

/** Groupes de la vue « Par parcours » (validés le 16/12/2026), puis le groupe « Aide ». */
export const JOURNEY: { key: JourneyKey; labelKey: string; icon: ReactNode }[] = [
  { key: 'j-recevoir', labelKey: 'nav.journey.receive', icon: <InboxOutlined /> },
  { key: 'j-repartir', labelKey: 'nav.journey.distribute', icon: <ForkOutlined /> },
  { key: 'j-traiter', labelKey: 'nav.journey.treat', icon: <CheckSquareOutlined /> },
  { key: 'j-repondre', labelKey: 'nav.journey.answer', icon: <SendOutlined /> },
  { key: 'j-suivre', labelKey: 'nav.journey.follow', icon: <LineChartOutlined /> },
  { key: 'j-parametrer', labelKey: 'nav.journey.configure', icon: <ToolOutlined /> },
];

const always = () => true;

/** Toutes les entrées du menu, dans l'ordre de la vue par thèmes. */
export const MENU: MenuEntry[] = [
  { path: '/tableau-de-bord', labelKey: 'nav.dashboard', icon: <DashboardOutlined />, theme: 'g-mon-travail', journey: 'j-suivre', show: (c) => c.treats, words: 'accueil synthese chiffres retard echeance dashboard overzicht' },
  { path: '/bannettes', labelKey: 'nav.bannettes', icon: <FolderOpenOutlined />, theme: 'g-mon-travail', journey: 'j-repartir', show: (c) => c.treats, words: 'boite corbeille a traiter attribuer mon service moi copie favoris postbak bak' },
  { path: '/taches', labelKey: 'nav.tasks', icon: <CheckSquareOutlined />, theme: 'g-mon-travail', journey: 'j-traiter', show: (c) => c.treats, words: 'tache a faire rappel todo taak taken' },
  { path: '/suppleances', labelKey: 'nav.substitutions', icon: <SwapOutlined />, theme: 'g-mon-travail', journey: 'j-traiter', show: (c) => c.treats, words: 'absence remplacement conge vacances suppleant vervanging afwezigheid verlof' },
  { path: '/accueil', labelKey: 'nav.home', icon: <HomeOutlined />, theme: 'g-mon-travail', journey: 'j-suivre', show: (c) => !c.treats, words: 'accueil depart start welkom' },
  { path: '/a-enregistrer', labelKey: 'nav.inbox', icon: <InboxOutlined />, theme: 'g-reception', journey: 'j-recevoir', show: (c) => c.keepsRegister, words: 'file scan scanner depot fichier pdf releve courriel copieur scan bestand wachtrij' },
  { path: '/enregistrer', labelKey: 'nav.registration', icon: <FormOutlined />, theme: 'g-reception', journey: 'j-recevoir', show: (c) => c.keepsRegister, words: 'nouveau courrier encoder inscrire numero pli nieuwe brief inschrijven nummer' },
  { path: '/registre', labelKey: 'nav.register', icon: <BookOutlined />, theme: 'g-reception', journey: 'j-repartir', show: (c) => c.keepsRegister, words: 'registre entrees liste numero rechercher annuler attribuer register lijst zoeken' },
  { path: '/college', labelKey: 'nav.college', icon: <AuditOutlined />, theme: 'g-reception', journey: 'j-traiter', show: (c) => c.keepsRegister, words: 'college bureau permanent seance bos zitting' },
  { path: '/contacts', labelKey: 'nav.contacts', icon: <ContactsOutlined />, theme: 'g-reception', journey: 'j-traiter', show: (c) => c.keepsRegister, words: 'expediteur destinataire adresse bce organisation personne doublon afzender bestemmeling adres kbo' },
  { path: '/sortant', labelKey: 'nav.outgoing', icon: <SendOutlined />, theme: 'g-envoi', journey: 'j-repondre', show: (c) => c.treats, words: 'reponse lettre depart envoyer brouillon valider antwoord brief vertrek verzenden ontwerp' },
  { path: '/sortant/serie', labelKey: 'nav.outgoing_batch', icon: <PrinterOutlined />, theme: 'g-envoi', journey: 'j-repondre', show: (c) => c.keepsRegister, words: 'poste imprimer depot postal recommande reeks afdrukken postafgifte aangetekend' },
  { path: '/statistiques', labelKey: 'nav.stats', icon: <BarChartOutlined />, theme: 'g-suivi', journey: 'j-suivre', show: (c) => c.seesStats, words: 'chiffres rapport trimestriel delai graphique cijfers rapport kwartaal' },
  { path: '/consultations', labelKey: 'nav.consultations', icon: <AuditOutlined />, theme: 'g-suivi', journey: 'j-suivre', show: (c) => c.audits, words: 'journal audit lecture qui a vu logboek gelezen' },
  { path: '/rgpd', labelKey: 'nav.gdpr', icon: <SafetyCertificateOutlined />, theme: 'g-suivi', journey: 'j-suivre', show: (c) => c.isAdmin || c.audits, words: 'rgpd vie privee conservation anonymisation dpo article 30 avg privacy bewaring' },
  { path: '/admin/utilisateurs', labelKey: 'nav.users', icon: <TeamOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.isAdmin, words: 'compte agent role mot de passe personne gebruiker account rol wachtwoord' },
  { path: '/admin/registres', labelKey: 'nav.entities', icon: <NumberOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.isAdmin, words: 'entite cpas administration communale numerotation prefixe entiteit nummering' },
  { path: '/admin/services', labelKey: 'nav.services', icon: <ApartmentOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.isAdmin, words: 'service organigramme dienst organogram' },
  { path: '/admin/types', labelKey: 'nav.types', icon: <TagsOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.managesTypes, words: 'type delai modele lettre motif cloture accuse soort termijn sjabloon' },
  { path: '/admin/circuits', labelKey: 'nav.circuits', icon: <NodeIndexOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.managesTypes, words: 'visa circuit validation regle proposition visum goedkeuring' },
  { path: '/admin/parametres', labelKey: 'nav.settings', icon: <SettingOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.isAdmin, words: 'parametre reglage messagerie smtp connexion microsoft securite releve configuration instelling' },
  { path: '/admin/import', labelKey: 'nav.import', icon: <ImportOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.isAdmin, words: 'importer excel csv fichier agents services importeren bestand' },
  { path: '/admin/connecteurs', labelKey: 'nav.connectors', icon: <ApiOutlined />, theme: 'g-administration', journey: 'j-parametrer', show: (c) => c.isAdmin, words: 'api jeton webhook application mcp assistant token koppeling' },
  { path: '/help', labelKey: 'nav.help', icon: <QuestionCircleOutlined />, theme: 'g-aide', journey: 'g-aide', show: always, words: 'aide mode d emploi faq question help handleiding vraag' },
  { path: '/tickets', labelKey: 'nav.tickets', icon: <CustomerServiceOutlined />, theme: 'g-aide', journey: 'g-aide', show: always, words: 'signaler probleme incident bug support melden probleem' },
  { path: '/accessibility', labelKey: 'nav.accessibility', icon: <EyeOutlined />, theme: 'g-aide', journey: 'g-aide', show: always, words: 'accessibilite lecteur d ecran clavier contraste toegankelijkheid' },
];

export type Translate = (key: string) => string;
export type NavItem = { key: string; icon?: ReactNode; label: string };
export type NavGroup = { key: string; icon?: ReactNode; label: string; children: NavItem[] };

/** Capacités d'une personne d'après son profil (mêmes règles que les routes de l'interface ; le serveur recontrôle). */
export function capsOf(user: { user_role?: string; entity_roles?: { role: string }[] } | null | undefined, isAdmin: boolean): MenuCaps {
  const roles = (user?.entity_roles || []).map((r) => r.role);
  const keepsRegister = roles.some((r) => r === 'secretariat' || r === 'gestionnaire');
  const treats = keepsRegister || roles.some((r) => r === 'agent' || r === 'chef_service');
  const audits = roles.includes('auditeur');
  return { isAdmin, treats, keepsRegister, audits, managesTypes: isAdmin || roles.includes('gestionnaire'), seesStats: isAdmin || audits || keepsRegister };
}

/**
 * Ordre des écrans dans la vue « Par parcours », validé par le conducteur le 16/12/2026 (DECISIONS.md) : il suit le travail, et diffère
 * de l'ordre des thèmes dans « Répartir » (le registre avant les bannettes).
 */
export const JOURNEY_ORDER: string[] = [
  '/a-enregistrer', '/enregistrer',
  '/registre', '/bannettes',
  '/taches', '/suppleances', '/college', '/contacts',
  '/sortant', '/sortant/serie',
  '/tableau-de-bord', '/accueil', '/statistiques', '/consultations', '/rgpd',
  '/admin/utilisateurs', '/admin/registres', '/admin/services', '/admin/types', '/admin/circuits', '/admin/parametres', '/admin/import', '/admin/connecteurs',
  '/help', '/tickets', '/accessibility',
];

/**
 * Icône décorative (0.11.1) : une icône d'Ant Design porte un nom anglais (« appstore », « inbox »…) qui s'ajoutait au nom lu par un
 * lecteur d'écran (« inbox Réception du courrier ») ; le libellé suffit, l'icône est cachée aux technologies d'assistance.
 */
export const decorative = (icon: ReactNode): ReactNode => (isValidElement(icon) ? cloneElement(icon as React.ReactElement<{ 'aria-hidden'?: boolean }>, { 'aria-hidden': true }) : icon);

/** Groupes de la vue choisie pour ces capacités ; un groupe vide disparaît. */
export function navGroups(caps: MenuCaps, view: MenuView, t: Translate): NavGroup[] {
  const shown = MENU.filter((e) => e.show(caps));
  const entries = view === 'journey' ? [...shown].sort((a, b) => JOURNEY_ORDER.indexOf(a.path) - JOURNEY_ORDER.indexOf(b.path)) : shown;
  const item = (e: MenuEntry): NavItem => ({ key: e.path, icon: decorative(e.icon), label: t(e.labelKey) });
  const defs = view === 'journey'
    ? [...JOURNEY.map((j) => ({ key: j.key as string, labelKey: j.labelKey, icon: j.icon })), THEMES.find((g) => g.key === HELP_GROUP_KEY)!]
    : THEMES;
  return defs.map((g) => ({
    key: g.key, icon: decorative(g.icon), label: t(g.labelKey),
    children: entries.filter((e) => (view === 'journey' ? e.journey : e.theme) === g.key).map(item),
  })).filter((g) => g.children.length > 0);
}

/** Groupe de la vue par thèmes et groupe de la vue par parcours d'un écran du menu (mode d'emploi, « Où le trouver »). */
export function placeOf(path: string): { entry: MenuEntry; theme: { key: ThemeKey; labelKey: string }; journey: { key: string; labelKey: string } } | undefined {
  const entry = MENU.find((e) => e.path === path);
  if (!entry) return undefined;
  const theme = THEMES.find((g) => g.key === entry.theme)!;
  const journey = entry.journey === HELP_GROUP_KEY ? THEMES.find((g) => g.key === HELP_GROUP_KEY)! : JOURNEY.find((j) => j.key === entry.journey)!;
  return { entry, theme, journey };
}

const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** « Trouver un écran » : tous les mots dans le nom, le groupe ou les mots voisins ; un nom qui commence par le premier mot passe devant. */
export function findScreens(groups: NavGroup[], q: string): { key: string; label: string; group: string }[] {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const seen = new Set<string>();
  const all: { key: string; label: string; group: string; score: number }[] = [];
  for (const g of groups) for (const i of g.children) {
    if (seen.has(i.key)) continue;
    seen.add(i.key);
    const nl = norm(i.label);
    const hay = `${nl} ${norm(g.label)} ${MENU.find((e) => e.path === i.key)?.words || ''}`;
    if (!words.every((w) => hay.includes(w))) continue;
    all.push({ key: i.key, label: i.label, group: g.label, score: nl.startsWith(words[0]) ? 0 : words.every((w) => nl.includes(w)) ? 1 : 2 });
  }
  return all.sort((a, b) => a.score - b.score || a.label.localeCompare(b.label)).map(({ key, label, group }) => ({ key, label, group }));
}

export const groupOf = (groups: NavGroup[], key: string) => groups.find((g) => g.children.some((i) => i.key === key))?.key;

/** Entrée du menu de l'écran affiché : la clé la plus longue qui préfixe l'adresse (« /sortant/serie » avant « /sortant »). */
export function selectedKeyFor(pathname: string, keys: string[]): string {
  return keys.filter((k) => k === pathname || (k !== '/' && pathname.startsWith(`${k}/`))).sort((a, b) => b.length - a.length)[0] || pathname;
}
