# Manifeste, version 0.10.2 du 16/12/2026

Archive `courrier-v0_10_2.tar.gz`, un seul dossier `courrier/`. La 0.10.0 (5 720 274 octets, SHA-256 `80b82faf34a6278b17b07b22b70648d76202189760e7213870ef599cdbc3e75b`) et la 0.10.1 (5 723 071 octets, SHA-256 `5bc06c10c85fb8a86be2d658958fe6e2304b38a56ffa5f8e02374b6a67314e79`) ont été installées mais ne sont pas publiées : la 0.10.2 reprend tout leur contenu. Ce manifeste liste donc les changements **depuis la 0.9.4**, dernière version publiée (archive installée, recettée et publiée le 16/12/2026, 5 680 787 octets, SHA-256 `84599669f22347b21ff9142ed712e1955f69650b8d1740ab49e2c5fc31656cf6`), puis, à part, ce qui change depuis la 0.10.1 et depuis la 0.10.0.

## Depuis la 0.10.1 (correctif E121)

- Modifiés : `backend/tests/xlsx-lecteur.js` (décodage du nom de feuille en un seul passage), `backend/tests/xlsx-writer.test.js` (un test de plus), `docs/essais/preuves-echec.mjs`, `docs/SECURITE.md` (section 0.10.2), `backend/config/notes-version.json` (note 0.10.2), `README.md`, `docs/nl/README.md`, `docs/en/README.md` et les trois `REFERENCE.md` (numéro de version), `frontend/help-capture/recette.mjs`, `frontend/help-capture/recette-tout.mjs`, les deux `package.json` et leurs verrous (numéro de version seul), `ETAT.md`, `CHANGELOG.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md`, captures de l'aide refaites (le bas du menu montre `v0.10.2`).
- Nouveau : `NOTES_LIVRAISON_v0.10.2.md`.
- Supprimés : aucun.

## Depuis la 0.10.0 (correctif E120, dans la 0.10.1)

