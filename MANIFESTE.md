# Manifeste, version 0.6.3 du 08/12/2026

Archive `courrier-v0_6_3.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.6.2** (publiée sur GitHub le 08/12/2026, demande de fusion n° 16, `4426867`).

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.6.3 dans les deux `package.json` et leurs verrous. Images de base inchangées : construction sans `--no-cache`. Migration 017.

## Suites jouées le 08/12/2026 (Node v22.23.5, npm 10.9.9, bac à sable)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 385, pass 385, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | tests 385, pass 385, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 20 passed, Tests 326 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc --noEmit`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Fiches contre écrans | `npm run help:audit` sur l'instance de démonstration | 1 passed ; aucune zone absente |
| Captures d'aide | `npm run help:capture` | 1 passed ; 44 images régénérées ou nouvelles |
| Scripts de recette | `recette-tout.mjs` sur la démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49, `recette-v063.mjs` 21 : 258 conformes, une seule session du compte de recette |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.6.3` puis `interface 0.6.3` | 12 sur 12 et 3 sur 3 détectés (`docs/SECURITE.md`) |
| Test d'écran instable | attente des assertions ramenée à 20 ms, processeur chargé | des tests de `sortant.test.tsx` échouent ; à 5 s, la suite passe |

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, la recette sur l'instance d'acceptance, l'impression réelle des PDF.

Premier passage de `recette-tout.mjs` : `recette.mjs` attendait encore 20 fiches d'aide (2 échecs) ; script mis à jour pour 21 fiches, second passage entièrement conforme.

## Fichiers nouveaux depuis la 0.6.2 (9)

- `NOTES_LIVRAISON_v0.6.3.md`
- `backend/src/services/outgoing-batch.js`
- `backend/src/upload.js`
- `backend/tests/sortant-serie.test.js`
- `docs/fonctionnel/sortant.md`
- `frontend/help-capture/recette-v063.mjs`
- `frontend/src/help/topics/outgoingBatch.ts`
- `frontend/src/pages/OutgoingBatchPage.tsx`
- `frontend/src/test/serie.test.tsx`

## Fichiers modifiés depuis la 0.6.2 (38, plus les captures de l'aide)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/database.js`
- `backend/src/i18n-server.js`
- `backend/src/mcp.js`
- `backend/src/openapi.js`
- `backend/src/routes/outgoing.js`
- `backend/src/routes/pieces.js`
- `backend/src/schemas.js`
- `backend/src/services/letters.js`
- `backend/src/services/outgoing.js`
- `backend/src/services/pieces.js`
- `backend/src/services/tickets.js`
- `backend/tests/postgres.test.js`
- `backend/tests/securite.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/demo-server.cjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.tsx`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/components/OutgoingDrawer.tsx`
- `frontend/src/help/index.ts`
- `frontend/src/help/topics/outgoing.ts`
- `frontend/src/help/types.ts`
- `frontend/src/i18n.ts`
- `frontend/src/screens.ts`
- `frontend/src/test/setup.ts`
- `frontend/src/test/sortant.test.tsx`

## Fichiers supprimés depuis la 0.6.2

Aucun.
