# Manifeste, version 0.8.0 du 15/12/2026

Archive `courrier-v0_8_0.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.7.1** (archive installée, recettée et publiée le 15/12/2026, commit `d835253` de l'atelier, 4 990 211 octets, SHA-256 `b1c45dc47f632e2037d299651eaf04c41ed3cf47012b6df1549c01628e60eda2`).

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.8.0 dans les deux `package.json` et leurs verrous. Migration 022 (`022_import_webhooks_oauth`, onze tables ajoutées).

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 435, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 435, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 26 passed, Tests 404 passed, 1 skipped |
| Contrôle strict des captures | `npm run help:check` | Tests 22 passed |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Typage, accessibilité statique, construction | `npx tsc --noEmit`, `npm run a11y`, `npm run build` | 0 erreur, built |
| Audits | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities, deux fois |
| Recette sur la démonstration | `node recette-tout.mjs` | 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27 et 47 contrôles conformes (398), 0 script en échec |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.8.0`, puis `interface 0.8.0` | 21 sur 21 et 5 sur 5 détectés (deux du serveur après ajout d'un test) |

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub), un vrai assistant IA relié par OAuth.

## Fichiers nouveaux depuis la 0.7.1 (27)

- `NOTES_LIVRAISON_v0.8.0.md`
- `backend/src/routes/connecteurs.js`
- `backend/src/services/api-tokens.js`
- `backend/src/services/imports.js`
- `backend/src/services/links.js`
- `backend/src/services/oauth.js`
- `backend/src/services/webhooks.js`
- `backend/src/table-reader.js`
- `backend/tests/connecteurs.test.js`
- `docs/fonctionnel/connecteurs.md`
- `frontend/help-capture/recette-v080.mjs`
- `frontend/src/components/GrantsModal.tsx`
- `frontend/src/components/LinksCard.tsx`
- `frontend/src/help/topics/college.ts`
- `frontend/src/help/topics/connectors.ts`
- `frontend/src/help/topics/imports.ts`
- `frontend/src/pages/CollegePage.tsx`
- `frontend/src/pages/ConnectorsPage.tsx`
- `frontend/src/pages/ImportPage.tsx`
- `frontend/src/pages/OAuthConsentPage.tsx`
- `frontend/src/test/connecteurs.test.tsx`
- 6 captures nouvelles de l'aide : `frontend/public/help/fr|nl/college-overview.jpg`, `connectors-overview.jpg`, `imports-overview.jpg`

## Fichiers modifiés depuis la 0.7.1 (87)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/app.js`
- `backend/src/audit.js`
- `backend/src/auth.js`
- `backend/src/database.js`
- `backend/src/i18n-server.js`
- `backend/src/jobs.js`
- `backend/src/mcp.js`
- `backend/src/schemas.js`
- `backend/tests/mcp.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/demo-server.cjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/nginx.conf`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.tsx`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/components/MailDrawer.tsx`
- `frontend/src/help/index.ts`
- `frontend/src/help/topics/help.ts`
- `frontend/src/help/topics/register.ts`
- `frontend/src/help/types.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`
- `frontend/src/screens.ts`
- 52 captures de l'aide refaites (le menu porte trois entrées de plus) dans `frontend/public/help/fr/` et `nl/`

## Fichiers supprimés depuis la 0.7.1

Aucun.
