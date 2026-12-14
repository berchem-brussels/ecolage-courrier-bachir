# Manifeste, version 0.6.4 du 09/12/2026

Archive `courrier-v0_6_4.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.6.3** (publiée sur GitHub le 08/12/2026, demande de fusion n° 17, `c1c6c25`).

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.6.4 dans les deux `package.json` et leurs verrous. Images de base inchangées : construction sans `--no-cache`. Aucune migration.

## Suites jouées le 09/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

Avant toute modification, sur la 0.6.3 : serveur 385 sur sql.js et 385 sur PostgreSQL, écrans 326 réussis et 1 ignoré, `help:check` 22, typage, accessibilité, construction et audits à 0 : identiques à la livraison de la 0.6.3.

Après les modifications :

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 393, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 393, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 21 passed, Tests 379 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Fiches contre écrans | `npm run help:audit` sur l'instance de démonstration | 1 passed ; aucune zone absente |
| Scripts de recette | `recette-tout.mjs` sur la démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49, `recette-v063.mjs` 21, `recette-v064.mjs` 15 : 273 conformes, une seule session du compte de recette |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.6.4` puis `interface 0.6.4` | 9 sur 9 et 6 sur 6 détectés (`docs/SECURITE.md`) |

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, la recette sur l'instance d'acceptance, l'analyse CodeQL (elle tourne sur GitHub à la demande de fusion).

Premier passage du banc de l'interface : le contournement « clé reconnue au milieu d'un mot » n'était pas détecté ; test ajouté (« remplir le formulaire » ne doit pas répondre sur les plis), second passage 6 sur 6. Les captures de l'aide ne changent pas : l'assistant n'y figure pas.

## Fichiers nouveaux depuis la 0.6.3 (4)

- `NOTES_LIVRAISON_v0.6.4.md`
- `backend/tests/defense-e100.test.js`
- `frontend/help-capture/recette-v064.mjs`
- `frontend/src/test/chatbot.test.tsx`

## Fichiers modifiés depuis la 0.6.3 (24)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/services/letters.js`
- `backend/src/services/outgoing-batch.js`
- `backend/src/services/outgoing.js`
- `backend/src/services/pieces.js`
- `backend/src/upload.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fonctionnel/aide.md`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v063.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/Chatbot.tsx`
- `frontend/src/help/topics/help.ts`
- `frontend/src/i18n.ts`

## Fichiers supprimés depuis la 0.6.3

Aucun.
