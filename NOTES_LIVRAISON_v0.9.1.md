# Notes de livraison, version 0.9.1

Application courrier · version 0.9.1 · livrée le 15/12/2026

Correctif de la 0.9.0, constaté à sa recette sur l'instance d'acceptance. La 0.9.0 a été installée mais n'est pas publiée : l'archive 0.9.1 reprend tout son contenu (voir `NOTES_LIVRAISON_v0.9.0.md`) et la remplace.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Import de la configuration (E113, clos) | À l'import, un texte en place qui ne diffère du fichier que par des espaces en début ou en fin, ou par des fins de ligne Windows, n'est plus compté comme modifié ni réécrit. `backend/src/services/config-transfer.js`, fonction `sameText` : entités (noms), jours fériés (libellé), modèles de message (objet, texte), étapes de circuit (libellé), FAQ locale (question en néerlandais, réponses) |
| Note de version | Entrée 0.9.1 dans `backend/config/notes-version.json`, en français et en néerlandais : une ligne pour tous (version corrective), une ligne d'administration ; la note de la 0.9.0 reste lisible sous « Nouveautés » |
| Tests | Un test de plus dans `backend/tests/preparation-production.test.js` (18 tests) : des textes enregistrés avec des espaces de bord, export, simulation et import sans aucune mise à jour, rien de réécrit, vraie différence toujours vue |
| Preuve d'échec | `node docs/essais/preuves-echec.mjs serveur 0.9.1` : le retour à la comparaison de la 0.9.0 est détecté (`docs/SECURITE.md`) |
| Recette | `frontend/help-capture/recette-v091.mjs` (11 contrôles) dans `recette-tout.mjs` (quinze scripts, 456 contrôles attendus) ; `recette.mjs` attend la 0.9.1 |
| Aide | Aucun écran ni libellé changé ; captures refaites (le bas du menu montre le numéro de version) |
| Documentation | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `docs/SECURITE.md`, `docs/fonctionnel/preparation-production.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

Rien d'autre que le correctif : aucune fonction nouvelle, aucune route, aucun outil MCP, aucun écran. Les étapes 13, 8, 22 et 23 attendent toujours une décision ou une donnée extérieure.

## Le défaut corrigé

En 0.9.0, l'import rognait le texte du fichier avant de le comparer au texte en place, sans rogner ce dernier. Un texte enregistré avec un espace ou un saut de ligne en bord était donc compté comme « mis à jour » et réécrit rogné, même quand on rejouait le fichier tout juste exporté. La simulation l'annonçait correctement ; rien n'était perdu. À la recette de la 0.9.0 sur l'instance d'acceptance, trois contrôles de `recette-v090.mjs` l'ont relevé (442 conformes sur 445) : une question fictive et désactivée de la FAQ locale, créée par une recette précédente, a été rognée par l'import du script.

## Migration, dépendances, construction

Aucune migration nouvelle (la 023 est celle de la 0.9.0). Aucune dépendance changée depuis la 0.9.0. `frontend/nginx.conf` inchangé depuis la 0.9.0. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_9_1`, `backup`, `extract 0_9_1`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante. Résultats attendus : section 2 du même fichier.

Sur le PC, avant la recette : recopier depuis l'archive, dans le dossier de recette, `recette.mjs`, `recette-tout.mjs` et le nouveau `recette-v091.mjs` (dossier `frontend/help-capture/` de l'archive).

## Ce que `recette-v091.mjs` laisse sur l'instance

Une question fictive de la FAQ locale, créée avec des espaces de bord puis désactivée ; deux lignes dans l'historique de la configuration (un export, un import sans aucun changement). Le fichier exporté n'est ni affiché ni écrit sur le poste.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image (joués à l'installation sur NIXUS) ; CodeQL (sur GitHub) ; la recette sur l'instance d'acceptance (jouée après l'installation). Un import depuis une autre instance n'a toujours pas été joué en vrai : il n'existe qu'une instance.

## Archive

`courrier-v0_9_1.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
