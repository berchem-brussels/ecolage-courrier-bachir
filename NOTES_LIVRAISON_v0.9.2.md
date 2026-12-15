# Notes de livraison, version 0.9.2

Application courrier · version 0.9.2 · livrée le 15/12/2026

Version technique demandée par le conducteur le 15/12/2026 : elle stabilise les tests d'écran (E114). Aucune ligne de l'application ne change.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Tests d'écran stabilisés (E114, clos) | Dans les tests d'écran, les messages, notifications et confirmations d'Ant Design ouverts hors de l'arbre rendu (`message.error(…)`, `Modal.confirm(…)`) sont rendus sans animation et fermés à la fin de chaque fichier : plus aucun rendu de React ne s'exécute après le retrait de jsdom. `frontend/src/test/fin-de-fichier.tsx` (`quietStaticHolders`, `endOfTestFile`), appelé par `frontend/src/test/setup.ts` pour tous les fichiers |
| Tests | `frontend/src/test/fin-de-fichier.test.tsx` (4 tests) : un message, une notification et une confirmation restés ouverts sont fermés ; la fonction se rejoue sans erreur ; `setup.ts` l'appelle bien |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs interface 0.9.2` : 3 contournements, tous détectés (`docs/SECURITE.md`) |
| Note de version | Entrée 0.9.2 dans `backend/config/notes-version.json`, en français et en néerlandais : une ligne pour tous (version technique), une ligne d'administration |
| Recette | Aucun script nouveau ; `recette.mjs` attend la 0.9.2 ; `recette-tout.mjs` : quinze scripts, 456 contrôles attendus |
| Aide | Aucun écran ni libellé changé ; captures refaites (le bas du menu montre le numéro de version) |
| Documentation | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `docs/SECURITE.md`, `MANIFESTE.md` ; les cinq fichiers de suivi reprennent ceux du projet après l'installation de la 0.9.1 |

## Ce qui n'est pas livré

Aucune fonction nouvelle, aucune route, aucun outil MCP, aucun écran. Les étapes 13, 8, 22 et 23 attendent toujours une décision ou une donnée extérieure.

## Le défaut corrigé

Un message d'Ant Design (`message.error(…)`) vit dans une racine React à part, que Testing Library ne démonte pas, et se ferme seul après quelques secondes, par un minuteur. Quand ce minuteur tombait pendant le retrait de l'environnement à la fin d'un fichier de tests, React programmait un rendu qui s'exécutait après le retrait de jsdom : vitest relevait « window is not defined » hors test et rendait un code d'erreur alors que tous les tests avaient réussi. Relevé deux fois sur GitHub : demande de fusion n° 23 (0.7.1, `traitement.test.tsx`) et n° 26 (0.9.1, `suppleances.test.tsx`). L'application n'était pas en cause.

La course elle-même ne se rejoue pas à la demande : elle dépend du minutage du serveur d'intégration. Les tests et les preuves d'échec portent sur le mécanisme qui la supprime ; l'absence de récidive se constatera sur les prochaines demandes de fusion.

## Migration, dépendances, construction

Aucune migration. Aucune dépendance changée. `frontend/nginx.conf` et `docker-compose.yml` inchangés. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_9_2`, `backup`, `extract 0_9_2`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante. Résultats attendus : section 2 du même fichier.

Sur le PC, avant la recette : recopier `recette.mjs` depuis l'archive (dossier `frontend/help-capture/`) dans le dossier de recette.

## Ce que la recette laisse sur l'instance

Comme pour la 0.9.1 : les traces fictives habituelles des quinze scripts, dont une question fictive de la FAQ locale désactivée et deux lignes d'historique de configuration.

## À l'écran après l'installation

La fenêtre « Nouveautés de l'application » s'ouvre à la première connexion de chaque compte avec la note de la 0.9.2 (version technique). Rien d'autre ne change.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image (joués à l'installation sur NIXUS) ; CodeQL (sur GitHub) ; la recette sur l'instance d'acceptance (jouée après l'installation) ; la disparition de l'échec intermittent sur GitHub, qui ne se prouve que dans la durée.

## Archive

`courrier-v0_9_2.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
