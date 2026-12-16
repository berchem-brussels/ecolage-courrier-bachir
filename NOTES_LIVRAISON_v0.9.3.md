# Notes de livraison, version 0.9.3

Application courrier · version 0.9.3 · livrée le 16/12/2026

Version technique lancée par le conducteur le 15/12/2026 à 23 h 32 (« Je te donne le go pour avancer »). Aucune version n'étant en attente, Claude a choisi le lot et l'a annoncé : la partie de l'étape 23 qui ne dépend d'aucune décision extérieure. Aucune ligne de l'application ne change.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Documentation technique en trois langues (CN-007, E13 réduit) | `docs/fr/`, `docs/nl/` et `docs/en/` portent les mêmes onze documents : `ARCHITECTURE.md`, `REFERENCE.md`, `INSTALLATION.md`, `EXPLOITATION.md`, `MCP.md`, `SSO.md`, `SECURITE.md`, `RETENTION.md`, `ACCESSIBILITE.md`, `PIEGES.md`, `CONTRIBUTING.md`. `README.md` réécrit, traduit dans `docs/nl/README.md` et `docs/en/README.md`. Le français fait foi |
| Référence écrite par le code | `REFERENCE.md` : 23 migrations, 65 tables, 223 routes de l'API et 3 adresses de découverte, 188 outils MCP (212 exposés), 5 invites, paramètres avec leur défaut, variables de `.env`. Commande `npm run docs:reference` dans `backend/` (`backend/scripts/doc-reference.js`) |
| Tests de la documentation | `backend/tests/documentation.test.js` (5 tests) : mêmes documents dans les trois langues ; référence égale à ce que le code produit ; chaque traduction garde les sections, les lignes de tableau et les termes de code du français ; version en tête du README et de la référence ; aucun fichier cité absent du dépôt |
| Grille de sécurité rejouée en entier | Les 53 lignes de la section 10.2 du standard, résultat et preuve de chacune, dans `docs/SECURITE.md`, section « Version 0.9.3 » : 46 conformes dont 7 avec une réserve, 3 écarts, 1 règle en place dont le contrôle n'a pas été joué, 1 non jouée, 2 sans objet |
| Tests de la grille | `backend/tests/grille.test.js` (5 tests) : aucune empreinte de mot de passe, aucun secret ni jeton dans les réponses de lecture, route par route et pour trois rôles ; schéma fermé sur les 99 écritures à corps JSON, liste écrite des 27 écritures sans corps et des 7 objets imbriqués ouverts, schéma de paramètres sur les 109 routes à identifiant ; limite du connecteur MCP par personne ; bcrypt à dix tours ; `npm ci` seulement, images à version fixée, conteneur non root, ports |
| Recette | `frontend/help-capture/recette-v093.mjs` : 39 contrôles à l'écoute de l'instance, derrière son nginx ; il n'écrit rien. `recette-tout.mjs` : seize scripts. `recette.mjs` attend la 0.9.3 |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.9.3` : 11 contournements, tous détectés (`docs/SECURITE.md`) |
| Note de version | Entrée 0.9.3 dans `backend/config/notes-version.json`, en français et en néerlandais : une ligne pour tous (version technique), une ligne d'administration |
| Aide | Aucun écran ni libellé changé ; captures refaites (le bas du menu montre le numéro de version) |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` ; les cinq fichiers de suivi reprennent ceux du projet après l'installation de la 0.9.2 |

## Ce qui n'est pas livré

- Aucune fonction nouvelle, aucune route, aucun outil MCP, aucun écran.
- Le chiffrement au repos : à décider avec l'hébergeur.
- `AIPD.md` : l'analyse d'impact relève du délégué à la protection des données. `CONFORMITE.md` : non écrit, l'application n'étant pas réglementée (à confirmer avec Renaud).
- Les fiches fonctionnelles, le journal de sécurité, le journal des déploiements et `docs/POSTGRESQL.md` restent en français seulement.
- Aucun des points que la grille laisse ouverts n'est corrigé dans cette version : ils sont consignés dans E115.
- Les étapes 13, 8, 22 et 23 attendent toujours une décision ou une donnée extérieure.

## Ce que la relecture a trouvé

- `docs/fr/ARCHITECTURE.md`, ses deux traductions et `README.md` décrivaient encore la version 0.4.0 : rien ne signalait qu'un document écrit à la main n'était plus à jour. Parade : les listes viennent maintenant du code, et un test échoue quand elles ne sont plus à jour.
- Les traductions néerlandaise et anglaise de `SSO.md` avaient perdu une section (codes d'erreur) : le test de parité l'a trouvé à son premier passage.
- La grille de sécurité avait des lignes sans preuve rejouable (exposition des réponses, schémas fermés, limite du connecteur, construction des images) : elles ont maintenant un test. Huit points restent ouverts (E115) : adresse interne acceptée par un webhook, aucune alerte sur une rafale de refus, pas de test IDOR généré route par route, pas de test propre à l'algorithme du jeton d'identité, jeu de textes piégés non joué, restauration jamais jouée, revue du code à faire, HSTS et MFA en attente.

## Les trois questions RGPD

1. Données personnelles nouvelles : aucune. La version n'ajoute ni table, ni colonne, ni champ.
2. Appel sortant nouveau vers un tiers : aucun.
3. Registre, durées et analyse d'impact : inchangés. `docs/fr/RETENTION.md` décrit les durées telles que l'application les applique ; les durées légales restent à fixer avec le DPO (actions 60 et 66).

## Migration, dépendances, construction

Aucune migration. Aucune dépendance ajoutée ni changée. `frontend/nginx.conf` et `docker-compose.yml` inchangés. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_9_3`, `backup`, `extract 0_9_3`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante. Résultats attendus : section 2 du même fichier.

Sur le PC, avant la recette : recopier `recette.mjs`, `recette-tout.mjs` et `recette-v093.mjs` depuis l'archive (dossier `frontend/help-capture/`) dans le dossier de recette. Pour que la redirection de HTTP vers HTTPS soit contrôlée, donner l'adresse HTTP de l'instance dans la variable `RECETTE_HTTP_URL` de la fenêtre PowerShell ; sans elle, ce contrôle est dit « non joué » et les 38 autres tournent.

## Liste de contrôle après l'installation

1. `recette-tout.mjs` : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11 et 39 contrôles conformes (495), 0 script en échec.
2. Le bas du menu montre `v0.9.3`.
3. À la première connexion, la fenêtre « Nouveautés de l'application » montre la note de la 0.9.3 (version technique).
4. Rien d'autre ne change à l'écran.

## Ce que la recette laisse sur l'instance

Comme pour la 0.9.2 : les traces fictives habituelles des quinze premiers scripts. `recette-v093.mjs` ne laisse rien.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image (joués à l'installation sur NIXUS) ; CodeQL (sur GitHub) ; la recette sur l'instance (jouée après l'installation). Les procédures de restauration et de remplacement du certificat décrites dans `docs/fr/EXPLOITATION.md` sont écrites, jamais jouées. Les traductions néerlandaise et anglaise n'ont pas été relues par une personne dont c'est la langue. `help:audit` et les captures sont joués sur l'arbre de travail, pas sur l'extraction propre de l'archive.

## Archive

`courrier-v0_9_3.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
