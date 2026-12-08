# Manifeste, version 0.6.1 du 08/12/2026

Archive `courrier-v0_6_1.tar.gz`, un seul dossier `courrier/`. La 0.6.1 reprend tout le contenu de la 0.6.0, installée le 25/11/2026 et **non publiée** : la dernière version publiée sur GitHub est la 0.5.0 (demande de fusion n° 12, `9e9397b`), et la demande de fusion de la 0.6.1 porte donc aussi tous les changements de la 0.6.0 (manifeste de la 0.6.0 : 99 fichiers nouveaux, 104 modifiés depuis la 0.5.0). Ce manifeste liste les changements **depuis la 0.6.0**.

## Dépendances

Serveur : `exceljs` 4.4.0 passe de `dependencies` à `devDependencies` (il ne sert plus qu'aux tests) ; aucune dépendance ajoutée. Interface : `react-router-dom` 7.18.7 (au lieu de 7.18.4). Numéros de version passés à 0.6.1 dans les deux `package.json` et leurs verrous. Images de base inchangées.

## Suites jouées le 08/12/2026 (Node v22.23.5, npm 10.9.9, bac à sable)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 360, pass 360, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | tests 360, pass 360, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 18 passed, Tests 304 passed, 1 skipped |
| Contrôle strict des captures | `cd frontend && npm run help:check` | Tests 22 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, built |
| Audit serveur et interface | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities |
| Scripts de recette | sur l'instance de démonstration, navigateur sans affichage | `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49 : conformes |
| Garde des scripts | les trois scripts corrigés avec un mauvais mot de passe | code de sortie 1, « ÉCHEC interruption avant la fin » |
| Classeur Excel | fichier produit relu par `exceljs`, `openpyxl` et LibreOffice | lisible, en-têtes, filtre, première ligne figée, texte jamais évalué |

Sur l'instance d'acceptance, le 08/12/2026, la **0.6.0** : six scripts de recette, 237 contrôles conformes.

Non jouées dans cet environnement : Docker (construction et démarrage des images), Node 20 de l'image, Microsoft Excel (ouverture du classeur), la recette de la 0.6.1 sur l'instance d'acceptance. Non refaites : les captures d'aide (aucun écran ne change), l'audit des fiches et les preuves d'échec de la 0.6.0 (code inchangé hors des fichiers listés ci-dessous).

## Fichiers nouveaux depuis la 0.6.0 (4)

- `NOTES_LIVRAISON_v0.6.1.md`
- `backend/src/xlsx-writer.js`
- `backend/tests/limite-connexion.test.js`
- `backend/tests/xlsx-writer.test.js`

## Fichiers modifiés depuis la 0.6.0 (20)

- `.env.example`
- `.gitignore`
- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `MANIFESTE.md`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/routes/auth.js`
- `backend/src/services/exports.js`
- `docker-compose.yml`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `frontend/help-capture/recette-confidentialite.mjs`
- `frontend/help-capture/recette-e55.mjs`
- `frontend/help-capture/recette-v060.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`

## Fichiers supprimés depuis la 0.6.0 (10)

Images produites par les scripts de recette sur l'instance de démonstration, entrées par erreur dans l'archive 0.6.0 (jamais publiée) ; désormais exclues par `.gitignore`.

- `frontend/agent-fiche.png`
- `frontend/agent-traitement.png`
- `frontend/captures/01-bannettes-cloche.png`
- `frontend/captures/02-fiche-attribution.png`
- `frontend/captures/03-panneau-registre.png`
- `frontend/captures/04-panneau-neerlandais.png`
- `frontend/captures/05-faq-modification.png`
- `frontend/captures/06-faq-retiree.png`
- `frontend/captures/07-aide-creation-compte.png`
- `frontend/secretariat-renvoi.png`
