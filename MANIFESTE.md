# Manifeste, version 0.6.5 du 15/12/2026

Archive `courrier-v0_6_5.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.6.4** (publiée sur GitHub le 15/12/2026, demande de fusion n° 18, `ac686cd`).

## Dépendances

Aucune dépendance ajoutée ni changée (`nodemailer` était déjà présent). Numéros de version passés à 0.6.5 dans les deux `package.json` et leurs verrous. Images de base inchangées : construction sans `--no-cache`. Migration 018.

## Suites jouées le 15/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

Avant toute modification, sur la 0.6.4 : serveur 393 sur sql.js et 393 sur PostgreSQL, écrans 379 réussis et 1 ignoré, `help:check` 22, typage, accessibilité, construction et audits à 0 : identiques à la livraison de la 0.6.4 (un premier passage sur PostgreSQL a échoué parce que le serveur PostgreSQL de l'atelier était arrêté après la reprise de session ; relancé, 393 sur 393).

Après les modifications :

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | pass 402, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | pass 402, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 22 passed, Tests 381 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Fiches contre écrans | `npm run help:audit` sur l'instance de démonstration | 1 passed ; aucune zone absente |
| Scripts de recette | `recette-tout.mjs` sur la démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49, `recette-v063.mjs` 21, `recette-v064.mjs` 15, `recette-v065.mjs` 9 : 282 conformes, une seule session du compte de recette |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.6.5` puis `interface 0.6.5` | 10 sur 10 et 1 sur 1 détectés (`docs/SECURITE.md`) |

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, la recette sur l'instance d'acceptance, un envoi vers un vrai serveur de messagerie (les tests envoient par `nodemailer` vers un faux serveur SMTP local), l'analyse CodeQL (sur GitHub). Les captures de l'aide ne changent pas : la nouvelle fenêtre n'y figure pas.

Pendant la construction, trois tests du nouveau fichier se sont révélés faux (route de lecture des notifications en `POST`, décompte des personnes servies, liste des natures lue en `sqlite_master` absente sur PostgreSQL) : corrigés avant la livraison.

## Fichiers nouveaux depuis la 0.6.4 (7)

- `NOTES_LIVRAISON_v0.6.5.md`
- `backend/src/services/notify-mail.js`
- `backend/tests/notif-courriel.test.js`
- `docs/fonctionnel/notifications-courriel.md`
- `frontend/help-capture/recette-v065.mjs`
- `frontend/src/components/NotifyEmailModal.tsx`
- `frontend/src/test/notifmail.test.tsx`

## Fichiers modifiés depuis la 0.6.4 (25)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/auth.js`
- `backend/src/database.js`
- `backend/src/jobs.js`
- `backend/src/routes/auth.js`
- `backend/src/schemas.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v064.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/contexts/AuthContext.tsx`
- `frontend/src/help/topics/bannettes.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`

## Fichiers supprimés depuis la 0.6.4

Aucun.
