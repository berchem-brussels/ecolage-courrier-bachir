# Manifeste, version 0.9.4 du 16/12/2026

Archive `courrier-v0_9_4.tar.gz`, un seul dossier `courrier/`. La 0.9.3 (5 675 488 octets, SHA-256 `08c8020dd21e80b9b58a73966c4afc14ba43d17b85cd71daabb714c4ca17dac9`) a été installée mais n'est pas publiée : la 0.9.4 reprend tout son contenu. Ce manifeste liste donc les changements **depuis la 0.9.2**, dernière version publiée (archive installée, recettée et publiée le 15/12/2026, 5 571 968 octets, SHA-256 `ac0779f33d0a5f049cb82a59e3eac51a519735519ddf908ee35ab0671eeccb91`), puis, à part, ce qui change depuis la 0.9.3.

## Depuis la 0.9.3 (correctifs E116 et E117)

- Modifiés : `backend/scripts/doc-reference.js` (fonction `cell`), `backend/tests/documentation.test.js` (plus d'expression régulière construite, un test de plus), `frontend/help-capture/recette-v080.mjs` (attente de la ligne du courrier), `backend/config/notes-version.json` (note 0.9.4), `docs/essais/preuves-echec.mjs`, `docs/SECURITE.md`, `docs/APRES-DEPLOIEMENT.md`, `README.md`, `docs/nl/README.md`, `docs/en/README.md` et les trois `REFERENCE.md` (numéro de version), `frontend/help-capture/recette.mjs`, `frontend/help-capture/recette-tout.mjs`, les deux `package.json` et leurs verrous (numéro de version seul), `ETAT.md`, `CHANGELOG.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `MANIFESTE.md`, captures de l'aide refaites (le bas du menu montre `v0.9.4`).
- Nouveau : `NOTES_LIVRAISON_v0.9.4.md`.
- Supprimés : aucun.

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.9.4 dans les deux `package.json` et leurs verrous ; `backend/package.json` gagne le script `docs:reference` et deux fichiers dans la liste des tests. Aucune migration.

## Suites jouées le 16/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 464, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 464, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 29 passed, Tests 417 passed, 1 skipped |
| Contrôle strict des captures | `npm run help:check` | Tests 22 passed |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, built |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities, deux fois |
| Audits complets | `npm audit` dans les deux dossiers | interface : 9 modérées (chaîne `eslint`, E34 ; une de plus qu'à la 0.9.3, un avis paru entre-temps sur `semver`, outil de développement) ; serveur : 7 dont 2 hautes (chaîne `exceljs`, tests seulement, E86) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.9.3`, puis `serveur 0.9.4` | 11 sur 11 détectés (0.9.3), 1 sur 1 (0.9.4) |
| Référence générée | `cd backend && npm run docs:reference` puis `git status` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` inchangés |
| Grille de sécurité à l'écoute | `node recette-v093.mjs` sur l'instance d'acceptance, le 15/12/2026 (0.9.2) et le 16/12/2026 (0.9.3) | 39 contrôles conformes, deux fois |

Les suites sont jouées depuis une extraction propre de l'archive ; `help:audit` et les captures le sont sur l'arbre de travail. La recette sur la démonstration n'est pas rejouée : aucune ligne de l'application ne change (elle l'est sur NIXUS après l'installation).

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub).

## Fichiers nouveaux depuis la 0.9.2 (35)

- `NOTES_LIVRAISON_v0.9.3.md`
- `NOTES_LIVRAISON_v0.9.4.md`
- `backend/scripts/doc-reference.js`
- `backend/tests/documentation.test.js`
- `backend/tests/grille.test.js`
- `docs/en/ACCESSIBILITE.md`
- `docs/en/CONTRIBUTING.md`
- `docs/en/EXPLOITATION.md`
- `docs/en/INSTALLATION.md`
- `docs/en/MCP.md`
- `docs/en/PIEGES.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/en/RETENTION.md`
- `docs/en/SECURITE.md`
- `docs/fr/ACCESSIBILITE.md`
- `docs/fr/CONTRIBUTING.md`
- `docs/fr/EXPLOITATION.md`
- `docs/fr/INSTALLATION.md`
- `docs/fr/MCP.md`
- `docs/fr/PIEGES.md`
- `docs/fr/REFERENCE.md`
- `docs/fr/RETENTION.md`
- `docs/fr/SECURITE.md`
- `docs/nl/ACCESSIBILITE.md`
- `docs/nl/CONTRIBUTING.md`
- `docs/nl/EXPLOITATION.md`
- `docs/nl/INSTALLATION.md`
- `docs/nl/MCP.md`
- `docs/nl/PIEGES.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `docs/nl/RETENTION.md`
- `docs/nl/SECURITE.md`
- `frontend/help-capture/recette-v093.mjs`

## Fichiers modifiés depuis la 0.9.2 (23, plus 58 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/en/ARCHITECTURE.md`
- `docs/en/SSO.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/ARCHITECTURE.md`
- `docs/fr/SSO.md`
- `docs/nl/ARCHITECTURE.md`
- `docs/nl/SSO.md`
- `frontend/help-capture/capture.spec.ts`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v080.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 58 captures dont l'image change (le bas du menu montre `v0.9.4`)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.9.2 (0)

Aucun.
