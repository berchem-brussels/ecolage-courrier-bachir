# Manifeste, version 0.9.2 du 15/12/2026

Archive `courrier-v0_9_2.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.9.1** (archive installée, recettée et publiée le 15/12/2026, 5 567 558 octets, SHA-256 `2405e70f40a2792979f75c82a4e559c7125974ebca441eadaf101e4a8d5b90cc`).

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.9.2 dans les deux `package.json` et leurs verrous. Aucune migration.

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 453, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 453, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 29 passed, Tests 417 passed, 1 skipped |
| Contrôle strict des captures | `npm run help:check` | Tests 22 passed |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, built |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities, deux fois |
| Audits complets | `npm audit` dans les deux dossiers | interface : 8 modérées (chaîne `eslint`, E34) ; serveur : 7 dont 2 hautes (chaîne `exceljs`, tests seulement, E86) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs interface 0.9.2` | 3 sur 3 détectés |

Les suites sont jouées depuis une extraction propre de l'archive ; `help:audit` et les captures le sont sur l'arbre de travail. La recette sur la démonstration n'est pas rejouée : aucune ligne de l'application ne change (elle l'est sur NIXUS après l'installation).

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub).

## Fichiers nouveaux depuis la 0.9.1 (3)

- `NOTES_LIVRAISON_v0.9.2.md`
- `frontend/src/test/fin-de-fichier.test.tsx`
- `frontend/src/test/fin-de-fichier.tsx`

## Fichiers modifiés depuis la 0.9.1 (14, plus 56 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/test/setup.ts`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 56 captures dont l'image change (le bas du menu montre `v0.9.2`)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.9.1 (0)

Aucun.
