# Manifeste, version 0.7.1 du 15/12/2026

Archive `courrier-v0_7_1.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.7.0** (archive livrée, installée et recettée sur NIXUS le 15/12/2026, commit `d790a73`, 4 988 223 octets, SHA-256 `48832f7808985bbc1044dce0338b009b72229bbf354386222edf8b4d25156fcc`). Pour les changements de la 0.7.0 depuis la 0.6.7, voir `NOTES_LIVRAISON_v0.7.0.md` et `CHANGELOG.md`.

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.7.1 dans les deux `package.json` et leurs verrous. Aucune migration.

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 427, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 427, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 25 passed, Tests 396 passed, 1 skipped (interface inchangée depuis la 0.7.0, rejouée depuis l'archive) |
| Contrôle strict des captures, construction | `npm run help:check`, `npm run build` | Tests 22 passed, built |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.7.1` | 2 sur 2 détectés |

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub).

## Fichiers nouveaux depuis la 0.7.0 (1)

- `NOTES_LIVRAISON_v0.7.1.md`

## Fichiers modifiés depuis la 0.7.0 (15)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/services/intake.js`
- `backend/tests/releve-circuits-stats.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`

## Fichiers supprimés depuis la 0.7.0

Aucun.
