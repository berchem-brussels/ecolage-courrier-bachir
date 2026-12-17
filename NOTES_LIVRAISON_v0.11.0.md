# Notes de livraison, version 0.11.0

Application courrier · version 0.11.0 · livrée le 16/12/2026

Version d'interface : le kit de Renaud (courriel du 09/12/2026 relayé le 16/12/2026 : menu repris de Stega 7.2.57, style de la maquette SAGA 0.170.0, mode d'emploi de SAGA 0.172.0 et 0.173.0) appliqué aux normes du stack, et la reprise des scripts de recette après la limite d'écritures de l'instance, pour tous (E122). Le contrôle du kit (aucun défilement horizontal, contraste AA sur chaque écran, en clair et en sombre, à 360, 768 et 1280 px) a relevé des défauts anciens de l'en-tête et des couleurs, corrigés dans cette version (E123).

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Menu | Barre latérale claire ; groupes repliables avec une icône, un seul ouvert (celui de l'écran affiché) ; élément choisi sur fond teinté et trait vertical de la couleur de l'institution ; champ « Trouver un écran » (nom ou mot voisin, sans accents ni majuscules, Entrée, Échap) ; vues « Par thèmes » et « Par parcours » (rangement validé par le conducteur), gardées sur le compte (`ui_menu_view`) ; barre repliée en icônes, entrées au survol. Chaque personne ne voit que les écrans de ses rôles. `frontend/src/kit/menu.tsx`, `frontend/src/kit/SideMenu.tsx`, `frontend/src/kit/kit.css` |
| Mode d'emploi | Centre d'aide à deux colonnes : recherche, impression, « Ajouter une question » ; six parcours pas à pas ; fiches rangées comme le menu ; huit questions générales ; nouveautés et contact. Fiches : « Où le trouver » tiré du menu, procédures avec « Quand », étapes, résultat, « En cas de problème » ; procédure dépliée depuis un parcours ou une recherche ; `?topic=` ; impression. Chacun ne voit que les fiches et parcours de ses rôles (l'administrateur, tous). Panneau d'aide : renvois limités aux fiches des rôles. 33 captures par langue refaites, dont la nouvelle `help-menu` |
| Style | En-têtes de tableau `#fafafa` en gras, onglet actif en gras, sélecteurs remplis, cartes plus nettes |
| En-tête adaptatif (E123) | Selon sa largeur réelle : « Simple / Complet » et langue dans le menu de la personne, puis nom, libellés d'Aide et de Signaler, thème, étiquette d'environnement ; loupe sur téléphone. Aucun défilement horizontal de 360 à 1 920 px. `frontend/src/kit/header.ts` |
| Contraste AA (E123) | Jetons du thème (texte de description, rouge « danger »), étiquettes colorées, tableaux vides ; formulaires « en ligne » et carte Sécurité à 360 px. `npm run help:contrast` (nouveau) : 178 mesures, 0 défaut |
| Scripts de recette (E122) | Reprise après `429 TOO_MANY` posée une fois dans `session.mjs` pour tous les scripts ; connexion et déconnexion de `recette-tout.mjs` reprises ; reprises comptées au bilan. Scripts adaptés au menu repliable ; nouveau `recette-v0110.mjs` ; `recette-tout.mjs` : dix-huit scripts. `HELP_DEMO_LIMITES=1` pour rejouer la recette sur la démonstration avec les limites de NIXUS |
| Serveur | Migration `025_menu_parcours` ; préférence `ui_menu_view` (« themes » ou « journey ») dans `PUT /api/auth/preferences` et `GET /api/auth/me` |
| Note de version | Cinq lignes pour tous, deux lignes d'administration |
| Documentation | `docs/fonctionnel/menu.md` (nouveau), `docs/fonctionnel/aide.md` ; `ARCHITECTURE.md` et `ACCESSIBILITE.md` en FR, NL et EN ; README ; `docs/SECURITE.md` (section 0.11.0) ; référence régénérée |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E122 et E123 clos à la livraison, E124 ouvert), `DECISIONS.md` (choix de Claude, actions 78 à 80), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

- Contraste des fenêtres et des tiroirs ouverts depuis un écran (fiche d'un courrier, formulaires) : pas encore mesuré (E124, action 80).
- Textes néerlandais nouveaux (menu, parcours, questions générales, note) : écrits par Claude, à faire relire (action 79).
- Comme avant : points 5 à 8 de E115, chiffrement au repos, bascule PostgreSQL sur NIXUS (prochaine étape, action 77), reprise d'iCourrier, installation de production.

## Les trois questions RGPD

1. Donnée personnelle nouvelle : une préférence d'affichage par compte (organisation du menu), sans lien avec le courrier ; elle suit le sort du compte.
2. Appel sortant nouveau : aucun.
3. Registre et durées : inchangés.

## Migration, dépendances, construction

Migration `025_menu_parcours` : une colonne `ui_menu_view` ajoutée à `users`, vide par défaut (« Par thèmes »), avec une contrainte sur les deux valeurs permises. Aucune dépendance changée. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_11_0`, `backup`, `extract 0_11_0`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.

Sur le PC, avant la recette : recopier depuis l'archive (dossier `frontend/help-capture/`) dans le dossier de recette `session.mjs`, `recette.mjs`, `recette-tout.mjs`, `recette-agent.mjs`, `recette-v063.mjs`, `recette-v093.mjs` et `recette-v0110.mjs`, et donner l'adresse HTTP de l'instance dans `RECETTE_HTTP_URL`.

## Liste de contrôle après l'installation

1. `logs` : migration `025_menu_parcours` appliquée, `API 0.11.0`.
2. `recette-tout.mjs` : dix-huit scripts conformes (621 contrôles attendus), 0 en échec.
3. Le bas du menu montre `v0.11.0` ; le menu est clair, à groupes repliables.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette sur NIXUS (nginx, certificat, données de l'instance). La recette complète a été jouée sur l'instance de démonstration avec les limites de NIXUS : 613 contrôles conformes ; seuls les contrôles de nginx de `recette-v093.mjs` n'y ont pas de sens.

## Archive

`courrier-v0_11_0.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
