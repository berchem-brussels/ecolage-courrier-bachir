# Manifeste, version 0.7.0 du 15/12/2026

Archive `courrier-v0_7_0.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.6.7** (archive livrée, installée et publiée le 15/12/2026, commit `982c2ab` ; fichiers de suivi après installation au commit `92715bf`).

## Dépendances

Aucune dépendance ajoutée ni changée (`pdfkit`, `exceljs` déjà au stack ; Microsoft Graph appelé par `fetch` de Node). Numéros de version passés à 0.7.0 dans les deux `package.json` et leurs verrous. Images de base inchangées : construction sans `--no-cache`. Migration 021.

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

Avant toute modification : la 0.6.7 venait d'être vérifiée depuis une extraction propre de son archive, installée sur NIXUS et recettée (324 conformes).

Après les modifications :

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 426, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 426, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 25 passed, Tests 396 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Fiches contre écrans | `npm run help:audit` sur l'instance de démonstration | 1 passed ; aucune zone absente (les libellés des fenêtres de création ne paraissent qu'après un clic) |
| Captures | `npm run help:capture` sur la démonstration | toutes refaites, 29 en FR et en NL ; 4 inchangées à l'œil (moins de 0,1 % des pixels) remises telles quelles ; les autres changent par le menu (deux entrées, numéro de version) |
| Scripts de recette | `recette-tout.mjs` sur la démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49, `recette-v063.mjs` 21, `recette-v064.mjs` 15, `recette-v065.mjs` 9, `recette-v066.mjs` 16, `recette-v067.mjs` 26, `recette-v070.mjs` 27 (351) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.7.0` puis `interface 0.7.0` | 13 sur 13 et 5 sur 5 détectés (`docs/SECURITE.md`) |

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, la recette sur l'instance d'acceptance, l'analyse CodeQL (sur GitHub), la relève contre un vrai tenant Microsoft 365 (tests contre un faux serveur Graph).

Pendant la construction : la position d'une pièce devait rester supérieure ou égale à 1 (texte du courriel créé en premier) ; la reconstruction de la table des notifications perdait deux colonnes de la 0.6.5 (ajoutées) ; le contrôle statique des requêtes a refusé une interpolation (réécrite) ; trois contrôles des anciens scripts de recette attendaient l'état 0.6.x (adaptés) ; l'étiquette d'un groupe sans service affichait le texte de liste vide (corrigé) ; le dossier de dépôt lit désormais avec `lstat` (aucun lien symbolique suivi).

## Fichiers nouveaux depuis la 0.6.7 (20)

- `NOTES_LIVRAISON_v0.7.0.md`
- `backend/src/routes/releve-circuits-stats.js`
- `backend/src/services/circuits.js`
- `backend/src/services/intake.js`
- `backend/src/services/retention.js`
- `backend/src/services/stats.js`
- `backend/tests/releve-circuits-stats.test.js`
- `docs/fonctionnel/releve-circuits-stats.md`
- `frontend/help-capture/recette-v070.mjs`
- `frontend/public/help/fr/circuits-overview.jpg`
- `frontend/public/help/fr/stats-overview.jpg`
- `frontend/public/help/nl/circuits-overview.jpg`
- `frontend/public/help/nl/stats-overview.jpg`
- `frontend/src/components/CircuitCard.tsx`
- `frontend/src/components/IntakeSettingsCard.tsx`
- `frontend/src/help/topics/circuits.ts`
- `frontend/src/help/topics/stats.ts`
- `frontend/src/pages/CircuitsPage.tsx`
- `frontend/src/pages/StatsPage.tsx`
- `frontend/src/test/releve-circuits-stats.test.tsx`

## Fichiers modifiés depuis la 0.6.7 (101)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/app.js`
- `backend/src/config.js`
- `backend/src/database.js`
- `backend/src/i18n-server.js`
- `backend/src/jobs.js`
- `backend/src/mcp.js`
- `backend/src/schemas.js`
- `backend/src/services/access.js`
- `backend/src/services/attribution.js`
- `backend/src/services/contacts.js`
- `backend/src/services/gdpr.js`
- `backend/src/services/mails.js`
- `backend/src/services/notify-mail.js`
- `backend/src/services/pieces.js`
- `backend/src/settings.js`
- `backend/tests/attribution.test.js`
- `backend/tests/lot-favoris-rgpd.test.js`
- `backend/tests/mcp.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/recette-agent.mjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v060.mjs`
- `frontend/help-capture/recette-v067.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/fr/accessibility-overview.jpg`
- `frontend/public/help/fr/bannettes-overview.jpg`
- `frontend/public/help/fr/consultations-overview.jpg`
- `frontend/public/help/fr/contacts-overview.jpg`
- `frontend/public/help/fr/dashboard-overview.jpg`
- `frontend/public/help/fr/entities-overview.jpg`
- `frontend/public/help/fr/gdpr-overview.jpg`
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
- `frontend/public/help/nl/accessibility-overview.jpg`
- `frontend/public/help/nl/bannettes-overview.jpg`
- `frontend/public/help/nl/consultations-overview.jpg`
- `frontend/public/help/nl/contacts-overview.jpg`
- `frontend/public/help/nl/dashboard-overview.jpg`
- `frontend/public/help/nl/entities-overview.jpg`
- `frontend/public/help/nl/gdpr-overview.jpg`
- `frontend/public/help/nl/help-overview.jpg`
- `frontend/public/help/nl/home-overview.jpg`
- `frontend/public/help/nl/inbox-overview.jpg`
- `frontend/public/help/nl/outgoing-batch-overview.jpg`
- `frontend/public/help/nl/outgoing-overview.jpg`
- `frontend/public/help/nl/register-overview.jpg`
- `frontend/public/help/nl/registration-overview.jpg`
- `frontend/public/help/nl/search-overview.jpg`
- `frontend/public/help/nl/services-overview.jpg`
- `frontend/public/help/nl/settings-overview.jpg`
- `frontend/public/help/nl/substitutions-overview.jpg`
- `frontend/public/help/nl/tasks-overview.jpg`
- `frontend/public/help/nl/tickets-overview.jpg`
- `frontend/public/help/nl/types-overview.jpg`
- `frontend/public/help/nl/users-overview.jpg`
- `frontend/src/App.tsx`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/components/ContactDrawer.tsx`
- `frontend/src/components/MailDrawer.tsx`
- `frontend/src/components/PieceViewer.tsx`
- `frontend/src/components/RegistrationForm.tsx`
- `frontend/src/help/index.ts`
- `frontend/src/help/topics/bannettes.ts`
- `frontend/src/help/topics/contacts.ts`
- `frontend/src/help/topics/gdpr.ts`
- `frontend/src/help/topics/inbox.ts`
- `frontend/src/help/topics/registration.ts`
- `frontend/src/help/topics/settings.ts`
- `frontend/src/help/types.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`
- `frontend/src/pages/BannettesPage.tsx`
- `frontend/src/pages/GdprPage.tsx`
- `frontend/src/pages/InboxPage.tsx`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/screens.ts`
- `frontend/src/test/lot-favoris-rgpd.test.tsx`

## Fichiers supprimés depuis la 0.6.7

Aucun.
