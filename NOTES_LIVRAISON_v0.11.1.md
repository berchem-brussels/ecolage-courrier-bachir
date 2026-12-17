# Notes de livraison, version 0.11.1

Application courrier · version 0.11.1 · livrée le 16/12/2026

Correctif de la 0.11.0, qui a été installée et recettée sur NIXUS (618 contrôles conformes, un en échec) mais n'est pas publiée. L'archive 0.11.1 reprend tout le contenu de la 0.11.0 (voir `NOTES_LIVRAISON_v0.11.0.md` : menu, style et mode d'emploi du kit de Renaud, en-tête adaptatif, contraste AA, reprise des scripts de recette après la limite d'écritures).

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Noms lus par les lecteurs d'écran (E125, en partie) | À la recette de la 0.11.0, le menu de la personne se lisait « check Complet » : Ant Design donne à chaque icône un nom anglais, lu avec le libellé. Icônes cachées aux technologies d'assistance dans le menu latéral, « Trouver un écran », le menu de la personne et les composants du mode d'emploi ; choix actif dit « (choix actuel) » au lecteur d'écran. Tests : `entete.test.tsx`, `kit.test.tsx`, `aide.test.tsx` |
| Recette | `recette-v0110.mjs` : niveau de détail choisi selon celui du compte, noms lus dans les menus contrôlés, éléments comptés comme un lecteur d'écran, version lue dans `RECETTE_VERSION` ; `recette.mjs` attend la 0.11.1 |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs interface 0.11.1` : 4 contournements, détectés (`docs/SECURITE.md`) |
| Note de version | Entrée 0.11.1 : les lignes de la 0.11.0 et une ligne d'administration |
| Documentation | `ACCESSIBILITE.md` (FR, NL, EN) : limite E125 ; `docs/SECURITE.md` (section 0.11.1) |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E125 ouvert ; E122 et E123 clos après la recette de la 0.11.0 sur NIXUS), `DECISIONS.md` (action 81), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

- Les autres boutons à icône de l'application gardent le nom anglais de leur icône (E125, action 81) : chacun de ceux qui n'ont qu'une icône doit recevoir un nom en français, dans une version dédiée.
- Comme pour la 0.11.0 : contraste des fenêtres et des tiroirs (E124), relecture du néerlandais (action 79), points 5 à 8 de E115, chiffrement au repos, bascule PostgreSQL sur NIXUS (prochaine étape), reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Rien de nouveau par rapport à la 0.11.0 : aucune donnée personnelle nouvelle, aucun appel sortant, registre et durées inchangés.

## Migration, dépendances, construction

Aucune migration nouvelle (la `025_menu_parcours` est appliquée sur NIXUS depuis la 0.11.0). Aucune dépendance changée. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_11_1`, `backup`, `extract 0_11_1`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.

Sur le PC, avant la recette : recopier depuis l'archive (dossier `frontend/help-capture/`) `recette.mjs` et `recette-v0110.mjs` dans le dossier de recette, et donner l'adresse HTTP de l'instance dans `RECETTE_HTTP_URL`.

## Liste de contrôle après l'installation

1. `logs` : aucune migration, `API 0.11.1`.
2. `recette-tout.mjs` : dix-huit scripts conformes (623 contrôles attendus), 0 en échec.
3. Le bas du menu montre `v0.11.1`.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette sur NIXUS. Sur l'instance de démonstration, avec les limites de NIXUS : 615 contrôles conformes ; en échec, les six contrôles nginx de `recette-v093.mjs` (sans objet sur la démonstration) et un contrôle neuf du script du kit, corrigé puis rejoué seul (79 sur 79).

## Archive

`courrier-v0_11_1.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
