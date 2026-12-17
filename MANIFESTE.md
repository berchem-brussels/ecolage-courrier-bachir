# Manifeste, version 0.11.4 du 17/12/2026

Archive `courrier-v0_11_4.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.11.3**, dernière version publiée (archive installée, recettée et publiée le 17/12/2026, 5 810 080 octets, SHA-256 `a46c13279e8b686914d4a22a99eeaa670dab99dc735431121103e2bfa06acc96`).

## Dépendances et migration

- Aucune dépendance ne change ; numéros de version passés à 0.11.4 dans les deux `package.json` et leurs verrous.
- Aucune migration.

## Suites jouées le 17/12/2026 sur la 0.11.4 (Node v22.23.5, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 487, pass 487, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres npm test` | tests 487, pass 487, fail 0, skipped 0 |
| Écrans | `cd frontend && npx vitest run` | Test Files 32 passed (32) ; Tests 455 passed, 1 skipped (456) |
| Contrôle strict des captures | `npm run help:check` | Tests 25 passed (25) |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Contraste et largeur | `npm run help:contrast` | 1 passed ; 178 mesures, 0 défaut (clair et sombre, 360, 768 et 1280 px) |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, construite (147 fichiers dans `dist/assets`) |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.11.4` | 3 sur 3 détectés ; 267 motifs du jeu complet présents une fois |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits (numéro de version) |
| Captures de l'aide | `npm run help:capture` sur une instance de démonstration neuve | 33 captures refaites (`v0.11.4` au bas du menu) |
| Script de mesure | `node help-capture/mesure-perf.mjs` sur l'instance de démonstration limitée (`HELP_DEMO_LIMITES=1`), deux fois | rapport complet ; second passage après une rafale de 118 écritures : connexion acceptée, une écriture reçoit `429`, reprise après 60 s, « reprises après la limite de l'instance (429) : 1 », code 0 |
| Recette sur l'instance de démonstration, limites de NIXUS | `HELP_DEMO_LIMITES=1 node help-capture/demo-server.cjs`, puis `node help-capture/recette-tout.mjs` | dix-huit scripts, 616 contrôles conformes ; en échec : six contrôles de nginx de `recette-v093.mjs` (sans objet sur la démonstration) |

Les suites du serveur et des écrans, `help:check`, le typage, l'accessibilité statique, la construction et les audits sont joués depuis une copie propre des fichiers livrés (mêmes fichiers que l'archive, hormis les fichiers de suivi, les notes de livraison et ce manifeste) ; `help:audit`, `help:contrast`, les captures, le script de mesure et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub). `courrier-deploy pg-fsync` (hors dépôt) : essayée dans l'atelier avec un PostgreSQL 16 local et un `docker` simulé, pas dans le vrai conteneur. Comparaison des pages (règle 8) : sans objet, aucun écran ne change.

## Fichiers nouveaux depuis la 0.11.3 (1)

- `NOTES_LIVRAISON_v0.11.4.md`

## Fichiers modifiés depuis la 0.11.3 (22, plus 58 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/tests/depot.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/REFERENCE.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `frontend/help-capture/mesure-perf.mjs`
- `frontend/help-capture/recette-v0110.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 58 captures refaites sur une instance de démonstration neuve (numéro de version au bas du menu ; dates des données fictives du jour)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.11.3 (0)

Aucun.
