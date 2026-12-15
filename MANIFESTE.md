# Manifeste, version 0.6.7 du 15/12/2026

Archive `courrier-v0_6_7.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.6.6** (archive livrée et installée le 15/12/2026, commit `53b2477` ; publiée sur GitHub, demande de fusion n° 20, `c74c3ce`). Les fichiers de suivi recopiés après l'installation de la 0.6.6 (commit `5a76527`) sont comptés parmi les fichiers modifiés, et ce manifeste se compte lui-même.

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.6.7 dans les deux `package.json` et leurs verrous. Images de base inchangées : construction sans `--no-cache`. Migration 020.

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

Avant toute modification : la 0.6.6 venait d'être vérifiée depuis une extraction propre de son archive (serveur 407, écrans 385 et 1 ignoré, `help:check` 22, construction) et recettée sur NIXUS (298 conformes) ; aucune modification entre les deux.

Après les modifications :

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 415, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 415, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 24 passed, Tests 390 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Fiches contre écrans | `npm run help:audit` sur l'instance de démonstration | 1 passed ; aucune zone absente (les libellés de la barre de lot et des fenêtres ne paraissent qu'après une sélection) |
| Captures | `npm run help:capture` sur la démonstration | toutes refaites, 27 OK en FR et en NL ; celles qui ne changeaient pas à l'œil (moins de 0,1 % des pixels) ont été remises telles quelles |
| Scripts de recette | `recette-tout.mjs` sur la démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49, `recette-v063.mjs` 21, `recette-v064.mjs` 15, `recette-v065.mjs` 9, `recette-v066.mjs` 16, `recette-v067.mjs` 26 : 324 conformes, une seule session |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.6.7` puis `interface 0.6.7` | 10 sur 10 et 4 sur 4 détectés (`docs/SECURITE.md`) |

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, la recette sur l'instance d'acceptance, l'analyse CodeQL (sur GitHub).

Pendant la construction : deux tests existants attendaient l'ancien ensemble de compteurs et de bannettes (ajout de « favoris ») ; le contrôle statique des requêtes a refusé deux interpolations (réécrites en requêtes fixes) ; le test du nom de filtre dépendait du moteur (PostgreSQL met « É » en minuscule, sql.js non) et a été rendu indépendant ; les maquettes de test renvoyaient autre chose qu'une liste aux nouveaux composants, rendus défensifs ; trois scripts de recette anciens attendaient 21 fiches et quatre onglets d'agent.

## Fichiers nouveaux depuis la 0.6.6 (16)

- `NOTES_LIVRAISON_v0.6.7.md`
- `backend/src/routes/lot-favoris-rgpd.js`
- `backend/src/services/batch.js`
- `backend/src/services/favorites.js`
- `backend/src/services/gdpr.js`
- `backend/tests/lot-favoris-rgpd.test.js`
- `docs/fonctionnel/lot-favoris-rgpd.md`
- `frontend/help-capture/recette-v067.mjs`
- `frontend/public/help/fr/gdpr-overview.jpg`
- `frontend/public/help/nl/gdpr-overview.jpg`
- `frontend/src/components/BatchBar.tsx`
- `frontend/src/components/FavoriteStar.tsx`
- `frontend/src/components/SavedFilters.tsx`
- `frontend/src/help/topics/gdpr.ts`
- `frontend/src/pages/GdprPage.tsx`
- `frontend/src/test/lot-favoris-rgpd.test.tsx`

## Fichiers modifiés depuis la 0.6.6 (73)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/app.js`
- `backend/src/database.js`
- `backend/src/i18n-server.js`
- `backend/src/mcp.js`
- `backend/src/schemas.js`
- `backend/src/services/attribution.js`
- `backend/src/services/mails.js`
- `backend/src/settings.js`
- `backend/tests/attribution.test.js`
- `backend/tests/mcp.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/recette-agent.mjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/fr/accessibility-overview.jpg`
- `frontend/public/help/fr/bannettes-attribution.jpg`
- `frontend/public/help/fr/bannettes-overview.jpg`
- `frontend/public/help/fr/consultations-overview.jpg`
- `frontend/public/help/fr/contacts-overview.jpg`
- `frontend/public/help/fr/dashboard-overview.jpg`
- `frontend/public/help/fr/entities-overview.jpg`
- `frontend/public/help/fr/help-overview.jpg`
- `frontend/public/help/fr/home-overview.jpg`
- `frontend/public/help/fr/inbox-overview.jpg`
- `frontend/public/help/fr/outgoing-batch-overview.jpg`
- `frontend/public/help/fr/outgoing-overview.jpg`
- `frontend/public/help/fr/register-overview.jpg`
- `frontend/public/help/fr/registration-overview.jpg`
- `frontend/public/help/fr/search-overview.jpg`
- `frontend/public/help/fr/services-overview.jpg`
- `frontend/public/help/fr/settings-overview.jpg`
- `frontend/public/help/fr/substitutions-overview.jpg`
- `frontend/public/help/fr/tasks-overview.jpg`
- `frontend/public/help/fr/tickets-overview.jpg`
- `frontend/public/help/fr/types-overview.jpg`
- `frontend/public/help/fr/users-overview.jpg`
- `frontend/public/help/nl/bannettes-attribution.jpg`
- `frontend/public/help/nl/bannettes-overview.jpg`
- `frontend/public/help/nl/dashboard-overview.jpg`
- `frontend/public/help/nl/help-overview.jpg`
- `frontend/public/help/nl/inbox-overview.jpg`
- `frontend/public/help/nl/outgoing-batch-overview.jpg`
- `frontend/public/help/nl/outgoing-overview.jpg`
- `frontend/public/help/nl/register-overview.jpg`
- `frontend/public/help/nl/registration-overview.jpg`
- `frontend/public/help/nl/search-overview.jpg`
- `frontend/public/help/nl/tasks-overview.jpg`
- `frontend/public/help/nl/tickets-overview.jpg`
- `frontend/src/App.tsx`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/components/MailDrawer.tsx`
- `frontend/src/help/index.ts`
- `frontend/src/help/topics/bannettes.ts`
- `frontend/src/help/topics/register.ts`
- `frontend/src/help/types.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`
- `frontend/src/index.css`
- `frontend/src/pages/BannettesPage.tsx`
- `frontend/src/pages/OutgoingPage.tsx`
- `frontend/src/pages/RegisterPage.tsx`
- `frontend/src/screens.ts`

## Fichiers supprimés depuis la 0.6.6

Aucun.
