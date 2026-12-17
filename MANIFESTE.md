# Manifeste, version 0.11.6 du 17/12/2026

Archive `courrier-v0_11_6.tar.gz`, un seul dossier `courrier/`. Ce manifeste liste les changements **depuis la 0.11.5**, dernière version publiée (archive installée, recettée et publiée le 17/12/2026, 5 845 043 octets, SHA-256 `e7d03a9ee3bb95ae8eefe503d01195bc4162aadb507e2e55bbe8820647489c14`).

## Dépendances et migration

- Aucune dépendance ne change ; numéros de version passés à 0.11.6 dans les deux `package.json` et leurs verrous.
- Aucune migration.

## Suites jouées le 17/12/2026 sur la 0.11.6 (Node v22.23.5, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 497, pass 497, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres npm test` | tests 497, pass 497, fail 0, skipped 0 (dont `volume.test.js` : base `…_volume` créée, remplie de 800 courriers, mesurée, supprimée) |
| Écrans | `cd frontend && npx vitest run` | Test Files 33 passed (33) ; Tests 498 passed, 1 skipped (499) |
| Contrôle strict des captures | `npm run help:check` | Tests 25 passed (25) |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Contraste et largeur | `npm run help:contrast` | 1 passed ; 178 mesures, 0 défaut (clair et sombre, 360, 768 et 1280 px) |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, construite (147 fichiers dans `dist/assets`) |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.11.6` | 3 sur 3 détectés ; 279 motifs du jeu complet présents une fois |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits (numéro de version) |
| Captures de l'aide | `npm run help:capture` sur une instance de démonstration neuve | captures refaites (`v0.11.6` au bas du menu) |
| Volume de 100 000 courriers fictifs (atelier) | `node scripts/volume-fictif.js remplir 100000`, puis `mesurer`, base PostgreSQL 16.15 à part `courrier_volume` | remplie en 1 min 2 s (300 modèles par l'API en 18,7 s, recopie en 41,6 s ; 33 234 pièces) ; 0.11.5 : 24 requêtes sur 26 sous leur seuil (numéro exact 11 631 ms, page à la 50 000e ligne 1 456 ms) ; 0.11.6 : 26 sur 26 |
| Recette sur l'instance de démonstration, limites de NIXUS | `HELP_DEMO_LIMITES=1 node help-capture/demo-server.cjs`, puis `node help-capture/recette-tout.mjs` | dix-neuf scripts, 645 contrôles conformes ; en échec : six contrôles de `recette-v093.mjs` qui demandent nginx et HTTPS (sans objet sur la démonstration) |
| Mesure de rapidité sur la démonstration | `node help-capture/mesure-perf.mjs` | recherche d'un numéro exact et ouverture d'une pièce rattachée mesurées (pièce trouvée parmi les courriers du registre) |

Les suites du serveur et des écrans, `help:check`, le typage, l'accessibilité statique, la construction et les audits sont joués depuis une copie propre des fichiers livrés (mêmes fichiers que l'archive, hormis ce manifeste) ; `help:audit`, `help:contrast`, les captures, le volume et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub), le volume sur NIXUS (action 93). Comparaison des pages (règle 8) : aucun écran ne change.

## Fichiers nouveaux depuis la 0.11.5 (3)

- `NOTES_LIVRAISON_v0.11.6.md`
- `backend/scripts/volume-fictif.js`
- `backend/tests/volume.test.js`

## Fichiers modifiés depuis la 0.11.5 (24, plus 58 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/services/mails.js`
- `backend/tests/requetes.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/POSTGRESQL.md`
- `docs/SECURITE.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/REFERENCE.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `frontend/help-capture/mesure-perf.mjs`
- `frontend/help-capture/recette-v0110.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 58 captures refaites sur une instance de démonstration neuve (numéro de version au bas du menu ; dates des données fictives du jour)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.11.5 (0)

Aucun.
