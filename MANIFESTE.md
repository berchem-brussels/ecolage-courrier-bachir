# Manifeste, version 0.11.5 du 17/12/2026

Archive `courrier-v0_11_5.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.11.4**, dernière version publiée (archive installée, recettée et publiée le 17/12/2026, 5 823 196 octets, SHA-256 `b33cbf16f9e3bc3131ae586e7ec7bcc355b11c390b9758fde24524f0d1c7a9ca`).

## Dépendances et migration

- Aucune dépendance ne change ; numéros de version passés à 0.11.5 dans les deux `package.json` et leurs verrous.
- Migration `026_ordre_registre` : un index `(year, seq, id)` sur `mails` (`backend/src/database.js`).

## Suites jouées le 17/12/2026 sur la 0.11.5 (Node v22.23.5, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 490, pass 490, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres npm test` | tests 490, pass 490, fail 0, skipped 0 |
| Écrans | `cd frontend && npx vitest run` | Test Files 33 passed (33) ; Tests 498 passed, 1 skipped (499) |
| Contrôle strict des captures | `npm run help:check` | Tests 25 passed (25) |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Contraste et largeur | `npm run help:contrast` | 1 passed ; 178 mesures, 0 défaut (clair et sombre, 360, 768 et 1280 px) |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, construite (147 fichiers dans `dist/assets`) |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.11.5` et `interface 0.11.5` | 3 sur 3 et 6 sur 6 détectés ; 276 motifs du jeu complet présents une fois |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits (numéro de version) |
| Captures de l'aide | `npm run help:capture` sur une instance de démonstration neuve | 33 captures refaites (`v0.11.5` au bas du menu) |
| Noms lus sur la démonstration | `node help-capture/recette-v0115.mjs` | avant la correction : 29 contrôles en échec sur 29 (« plus Nouveau contact », « download Exporter », « left », « search », « Select all »…) ; après : 29 sur 29, 1 129 commandes nommées relues |
| Diagnostic des bannettes (atelier) | requêtes chronométrées et `EXPLAIN (ANALYZE)` sur un PostgreSQL 16 d'essai, 320 puis 51 520 courriers fictifs | bannettes vides de 23 à 3 ms ; planification de la liste de 28 à 2 ms (`join_collapse_limit` 4) ; avec l'index, « À attribuer » de 125 à 1 ms et registre de 200 lignes de 406 à 3 ms d'exécution sur 51 520 courriers |
| Recette sur l'instance de démonstration, limites de NIXUS | `HELP_DEMO_LIMITES=1 node help-capture/demo-server.cjs`, puis `node help-capture/recette-tout.mjs` | dix-neuf scripts, 645 contrôles conformes ; en échec : sept contrôles de `recette-v093.mjs` qui demandent nginx et HTTPS (sans objet sur la démonstration) |

Les suites du serveur et des écrans, `help:check`, le typage, l'accessibilité statique, la construction et les audits sont joués depuis une copie propre des fichiers livrés (mêmes fichiers que l'archive, hormis ce manifeste) ; `help:audit`, `help:contrast`, les captures, le contrôle des noms et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub). Comparaison des pages (règle 8) : aucun écran ne change à l'œil ; seuls les noms lus par le lecteur d'écran changent.

## Fichiers nouveaux depuis la 0.11.4 (4)

- `NOTES_LIVRAISON_v0.11.5.md`
- `frontend/help-capture/recette-v0115.mjs`
- `frontend/src/kit/icon-names.ts`
- `frontend/src/test/icones.test.tsx`

## Fichiers modifiés depuis la 0.11.4 (39, plus 58 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/database.js`
- `backend/src/pg-worker.js`
- `backend/src/services/attribution.js`
- `backend/src/services/mails.js`
- `backend/tests/postgres.test.js`
- `backend/tests/requetes.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/POSTGRESQL.md`
- `docs/SECURITE.md`
- `docs/en/ACCESSIBILITE.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/ACCESSIBILITE.md`
- `docs/fr/REFERENCE.md`
- `docs/nl/ACCESSIBILITE.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v0110.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/MailDrawer.tsx`
- `frontend/src/contexts/I18nContext.tsx`
- `frontend/src/i18n.ts`
- `frontend/src/pages/BannettesPage.tsx`
- `frontend/src/pages/InboxPage.tsx`
- `frontend/src/pages/OutgoingBatchPage.tsx`
- `frontend/src/pages/RegisterPage.tsx`
- `frontend/src/test/pages.test.tsx`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 58 captures refaites sur une instance de démonstration neuve (numéro de version au bas du menu ; dates des données fictives du jour)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.11.4 (0)

Aucun.
