# Manifeste, version 0.11.7 du 18/12/2026

Archive `courrier-v0_11_7.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.11.6**, dernière version publiée (archive installée, recettée et publiée le 17/12/2026, 5 867 358 octets, SHA-256 `4d487c6498113994a540659f52432dc80af082ead25d640a2cc9bb248f25e467`).

## Dépendances et migration

- Aucune dépendance ne change ; numéros de version passés à 0.11.7 dans les deux `package.json` et leurs verrous.
- Aucune migration.

## Suites jouées le 17 et le 18/12/2026 sur la 0.11.7 (Node v22.23.5, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 497, pass 497, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres npm test` | tests 497, pass 497, fail 0, skipped 0 |
| Écrans | `cd frontend && npx vitest run` | Test Files 34 passed (34) ; Tests 502 passed, 1 skipped (503) |
| Contrôle strict des captures | `npm run help:check` | Tests 25 passed (25) |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Contraste et largeur, écrans | `npm run help:contrast`, premier test | 1 passed ; 178 mesures, 0 défaut (clair et sombre, 360, 768 et 1280 px) |
| Contraste, largeur et noms lus, fenêtres et tiroirs | `npm run help:contrast`, second test | 1 passed ; 114 mesures (19 fenêtres et tiroirs, clair et sombre, 360, 768 et 1280 px), 0 défaut ; sur la 0.11.6 : 15 défauts sur 114 |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, construite (147 fichiers dans `dist/assets`) |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs interface 0.11.7` | 5 sur 5 détectés ; motif de la preuve 0.7.0 suivi, toujours détectée ; 284 motifs du jeu complet présents une fois |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits (numéro de version) |
| Captures de l'aide | `npm run help:capture` sur une instance de démonstration neuve | captures refaites (`v0.11.7` au bas du menu) |
| Recette des fenêtres sur la démonstration | `node help-capture/recette-v0117.mjs` | 56 contrôles conformes sur 56 ; relevé avant et après identique ; thème remis |
| Recette sur l'instance de démonstration, limites de NIXUS | `HELP_DEMO_LIMITES=1 node help-capture/demo-server.cjs`, puis `node help-capture/recette-tout.mjs` | vingt scripts, 701 contrôles conformes, dont 56 de `recette-v0117.mjs` ; en échec : six contrôles de `recette-v093.mjs` qui demandent nginx et HTTPS (sans objet sur la démonstration) ; deux écritures rejouées après la limite |

Les suites du serveur et des écrans, `help:check`, le typage, l'accessibilité statique, la construction et les audits sont joués depuis une copie propre des fichiers livrés (mêmes fichiers que l'archive, hormis ce manifeste) ; `help:audit`, `help:contrast`, les captures et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub). Comparaison des pages (règle 8) : les libellés des fiches d'un courrier et d'un ticket sont plus foncés, les listes vides de la fiche d'un gris plus soutenu, la confirmation « Appliquer la conservation » suit le thème ; rien d'autre ne change.

## Fichiers nouveaux depuis la 0.11.6 (5)

- `NOTES_LIVRAISON_v0.11.7.md`
- `frontend/help-capture/fenetres.mjs`
- `frontend/help-capture/noms-lus.mjs`
- `frontend/help-capture/recette-v0117.mjs`
- `frontend/src/test/fenetres.test.tsx`

## Fichiers modifiés depuis la 0.11.6 (36, plus 60 captures de l'aide refaites)

- `.gitignore`
- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/en/ACCESSIBILITE.md`
- `docs/en/ARCHITECTURE.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/ACCESSIBILITE.md`
- `docs/fr/ARCHITECTURE.md`
- `docs/fr/REFERENCE.md`
- `docs/nl/ACCESSIBILITE.md`
- `docs/nl/ARCHITECTURE.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `frontend/help-capture/contraste.spec.ts`
- `frontend/help-capture/demo-server.cjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v0110.mjs`
- `frontend/help-capture/recette-v0115.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/App.tsx`
- `frontend/src/components/ConfigTransferCard.tsx`
- `frontend/src/index.css`
- `frontend/src/pages/GdprPage.tsx`
- `frontend/src/test/preparation-production.test.tsx`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 60 captures refaites sur une instance de démonstration neuve (numéro de version au bas du menu, libellés des fiches plus foncés ; dates des données fictives du jour)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.11.6 (0)

Aucun.
