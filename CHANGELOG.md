# Historique des versions

Application courrier · version 0.10.2 · historique au 16/12/2026

## 0.10.2 du 16/12/2026, livrée, à installer, recetter et publier (correctif de la 0.10.1)

Correctif de la 0.10.1, constaté à sa demande de fusion ; l'archive 0.10.2 reprend tout le contenu de la 0.10.0 et de la 0.10.1, qui ne sont pas publiées. Aucune ligne de l'application ne change ; aucune migration nouvelle, aucune dépendance changée.

- **Alerte CodeQL de la 0.10.1 (E121, clos)** : `backend/tests/xlsx-lecteur.js` décode le nom de la feuille en un seul passage (un nom écrit `&amp;lt;` se relit `&lt;`, jamais `<`) ; un test de plus dans `xlsx-writer.test.js` ; preuve d'échec : le retour au décodage en chaîne est détecté.
- **Note de version** : la note de la 0.10.2 reprend les lignes de la 0.10.0 et ajoute une ligne d'administration.
- **Recette** : `recette.mjs` attend la 0.10.2 ; `recette-tout.mjs` : dix-sept scripts.
- **Tests** : serveur 478 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 ; écrans 422 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit` complet à 0 dans les deux dossiers ; `help:audit` réussi ; captures de l'aide refaites (numéro de version au bas du menu).

## 0.10.1 du 16/12/2026, installée sur NIXUS et recettée par scripts le 16/12/2026 (541 contrôles conformes), non publiée (alerte CodeQL sur la demande de fusion n° 30, E121), remplacée par la 0.10.2 (correctif de la 0.10.0)

Correctif de la 0.10.0, constaté à sa recette sur NIXUS ; l'archive 0.10.1 reprend tout le contenu de la 0.10.0, qui n'est pas publiée. Aucune ligne de l'application ne change ; aucune migration nouvelle, aucune dépendance changée par rapport à la 0.10.0.

- **Scripts de recette (E120, clos)** : `recette-v0100.mjs` attend la fin de la fenêtre de la limite d'écritures puis rejoue l'appel une fois quand il reçoit `429 TOO_MANY` (un 429 n'est jamais compté comme un résultat ; reprise rejouée sur l'instance de démonstration, limite active : 46 contrôles conformes) ; `recette-v091.mjs` contrôle la note en service et le nombre de notes gardées (cinq au plus) au lieu de la note de la 0.9.0.
- **Note de version** : la note de la 0.10.1 reprend les lignes de la 0.10.0 (transfert, cloche, carte Sécurité), presque personne n'ayant vu cette dernière, et ajoute une ligne d'administration (choix de Claude).
- **Recette** : `recette.mjs` attend la 0.10.1 ; `recette-tout.mjs` : dix-sept scripts.
- **Tests** : serveur 477 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 ; écrans 422 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit` complet à 0 dans les deux dossiers ; `help:audit` réussi ; captures de l'aide refaites (numéro de version au bas du menu).

## 0.10.0 du 16/12/2026, installée sur NIXUS le 16/12/2026, non publiée (recette : 510 contrôles conformes, deux scripts en échec, E120), remplacée par la 0.10.1

Étape 13 (transfert entre entités, CE-063) et points 1 à 4 de l'écart E115 (grille de sécurité), « go » du conducteur le 16/12/2026 à 10 h 33, après ses décisions du matin (sécurité : oui ; dépendances : oui ; relecture du serveur OAuth et de l'import de la configuration par l'équipe informatique elle-même ; utilisatrices clés du CPAS : Carine Hennion et Lirije Vrella). Migration 024 ; aucune dépendance ajoutée en production.

