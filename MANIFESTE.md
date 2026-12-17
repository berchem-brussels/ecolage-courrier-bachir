# Manifeste, version 0.11.2 du 17/12/2026

Archive `courrier-v0_11_2.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.11.1**, dernière version publiée (archive installée, recettée et publiée le 17/12/2026, 5 783 628 octets, SHA-256 `70a4ee8751ef1067e0c8908d33672d603fb263ea7edfb0d49e6ca14fc6d7d118`).

## Dépendances et migration

- `vite` 8.3.5 vers 8.3.8 (plage `^8.3.8`) dans `frontend/package.json` ; verrou de l'interface : `rolldown` 1.2.19, `postcss` 8.5.35, `source-map-js` 1.3.0, `@oxc-project/types` 0.156.0 et des paquets facultatifs propres à WebAssembly, jamais installés. Rien ne change dans les dépendances du serveur ; numéros de version passés à 0.11.2 dans les deux `package.json` et leurs verrous.
- Aucune migration.

## Suites jouées le 17/12/2026 sur la 0.11.2 (Node v22.23.5, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 480, pass 480, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres npm test` | tests 480, pass 480, fail 0, skipped 0 |
| Écrans | `cd frontend && npx vitest run` | Test Files 32 passed (32) ; Tests 454 passed, 1 skipped (455) |
| Contrôle strict des captures | `npm run help:check` | Tests 25 passed (25) |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Contraste et largeur | `npm run help:contrast` | 1 passed ; 178 mesures, 0 défaut (clair et sombre, 360, 768 et 1280 px) |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, construite |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Verrou relu par npm 10 | `npm ci` (npm 10.9.9) sur le verrou écrit par npm 11 | installé ; `vite` 8.3.8, `rolldown` 1.2.19 |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.11.2` | 2 sur 2 détectés ; 258 motifs du jeu complet présents une fois |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits (numéro de version), contrôlés par `documentation.test.js` |
| Comparaison des pages (règle 8) | 26 pages du menu en français et en néerlandais, deux instances de démonstration (0.11.1 et 0.11.2), compte de démonstration | 52 pages au texte identique, hormis le dossier temporaire et le port de chaque instance ; images identiques hormis le numéro de version, ces adresses et un curseur de saisie |
| Interface construite | comparaison des fichiers de `dist/` avec la 0.11.1 | 147 fichiers, mêmes morceaux ; 13 diffèrent de quelques octets |
| Recette sur l'instance de démonstration, limites de NIXUS | `HELP_DEMO_LIMITES=1 node help-capture/demo-server.cjs`, puis `node help-capture/recette-tout.mjs` | dix-huit scripts, 616 contrôles conformes ; en échec : six contrôles de nginx de `recette-v093.mjs` (sans objet sur la démonstration) |

Les suites du serveur et des écrans, `help:check`, le typage, l'accessibilité statique, la construction et les audits sont joués depuis une extraction propre de l'archive ; `help:audit`, `help:contrast`, les captures, la comparaison des pages et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub).

## Fichiers nouveaux depuis la 0.11.1 (1)

- `NOTES_LIVRAISON_v0.11.2.md`

## Fichiers modifiés depuis la 0.11.1 (21, plus 60 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/tests/depot.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/REFERENCE.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `frontend/help-capture/recette-v0110.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 60 captures refaites sur une instance de démonstration neuve (numéro de version au bas du menu ; dates des données fictives du jour)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.11.1 (0)

Aucun.
