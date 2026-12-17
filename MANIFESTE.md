# Manifeste, version 0.11.3 du 17/12/2026

Archive `courrier-v0_11_3.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.11.2**, dernière version publiée (archive installée, recettée et publiée le 17/12/2026, puis NIXUS passé à PostgreSQL, 5 793 494 octets, SHA-256 `b8ad2ddf894676b9246be4a7f447fbcf76c23065db6edee0f54918de900a9718`).

## Dépendances et migration

- Aucune dépendance ne change ; numéros de version passés à 0.11.3 dans les deux `package.json` et leurs verrous.
- Aucune migration.

## Suites jouées le 17/12/2026 sur la 0.11.3 (Node v22.23.5, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 485, pass 485, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres npm test` | tests 485, pass 485, fail 0, skipped 0 |
| Écrans | `cd frontend && npx vitest run` | Test Files 32 passed (32) ; Tests 455 passed, 1 skipped (456) |
| Contrôle strict des captures | `npm run help:check` | Tests 25 passed (25) |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Contraste et largeur | `npm run help:contrast` | 1 passed ; 178 mesures, 0 défaut (clair et sombre, 360, 768 et 1280 px) |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, construite (147 fichiers dans `dist/assets`) |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Nombre de requêtes SQL par route | `REQUETES_DETAIL=1 node --test tests/requetes.test.js`, sur sql.js et sur PostgreSQL | fiche 24 (secrétariat) et 26 (agent), bannette 8, compteurs 12, registre de 50 lignes 7, pièces 6 ; réglages lus une fois ; identiques sur les deux moteurs |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.11.3` et `interface 0.11.3` | 5 sur 5 et 1 sur 1 détectés ; 264 motifs du jeu complet présents une fois |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits (numéro de version), contrôlés par `documentation.test.js` |
| Captures de l'aide | `npm run help:capture` sur une instance de démonstration neuve | 33 captures refaites (`v0.11.3` au bas du menu) |
| Reprise des requêtes sans session (E127) | essai sur l'instance de démonstration limitée (`HELP_DEMO_LIMITES=1`) : 130 écritures sans session, puis `bareFetch` | rafale : 120 acceptées, 10 refusées en `429` ; appel direct suivant : `429` ; `bareFetch` : « rejoué dans 60 s », puis `400` (vraie réponse) |
| Recette sur l'instance de démonstration, limites de NIXUS | `HELP_DEMO_LIMITES=1 node help-capture/demo-server.cjs`, puis `node help-capture/recette-tout.mjs` | dix-huit scripts, 616 contrôles conformes ; en échec : six contrôles de nginx de `recette-v093.mjs` (sans objet sur la démonstration) |

Les suites du serveur et des écrans, `help:check`, le typage, l'accessibilité statique, la construction et les audits sont joués depuis une copie propre des fichiers livrés (mêmes fichiers que l'archive, hormis les fichiers de suivi, les notes de livraison et ce manifeste) ; `help:audit`, `help:contrast`, les captures, la preuve de reprise et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub). Comparaison des pages (règle 8) : non refaite, aucun texte ni style ne change.

## Fichiers nouveaux depuis la 0.11.2 (3)

- `NOTES_LIVRAISON_v0.11.3.md`
- `backend/tests/requetes.test.js`
- `frontend/help-capture/mesure-perf.mjs`

## Fichiers modifiés depuis la 0.11.2 (38, plus 58 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/app.js`
- `backend/src/auth.js`
- `backend/src/instance.js`
- `backend/src/services/config-transfer.js`
- `backend/src/services/notify-mail.js`
- `backend/src/services/reminders.js`
- `backend/src/services/settings.js`
- `backend/src/settings.js`
- `backend/tests/depot.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/REFERENCE.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `frontend/help-capture/recette-agent.mjs`
- `frontend/help-capture/recette-e55.mjs`
- `frontend/help-capture/recette-parcours.mjs`
- `frontend/help-capture/recette-v0110.mjs`
- `frontend/help-capture/recette-v063.mjs`
- `frontend/help-capture/recette-v080.mjs`
- `frontend/help-capture/recette-v090.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/help-capture/session.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/MailDrawer.tsx`
- `frontend/src/test/confidentialite.test.tsx`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 58 captures refaites sur une instance de démonstration neuve (numéro de version au bas du menu ; dates des données fictives du jour)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.11.2 (0)

Aucun.