- **Transfert d'un courrier vers l'autre entité (CE-063, D-17, D-22 et E10 clos)** : depuis la fiche, cadre « Autre entité », le registre d'origine choisit l'entité et le type de destination (le type de même libellé est proposé) et peut laisser une note. Le courrier reçoit un numéro dans le registre de destination, avec une copie des pièces, et arrive non attribué dans « À attribuer » ; le secrétariat et le gestionnaire de destination sont prévenus par la cloche. L'origine est annulée avec le motif « Transféré » et le lien ; son circuit en cours est interrompu. Notes, commentaires et tâches ne passent pas ; un pli confidentiel ne se transfère pas ; le restreint est gardé sans personne désignée. « Prévenir l'expéditeur » ouvre le message de transmission prérempli. Outils MCP `get_mail_transfer_options` et `transfer_mail` (en deux temps). Fiche `docs/fonctionnel/transfert-securite.md`.
- **Alertes de sécurité (E115, point 2)** : nouvelle carte Paramètres › Sécurité : adresses des alertes, seuil de la rafale de refus (10 par défaut), hôtes admis pour les webhooks, alerte d'essai, dix dernières alertes. Une alerte part par courriel sur une rafale de refus de connexion (une par heure au plus), un droit d'administrateur ou un accès de secours donné, un réglage de connexion, de relève ou de sécurité changé, un jeton ou un webhook créé ; les anciennes adresses sont prévenues quand on les retire ; aucun secret dans une alerte. Historique soumis à la durée du journal.
- **Webhooks (E115, point 1)** : `https` vers une adresse publique seulement ; adresses internes (IPv4 et IPv6) et `localhost` refusées à la création ; à l'envoi, le nom est résolu et la connexion se fait sur l'adresse contrôlée ; exception par hôte dans la carte Sécurité.
- **Tests de sécurité (E115, points 3 et 4)** : `idor.test.js` appelle toutes les routes à identifiant du routeur avec deux personnes sans droit ; `sso.test.js` refuse `alg: none`, HMAC avec la clé publique, RS512 et une clé publiée non RSA ; `oidc.js` n'accepte qu'une clé RSA.
- **Dépendances (E34, E86 clos ; E16, E112 mis à jour)** : `exceljs` retiré des dépendances de développement du serveur (les tests lisent les classeurs par un lecteur qui vérifie la somme CRC-32) ; `eslint` 10.17.0 et `@typescript-eslint/parser` 8.76.0 dans l'interface, configuration à plat `eslint.a11y.config.js` ; `npm audit` complet à 0 dans les deux dossiers. `eslint-plugin-jsx-a11y` 6.10.2 ne déclare pas encore `eslint` 10 : surcharge `overrides` (E118).
- **Note de version** : note de la 0.10.0 (deux lignes pour tous : transfert, cloche ; une ligne d'administration : carte Sécurité et webhooks) ; celle de la 0.9.4 reste lisible sous « Nouveautés ».
- **Recette** : `recette.mjs` attend la 0.10.0 ; nouveau `recette-v0100.mjs` (transfert d'un courrier fictif de l'AC vers le CPAS, lu puis annulé par un compte de test du secrétariat du CPAS, désactivé à la fin ; alerte « jeton » ; webhooks internes refusés) ; `recette-tout.mjs` : dix-sept scripts.
- **Tests** : serveur 477 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 (nouveaux : `transfert-securite.test.js`, 9 tests ; `idor.test.js`, 2 tests ; un test de plus dans `sso.test.js`, un dans `xlsx-writer.test.js`) ; écrans 422 réussis et 1 ignoré (nouveau : `transfert-securite.test.tsx`, 3 tests) ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit` complet à 0 dans les deux dossiers ; `help:audit` réussi ; captures de l'aide refaites ; preuves d'échec : 16 contournements du serveur et 3 de l'interface détectés sur 19 ; trois motifs d'anciennes preuves repris sur le code actuel, détectés (`docs/SECURITE.md`).
- **Preuves d'échec** : jeu relu ; trois motifs qui ne se trouvaient plus dans le code (0.6.6, 0.7.0, 0.8.0) repris sur le code actuel et détectés.

## 0.9.4 du 16/12/2026, installée sur NIXUS, recettée par scripts (495 contrôles conformes) et publiée sur GitHub le 16/12/2026 (n° 29, `d43405a`, étiquette `v0.9.4`) (correctif de la 0.9.3)

Corrections constatées à la demande de fusion et à la recette de la 0.9.3, qui n'est pas publiée : l'archive 0.9.4 reprend tout le contenu de la 0.9.3. Aucune migration, aucune dépendance changée : construction sans `--no-cache`.

- **Alertes CodeQL de la 0.9.3 (E117, clos)** : dans le générateur de la référence, une cellule de tableau échappe désormais la barre oblique inverse avant la barre verticale (`backend/scripts/doc-reference.js`, fonction `cell`) ; le test de la documentation ne construit plus d'expression régulière à partir du numéro de version : il le cherche comme un mot entier (`backend/tests/documentation.test.js`). Un test de plus sur `cell`.
- **Script de recette (E116, clos)** : `recette-v080.mjs` attend la ligne du courrier dans le tableau de l'écran « Collège et Bureau permanent » avant de conclure, au lieu de lire la page dès que le tableau, encore vide, s'affiche.
- **Note de version** : entrée 0.9.4 dans `backend/config/notes-version.json` (FR et NL).
- **Recette** : `recette.mjs` attend la 0.9.4.
- **Tests** : serveur 464 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 (1 nouveau dans `documentation.test.js`, 6 tests) ; écrans 417 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; captures de l'aide refaites (numéro de version au bas du menu) ; preuve d'échec : le retour à l'échappement de la 0.9.3 est détecté (`docs/SECURITE.md`).
- **Installation et recette sur NIXUS (16/12/2026)** : `courrier-deploy` depuis le PC du conducteur ; 55 sauvegardes ; construction sans `--no-cache` en 5 min 43 s ; aucune migration ; API 0.9.4 ; `recette-tout.mjs` : 495 contrôles conformes, 0 script en échec.
- **Publication** : demande de fusion n° 29 (commit `35fd13b`), `tests` vert (4 min 30 s) et CodeQL vert, aucune alerte sur la demande de fusion, fusion `d43405a`, étiquette `v0.9.4`, archive jointe, empreinte identique (`84599669…31656cf6`, 5 680 787 octets) ; 0 alerte CodeQL ouverte après l'analyse de `main`.
- 226 routes, 188 outils MCP (212 exposés) : inchangés.
- Écarts : E116 et E117 (ouverts par la 0.9.3 et clos).

## 0.9.3 du 16/12/2026, installée sur NIXUS le 16/12/2026, non publiée, remplacée par la 0.9.4 (documentation et grille de sécurité)

Recette sur NIXUS : 494 contrôles conformes sur 495 ; un contrôle de `recette-v080.mjs` en échec par une course du script, conforme au second passage (E116). Demande de fusion n° 28 : `tests` vert, CodeQL en échec sur trois alertes hautes dans les outils de documentation (E117) ; non fusionnée.

Aucune fonction, aucun écran, aucune route ne change. Aucune migration, aucune dépendance changée : construction sans `--no-cache`.

- **Documentation technique en trois langues (CN-007, E13 réduit)** : `docs/fr/`, `docs/nl/` et `docs/en/` portent les mêmes onze documents : `ARCHITECTURE.md` (réécrit : il décrivait la 0.4.0), `INSTALLATION.md`, `EXPLOITATION.md`, `MCP.md`, `SECURITE.md`, `RETENTION.md`, `ACCESSIBILITE.md`, `PIEGES.md`, `CONTRIBUTING.md` (nouveaux), `SSO.md` (les traductions avaient perdu une section : corrigées) et `REFERENCE.md` ; `README.md` réécrit (il décrivait la 0.4.0) et traduit dans `docs/nl/README.md` et `docs/en/README.md`.
- **Référence générée** : `REFERENCE.md` est écrit par le code (`npm run docs:reference`, `backend/scripts/doc-reference.js`) : 23 migrations, 65 tables, 223 routes de l'API et 3 adresses de découverte, 188 outils MCP (212 exposés), 5 invites, paramètres et variables ; script `docs:reference` dans `backend/package.json`.
- **Tests de la documentation** : `backend/tests/documentation.test.js` (5 tests) : mêmes documents dans les trois langues, référence égale à ce que le code produit, mêmes sections, lignes de tableau et termes de code dans chaque traduction, version en tête, aucun fichier cité absent.
- **Grille de sécurité rejouée en entier (standard 10.2)** : les 53 lignes de la section 10.2 du standard, résultat et preuve de chacune dans `docs/SECURITE.md` : 46 conformes dont 7 avec une réserve, 3 écarts, 1 règle en place dont le contrôle n'a pas été joué, 1 non jouée, 2 sans objet ; points ouverts réunis dans E115.
- **Tests de la grille** : `backend/tests/grille.test.js` (5 tests) : exposition des réponses route par route, schémas fermés et listes écrites des exceptions, limite du connecteur MCP par personne, bcrypt à dix tours, construction des images et ports.
- **Recette** : `recette-v093.mjs` (39 contrôles à l'écoute de l'instance, sans aucune écriture) dans `recette-tout.mjs` (seize scripts) ; variable facultative `RECETTE_HTTP_URL` ; `recette.mjs` attend la 0.9.3.
- **Note de version** : entrée 0.9.3 dans `backend/config/notes-version.json` (FR et NL).
- **Outil de capture de l'aide** : `capture.spec.ts` attend la fin de la redirection de connexion (course relevée une fois à la construction).
- **Tests** : serveur 463 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 (10 nouveaux : `grille.test.js` 5, `documentation.test.js` 5) ; écrans 417 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; captures de l'aide refaites (numéro de version au bas du menu) ; preuves d'échec : 11 contournements, tous détectés (`docs/SECURITE.md`).
- 226 routes, 188 outils MCP (212 exposés) : inchangés.
- Écarts : E13 (réduit), E115 (nouveau), E116 et E117 (relevés à la recette et à la demande de fusion, clos par la 0.9.4).

## 0.9.2 du 15/12/2026, installée sur NIXUS, recettée par scripts (456) et publiée sur GitHub le 15/12/2026 (n° 27, `fa96e8b`, étiquette `v0.9.2`) (version technique)

Aucune fonction, aucun écran, aucune route ne change. Aucune migration, aucune dépendance changée : construction sans `--no-cache`.

- **Tests d'écran stabilisés (E114, clos)** : les messages, notifications et confirmations d'Ant Design ouverts hors de l'arbre rendu (`message.error(…)`, `Modal.confirm(…)`) sont rendus sans animation dans les tests d'écran et fermés à la fin de chaque fichier ; plus aucun rendu de React ne s'exécute après le retrait de jsdom. `frontend/src/test/fin-de-fichier.tsx` (`quietStaticHolders`, `endOfTestFile`), appelé par `frontend/src/test/setup.ts` ; `fin-de-fichier.test.tsx` (4 tests).
- **Note de version** : entrée 0.9.2 dans `backend/config/notes-version.json` (FR et NL).
- **Recette** : `recette.mjs` attend la 0.9.2 ; aucun script nouveau.
- **Tests** : serveur 453 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 ; écrans 417 réussis et 1 ignoré (4 nouveaux) ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; captures refaites ; preuves d'échec : 3 contournements, tous détectés.
- **Installation et recette sur NIXUS (15/12/2026)** : `courrier-deploy` depuis le PC du conducteur ; 53 sauvegardes ; construction sans `--no-cache` en 5 min 34 s ; aucune migration ; API 0.9.2 ; `recette-tout.mjs` : 456 contrôles conformes en une session.
- **Publication** : demande de fusion n° 27 (commit `7ae7cf8`), `tests` (4 min 7 s) et CodeQL verts au premier passage, fusion `fa96e8b`, étiquette `v0.9.2`, archive jointe, empreinte identique (`ac0779f3…71eeccb91`, 5 571 968 octets) ; 0 alerte CodeQL ouverte après l'analyse de `main`.
- 226 routes, 188 outils MCP (212 exposés) : inchangés.
- Écarts : E114 (clos).

## 0.9.1 du 15/12/2026, installée sur NIXUS, recettée par scripts (456) et publiée sur GitHub le 15/12/2026 (n° 26, `907c83a`, étiquette `v0.9.1`) (correctif de la 0.9.0)

Correction constatée à la recette de la 0.9.0, qui n'est pas publiée : l'archive 0.9.1 reprend tout le contenu de la 0.9.0. Sans migration autre que la 023 de la 0.9.0, aucune dépendance changée depuis la 0.9.0 : construction sans `--no-cache`.

- **Import de la configuration (E113, clos)** : à l'import d'une configuration, un texte en place qui ne diffère du fichier que par des espaces en début ou en fin, ou par des fins de ligne Windows, n'est plus compté comme modifié ni réécrit. `services/config-transfer.js` : fonction `sameText` (les deux textes rognés, fins de ligne ramenées à `\n`) pour les entités, les jours fériés, les modèles de message, les étapes de circuit et la FAQ locale. En 0.9.0, seul le texte du fichier était rogné : l'import du fichier exporté sur la même instance comptait une mise à jour et réécrivait le texte.
- **Note de version** : entrée 0.9.1 dans `backend/config/notes-version.json` (FR et NL).
- **Recette** : `recette-v091.mjs` (11 contrôles) dans `recette-tout.mjs` (quinze scripts) ; `recette.mjs` attend la 0.9.1.
- **Tests** : serveur 453 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 (1 nouveau) ; écrans 413 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; preuve d'échec : 1 contournement, détecté.
- **Installation et recette sur NIXUS (15/12/2026)** : `courrier-deploy` depuis le PC du conducteur ; 52 sauvegardes ; construction sans `--no-cache` en 5 min 33 s ; aucune migration nouvelle ; API 0.9.1 ; `recette-tout.mjs` 456 contrôles conformes en une session (trace : une question fictive de la FAQ locale, désactivée).
- **Publication** : demande de fusion n° 26 (commit `33b0638`), CodeQL vert, `tests` vert au second passage (erreur hors test d'un test d'écran préexistant au premier, E114), fusion `907c83a`, étiquette `v0.9.1`, archive jointe, empreinte identique (`2405e70f…0d5b90cc`, 5 567 558 octets) ; aucune alerte CodeQL ouverte après l'analyse de `main`.
- 226 routes, 188 outils MCP (212 exposés) : inchangés.
- Écarts : E113 (ouvert par la recette de la 0.9.0 et clos), E114 (nouveau : test d'écran instable en CI).

## 0.9.0 du 15/12/2026, installée sur NIXUS le 15/12/2026, non publiée, remplacée par la 0.9.1 (préparation de l'étape 23)

Recette sur NIXUS : 442 contrôles conformes sur 445 ; trois contrôles de `recette-v090.mjs` en échec pour un même défaut de l'import de la configuration (E113), corrigé par la 0.9.1. Demande de fusion n° 25 non fusionnée.

Migration 023. Aucune dépendance ajoutée : construction sans `--no-cache`. `frontend/nginx.conf` : en-tête `X-Forwarded-Host $http_host` dans chaque bloc relayé vers l'API, bloc `/api/config-transfer/` (2 Mo).

- **Adresse annoncée au connecteur MCP (E109, clos)** : sans adresse publique réglée, `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server` et l'en-tête `WWW-Authenticate` du 401 de `/api/mcp` gardent le port de l'instance (`services/oauth.js`, `requestHost` : l'en-tête n'est repris que s'il a la forme stricte d'un hôte) ; l'adresse publique réglée l'emporte toujours.
- **Note de version (E18, clos)** : `GET /api/auth/release-notes`, `POST /api/auth/release-notes/seen` ; `release_note_pending` dans le profil ; `users.last_seen_version` ; notes dans `backend/config/notes-version.json` (FR et NL, lignes d'administration) ; fenêtre `ReleaseNotes.tsx` à la première connexion après une mise à jour, « Nouveautés » dans le menu du compte ; un compte créé reçoit la version du jour.
- **Conservation étendue (E37 clos, E103 réduit)** : durées générales `retention_outgoing_years`, `retention_journal_years`, `retention_tickets_years` sur `PUT /api/gdpr` et l'outil `update_gdpr` (1 à 100 ans, ou vide) ; `services/retention.js` anonymise les courriers sortants envoyés ou abandonnés (réponse à un courrier anonymisé, ou durée passée), efface leur document final, efface les lignes échues du journal d'audit, des consultations et des appels des applications, anonymise les tickets terminés échus ; un contact n'est anonymisé que si tous ses courriers, entrants et sortants, le sont ; `preview`, `run` et l'historique rendent `outgoing`, `journal`, `tickets`.
- **Export et import de la configuration (CP-005, E62 clos)** : `GET /api/config-transfer`, `GET /api/config-transfer/export`, `POST /api/config-transfer/simulate`, `POST /api/config-transfer/import` (jeton de simulation) ; outils `list_configuration_transfers`, `export_configuration`, `simulate_configuration_import`, `import_configuration` (deux temps) ; `services/config-transfer.js` : quatorze sections désignées par des noms, liste fermée de dix-neuf paramètres, aucun secret ; import en une transaction, simulation par annulation de la même transaction ; table `config_transfers` ; carte « Configuration » dans Paramètres (`ConfigTransferCard.tsx`).
- **Dépendances** : `cross-spawn` 7.0.6 vers 7.1.2 par `npm update cross-spawn` seul dans le verrou de l'interface (outil de développement, alerte critique parue après la 0.8.0, E112) ; `package.json` inchangés hors numéro de version.
- **Aide et recette** : fiches « Paramètres », « RGPD » et « Aide » complétées (27 fiches), captures refaites ; `recette-v090.mjs` (47 contrôles) dans `recette-tout.mjs` ; `recette.mjs` attend la 0.9.0 ; `audit-fiches.spec.ts` attend la fin de la redirection de connexion (course relevée à la livraison).
- **Tests** : serveur 452 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 (17 nouveaux, `preparation-production.test.js`) ; écrans 413 réussis et 1 ignoré (9 nouveaux, `preparation-production.test.tsx`, `note-version.test.tsx`, avec axe) ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; audit complet : interface 8 alertes modérées (chaîne `eslint`, E34), serveur 7 dont 2 hautes (chaîne `exceljs`, tests seulement, E86) ; `help:audit` réussi ; sur la démonstration, `recette-tout.mjs` : 445 contrôles conformes ; preuves d'échec : 44 contournements, tous détectés (`docs/SECURITE.md`).
- 226 routes, 188 outils MCP (212 exposés).
- Écarts : E18, E37, E62, E109 (clos), E103 (réduit), E110, E111, E112 (nouveaux).

## 0.8.0 du 15/12/2026, installée sur NIXUS, recettée par scripts (398) et publiée sur GitHub le 15/12/2026 (n° 24, `453c368`, étiquette `v0.8.0`) (étapes 18, 19 et 21)

Migration 022. Aucune dépendance changée : construction sans `--no-cache`. `frontend/nginx.conf` : adresses `/.well-known/oauth-…` transmises à l'API.

- **Import (CI-020)** : `GET /api/imports`, `GET /api/imports/:resource/template`, `POST /api/imports/:resource/analyse`, `POST /api/imports/:resource/run` (fichier), `POST /api/imports/simulate` et `/rows` (lignes) ; outils `list_import_runs`, `simulate_import`, `run_import` (deux temps) ; écran « Import » ; `table-reader.js` (classeur et CSV, sans dépendance).
- **Liens et Collège (CI-024, CE-066)** : `GET`/`POST /api/mails/:id/links`, `DELETE /api/mails/:id/links/:linkId`, `PUT /api/mails/:id/college`, `GET /api/college`, `GET /api/college/export` ; outils `get_mail_links`, `add_mail_link`, `remove_mail_link` (deux temps), `set_mail_college`, `list_college`, `export_college` ; cadre « Liens et applications », écran « Collège et Bureau ».
- **Jetons d'application et intégration (CA-008)** : `/api/api-tokens` ; `/api/integration/mails/:number` (lecture, `comments`, `treated`, `links`) par jeton porteur `crt_…` ; outils `list_api_tokens`, `get_api_token`, `revoke_api_token` (deux temps), `create_api_token` (refuse : écran seulement).
- **Webhooks (CI-024)** : `/api/webhooks`, `POST /api/webhooks/:id/test` ; envoi chaque minute, signature `X-Courrier-Signature` ; outils `list_webhooks`, `get_webhook`, `update_webhook`, `cancel_webhook` (deux temps), `test_webhook`, `create_webhook` (refuse : écran seulement).
- **MCP complet (CA-003)** : `/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`, `POST /api/oauth/register`, `GET /api/oauth/authorize`, `POST /api/oauth/token`, `GET`/`POST /api/oauth/consent`, `GET /api/oauth/grants`, `GET /api/oauth/grants/all`, `DELETE /api/oauth/grants/…` ; `/api/mcp` accepte la session ou un jeton d'accès OAuth et répond 401 avec `WWW-Authenticate` ; `prompts/list`, `prompts/get` (cinq invites) ; écran « Connecter un assistant », « Assistants connectés ».
- **Écran** : le jeton ou le secret créé quitte la page dès la fermeture de la fenêtre qui le montre.
- **Aide et recette** : 27 fiches ; `recette-v080.mjs` ; `recette.mjs` adapté ; la démonstration transmet `/.well-known/oauth-…` à l'API comme nginx.
- **Tests** : serveur 435 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 (8 nouveaux, `connecteurs.test.js`, avec un faux récepteur de webhooks) ; écrans 404 réussis et 1 ignoré (8 nouveaux, `connecteurs.test.tsx`, avec axe) ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; sur la démonstration, `recette-tout.mjs` : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27 et 47 contrôles conformes (398) ; preuves d'échec : 26 contournements, tous détectés (`docs/SECURITE.md`).
- Écarts : E106, E107, E108 (nouveaux), E7 (réduit), E61 (clos).

## 0.7.1 du 15/12/2026, installée sur NIXUS, recettée par scripts (351) et publiée sur GitHub le 15/12/2026 (n° 23, `e623477`, étiquette `v0.7.1`)

Correctif de la 0.7.0 avant publication : trois alertes CodeQL « élevées » de la demande de fusion n° 22 sur `services/intake.js` : contrôle de l'adresse d'une boîte relevée par une expression régulière à retours arrière coûteux (`js/polynomial-redos`, une adresse piégée de 20 000 caractères pouvait bloquer le serveur) remplacé par une fonction sans expression régulière ; texte d'un courriel HTML nettoyé par expressions régulières (`js/incomplete-multi-character-sanitization`, deux alertes) remplacé par une lecture caractère par caractère, entités décodées en un seul passage. Le texte ne sert qu'au PDF (jamais réaffiché en HTML) ; la relève est éteinte sur NIXUS : aucune exposition. Un test ajouté (serveur 427 sur sql.js et PostgreSQL).

## 0.7.0 du 15/12/2026, installée sur NIXUS et recettée par scripts (351) le 15/12/2026, publiée avec la 0.7.1 (étapes 12, 14 et 20)

Migration 021. Aucune dépendance changée : construction sans `--no-cache`.

- **Relève (CE-022 à CE-027, CE-046)** : boîtes Microsoft 365 par Graph (client credentials, secret chiffré, jamais rendu), transferts des agents, copieurs par courriel ou par dossier de dépôt, doublons, purge, rangement après enregistrement ; `/api/intake`, outils `get_intake_settings`, `update_intake_settings`, `test_intake`, `run_intake` (deux temps) ; cadre « Relève automatique du courrier » dans Paramètres ; file regroupée par courriel.
- **Circuits de visa (CE-064, CE-065)** : `/api/circuits`, `POST /api/mails/:id/circuit`, bannette `a_viser`, notifications `visa` et `visa_reoriente` ; outils `list_circuits`, `get_circuit`, `create_circuit`, `update_circuit`, `cancel_circuit`, `act_mail_circuit` ; écran « Circuits de visa », cadre sur la fiche, onglet « À viser ».
- **Règles de proposition (CE-047)** : `/api/proposal-rules`, `GET /api/mails/proposal` ; outils `list_proposal_rules`, `create_proposal_rule`, `update_proposal_rule`, `delete_proposal_rule`, `propose_type_service` ; service traitant facultatif à l'enregistrement.
- **Statistiques et rapport (CE-126, CE-128, CL-007)** : `/api/stats`, `/api/stats/export`, `/api/stats/report` ; outils `get_stats`, `export_stats`, `get_stats_report`, `update_stats_report`, `send_stats_report` ; écran « Statistiques ».
- **Conservation et export (CG-010, CG-011, E103)** : tâche de nuit, `/api/gdpr/retention-run/preview` et `/run`, outils `preview_retention`, `run_retention` ; `GET /api/contacts/:id/export`, outil `export_contact_data` ; tiers « Microsoft 365 (relève) » dans l'écran RGPD.
- **Aide et recette** : fiches « Circuits de visa » et « Statistiques », procédures nouvelles, captures ; `recette-v070.mjs`.
- **Tests** : serveur 426 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 (11 nouveaux, `releve-circuits-stats.test.js`, avec un faux serveur Microsoft Graph) ; écrans 396 réussis et 1 ignoré (6 nouveaux, `releve-circuits-stats.test.tsx`, avec axe) ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; sur la démonstration, `recette-tout.mjs` : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26 et 27 contrôles conformes (351) ; preuves d'échec : 18 contournements, tous détectés (`docs/SECURITE.md`).

## 0.6.7 du 15/12/2026, installée sur NIXUS, recettée par scripts et publiée sur GitHub le 15/12/2026 (n° 21, `54e55a9`, étiquette `v0.6.7`)

Migration 020 (`mail_favorites`, `saved_filters`, `mail_types.retention_years`, `mail_types.retention_ref`). Aucune dépendance changée : construction sans `--no-cache`.

- **Traitement en lot (CE-154)** : sélection dans le Registre et les Bannettes ; attribuer, prendre en charge, clore, exporter la sélection ; 100 courriers au plus ; chaque courrier contrôlé comme une action unitaire ; bilan avec la raison des refus ; `POST /api/mails/batch`, outil MCP `batch_mails` (deux temps), filtre `ids` de l'export ; journal `mail.batch`.
- **Favoris (CE-155)** : étoile dans les listes et la fiche, onglet et compteur « Favoris » (bannette `favoris` recalculée avec les droits du jour) ; `PUT /api/mails/:id/favorite`, outil `set_mail_favorite` ; champ `favorite` dans les listes et la fiche.
- **Filtres enregistrés (CE-155)** : Registre, Bannettes, Courrier sortant ; `/api/saved-filters`, outils `list_saved_filters`, `create_saved_filter`, `delete_saved_filter` ; refus `FILTERS_MAX`, `FILTER_NAME_TAKEN`.
- **Écran RGPD (CG-014, E103)** : menu « RGPD » (administrateur, auditeur) ; conservation par type, droits des personnes, registre article 30, AIPD et DPO, tiers destinataires, journal et anonymisations ; `/api/gdpr`, outils `get_gdpr`, `update_gdpr`, `update_mail_type_retention`.
- **Aide** : fiche « RGPD » ; quatre procédures nouvelles (Bannettes, Registre) ; captures refaites.
- **Recette** : `recette-v067.mjs` (26 contrôles) ; `recette-tout.mjs` lance onze scripts ; `recette.mjs` attend la version 0.6.7 et 22 fiches ; `recette-agent.mjs` attend l'onglet « Favoris ».
- **Tests** : serveur 415 (8 nouveaux, `lot-favoris-rgpd.test.js`), sur sql.js et PostgreSQL 16.15 ; écrans 390 réussis et 1 ignoré (5 nouveaux, `lot-favoris-rgpd.test.tsx`) ; `help:check` 22 ; typage, accessibilité, construction et audits à 0 ; `help:audit` réussi ; recette sur la démonstration 324 contrôles conformes ; preuves d'échec : 14 contournements, tous détectés.
- **Installation et recette sur NIXUS (15/12/2026)** : `courrier-deploy` depuis le PC du conducteur ; 47 sauvegardes ; construction sans `--no-cache` en 2 min 55 s ; migration 020 appliquée ; API 0.6.7 ; `recette-tout.mjs` 324 contrôles conformes en une session (traces : `AC-2026-000097` et `AC-2026-000098` annulés, `D-AC-2026-000016` à `D-AC-2026-000018`).
- **Publication** : demande de fusion n° 21 (commit `c6ece1d`), quatre contrôles verts, fusion `54e55a9`, étiquette `v0.6.7`, archive jointe, empreinte identique ; aucune alerte CodeQL ouverte.

## 0.6.6 du 15/12/2026, installée sur NIXUS, recettée par scripts et publiée sur GitHub le 15/12/2026 (n° 20, `c74c3ce`, étiquette `v0.6.6`)

Migration 019 (`organisation_id`, `merged_into` et un index sur `contacts`). Aucune dépendance changée : construction sans `--no-cache`.

- **Fiche et historique d'un contact (CE-133, E58)** : bouton « Fiche » sur chaque ligne de l'écran Contacts ; coordonnées, organisation reliée, numéro BCE, courriers reçus et envoyés selon les droits de la personne, personnes reliées ; route `GET /api/contacts/:id/history`, outil MCP `get_contact_history` ; filtre `recipient_contact_id` sur la liste des courriers sortants, filtre `kind` sur la liste des contacts.
- **Personne reliée à une organisation (CE-130, E57)** : champ « Organisation (dans la liste des contacts) » avec recherche ; contrôles au serveur (`ORG_INVALID`) ; le libellé d'un contact reprend l'organisation reliée.
- **Fusion des doublons (CE-131, E102)** : depuis la fiche ; motif obligatoire ; courriers entrants, sortants et personnes reliées reportés en une transaction ; doublon désactivé avec renvoi au contact gardé ; journal `contact.merge` ; route `POST /api/contacts/:id/merge`, outil MCP `merge_contacts` en deux temps ; refus `MERGE_SAME`, `MERGE_KIND`, `CANCELLED`.
- **Numéro BCE (CE-132, E59)** : contrôle de la clé modulo 97 à l'écran et au serveur (`BCE_INVALID`), mise en forme 0123.456.749.
- **Aide** : fiche « Contacts » complétée (deux procédures, une erreur, une étape) ; captures refaites ; repères de capture corrigés sur les fiches Contacts, Registre, Consultations et Mode d'emploi (ils visaient l'en-tête depuis la 0.6.2).
- **Recette** : `recette-v066.mjs` (16 contrôles) ; `recette-tout.mjs` lance dix scripts ; `recette-v065.mjs` accepte une instance plus récente ; `recette.mjs` attend la version 0.6.6.
- **Tests** : serveur 407 (5 nouveaux, `contacts-liens.test.js`), sur sql.js et PostgreSQL 16 ; écrans 385 réussis et 1 ignoré (4 nouveaux, `contacts-fiche.test.tsx`) ; `help:check` 22 ; typage, accessibilité, construction et audits à 0 ; `help:audit` réussi ; recette sur la démonstration 298 contrôles conformes ; preuves d'échec : 17 contournements, tous détectés.
- **Installation et recette sur NIXUS (15/12/2026)** : `courrier-deploy` depuis le PC du conducteur ; 46 sauvegardes ; construction sans `--no-cache` en 10 min 27 s (relancée après la fermeture de la fenêtre du PC) ; migration 019 appliquée ; API 0.6.6 ; `recette-tout.mjs` 298 contrôles conformes en une session (traces : `D-AC-2026-000013` à `D-AC-2026-000015`, trois contacts fictifs désactivés).
- **Publication** : demande de fusion n° 20 (commit `fa3707b`), quatre contrôles verts, fusion `c74c3ce`, étiquette `v0.6.6`, archive jointe, empreinte identique ; aucune alerte CodeQL ouverte.

## 0.6.5 du 15/12/2026, installée sur NIXUS, recettée par scripts et publiée sur GitHub le 15/12/2026 (n° 19, `915c03e`, étiquette `v0.6.5`)

Migration 018. Aucune dépendance changée : construction sans `--no-cache`.

- **Notifications par courriel (CE-141, E92, E101)** : choix de chaque personne dans son menu (« Notifications par courriel ») : aucune (défaut), immédiate, résumé chaque matin ; préférence `notify_email` (route `PUT /api/auth/preferences`), date du choix notée, journal `user.notify_email`. Service `notify-mail.js` : passage immédiat toutes les deux minutes, notifications réunies par personne ; résumé une fois par jour à partir de 7 h 30 ; contenu limité au numéro, au type (masqué pour un pli confidentiel), à la nature et à un lien (adresse publique) ; visibilité relue à l'envoi ; ni notification lue, ni antérieure au choix, ni trop ancienne (24 h, 48 h) ; rien sans messagerie réglée ; refus du serveur retenté ; bilans `job.notify_email` sans adresse. Le profil indique `mail_ready`. Migration 018 (`users.notify_email`, `users.notify_email_since`, `notifications.emailed_at`, `notifications.email_state`).
- **Code** : `rolesOf` extrait de `authMiddleware` (même calcul des rôles et des suppléances pour une requête et pour un envoi planifié) ; `jobs.js` lance les passages.
- **Aide** : procédure « Recevoir les notifications par courriel » (fiche « Bannettes ») ; explication du champ ; `docs/fonctionnel/notifications-courriel.md`.
- **Recette** : `recette-v065.mjs` (9 contrôles) ; `recette-tout.mjs` lance neuf scripts ; `recette-v064.mjs` accepte une instance plus récente ; `recette.mjs` attend la version 0.6.5.
- **Tests** : serveur 402 (9 nouveaux, `notif-courriel.test.js`, vrai envoi contre un faux serveur SMTP), sur sql.js et PostgreSQL 16.15 ; écrans 381 réussis et 1 ignoré (2 nouveaux, `notifmail.test.tsx`) ; `help:check` 22 ; typage, accessibilité, construction et audits à 0 ; `help:audit` réussi ; sur la démonstration, `recette-tout.mjs` 282 conformes ; preuves d'échec 11 sur 11.
- **Installation et recette sur NIXUS (15/12/2026)** : `courrier-deploy` depuis le PC du conducteur ; 45 sauvegardes ; construction sans `--no-cache` en 8 min 26 s ; migration 018 appliquée ; API 0.6.5 ; `recette-tout.mjs` 282 contrôles conformes en une session (traces : `D-AC-2026-000011` et `D-AC-2026-000012`, fictifs) ; messagerie non réglée sur NIXUS, aucun courriel ne part.
- **Publication** : demande de fusion n° 19 (commit `a2f157c`), quatre contrôles verts, fusion `915c03e`, étiquette `v0.6.5`, archive jointe, empreinte identique ; aucune alerte CodeQL ouverte.

## 0.6.4 du 09/12/2026, installée sur NIXUS, recettée par scripts et publiée sur GitHub le 15/12/2026 (n° 18, `ac686cd`, étiquette `v0.6.4`)

Aucune migration, aucune dépendance changée : construction sans `--no-cache`.

- **Défense en profondeur (E100)** : `pieces.tmpFile` reconstruit le chemin d'un fichier temporaire à partir du dossier temporaire et d'un nom généré (`up-` ou `mcp-` et 24 caractères hexadécimaux) ; tout autre chemin vaut « fichier absent » (400 `FILE_MISSING`) et n'est ni lu, ni déplacé, ni effacé. Appliqué au dépôt d'une pièce, au dépôt du document final et à l'effacement par `upload.js`. Le service de l'envoi en série contrôle le type de l'entité, de la date, des ids et de la langue (400 `VALIDATION`), en plus du schéma ; `letters.dmy` ne formate qu'un texte.
- **Assistant (E70)** : 23 intentions FR et NL (14 nouvelles) ; question sans accent ni majuscule ; clé reconnue au début d'un mot, « = » final pour un mot entier, la plus longue l'emporte quand deux clés se recouvrent, l'intention qui compte le plus de clés est retenue ; bouton « Ouvrir l'écran » seulement si le rôle ouvre l'écran, sinon « Cet écran n'est pas ouvert à votre rôle » ; recherche vers « Registre des entrées » pour le registre et vers la recherche globale pour les autres. Défauts corrigés : « registre » ouvrait « Enregistrer un courrier », et les liens menaient un agent vers des écrans du registre.
- **Aide** : une question sur l'assistant dans la fiche du mode d'emploi ; `docs/fonctionnel/aide.md`.
- **Recette** : `recette-v064.mjs` (15 contrôles) ; `recette-tout.mjs` lance huit scripts ; `recette-v063.mjs` accepte une instance plus récente.
- **Tests** : serveur 393 (8 nouveaux, `defense-e100.test.js`), sur sql.js et PostgreSQL 16 ; écrans 379 réussis et 1 ignoré (53 nouveaux, `chatbot.test.tsx`) ; `help:check` 22 ; typage, accessibilité, construction et audits à 0 ; `help:audit` réussi ; sur la démonstration, `recette-tout.mjs` 273 conformes ; preuves d'échec 15 sur 15.
- **Installation et recette sur NIXUS (15/12/2026)** : `courrier-deploy` depuis le PC du conducteur ; 44 sauvegardes ; construction sans `--no-cache` en 8 min 1 s ; aucune migration ; API 0.6.4 ; `recette-tout.mjs` 273 contrôles conformes en une session (traces : `D-AC-2026-000008` et `D-AC-2026-000009`, fictifs).
- **Publication** : demande de fusion n° 18 (commit `9e54f31`), quatre contrôles verts, fusion `ac686cd`, étiquette `v0.6.4`, archive jointe, empreinte identique ; après l'analyse CodeQL de `main`, les 18 alertes ouvertes (E25, E100) sont fermées comme corrigées.

## 0.6.3 du 08/12/2026, installée sur NIXUS, recettée par scripts et publiée sur GitHub le 08/12/2026 (n° 17, `c1c6c25`, étiquette `v0.6.3`)

Migration 017. Aucune dépendance changée : construction sans `--no-cache`.

- **Document final d'un courrier sortant (CE-103, E66)** : cadre « Document final » sur la fiche ; dépôt d'un PDF (vérifié sur ses premiers octets, plafond des pièces) par l'auteur, le registre ou le responsable du service tant que le courrier n'est ni envoyé ni abandonné ; « Remplacer le document final » garde les dépôts précédents ; lien « Ouvrir le document » ; l'historique cite le dépôt ; envoyé par courriel, c'est ce document qui part. Migration 017 (table `outgoing_documents`, nature d'historique `document`, table `outgoing_events` reconstruite) ; routes `POST` et `GET /api/outgoing/:id/document` ; outils MCP `deposit_outgoing_document` et `read_outgoing_document` ; droit `rights.document`.
- **Envoi en série (CE-107, E89)** : écran « Envoi en série » (`/sortant/serie`, menu du registre) ; courriers validés ce jour ou avant et pas encore envoyés, avec leur adresse ; « Imprimer les lettres (PDF) » (toute la série ou les courriers cochés, une lettre par page) ; « Envoyés par la poste » pour les courriers cochés, tout ou rien ; « Postés ce jour » et « Liste de dépôt postal (PDF) » en FR ou NL. Un courrier avec document final s'imprime depuis son lien. Routes `GET /api/outgoing/batch`, `/batch/letters`, `/batch/deposit-list`, `POST /api/outgoing/batch/send` ; outils MCP `get_outgoing_batch`, `get_outgoing_batch_letters`, `get_outgoing_deposit_list`, `send_outgoing_batch`.
- **Corrections** : une lettre avec pied de page ne fait plus deux pages ; sur PostgreSQL, les compteurs de clés repartent après la plus grande clé après les migrations ; le test d'écran du modèle de lettre attend la valeur chargée et l'attente des assertions d'écran passe à 5 secondes (échec intermittent de la CI de la 0.6.2).
- **Code** : la réception des fichiers est commune aux pièces et au document final (`src/upload.js`) ; la lettre PDF se dessine par page (`drawLetter`) pour la série.
- **Aide** : fiche « Envoi en série » ; procédure « Déposer le document final signé » ; renvois ; données de démonstration avec trois courriers sortants ; captures régénérées.
- **Recette** : `recette-v063.mjs` (21 contrôles) ; `recette-tout.mjs` lance sept scripts ; `recette.mjs` attend 21 fiches et la version 0.6.3.
- **Tests** : `sortant-serie.test.js` (12), un test PostgreSQL du compteur de clés, `serie.test.tsx` (9) ; contrôle statique SQL étendu au nom de table contrôlé de `resetIdentities` ; 15 preuves d'échec, toutes détectées.
- **Installation et recette sur NIXUS (08/12/2026)** : 43 sauvegardes, construction en 3 min 20 s environ, migration 017 appliquée, API 0.6.3 ; `recette-tout.mjs` : 258 contrôles conformes en une session ; trace : `D-AC-2026-000005` et `D-AC-2026-000006` (fictifs, envoyés par la poste).
- **Publication** : demande de fusion n° 17, `tests` vert au premier passage, 11 alertes CodeQL nouvelles analysées et non exploitables (E100), fusion `c1c6c25`, étiquette `v0.6.3`, empreinte de l'archive identique sur le PC, sur NIXUS et sur GitHub.

## 0.6.2 du 08/12/2026, installée sur NIXUS, recettée par scripts et publiée sur GitHub le 08/12/2026 (n° 16, `4426867`, étiquette `v0.6.2`)

Migration 016. Aucune dépendance changée : construction sans `--no-cache`.

- **Alertes CodeQL (E98)** : le contrôle d'adresse des réglages de messagerie (`mail-settings.js`) n'emploie plus d'expression régulière ambiguë ; temps linéaire ; test de durée (`adresse-email.test.js`).
- **Entité active dans l'en-tête (CE-002, E3)** : liste « Entité active » (composant `HeaderEntity`) pour qui a un rôle dans deux entités ; le choix vaut pour tous les écrans, se garde dans l'adresse (`?entite=`) et est retenu dans le navigateur ; les boutons d'entité des écrans disparaissent ; neuf fiches d'aide adaptées.
- **Demande d'enregistrement complet d'un pli (CR-006, E60)** : sur la fiche d'un pli confidentiel remis, le destinataire nommé clique sur « Demander l'enregistrement complet » (note facultative, 1 000 caractères) ; le secrétariat et le gestionnaire reçoivent la notification « Enregistrement complet d'un pli demandé » et voient la demande sur la fiche ; ils y répondent en changeant le niveau. Migration 016 (`full_request_at`, `full_request_by`, `full_request_note`, nature `demande_enregistrement`, table `notifications` reconstruite) ; route `POST /api/mails/:id/full-request` ; outil MCP `request_full_registration` ; droit `rights.full_request` ; la note n'entre pas au journal d'audit et n'est jamais lue par un assistant.
- **Raccourcis clavier (CE-151)** : Ctrl + Entrée (enregistrer, et passer au suivant dans la file), Alt + Page suivante et Alt + Page précédente (fichier de la file), Alt + A (formulaire d'attribution), Alt + P (prendre en charge), « ? » (liste des raccourcis, aussi dans le menu de la personne). Un raccourci clique le bouton visible qu'il vise, rien d'autre.
- **Visite guidée (CE-157)** : à la première ouverture du tableau de bord, des bannettes, du registre, de l'enregistrement, de la file, du courrier sortant, des tâches et de la recherche ; étapes tirées de la fiche d'aide (but de l'écran, entité active, recherche, aide, raccourcis) ; relançable par « Visite guidée de cet écran » ; fermée par Échap ; jamais ouverte sous un outil d'essai (E99).
- **Scripts de recette** : `recette-tout.mjs` (une seule session du compte de recette pour les six scripts, passée par une variable de processus, puis déconnexion) et `session.mjs` ; `recette.mjs` attend la version 0.6.2.
- **Aide** : procédures « Demander l'enregistrement complet d'un pli confidentiel », « Répondre à une demande d'enregistrement complet d'un pli », « Gagner du temps avec les raccourcis clavier », « Revoir la visite guidée d'un écran » ; explication du champ « Note pour le registre » ; captures régénérées.
- **Tests** : serveur 372 tests, 0 échec, 0 ignoré, sur sql.js et sur PostgreSQL 16.15 ; écrans 317 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; sur la démonstration, `recette-tout.mjs` : 41, 5, 36, 69, 37 et 49 contrôles conformes ; preuves d'échec : 13 contournements détectés, 1 mutant équivalent. Défaut trouvé par `recette.mjs` pendant la construction et corrigé : la liste de l'en-tête n'avait ni identifiant ni nom (remarque de Chrome).

## 0.6.1 du 08/12/2026, installée sur NIXUS, recettée par scripts et publiée sur GitHub le 08/12/2026 (n° 13, `73f5de6`, étiquette `v0.6.1`)

Petite version née de la recette de la 0.6.0. Aucune migration. Dépendances changées (`exceljs` sort de l'image, `react-router-dom` 7.18.7) : construction **avec `--no-cache`**.

- **Limite de connexion réglable en acceptance (E96)** : `LOGIN_RATE_MAX` dans `.env` relève la limite de 15 connexions par quart d'heure, seulement si `APP_ENVIRONMENT=acceptance` ; ignoré en production ; une valeur absurde ou inférieure à 15 est ignorée. Passé au conteneur par `docker-compose.yml`, décrit dans `.env.example`.
- **Scripts de recette** : `recette.mjs` ouvre, au contrôle 11, le premier courrier non confidentiel (il échouait sur un pli) et attend la version 0.6.1 ; `recette-confidentialite.mjs`, `recette-e55.mjs` et `recette-v060.mjs` comptent en échec une interruption hors d'un contrôle (un passage interrompu s'était dit « conforme ») ; `recette-v060.mjs` accepte toute version 0.6.x.
- **Audits de dépendances revenus à 0** : le 08/12/2026, `npm audit --omit=dev` signalait 7 alertes côté serveur (2 hautes), toutes par `exceljs` 4.4.0 (`unzipper`, `glob`, sans correctif), et 2 alertes hautes côté interface (`react-router` avant 7.18.5). Aucune n'était exploitable ici (l'application n'écrit que des classeurs et ne fait pas de rendu côté serveur), mais le standard exige 0.
- **Export Excel sans dépendance** : écrivain maison `backend/src/xlsx-writer.js` (classeur d'une feuille : en-têtes en gras, première ligne figée, filtre, largeurs, cellules toujours en texte) ; `exceljs` ne sert plus qu'aux tests, pour relire le fichier produit ; il sort de l'image de production (E86 clos). Fichier validé par `exceljs`, `openpyxl` et LibreOffice ; et, à la recette du 08/12/2026, par Microsoft Excel 16.0 (aucune réparation).
- **`react-router-dom` 7.18.7** (correctif de sécurité).
- **Archive** : dix images produites par les scripts de recette, entrées par erreur dans l'archive 0.6.0 (non publiée), sont retirées et exclues par `.gitignore`.
- **Tests** : serveur 360 tests, 0 échec, aucun ignoré, sur sql.js et sur PostgreSQL 16.15 ; écrans 304 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; sur la démonstration, les six scripts de recette : 41, 5, 36, 69, 37 et 49 contrôles conformes ; preuve d'échec de la garde des scripts : un mauvais mot de passe donne « ÉCHEC interruption avant la fin » et un code de sortie 1 dans les trois scripts corrigés. Captures d'aide non régénérées (aucun écran ne change ; elles montrent `v0.6.0` au bas du menu).

## 0.6.0 du 25/11/2026, installée sur NIXUS le 25/11/2026, recettée par scripts le 08/12/2026, publiée avec la 0.6.1

Version unique décidée par le conducteur le 24/11/2026 (E94) : parties des étapes 5 bis, 6, 9, 10, 11, 15, 16 et 17, et préparation de l'étape 8. Migrations 012 à 015. Dépendances ajoutées : `exceljs` 4.4.0 (surcharge `uuid` 11.1.1, E86), `nodemailer` 10.6.1 (E87), `pdfkit` 0.18.0, `pg` 8.23.1 ; construction avec `--no-cache`. Le moteur de base ne change pas à l'installation : PostgreSQL est livré dormant (E85).

- **Listes, recherche, exports (CE-121, CE-122, CE-127)** : filtres de toutes les listes (période, type, service, expéditeur, urgence, retard, confidentialité, échéance) et tri par colonne, gardés dans l'adresse ; recherche globale dans l'en-tête (`/recherche`) ; exports CSV (séparateur « ; », formules neutralisées) et Excel ; liste imprimable. Toujours limités aux courriers que la personne lit ; un pli confidentiel n'y montre que son objet fixe (E56, E79 clos).
- **Délais (CE-074 à CE-076)** : délai par type en jours ouvrables ou calendrier, jours fériés belges calculés et jours fériés locaux, échéance gardée sur le courrier, prolongation avec motif, onglet et filtre « En retard ».
- **Rappels et escalades (CE-075, CE-140)** : une exécution par jour, rappel avant l'échéance, escalade au responsable puis au secrétariat (réglables par entité), dans la cloche (E92).
- **Tâches et mentions (CE-072, CE-140)** : tâches liées à un courrier, écran « Mes tâches », mention d'une personne dans un commentaire, notifications (E68, E69 clos).
- **Accusés de réception et modèles (CE-090, CE-091, CE-095, CL-005)** : texte tiré du modèle de l'entité, dans la langue de l'expéditeur, avec numéro, date, service traitant et son contact ; envoi par courriel (SMTP réglé dans Paramètres, mot de passe chiffré) ou lettre PDF postée ; messages préparés de transfert, de transmission et de pièces complémentaires (E90) ; contact des services et des entités (migration 013).
- **Tableau de bord par rôle (CE-125)** : à traiter, en retard, échéances de la semaine, derniers courriers, mes tâches ; file « À enregistrer » et courriers sans service pour le registre (E91).
- **Correction de la date de réception (CE-044)** : registre seulement, motif obligatoire, dans l'année du numéro, échéance recalculée sauf prolongation (E1 clos, E93).
- **Suppléances (CE-003)** : période, lecture des bannettes de l'absent, droits d'agent, historique « en suppléance de », bandeau du suppléant, gestion par la personne ou le gestionnaire (E88 ; migration 014).
- **Courrier sortant (CE-013, CE-014, CE-100 à CE-106)** : brouillon, réponse liée préremplie, circuit simple de validation réglable par entité, numéro de départ `D-<préfixe>-<année>-<numéro>` attribué à la validation seulement, renvoi et abandon avec motif, envoi (courriel avec la lettre PDF jointe, poste, recommandé avec suivi, main propre), courrier d'entrée « répondu », modèle de lettre par entité et par langue (E89 ; migration 015).
- **PostgreSQL 16 (étape 8, préparation)** : pont propre à l'application (traducteur, fil d'exécution `pg`, interface inchangée), outil de copie de `app.db`, service `db` dans `docker-compose` au profil `postgres`, vidage `pg_dump` dans `backup.sh`, route de santé qui interroge la base, procédure de bascule et de retour arrière dans `docs/POSTGRESQL.md` (E85, à faire valider par Renaud).
- **Corrections** : écran du pli confidentiel (E82 à E84 clos) ; `nodemailer` passé en 10.x pour une alerte haute de la 8.x.
- **Défauts trouvés par les tests pendant la construction et corrigés avant la livraison** : nom de table erroné dans le courrier sortant ; texte « Confirmer » absent ; actions en suppléance non notées à l'historique ; motif fait d'espaces accepté pour une prolongation ; mention possible d'une personne non autorisée sur un courrier restreint ; fil d'exécution du pont non libéré quand la connexion échoue ; recalage des compteurs sur une clé textuelle à la copie ; erreur de pièce jointe déguisée en panne de messagerie ; filtre « clos et annulés » du tableau de bord du registre non couvert par un test ; deux étiquettes identiques « Serveur SMTP » ; identifiants de champs en double entre deux formulaires d'une même fiche.
- **Aide** : cinq fiches nouvelles, « Recherche », « Mes tâches », « Tableau de bord », « Suppléances » et « Courrier sortant » (20 fiches) ; procédures nouvelles pour l'accusé de réception, les messages préparés, la correction de date, les modèles et la lettre ; captures régénérées.
- **Outils** : script de recette `recette-v060.mjs` ; banc des preuves d'échec `docs/essais/preuves-echec.mjs`.
- **Tests** : serveur 347 tests, 0 échec, sur sql.js et sur PostgreSQL 16.15 (deux passages complets) ; écrans 304 réussis et 1 ignoré ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; preuves d'échec : serveur 28 sur 28, interface 9 sur 11 et 2 mutants équivalents (`docs/SECURITE.md`) ; sur la démonstration : `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37 et `recette-v060.mjs` 49 contrôles conformes.

## 0.5.0 du 24/11/2026, installée sur NIXUS, recettée (script et écran) et publiée sur GitHub le 24/11/2026

Étape 5, première moitié : confidentialité (CR-001 à CR-005, CR-007, CR-008, CA-005) et E75. Migration 011, aucune dépendance changée, construction sans `--no-cache`. Détail du périmètre dans `docs/fonctionnel/confidentialite.md`.

- **Trois niveaux** : normal (comportement habituel), restreint (registre et personnes désignées seulement, E76), confidentiel (pli remis fermé : registre et destinataire nommé seulement). Niveau et personnes désignées choisis à l'enregistrement ; un pli confidentiel n'a ni scan, ni objet (texte fixe « Pli confidentiel remis fermé »), ni service ; un courrier déjà enregistré ne devient pas confidentiel (E77).
- **Remise du pli fermé** : qui remet, qui reçoit, quand ; une seule fois, sans notification (E78). Route `POST /api/mails/:id/handover`.
- **Changement de niveau** : `PUT /api/mails/:id/confidentiality` (registre de l'entité, motif obligatoire), au journal d'audit sans objet ni nom et à l'historique, lisible du registre seulement. `GET /api/mails/designable-users` : agents et responsables actifs de l'entité, pour le registre.
- **Mêmes droits partout (CR-008)** : le niveau est relu en base à chaque contrôle (`canSeeMail`) ; fiche, pièces, historique, commentaires, bannettes, compteurs, recherche et cloche n'affichent pas un courrier invisible ; les droits de traitement s'ajoutent à la désignation ; `take()` applique le niveau.
- **Assistants (CA-005)** : un courrier confidentiel ne livre ni objet, ni note, ni destinataire écrit, ni référence, ni commentaire, ni pièce par l'API MCP ; trois outils : `set_mail_confidentiality`, `handover_mail`, `list_designable_users`.
- **Interface** : choix du niveau et des personnes à l'enregistrement, carte « Confidentialité » sur la fiche, pastille cadenas dans le registre et les bannettes, historique avec changements de niveau et remise ; un fichier de la file ne s'enregistre pas comme pli confidentiel.
- **E75** : le serveur refuse (409 `SELF_CHANGE`) que l'on change son propre rôle d'application ou désactive son propre compte ; l'écran verrouille le rôle de sa propre ligne et n'y propose plus « Désactiver ».
- **Aide** : une procédure « Enregistrer un courrier restreint ou un pli confidentiel », une procédure « Changer le niveau de confidentialité » et une question, FR et NL ; 15 fiches.
- **Documents et outils** : documents de l'archive corrigés (E73) ; scripts `recette.mjs` corrigé, `recette-e55.mjs`, `recette-parcours.mjs` et `recette-confidentialite.mjs` versés (E74).
- **Installation et recette sur NIXUS (24/11/2026)** : (46 sauvegardes, archive d'empreinte identique sur le PC et sur NIXUS, construction sans `--no-cache` en 8 min 7 s, `courrier-api` Healthy en 61,1 s, migration 011 appliquée au démarrage, API 0.5.0). Recette par script sur NIXUS le 24/11/2026 : `recette.mjs` 38, `recette-faq.mjs` 5, `recette-agent.mjs` 69, `recette-e55.mjs` 36 et `recette-confidentialite.mjs` 37 contrôles conformes, aucune remarque de Chrome sur 13 écrans et fenêtres ; dix comptes de test désactivés et sept courriers fictifs annulés par les scripts (numéros conservés au registre).
- **Recette visuelle** : Recette visuelle du 24/11/2026 (Claude dans le navigateur du conducteur, comptes d'essai du secrétariat et d'agent, mots de passe saisis par le conducteur) : courrier restreint `AC-2026-000022` (personne désignée, niveau levé avec motif, annulé) et pli confidentiel `AC-2026-000023` (sans objet, sans scan, remise enregistrée) ; formulaire, fiche, registre, historique et vue de l'agent désigné conformes ; trois défauts d'écran relevés (E82 à E84), aucun défaut de sécurité. `AC-2026-000023` reste au registre, non annulé.
- **Publication** : Publiée le 24/11/2026 : branche `version/v0.5.0`, demande de fusion n° 12 (commit `b230e8d`), quatre contrôles verts (`tests` en 1 min 52 s, CodeQL sans alerte nouvelle), fusion `9e9397b`, étiquette `v0.5.0`, publication avec l'archive installée ; empreinte SHA-256 `982336ab…b52eae` identique sur le PC, sur NIXUS et sur GitHub.
- **Tests** : serveur 196 tests, 0 échec ; écrans 177 réussis et 1 ignoré, 0 échec ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; sur la démonstration : `recette.mjs` 38, `recette-faq.mjs` 5, `recette-agent.mjs` 69, `recette-e55.mjs` 36 et `recette-confidentialite.mjs` 37 contrôles conformes ; preuves d'échec : 19 contournements sur 19 détectés côté serveur, 13 sur 13 côté interface, 1 mutant équivalent (`docs/SECURITE.md`).

## 0.4.1 du 24/11/2026, installée sur NIXUS, recettée par script et publiée sur GitHub le 24/11/2026

Étape 4 bis : correction de l'écart E55 relevé à l'audit complet du cahier des charges. Remplace la 0.4.0, déjà installée sur NIXUS (migration 010 en base depuis le 17/11/2026). Aucune migration nouvelle, aucune dépendance changée, construction sans `--no-cache`.

- **Prise en charge sans agent nommé** : un courrier attribué à un service sans agent nommé (CE-061) se prend en charge par tout agent ou responsable de ce service, qui devient l'agent nommé (nom sur la fiche, bannette « Moi », droit de clôture). Avec un agent nommé, lui seul le prend en charge, comme en 0.4.0. Un courrier non attribué, annulé, d'une autre entité ou d'un service dont on n'est pas membre reste refusé (403 ou 409).
- **Droits annoncés** : `rights.take` est vrai pour tout membre du service quand personne n'est nommé ; l'interface n'affiche le bouton que dans ce cas.
- **Textes** : message du bouton, fiche d'aide « Bannettes » (FR et NL) et `docs/fonctionnel/traitement.md` décrivent la nouvelle règle.
- **Tests** : serveur 175 (un test remplacé par deux), interface inchangée à 160 réussis et 1 ignoré ; preuve d'échec : neutraliser la règle fait échouer deux tests, neutraliser le droit annoncé en fait échouer un ; scripts de recette sur la démonstration : `recette.mjs`, `recette-agent.mjs` et `recette-faq.mjs` conformes.
- **Installation et recette sur NIXUS (24/11/2026)** : construction en 2 min 23 s, aucune migration appliquée (010 déjà en base). Recette par script sur NIXUS le 24/11/2026 : `recette.mjs` 38 contrôles conformes (après correction du script, qui ouvrait en tête du registre un courrier annulé laissé par une recette précédente : correction faite sur le PC, à verser en 0.5.0, E74) ; `recette-faq.mjs` 5 ; `recette-agent.mjs` 69 ; `recette-e55.mjs` (nouveau, à verser en 0.5.0) 37, dont la prise en charge sans agent nommé à l'écran, avec agent nommé, par le responsable, et le refus aux autres services ; aucune remarque de Chrome sur 13 écrans et fenêtres ; sept comptes de test désactivés et quatre courriers fictifs annulés par les scripts.
- **Publication** : Publiée le 24/11/2026 : branche `version/v0.4.1`, demande de fusion n° 11 (commit `dd22620`), quatre contrôles verts (`tests` en 2 min 7 s, CodeQL sans alerte nouvelle), fusion `bb5e03c`, étiquette `v0.4.1`, publication avec l'archive installée ; empreinte SHA-256 `018c632e…02d8cf` identique sur le PC, sur NIXUS et sur GitHub. La 0.4.0 avait été publiée le 17/11/2026 (demande de fusion n° 10, fusion `4533ec5`, étiquette `v0.4.0`).
- **Documents** : écarts E56 à E71 ouverts après l'audit, E55 et E72 clos, planning révisé, notes de livraison avec les trois questions RGPD.

## 0.4.0 du 17/11/2026, installée sur NIXUS le 17/11/2026 sans recette consignée, remplacée par la 0.4.1

Étape 4 du planning : traitement (CE-070, CE-071, CE-073, CE-079). Migration 010, aucune dépendance changée, construction sans `--no-cache`.

- **Prise en charge** : l'agent nommé du courrier la fait en un clic ; son nom apparaît sur la fiche et dans les listes. Un collègue, le responsable, le secrétariat, l'auditeur ou l'administrateur reçoivent 403 ; un courrier non attribué, annulé ou déjà pris reçoit 409.
- **Clôture** : l'agent nommé ou le responsable du service, depuis « en traitement » seulement, avec un motif actif de l'entité du courrier et une note facultative ; le secrétariat et le gestionnaire du registre sont notifiés. **Réouverture** : secrétariat et gestionnaire avec un motif obligatoire ; le courrier revient « en traitement » chez la personne qui l'avait pris en charge, qui est notifiée.
- **Motifs de clôture** : table `close_reasons` par entité, quatre motifs par défaut (répondu, traité sans réponse, transmis à l'extérieur, classé sans suite) posés par la migration et à la création d'une entité ; gérés par le gestionnaire du registre ou l'administrateur dans Administration › Types de courrier ; un motif désactivé reste lisible sur les courriers déjà clos.
- **Commentaires** : portée « service traitant » ou « entité » choisie à chaque commentaire, sans valeur par défaut ; ni modification ni suppression ; le texte n'entre jamais au journal d'audit ni dans la cloche.
- **Historique complet** : enregistrement, attributions, prise en charge, commentaires lisibles par la personne, clôtures, réouvertures, consultations (registre seulement). L'historique d'attribution a quitté le cadre « Attribution » pour le cadre « Traitement ».
- **Attribution et traitement** : un changement d'agent ou de service, ou un renvoi, remet le courrier à « attribué » ; un courrier clos refuse l'attribution, le changement d'agent et le renvoi (409 `CLOSED`).
- **Statut** : l'API rend `enregistre`, `en_traitement`, `clos` ou `annule` ; le filtre de statut du registre les connaît (E50). Bannette « Clos » pour les agents et responsables (E54) ; la cloche gagne les natures « commentaire », « clos » et « rouvert ».
- **Interface** : cadre « Traitement » dans la fiche (`TraitementCard`), motifs de clôture dans la page des types (`CloseReasonsCard`), couleurs de statut communes (`STATUS_COLOR`), textes FR et NL, sept explications de champs, trois procédures d'aide (Bannettes : prendre en charge et clore, commenter ; Registre : rouvrir ; Types : motifs de clôture).
- **API et MCP** : 11 routes (`POST /api/mails/:id/take`, `close`, `reopen`, `GET` et `POST /api/mails/:id/comments`, `GET /api/mails/:id/history`, cinq routes de `/api/close-reasons`), 11 outils MCP (95 routes, 89 outils exposés).
- **Tests** : `traitement.test.js` (25 tests : droits, transitions, motifs, commentaires, historique, filtre, cloisonnement, MCP, migration 010 sur une base de la 0.3.1) ; `traitement.test.tsx` (16 tests). Trois tests existants adaptés : compteurs avec la clé `clos`, parité des routes avec `close-reasons`, historique d'attribution déplacé ; le contrôle SQL statique tolère `STATUS_SQL` (E53).
- **Scripts de recette** : `recette-agent.mjs` joue aussi le traitement (69 contrôles sur la démonstration, deux contrôles faux corrigés pendant la mise au point) ; `recette.mjs` attend la version 0.4.0 ; `audit-fiches.spec.ts` connaît l'absence de l'onglet « Clos » chez le compte de démonstration.
- **Décomptes** : serveur 174 tests, 0 échec ; écrans 160 réussis et 1 test strict ignoré, 0 échec ; `help:check` 22 ; typage, accessibilité statique et construction à 0 erreur ; `npm audit --omit=dev` à 0 dans les deux dossiers ; `help:audit` réussi ; sur la démonstration : `recette.mjs` 38 contrôles, `recette-faq.mjs` 5 (deux passages), `recette-agent.mjs` 69 ; preuves d'échec 24 sur 24 (serveur) et 15 sur 15 (interface).
- **Écarts** : E50 à E55 ouverts, E49 clos (`ECARTS-CDC.md`).

## 0.3.1 du 17/11/2026, installée sur NIXUS, recettée par script et publiée sur GitHub le 17/11/2026

Correction d'un cas de réattribution trouvé en jouant l'attribution avec de vrais comptes (`recette-agent.mjs`, sur l'instance de démonstration) après l'installation de la 0.3.0. Aucune migration, aucune dépendance changée, aucun changement d'écran ni d'aide : l'archive reprend la 0.3.0 et en diffère par cinq fichiers de code, de test et d'outil, plus les numéros de version et les documents.

- **Réattribution au service qui était en copie** : le secrétariat renvoyait un courrier du service A au service B, qui l'avait en copie, et le serveur refusait (409 `SERVICE_INVALID`) parce qu'un service ne peut être traitant et en copie à la fois. Désormais, sans liste de copies donnée, le nouveau service traitant quitte la liste des copies ; une liste donnée qui le contient reste refusée. Cas courant : un service renvoie, le secrétariat réattribue à celui qui était informé.
- **Nouveau test** (`attribution.test.js`, 31 tests dans le fichier) : réattribution au service en copie avec et sans liste, puis après un renvoi. Il échoue quand on retire la correction (preuve jouée : 1 test en échec).
- **Nouveau script de recette** `frontend/help-capture/recette-agent.mjs` : crée trois comptes de test (agent du service A, agent du service B, responsable du service A, mot de passe aléatoire jamais affiché) et un courrier fictif, joue le parcours avec chacune de ces identités et celle du secrétariat (rien de lisible avant l'attribution, lecture seule de l'agent, nomination par le responsable, notifications et cloche, renvoi avec motif depuis l'écran, réattribution, cloisonnement de l'autre entité), puis annule le courrier avec un motif et désactive les comptes, même en cas d'échec. 45 contrôles conformes sur la démonstration ; il a trouvé le défaut ci-dessus.
- **Décomptes** : serveur 149 tests, écrans 144 réussis et 1 test strict ignoré, `help:check` 22, `help:audit` réussi, `recette-faq.mjs` 5, preuves d'échec 18 sur 18 (serveur) et 8 sur 8 (interface). Sur la démonstration : `recette.mjs` 38 contrôles, `recette-agent.mjs` 45. **Sur NIXUS** : `recette.mjs` 38 contrôles conformes (dont aucune remarque de Chrome sur 13 écrans et fenêtres) et `recette-agent.mjs` 46 contrôles conformes, comptes de test désactivés et courrier fictif annulé à la fin.
- **Publication** : demande de fusion n° 9 (commit `661ad9b`, 95 fichiers : 20 `A`, 75 `M`, aucun `D`), quatre contrôles verts (`tests` en 1 min 36 s, CodeQL), fusion `f766f1e`, étiquette `v0.3.1`, publication avec `courrier-v0_3_1.tar.gz` ; empreinte SHA-256 `249e5636…6b81` identique sur le PC, sur NIXUS, dans la publication et dans l'archive de Claude. Deux fichiers d'outils gardent dans le dépôt leur version validée par CodeQL, différente de celle de l'archive : voir l'écart E49.

## 0.3.0 du 17/11/2026, installée sur NIXUS le 17/11/2026, non publiée, remplacée par la 0.3.1

Étape 3 du planning : attribution du courrier. Migration 009 ; aucune dépendance ajoutée ni changée ; `npm ci` relit les verrous.

- **Attribution** : le secrétariat et le gestionnaire attribuent un courrier à un service traitant (un seul à la fois), à des services en copie et, facultativement, à un agent nommé du service ; changer le service d'un courrier déjà attribué demande un motif. Le responsable de service change l'agent dans son service. Tout membre du service traitant renvoie au secrétariat un courrier qui n'est pas le sien, avec un motif ; le courrier revient dans « À attribuer ». Historique de chaque fiche et journal d'audit sans objet ni expéditeur.
- **Visibilité** : l'agent et le responsable lisent le courrier de leurs services (traitant ou copie) ou qui les nomme, et ses fichiers, dans l'entité où ils ont ce rôle ; ils ne modifient, n'annulent ni n'attribuent rien (champ `rights` de la fiche, l'écran ne propose que ce que le serveur accepte). L'administrateur, l'auditeur et l'autre entité ne lisent rien. Lectures de l'agent au journal des consultations.
- **Bannettes** : page « Bannettes » avec onglets et compteurs : « À enregistrer » (renvoie à la file) et « À attribuer » pour le secrétariat ; « Mon service », « Moi » et « En copie » pour l'agent et le responsable. `GET /api/mails?box=` et `GET /api/mails/counts`.
- **Cloche** dans l'en-tête : courrier attribué à la personne, à son service, mis en copie, renvoyé au secrétariat ; numéro et nature seulement ; relue toutes les minutes.
- **Utilisateurs** : choix des services d'un agent ou d'un responsable par entité (`service_ids`), conservés si une mise à jour des rôles ne les mentionne pas.
- **API et MCP** : 7 routes (84 au total) et 7 outils (77 exposés) ; parité contrôlée.
- **Aide** : fiche « Bannettes » FR et NL (15 fiches), 2 captures annotées par langue, fiche du registre et fiche des utilisateurs complétées ; recette : 15 fiches, contrôles des bannettes, de la cloche et de la fiche d'attribution (lecture seule).
- **Outils** (écart E43) : `demo-server.cjs` ne sort plus du dossier construit (6 adresses d'attaque essayées) ; `recette.mjs` et `recette-faq.mjs` : titre d'essai de la FAQ unique à chaque passage, attente de la fin du chargement après la connexion. Ces trois fichiers sont maintenant dans l'archive ; `recette-faq.mjs` et les correctifs ont été reconstruits (l'archive de départ ne contenait pas la version du dépôt) : à comparer avec le dépôt.
- **Décomptes** : voir `MANIFESTE.md`. Preuves d'échec : 17 contournements sur 17 détectés côté serveur, 8 sur 8 côté interface (`docs/SECURITE.md`).

## 0.2.9 du 17/11/2026, installée sur NIXUS, recettée et publiée sur GitHub le 17/11/2026

Corrections constatées à la recette de la 0.2.8, qui n'est pas publiée : l'archive 0.2.9 reprend tout le contenu de la 0.2.8. Sans migration autre que la 008 de la 0.2.8, aucune dépendance changée depuis la 0.2.8.

- **Erreur de l'aide, écran « Entités et registres »** : la fiche disait de cliquer sur un bouton « Modifier » qui n'existe pas ; sur cet écran, un clic sur une ligne du tableau ouvre la fenêtre de modification. Zones et procédures réécrites d'après l'écran, y compris « Numéros attribués », texte de la fenêtre du registre et non colonne du tableau. Constatée par le script de recette (le bouton introuvable) et confirmée dans le code.
- **Audit « fiche contre écran réel »** (`npm run help:audit`, `help-capture/audit-fiches.spec.ts`) : pour chaque fiche, tout libellé cité dans la liste des zones doit exister à l'écran de la fiche ; les absences normales (états conditionnels, titres de fenêtre) sont listées avec leur raison. Il a signalé l'erreur ci-dessus avant correction et passe sur les 14 fiches.
- **Capture de « Créer un compte »** : elle était rattachée à la procédure « Modifier les rôles d'un compte » (reste d'une modification de ma part dans la fiche) ; remise sur la bonne procédure. Nouveau test : chaque capture de procédure illustre la bonne procédure.
- **Titre « Entités » de la fenêtre « Nouveau service »** : `for="entity_ids"` visait un élément absent (erreur de Chrome) ; composant `GroupItem`, 22 champs au total.
- **Champs sans identifiant ni nom** (information de Chrome sur Contacts et sur la fiche d'un courrier) : zones « Rechercher » du registre, des contacts et des consultations, champs de motif d'annulation et de désactivation, champ de l'assistant : `name` ajouté. Test statique et test sur le rendu des écrans et des fenêtres.
- **Tests étendus** aux fenêtres des services, des types, des entités et des registres : étiquettes bien reliées, aucune étiquette orpheline, champs nommés (cases à cocher exclues, Chrome ne les signale pas).
- **File « À enregistrer » de démonstration** : un fichier fictif (image générée par le script, aucun contenu réel) y est déposé ; la capture montre le fichier, le formulaire, les boutons de la file et « Rejeter ce fichier », avec 4 repères numérotés. Les repères peuvent maintenant viser un bouton par son libellé.
- **Script de recette** `frontend/help-capture/recette.mjs` (Playwright, Chrome du poste, `RECETTE_URL`, `RECETTE_USER`, `RECETTE_PASSWORD`, jamais dans le script) : rejoue sur n'importe quelle instance la version affichée, le panneau et les captures, nginx, le néerlandais, la FAQ (création, correction, retrait), les clés brutes, le parcours avec `#`, l'image de création d'un compte, puis les remarques de Chrome (avec l'élément visé) et les étiquettes mal reliées sur 11 écrans et fenêtres. Écrit `rapport.txt` et des captures. Il a trouvé en 3 minutes ce que mes tests et vos essais manuels n'avaient pas vu.
- Captures régénérées (versions affichées 0.2.9) : 36 images, 2,3 Mo.

Suites : serveur 118 tests, écrans 117 tests (un test strict ignoré hors `help:check`), 0 échec ; `help:check` 22 tests ; audit des fiches réussi ; recette locale du script sur l'instance de démonstration : 3 relances sur 3 conformes (une remarque intermittente de Chrome vue une fois sur quatre essais, non reproduite) ; 5 contrôles contournés un à un, tous détectés ; `npm audit --omit=dev` à 0 dans les deux parties.

Installée sur NIXUS le 17/11/2026 (sans migration nouvelle, construction sans `--no-cache` en 5 min 7 s) ; recettée par le script `recette.mjs` lancé sur le PC du conducteur : 23 contrôles conformes, dont **aucune remarque de Chrome sur 11 écrans et fenêtres** (E23 close), la fiche « Entités et registres » et l'image de « Créer un compte ». Le contrôle de la FAQ a échoué deux fois pour des défauts du script, pas de l'application : titre d'essai fixe en collision avec la question retirée du lancement précédent, puis appel lancé pendant la redirection qui suit la connexion ; corrigés (titre unique, page stable avant tout appel, reprise de l'appel), et les cinq contrôles de la FAQ sont conformes sur NIXUS avec `recette-faq.mjs`.

Après l'archive, un correctif hors image a été versé au dépôt (commit `82ca4fa`, trois fichiers) : CodeQL a signalé trois fois une sortie possible du dossier servi par `help-capture/demo-server.cjs` (gravité « High », « Uncontrolled data used in path expression »). L'attaque fonctionnait sur l'ancien code (`/etc/passwd` servi), elle est maintenant refusée (chemin normalisé puis contrôlé) ; les trois alertes sont résolues. Le même commit fixe le titre d'essai de la FAQ dans `recette.mjs` et ajoute `recette-faq.mjs`. L'archive publiée reste celle qui a été installée et recettée ; la différence avec le code source de l'étiquette est limitée à ces trois fichiers hors image (E43).

## 0.2.8 du 03/11/2026, installée sur NIXUS le 17/11/2026, non publiée, remplacée par la 0.2.9

Aide par écran, seconde moitié (standard v3.3, section 13.1), reprise du gabarit 1.3.0 et adaptée à courrier. Fin du lot « connexion, tickets, aide ». Migration 008. Une dépendance de développement ajoutée : `@playwright/test` (plage `^1.61.1` du standard, version 1.64.1 installée).

- Captures annotées FR et NL : script Playwright (`frontend/help-capture/capture.spec.ts`, `npm run help:capture`) sur une instance de démonstration éphémère (`npm run help:demo`) chargée avec le jeu fictif `atelier.exemple.json`, un compte de démonstration et quelques courriers et tickets fictifs ; jamais à la main, aucun nom de service réel. 18 captures par langue (36 images, 2,2 Mo) livrées dans `frontend/public/help/`. Un bouton se vise par sa clé de traduction. La zone découpée et les repères sont mesurés au même instant.
- Repères numérotés `[[n]]` dans la liste des zones de chaque fiche, reliés aux repères de la capture d'ensemble ; 4 captures de fenêtres ou de tiroir (fiche d'un courrier, création d'un contact, d'un compte, signalement) reliées aux procédures.
- Contrôles bloquants nouveaux : chaque fiche a une capture d'ensemble ; repères du texte égaux à ceux de la capture ; aucune capture inutilisée ni sans fiche ; chaque capture existe en FR et en NL, en JPEG, sous 400 Ko (dans `npm test`, donc en CI) ; `npm run help:check` reste le contrôle strict.
- FAQ locale en base (migration 008, `help_faq`) : lecture par toute personne connectée ; ajout, correction et retrait par l'administrateur et par les gestionnaires du registre (décision du 03/11/2026, E40) ; désactivation logique ; auteur enregistré ; journal d'audit sans le texte. 5 routes, 5 outils MCP (`list_faq`, `get_faq`, `create_faq`, `update_faq`, `deactivate_faq` en deux appels). Affichée dans le panneau de chaque écran et dans le centre d'aide, avec boutons « Ajouter une question », « Modifier » et « Retirer » pour ceux qui la gèrent.
- « Proposer pour la FAQ » depuis un ticket résolu (traitant qui gère la FAQ) : le titre et la résolution préremplissent le français, le néerlandais reste à écrire, avertissement sur les données personnelles.
- Défauts constatés à la recette de la 0.2.7, corrigés avec un test chacun : clé brute dans les titres de procédure et les questions (affichage par `RichText`) ; puces collées au bord (marge de 22 pixels) ; parcours du centre d'aide écrasé par le lien `#help-…` (élargissement une seule fois, au changement de lien).
- E23 : les titres de groupes de boutons (« Arrivé par », « Type de courrier », « Langue du courrier », « Urgence », rôles, mode de connexion, files de tickets) ne sont plus des éléments `<label>` orphelins : composant `GroupItem` (`role="group"`, `aria-labelledby`, même aspect que `Form.Item`), 21 champs convertis ; test sur le rendu de tous les écrans et des fenêtres ; Chromium confirme 0 étiquette orpheline sur 7 écrans. Le relevé de Chrome (F12, Issues) reste à refaire pour clore l'écart.
- nginx : `absolute_redirect off` et `try_files $uri /index.html` : `/help` reste l'écran du centre d'aide malgré le dossier des captures `/help/<langue>/` ; test du contenu.
- Vitest ne lit plus le script de captures (`include: src/**/*.test.*`).

Suites : serveur 118 tests, écrans 114 tests (un test de captures strict ignoré hors `help:check`), 0 échec ; contrôle réel dans Chromium : 12 contrôles conformes (FAQ ajout, correction et retrait ; ticket résolu proposé pour la FAQ ; parcours avec `#` ; marge ; clés brutes ; étiquettes sur 7 écrans) ; 14 contrôles contournés un à un, tous détectés ; `npm audit --omit=dev` à 0 dans les deux parties.

## 0.2.7 du 03/11/2026, installée sur NIXUS et publiée sur GitHub le 03/11/2026

Aide par écran, première moitié (standard v3.3, section 13.1), reprise du gabarit 1.3.0 et adaptée aux rôles par entité. Troisième version du lot « connexion, tickets, aide ». Sans migration, aucune dépendance changée. Les repères numérotés et les captures annotées arrivent en 0.2.8 (E39).

- 14 fiches d'aide, une par écran du menu, FR et NL côte à côte : accueil, registre, à enregistrer, enregistrer, contacts, consultations, comptes, entités et registres, services, types de courrier, paramètres, tickets, centre d'aide, accessibilité. 40 procédures (cas d'usage, étapes, résultat, erreurs et solutions), 22 questions propres aux écrans, renvois entre fiches. Un bouton ou un menu se cite par sa clé de traduction : l'aide affiche le libellé réel, dans la langue de la personne.
- Bouton « Aide » dans l'en-tête commun de chaque écran : la fiche s'ouvre dans un panneau latéral, sans quitter l'écran, avec un lien vers le mode d'emploi complet.
- Centre d'aide `/help` : parcours par rôle (agent, responsable de service, secrétariat, gestionnaire du registre, auditeur, administrateur), choisi par défaut d'après les rôles de la personne ; « tout le mode d'emploi » ; recherche plein texte ; impression complète du mode d'emploi (procédures dépliées) ; contact du support en paramètre. Remplace l'ancienne page d'aide écrite en dur (guide et 7 questions, reprises dans les fiches).
- Explication de chaque champ, FR et NL, derrière l'icône « ? » : 79 explications pour les 91 champs à encoder de tous les formulaires (comptes, entités, services, types, contacts, enregistrement, fiche du courrier, mot de passe, paramètres, connexion, tickets). Elles disent quoi encoder et d'où vient la valeur.
- E23 (remarques d'information de Chrome) : `autoComplete` posé sur tous les champs de saisie, champ de fichier du cadre de dépôt nommé (`id` et `name`), contrôlé par un test statique. Les 10 remarques sur les titres de groupes de boutons restent (E23).
- Contrôles bloquants à chaque version : chaque route du menu a sa fiche ; fiches et écrans alignés ; au moins deux procédures de deux étapes ; aucune clé inconnue ; FR et NL différents ; aucune abréviation ni personne nommée ; parcours cohérents avec les rôles des fiches ; aucun champ sans explication ni explication de moins de 12 caractères ; aucune explication inutilisée ; aucun champ de saisie sans autocomplétion ; aucun HTML interprété.
- Correction d'un défaut de présentation constaté pendant les essais : le contenu d'un panneau d'aide fermé restait dans la page (identifiants en double avec le centre d'aide) ; il est maintenant retiré à la fermeture.
- Valeurs locales : aucune dans le code (le contrôle de portabilité a refusé un exemple de code postal local, remplacé).

Suites : serveur 110 tests, écrans 101 tests (un test de captures ignoré hors contrôle strict), 0 échec ; parcours réel dans Chromium (7 contrôles) ; 10 contrôles retirés un à un, tous détectés ; `npm audit --omit=dev` à 0 dans les deux parties.

## 0.2.6 du 03/11/2026, installée sur NIXUS et publiée sur GitHub le 03/11/2026

Tickets de l'application (standard v3.3, section 13.5), repris du gabarit 1.3.0 et adaptés aux rôles par entité. Deuxième version du lot « connexion, tickets, aide ». Migration 007. Aucune dépendance changée.

- Bouton « Signaler » dans l'en-tête de chaque écran : type (incident, bug, question métier, souhait), titre, ce que je faisais, ce que j'attendais et ce qui s'est passé (incident et bug), qui est touché, gravité, capture facultative contrôlée sur son contenu (PNG ou JPEG, 2 Mo). Contexte joint sans saisie : écran (par son identifiant), version, langue, navigateur, date, dernière erreur de l'API (code et libellé seulement).
- Référence `TCK-AAAA-NNNNN` par année ; priorité ITIL impact × urgence (P1 à P4) ; délais de prise en charge et de résolution par priorité (1 h et 8 h, 4 h et 24 h, 8 h et 72 h, 24 h et 240 h) ; échéance dépassée signalée ; cycle de vie contrôlé (nouveau, pris en charge, en attente du demandeur, résolu, rejeté, annulé, clos) avec motif obligatoire pour l'attente, la résolution, le rejet, l'annulation et la réouverture ; notes internes invisibles du demandeur ; rien n'est supprimé.
- Files par entité (décision du 03/11/2026) : le ticket porte l'entité du demandeur ; la file IT (incident, bug, souhait) est traitée par l'administrateur ; la file métier (question) est traitée par le gestionnaire du registre de l'entité du ticket, jamais d'une autre entité ; une question sans entité (administrateur seul) va à la file IT ; un demandeur qui a des rôles dans deux entités choisit l'entité pour une question. Transfert motivé d'une file à l'autre ; vers la file métier seulement avec une entité.
- Rôles de chaque file, délais et délai de réouverture réglables dans Administration › Paramètres › Tickets ; chaque changement s'inscrit au journal d'audit avec l'ancienne et la nouvelle valeur. Rôles possibles : administrateur (toute l'application) ou rôle par entité (dans l'entité du ticket).
- RGPD by design : aucune capture sur les écrans qui affichent du courrier (registre, à enregistrer, enregistrer, consultations), refusée aussi par le serveur ; avertissement ailleurs ; le chemin joint ne porte aucun paramètre ni numéro de courrier. Écart voulu au standard 13.5 (E35).
- Pilotage : compteurs (en cours, délai dépassé, sans responsable, résolus en 30 jours), volumes par type, priorité et écran, limités aux files de la personne.
- API et MCP : 8 routes de tickets et 2 de réglages ; 11 outils MCP dont `list_tickets_to_handle` (tickets à traiter avec leur contexte, limités aux files de la personne). 72 routes au total, 64 outils MCP exposés.
- nginx : bloc `/api/tickets` à 4 Mo ; le gabarit limite tout `/api/` à 1 Mo, ce qui refuserait une capture de plus de 0,7 Mo (E29, clos). Test du contenu de `nginx.conf` et capture de 2 Mo acceptée par le serveur.
- Interface : écran Tickets (menu Aide), tiroir de ticket avec fil d'échanges et actions selon le rôle et le statut, table `screens.ts` des écrans (identifiants repris par l'aide en 0.2.7), explication de chaque champ des tickets (FR et NL), groupes de boutons sans étiquette orpheline, champs nommés.
- Test statique SQL : liste des interpolations permises complétée par des constantes du code (colonnes de regroupement, clause des files).

Suites : serveur 110 tests, écrans 78 tests, 0 échec ; parcours réel dans Chromium (10 contrôles : demandeur, gestionnaire, administrateur) ; 11 contrôles de sécurité retirés un à un, tous détectés ; `npm audit --omit=dev` à 0 dans les deux parties.

## 0.2.5 du 03/11/2026, installée sur NIXUS et publiée sur GitHub le 03/11/2026

Connexion Microsoft compatible avec Portal (standard v3.3, section 8.6), reprise du gabarit 1.3.0. Première version du lot « connexion, tickets, aide » ; elle avance la partie code de l'étape 7 du planning. Migration 006. Le mode de connexion reste `local` tant que l'inscription d'application Entra ID n'est pas saisie : aucun changement pour les agents.

- Serveur : `oidc.js` (OpenID Connect sans bibliothèque : code d'autorisation avec PKCE S256, aucun paramètre `prompt` ni `max_age`, jeton d'identité vérifié en RS256 avec la clé publiée par Microsoft, émetteur, audience, expiration, `nonce`), `routes/sso.js` (configuration, départ, retour, réglages, test), `settings.js` (clés `auth.*`, secret client chiffré et jamais renvoyé).
- Départ automatique vers Microsoft en mode `sso`, retour à l'écran demandé (`next` gardé côté serveur, accepté seulement s'il commence par un seul `/` et ne contient que lettres, chiffres et `-._~/`), trois exceptions sans redirection : `/login?deconnecte=1`, `/login?erreur=<code>`, `/login?local=1`.
- Rattachement du compte par `oid` d'abord, par adresse ensuite ; compte inconnu ou désactivé refusé avec un message qui dit qui contacter ; un compte désactivé perd sa session aussitôt.
- Accès de secours : colonne `is_admin_local`, posée par l'installation et, par la migration 006, sur les administrateurs existants ; en mode `sso`, seuls ces comptes gardent le mot de passe. Passage en mode `sso` refusé tant qu'aucun administrateur actif ne peut se connecter ; même garde à chaque modification de compte (ajout au gabarit, test dédié).
- Interface : page de connexion (bouton Microsoft, messages d'erreur traduits), déconnexion vers `/login?deconnecte=1`, Administration › Paramètres › carte « Connexion » avec explication de chaque champ, bouton « Tester l'annuaire » (le standard 8.2 le prévoit, le gabarit non), colonne « Accès de secours » et rattachement Microsoft dans Utilisateurs.
- Défaut du gabarit corrigé (E30) : le retour après connexion locale acceptait `//site` (contrôle `startsWith('/')`), ce qui permettait une redirection vers un autre site ; contrôle identique à celui du serveur, avec test.
- Cookies : le cookie de session et le cookie d'état ne s'écrasent plus (`appendCookie`).
- `qs` 6.16.0 vers 6.16.2 par `npm update qs` seul (alerte d'audit parue après le 27/10/2026, E31). `permissions: contents: read` dans `ci.yml` (alerte CodeQL, E28).
- Nouveaux fichiers : voir `MANIFESTE.md`. Documentation : `docs/fr|nl|en/SSO.md`, `docs/fonctionnel/connexion.md`.

Suites : serveur 96 tests, écrans 67 tests, 0 échec ; parcours réel dans Chromium contre un faux Microsoft (11 contrôles) ; `npm audit --omit=dev` à 0 dans les deux parties ; audit complet de l'interface : 12 alertes modérées dans la chaîne `eslint` (outils de développement, E34).

## 0.2.4 du 27/10/2026, installée sur NIXUS et publiée sur GitHub le 27/10/2026

Correction d'un défaut de la 0.2.3 relevé à sa recette sur NIXUS. Aucune fonction nouvelle, aucune migration, aucune dépendance changée par rapport à la 0.2.3.

- Sélecteur de date : en 0.2.3 il s'affichait en anglais (« Select date »), au format mois/jour (`10/27/2026`), avec un calendrier en anglais dont la semaine commençait le dimanche. Corrigé : `27/10/2026` en français, `27-10-2026` en néerlandais, calendrier dans la langue de l'utilisateur, semaine commençant le lundi.
- Cause racine : `antd/locale/fr_FR.js` est un fichier CommonJS qui renvoie vers `lib/`. Avec `vite` 8, `ConfigProvider` n'a pas reçu la langue et est resté en anglais, alors que `vite` 5 lisait ce fichier correctement. Le mécanisme exact (lecture de l'import par défaut) n'est pas vérifié dans le code du moteur ; le correctif est établi par essai : `antd/es/locale/fr_FR` et `nl_NL`. Une première piste, l'import ESM de la langue de `dayjs`, n'avait aucun effet. Les tests passaient parce que vitest lit ces fichiers par Node : ils ne voient pas les défauts du moteur de construction.
- Nouveau test `imports.test.ts` (2 tests) : interdit les imports `antd/locale` et `antd/lib`. Il contrôle la cause et non le résultat ; il est en échec avec l'import de la 0.2.3.
- Test du dépôt : ne signale plus `tsconfig.tsbuildinfo`, déjà exclu par `.gitignore`, qui le faisait échouer après un `npm run build`.
- Contrôle avant livraison : textes de 11 pages et 22 captures comparés à la 0.2.2, en français et en néerlandais, avec le rôle de secrétariat : aucune différence.

Suites : serveur 82 tests, écrans 60 tests, 0 échec ; `npm audit` à 0 vulnérabilité dans les deux parties, production et complet.

## 0.2.3 du 27/10/2026, installée sur NIXUS le 27/10/2026, non publiée sur GitHub, remplacée par la 0.2.4

Mise à jour de dépendances, avec l'accord de Renaud du 27/10/2026 pour `multer` et `vite`. Aucune fonction nouvelle, aucune migration de base, aucun changement dans `src/`.

- `multer` 1.4.5-lts.2 vers 2.5.0 : Dependabot relevait 10 alertes de gravité haute (dénis de service) sur la génération 1.x, que `npm audit` ne signalait pas. 15 paquets de moins.
- `vite` 5.4.21 vers 8.3.5, `@vitejs/plugin-react` 4.7.0 vers 6.1.2 (imposé par `vite` 8) et `vitest` 4.1.10 vers 4.1.12. Les 15 alertes Dependabot de l'interface et les 4 de `npm audit` disparaissent : audit complet à 0.
- Cinq dépendances indirectes de l'interface suivent ces montées : `chai`, `tinyrainbow`, `picomatch`, `@types/estree`, `@jridgewell/sourcemap-codec`.
- Le verrou de l'interface est écrit par npm 11, car npm 10 s'arrête sur son erreur interne à l'installation (E19). `npm ci` sous npm 10 relit ce verrou et reconstruit.
- Notes de livraison de la 0.2.2 : la commande `ls` du dossier des sauvegardes prend `sudo`.
- `docs/SECURITE.md` : limite de `npm audit` sur `multer` ; `docs/*/ARCHITECTURE.md` : version de `multer`.

Suites : serveur 82 tests, écrans 58 tests, 0 échec ; `npm audit` à 0 vulnérabilité dans les deux parties, production et complet. Contrôle visuel sur l'interface construite derrière le `nginx.conf` livré : connexion et huit pages d'un administrateur sans erreur ni violation de politique de sécurité ; registre et file « À enregistrer » à contrôler à la recette.

## 0.2.2 du 27/10/2026, installée sur NIXUS le 27/10/2026

Préparation du dépôt public GitHub. Aucune fonction nouvelle, aucune migration de base, aucune dépendance ajoutée.

- Fichier `.github/workflows/ci.yml` conforme à la section 7 de GITHUB.md : à chaque demande de fusion et à chaque poussée sur `main`, GitHub Actions joue les suites du serveur (avec `npm audit --omit=dev --audit-level=high`) et de l'interface (tests, construction, accessibilité).
- `.gitignore` renforcé (`.env.*`, bases, sauvegardes, `*.tsbuildinfo`, documents internes) ; `.gitattributes` fixe les fins de ligne en LF.
- Documents de l'archive : l'adresse, les ports et les dossiers du serveur d'acceptance sont remplacés par des valeurs d'exemple ; les noms complets de personnes et un détail d'exploitation de l'hôte sont remplacés par des rôles ou retirés.
- `backup.sh` n'écrit plus le dossier de l'hôte : le dossier des sauvegardes est la variable `BACKUP_DIR` ou, par défaut, `backups/<APP_NAME>` deux niveaux au-dessus du dossier de l'application. Même emplacement qu'avant sur le serveur d'acceptance.
- Retirés de l'archive : `STANDARD.md`, le cahier des charges, `backend/instance/atelier.json` (services réels, gardé dans les fichiers du projet) et la capture `docs/captures/05-services.png` (noms de services réels).
- Verrou du serveur : `body-parser` 1.20.8 vers 1.20.9 (gravité haute) et `fast-uri` 3.1.8 vers 3.1.9 (modérée), avis parus après le 20/10/2026 ; `package.json` inchangé. Sans cela l'étape `npm audit` de la CI échouait.
- Test `portabilite.test.js` : l'adresse et le dossier qu'il interdit ne sont plus écrits en clair. Nouveau test `depot.test.js` (5 tests) : valeurs interdites, secrets, fichiers de base et d'instance, documents internes, `.gitignore`, `ci.yml`.

Suites : serveur 82 tests, écrans 58 tests, 0 échec ; `npm audit --omit=dev` à 0 vulnérabilité dans les deux parties.

## 0.2.1 du 20/10/2026

Corrections relevées à la recette de la 0.2.0 sur NIXUS le 20/10/2026. Aucune fonction nouvelle, aucune migration de base.

- Un fichier d'un type refusé, glissé dans le cadre de dépôt ou choisi par clic, est maintenant envoyé au serveur et s'affiche avec la raison du refus, par exemple « Fichier TIFF refusé : réglez le copieur pour produire des PDF. ». Avant, il était écarté sans message.
- Les étiquettes des groupes de boutons (mode d'arrivée, type de courrier, langue, urgence, type de contact, rôles et mot de passe d'un compte) ne visent plus un élément qui n'est pas un champ ; chaque groupe porte son nom pour les lecteurs d'écran. Défaut présent depuis la 0.1.0.
- Le registre affiche le trombone et le nombre de fichiers dès qu'un fichier est ajouté depuis la fiche, sans rechargement de la page.
- File « À enregistrer » : l'annonce « Courrier enregistré avec son fichier » s'efface au dépôt suivant et au rejet d'un fichier.

Suites : serveur 77 tests, écrans 58 tests, 0 échec ; `npm audit --omit=dev` à 0 vulnérabilité.

## 0.2.0 du 20/10/2026, installée sur NIXUS le 20/10/2026

Étape 2 du planning : fichiers du courrier entrant et journal des consultations.

- File « À enregistrer » par entité : dépôt de fichiers PDF, JPEG et PNG par glisser-déposer ou par sélection, aperçu à côté du formulaire d'enregistrement, passage au fichier suivant sans revenir à la liste.
- Type de fichier vérifié sur son contenu ; un TIFF est refusé avec un message qui renvoie au réglage PDF des copieurs (D-24). Taille maximale de 50 Mo par fichier, réglable dans Administration › Paramètres (D-23). Un fichier refusé reste affiché avec sa raison.
- L'enregistrement joint le fichier au numéro attribué, dans la même opération ; un fichier déposé par erreur se rejette avec un motif.
- Fiche du courrier : fichiers dans un lecteur à côté des informations, ouverture dans un onglet, téléchargement, ajout d'un fichier à un courrier déjà enregistré. Trombone et nombre de fichiers dans le registre.
- Journal des consultations : chaque ouverture de fiche et chaque lecture de fichier, par l'écran ou par un assistant IA ; lisible par l'auditeur de l'entité, sans contenu du courrier.
- Nouvel écran Administration › Paramètres.
- API et outils MCP des fichiers, du journal et des paramètres ; contrat OpenAPI à jour.
- Serveur sous l'utilisateur `appuser` (10001) au lieu de `node` (1000) ; le volume de données change de propriétaire une seule fois au déploiement.
- `frontend/src/settings.ts` passe par `api.ts`, seul point d'accès à l'API.
- Corrigé : en thème sombre, le bouton choisi d'un groupe de boutons (mode d'arrivée, type, langue) était peu lisible ; défaut présent depuis la 0.1.0.
- Nouvelle dépendance du serveur : `multer` 1.4.5-lts.2, prévue par la section 4.2 du standard. Outils de développement mis à jour dans leur génération : `@babel/core`, `nanoid`, `postcss`, `undici`.
- Migration `005_pieces_consultations`.

Suites : serveur 77 tests, écrans 40 tests, 0 échec ; `npm audit --omit=dev` à 0 vulnérabilité.

## 0.1.1 du 13/10/2026, installée sur NIXUS le 20/10/2026

Corrections relevées à l'écran lors de la recette de la 0.1.0 sur NIXUS, et décisions du 13/10/2026.

- Onglet du navigateur au nom de l'application de l'instance (« Courrier », « Briefwisseling ») au lieu de « Application ».
- Écran Entités et registres : premier cadre intitulé « Entités ».
- Nom de l'administration sur deux lignes dans le menu, sans coupure.
- Le menu se met à jour dès qu'un administrateur modifie ses propres rôles, sans recharger la page.
- Création d'un compte : seul le bouton « Fermer » reste une fois le mot de passe affiché.
- Néerlandais : entrée de menu « Inkomende post » ; le titre complet reste dans la page.
- `react-router-dom` monté de 6.30 à 7.18.4, avec l'accord de Renaud : les trois vulnérabilités modérées disparaissent.
- Services : noms NL validés tels quels ; RD devient « Recherche et développement (RD) », SCAD « Service achat (SCAD) ».
- Script d'atelier : un service existant se met à jour par son ancien nom (champ `match`), sans doublon ; un test l'établit.
- Aucune migration de base.

Suites : serveur 57 tests, écrans 30 tests, 0 échec ; `npm audit --omit=dev` à 0 vulnérabilité.

## 0.1.0 du 13/10/2026, installée sur NIXUS le 13/10/2026

Première version de l'application, étape 1 du planning, construite sur le gabarit v3 1.1.0.

- Entités AC et CPAS, quatre registres (entrées et départs) chargés depuis la configuration, modifiables dans l'administration ; préfixe figé dès le premier numéro attribué.
- Rôles par entité : agent, responsable de service, secrétariat, gestionnaire du registre, auditeur. Un rôle à l'AC ne donne aucun droit au CPAS. L'administrateur n'accède pas au contenu du courrier sans rôle de registre.
- Services destinataires, communs possibles aux deux entités, avec service parent et nom NL facultatif ou marqué « à valider ».
- Types de courrier propres à chaque entité.
- Contacts communs, avec recherche pendant la frappe et création depuis le formulaire d'enregistrement.
- Enregistrement du courrier entrant sans pièce : numéro attribué par le serveur dans une transaction, selon l'année de la date de réception (D-20) ; enregistrement en série avec compteur de séance.
- Registre des entrées avec recherche et filtres gardés dans l'adresse, fiche du courrier, correction des champs permis, annulation avec motif.
- API REST et outils MCP pour les six ressources ; annulation en deux appels MCP.
- Données d'atelier chargées par une commande (`scripts/donnees-atelier.js`), refusée quand `APP_ENVIRONMENT=production`.
- Nouvelle variable `APP_ENVIRONMENT` dans `.env` ; étiquette « Acceptance : données fictives » dans l'en-tête.
- Écarts du gabarit corrigés : sauvegarde du dossier de données entier, colonnes d'auteur sur les comptes, dossier `docs/` et fichiers de suivi, rôles par entité, procédure en `bash backup.sh`, en-tête en 360 à 991 px, couleur des liens.

Suites : serveur 56 tests, écrans 30 tests, 0 échec ; audit serveur 0 vulnérabilité, interface 3 modérées (closes en 0.1.1).
