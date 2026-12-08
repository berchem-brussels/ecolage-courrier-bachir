# Manifeste, version 0.6.2 du 08/12/2026

Archive `courrier-v0_6_2.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.6.1** (publiée sur GitHub le 08/12/2026, demande de fusion n° 13, `73f5de6`).

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.6.2 dans les deux `package.json` et leurs verrous. Images de base inchangées : construction sans `--no-cache`. Migration 016.

## Suites jouées le 08/12/2026 (Node v22.23.5, npm 10.9.9, bac à sable)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 372, pass 372, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | tests 372, pass 372, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 19 passed, Tests 317 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc --noEmit`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Fiches contre écrans | `npm run help:audit` sur l'instance de démonstration | 1 passed |
| Captures d'aide | `npm run help:capture` | 1 passed ; 50 images et rapports régénérés |
| Scripts de recette | `recette-tout.mjs` sur la démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49 : 237 conformes, une seule session du compte de recette |
| Session partagée | `recette-faq.mjs` avec un mauvais mot de passe | avec la session : 5 conformes ; sans : code 1, « ÉCHEC connexion » |
| Preuves d'échec | contournements un à un (`docs/SECURITE.md`) | 13 détectés, 1 mutant équivalent |

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, la recette sur l'instance d'acceptance, la visite guidée dans le Chrome du poste (vue ici dans Chromium sans outil d'essai apparent : ouverture, Échap, liste des raccourcis).

Les deux premiers passages de `help:audit` et de `help:capture` après un redémarrage de la démonstration ont échoué sur l'attente de la page de connexion, puis sont passés tels quels : instabilité de l'outil, pas de l'application.

## Fichiers nouveaux depuis la 0.6.1 (9)

- `NOTES_LIVRAISON_v0.6.2.md`
- `backend/tests/adresse-email.test.js`
- `backend/tests/demande-enregistrement.test.js`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/session.mjs`
- `frontend/src/components/GuidedTour.tsx`
- `frontend/src/components/HeaderEntity.tsx`
- `frontend/src/components/Shortcuts.tsx`
- `frontend/src/test/raccourcis.test.tsx`

## Fichiers modifiés depuis la 0.6.1 (49, plus 50 captures et rapports de l'aide)

- `.gitignore`
- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/database.js`
- `backend/src/mcp.js`
- `backend/src/routes/mail-confidentiality.js`
- `backend/src/schemas.js`
- `backend/src/services/access.js`
- `backend/src/services/confidentiality.js`
- `backend/src/services/mail-settings.js`
- `backend/src/services/mails.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/fonctionnel/confidentialite.md`
- `frontend/help-capture/recette-agent.mjs`
- `frontend/help-capture/recette-confidentialite.mjs`
- `frontend/help-capture/recette-e55.mjs`
- `frontend/help-capture/recette-faq.mjs`
- `frontend/help-capture/recette-v060.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/components/AttributionCard.tsx`
- `frontend/src/components/ConfidentialityCard.tsx`
- `frontend/src/components/EntityChoice.tsx`
- `frontend/src/components/NotificationBell.tsx`
- `frontend/src/components/RegistrationForm.tsx`
- `frontend/src/components/TraitementCard.tsx`
- `frontend/src/help/HelpButton.tsx`
- `frontend/src/help/topics/accessibility.ts`
- `frontend/src/help/topics/bannettes.ts`
- `frontend/src/help/topics/dashboard.ts`
- `frontend/src/help/topics/outgoing.ts`
- `frontend/src/help/topics/register.ts`
- `frontend/src/help/topics/registration.ts`
- `frontend/src/help/topics/substitutions.ts`
- `frontend/src/help/topics/types.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`
- `frontend/src/pages/InboxPage.tsx`
- `frontend/src/test/confidentialite.test.tsx`
- `frontend/src/test/pages.test.tsx`
- `frontend/src/test/tableau.test.tsx`

Captures et rapports régénérés : `frontend/public/help/fr/*.jpg`, `frontend/public/help/nl/*.jpg`, `report-fr.txt`, `report-nl.txt`.

## Fichiers supprimés depuis la 0.6.1 (0)

Aucun.
