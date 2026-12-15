# Manifeste, version 0.6.6 du 15/12/2026

Archive `courrier-v0_6_6.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.6.5** (archive livrée et installée le 15/12/2026, commit `2693a62` ; publiée sur GitHub, demande de fusion n° 19, `915c03e`). Les fichiers de suivi recopiés après l'installation de la 0.6.5 (commit `ca968ba`) sont comptés parmi les fichiers modifiés.

## Dépendances

Aucune dépendance ajoutée ni changée. Numéros de version passés à 0.6.6 dans les deux `package.json` et leurs verrous. Images de base inchangées : construction sans `--no-cache`. Migration 019.

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

Avant toute modification, sur la 0.6.5 : serveur 402 sur sql.js et 402 sur PostgreSQL, écrans 381 réussis et 1 ignoré, `help:check` 22, typage, accessibilité, construction et audits à 0 : identiques à la livraison de la 0.6.5.

Après les modifications :

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 407, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 407, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 23 passed, Tests 385 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc --noEmit`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Fiches contre écrans | `npm run help:audit` sur l'instance de démonstration | 1 passed ; aucune zone absente |
| Captures | `HELP_ONLY=… npm run help:capture` sur la démonstration | 5 captures refaites en FR et NL (contacts-overview, contacts-create, register-overview, consultations-overview, help-overview), toutes OK ; rapports `report-fr.txt` et `report-nl.txt` repris complets de la 0.6.5 (26 lignes OK chacun), le passage partiel n'en écrivant que les captures refaites |
| Scripts de recette | `recette-tout.mjs` sur la démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49, `recette-v063.mjs` 21, `recette-v064.mjs` 15, `recette-v065.mjs` 9, `recette-v066.mjs` 16 : 298 conformes, une seule session du compte de recette |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.6.6` puis `interface 0.6.6` | 13 sur 13 et 4 sur 4 détectés (`docs/SECURITE.md`) |

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, la recette sur l'instance d'acceptance, l'analyse CodeQL (sur GitHub).

Pendant la construction : le banc d'échec a d'abord laissé passer un numéro BCE à clé juste commençant par 2 (test serveur ajouté) ; le premier essai de `help:capture` avec un nom de fiche au lieu d'identifiants de capture a vidé les rapports de capture (remis depuis l'archive 0.6.5) ; l'aide annonçait un clic sur le numéro d'un courrier de l'historique qui n'existe pas (texte corrigé : le numéro sert à retrouver le courrier au registre ou au courrier sortant) ; l'exemple de numéro BCE des tests et de l'aide est passé à 0123.456.749, manifestement fictif.

## Fichiers nouveaux depuis la 0.6.5 (7)

- `NOTES_LIVRAISON_v0.6.6.md`
- `backend/src/routes/contacts-extra.js`
- `backend/tests/contacts-liens.test.js`
- `docs/fonctionnel/contacts.md`
- `frontend/help-capture/recette-v066.mjs`
- `frontend/src/components/ContactDrawer.tsx`
- `frontend/src/test/contacts-fiche.test.tsx`

## Fichiers modifiés depuis la 0.6.5 (40)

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
- `backend/src/schemas.js`
- `backend/src/services/contacts.js`
- `backend/src/services/outgoing.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v065.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/fr/consultations-overview.jpg`
- `frontend/public/help/fr/contacts-create.jpg`
- `frontend/public/help/fr/contacts-overview.jpg`
- `frontend/public/help/fr/help-overview.jpg`
- `frontend/public/help/fr/register-overview.jpg`
- `frontend/public/help/nl/consultations-overview.jpg`
- `frontend/public/help/nl/contacts-create.jpg`
- `frontend/public/help/nl/contacts-overview.jpg`
- `frontend/public/help/nl/help-overview.jpg`
- `frontend/public/help/nl/register-overview.jpg`
- `frontend/src/components/ContactForm.tsx`
- `frontend/src/help/topics/consultations.ts`
- `frontend/src/help/topics/contacts.ts`
- `frontend/src/help/topics/help.ts`
- `frontend/src/help/topics/register.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`
- `frontend/src/labels.ts`
- `frontend/src/pages/ContactsPage.tsx`

## Fichiers supprimés depuis la 0.6.5

Aucun.