- Modifiés : `frontend/help-capture/recette-v0100.mjs` (reprise unique après la limite d'écritures), `frontend/help-capture/recette-v091.mjs` (nombre de notes gardées), `backend/config/notes-version.json` (note 0.10.1), `docs/SECURITE.md` (section 0.10.1), `README.md`, `docs/nl/README.md`, `docs/en/README.md` et les trois `REFERENCE.md` (numéro de version), `frontend/help-capture/recette.mjs`, `frontend/help-capture/recette-tout.mjs`, les deux `package.json` et leurs verrous (numéro de version seul), `ETAT.md`, `CHANGELOG.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md`, captures de l'aide refaites (le bas du menu montre `v0.10.1`).
- Nouveau : `NOTES_LIVRAISON_v0.10.1.md`.
- Supprimés : aucun.

## Dépendances

- Serveur : `exceljs` retiré des dépendances de développement, avec sa surcharge `uuid` (le verrou perd 171 paquets, tous de développement ; aucune dépendance de production ne change).
- Interface : `eslint` 10.17.0 (au lieu de 8) et `@typescript-eslint/parser` 8.76.0 (au lieu de 7), outils de développement ; surcharge `overrides` pour `eslint-plugin-jsx-a11y` (E118) ; `.eslintrc.a11y.json` remplacé par `eslint.a11y.config.js`. Aucune dépendance de production ne change.
- Numéros de version passés à 0.10.2 dans les deux `package.json` et leurs verrous. Migration `024_transfert_alertes`.

## Suites jouées le 16/12/2026 (Node v22.23.5, npm 10.9.9, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 478, pass 478, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres DATABASE_URL=… npm test` | tests 478, pass 478, fail 0, skipped 0 |
| Écrans | `cd frontend && npm test` | Test Files 30 passed, Tests 422 passed, 1 skipped |
| Contrôle strict des captures | `npm run help:check` | Tests 22 passed |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, built |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities, deux fois |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities, deux fois |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.10.0`, puis `interface 0.10.0`, puis les trois motifs repris un par un, puis `serveur 0.10.2` | 16 sur 16, 3 sur 3, 3 sur 3, 1 sur 1 détectés |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits, contrôlés par `documentation.test.js` |
| Recette de la 0.10.0 sur l'instance de démonstration | `RECETTE_URL=http://127.0.0.1:8461 … node help-capture/recette-v0100.mjs` | 46 contrôles conformes, 0 échec |
| Reprise après la limite d'écritures (0.10.1) | `recette-v0100.mjs` sur une instance de démonstration avec la limite active, 130 écritures lancées en même temps | 46 contrôles conformes, une reprise après 56 s |

Les suites sont jouées depuis une extraction propre de l'archive ; `help:audit`, les captures et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub).

## Fichiers nouveaux depuis la 0.9.4 (16)

- `NOTES_LIVRAISON_v0.10.0.md`
- `NOTES_LIVRAISON_v0.10.1.md`
- `NOTES_LIVRAISON_v0.10.2.md`
- `backend/src/routes/mail-transfer.js`
- `backend/src/routes/securite.js`
- `backend/src/services/security-alerts.js`
- `backend/src/services/transfer.js`
- `backend/tests/idor.test.js`
- `backend/tests/transfert-securite.test.js`
- `backend/tests/xlsx-lecteur.js`
- `docs/fonctionnel/transfert-securite.md`
- `frontend/eslint.a11y.config.js`
- `frontend/help-capture/recette-v0100.mjs`
- `frontend/src/components/SecuritySettingsCard.tsx`
- `frontend/src/components/TransferCard.tsx`
- `frontend/src/test/transfert-securite.test.tsx`

## Fichiers modifiés depuis la 0.9.4 (69, plus 58 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/app.js`
- `backend/src/audit.js`
- `backend/src/database.js`
- `backend/src/i18n-server.js`
- `backend/src/mcp.js`
- `backend/src/oidc.js`
- `backend/src/schemas.js`
- `backend/src/services/access.js`
- `backend/src/services/mails.js`
- `backend/src/services/notify-mail.js`
- `backend/src/services/processing.js`
- `backend/src/services/retention.js`
- `backend/src/services/users.js`
- `backend/src/services/webhooks.js`
- `backend/src/settings.js`
- `backend/src/table-reader.js`
- `backend/tests/connecteurs.test.js`
- `backend/tests/grille.test.js`
- `backend/tests/listes.test.js`
- `backend/tests/mcp.test.js`
- `backend/tests/preparation-production.test.js`
- `backend/tests/sso.test.js`
- `backend/tests/xlsx-writer.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/en/ARCHITECTURE.md`
- `docs/en/EXPLOITATION.md`
- `docs/en/MCP.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/en/RETENTION.md`
- `docs/en/SECURITE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fr/ARCHITECTURE.md`
- `docs/fr/EXPLOITATION.md`
- `docs/fr/MCP.md`
- `docs/fr/REFERENCE.md`
- `docs/fr/RETENTION.md`
- `docs/fr/SECURITE.md`
- `docs/nl/ARCHITECTURE.md`
- `docs/nl/EXPLOITATION.md`
- `docs/nl/MCP.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `docs/nl/RETENTION.md`
- `docs/nl/SECURITE.md`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v091.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/src/components/MailDrawer.tsx`
- `frontend/src/components/MessageModal.tsx`
- `frontend/src/components/TicketDrawer.tsx`
- `frontend/src/components/TraitementCard.tsx`
- `frontend/src/help/topics/register.ts`
- `frontend/src/help/topics/settings.ts`
- `frontend/src/hints.ts`
- `frontend/src/i18n.ts`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/test/chatbot.test.tsx`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 58 captures dont l'image change (bas du menu en `v0.10.2`, carte « Sécurité » des paramètres)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.9.4 (1)

- `frontend/.eslintrc.a11y.json`
