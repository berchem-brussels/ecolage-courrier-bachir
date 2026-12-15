# Manifeste, version 0.9.0 du 15/12/2026

Archive `courrier-v0_9_0.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.8.0** (archive installée, recettée et publiée le 15/12/2026, 5 454 638 octets, SHA-256 `54cf815f76ceeb7e45a56f37ea7e25274751ae0fb0e07fc3291b4294098e74f6`).

## Dépendances

Aucune dépendance ajoutée. `cross-spawn` 7.0.6 vers 7.1.2 dans le verrou de l'interface, par `npm update cross-spawn` seul (dépendance indirecte d'`eslint`, outil de développement, E112). Numéros de version passés à 0.9.0 dans les deux `package.json` et leurs verrous. Migration 023 (`023_note_conservation_configuration` : sept colonnes et la table `config_transfers`, aucune table reconstruite).

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 452, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 452, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 28 passed, Tests 413 passed, 1 skipped |
| Contrôle strict des captures | `npm run help:check` | Tests 22 passed |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, built |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities, deux fois |
| Audits complets | `npm audit` dans les deux dossiers | interface : 8 modérées (chaîne `eslint`, E34) ; serveur : 7 dont 2 hautes (chaîne `exceljs`, tests seulement, E86) |
| Recette sur la démonstration | `node recette-tout.mjs` | 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47 et 47 contrôles conformes (445), 0 script en échec |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.9.0`, puis `interface 0.9.0` | 34 sur 34 et 10 sur 10 détectés (un du serveur après ajout d'un contrôle au test) |

Les suites du serveur, des écrans, `help:check`, le typage, l'accessibilité, la construction et les audits sont rejoués une dernière fois depuis une extraction propre de l'archive ; leur résultat est donné avec la taille et l'empreinte de l'archive dans la conversation et dans `ETAT.md` du projet.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub), nginx réel (constaté à la recette sur NIXUS).

## Fichiers nouveaux depuis la 0.8.0 (12)

- `NOTES_LIVRAISON_v0.9.0.md`
- `backend/config/notes-version.json`
- `backend/src/routes/config-transfer.js`
- `backend/src/services/config-transfer.js`
- `backend/src/services/release-notes.js`
- `backend/tests/preparation-production.test.js`
- `docs/fonctionnel/preparation-production.md`
- `frontend/help-capture/recette-v090.mjs`
- `frontend/src/components/ConfigTransferCard.tsx`
- `frontend/src/components/ReleaseNotes.tsx`
- `frontend/src/test/note-version.test.tsx`
- `frontend/src/test/preparation-production.test.tsx`

## Fichiers modifiés depuis la 0.8.0 (37, plus 56 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/app.js`
- `backend/src/database.js`
- `backend/src/i18n-server.js`
- `backend/src/mcp.js`
- `backend/src/routes/auth.js`
- `backend/src/routes/public.js`
- `backend/src/schemas.js`
- `backend/src/services/gdpr.js`
- `backend/src/services/oauth.js`
- `backend/src/services/retention.js`
- `backend/src/services/users.js`
- `backend/src/settings.js`
- `backend/tests/mcp.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/audit-fiches.spec.ts`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/nginx.conf`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/contexts/AuthContext.tsx`
- `frontend/src/help/topics/gdpr.ts`
- `frontend/src/help/topics/help.ts`
- `frontend/src/help/topics/settings.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`
- `frontend/src/pages/GdprPage.tsx`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 56 captures dont l'image change (le bas du menu montre `v0.9.0` ; écrans RGPD et Paramètres)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.8.0 (0)

Aucun.
