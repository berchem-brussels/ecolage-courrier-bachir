# Manifeste, version 0.11.1 du 16/12/2026

Archive `courrier-v0_11_1.tar.gz`, un seul dossier `courrier/`. La 0.11.0 (5 809 990 octets, SHA-256 `d00b06883a050413c76386f4fbcde7bccc760659ac500ff519d8d508e2e95770`) a été installée sur NIXUS mais n'est pas publiée : la 0.11.1 reprend tout son contenu. Ce manifeste liste donc les changements **depuis la 0.10.2**, dernière version publiée (archive installée, recettée et publiée le 16/12/2026, 5 727 380 octets, SHA-256 `e935d102a45622b244313e6c0d046df40a18de478c117eb3e78d7d9351c65f4b`), puis, à part, ce qui change depuis la 0.11.0.

## Depuis la 0.11.0 (correctif E125 pour les menus et le mode d'emploi)

- Modifiés : `frontend/src/kit/menu.tsx` (icônes décoratives), `frontend/src/kit/SideMenu.tsx`, `frontend/src/components/AppLayout.tsx` (menu de la personne : icônes cachées, choix actif dit en texte), `frontend/src/help/TopicView.tsx`, `frontend/src/help/HelpButton.tsx`, `frontend/src/pages/HelpPage.tsx`, `frontend/src/i18n.ts` (`layout.current`), `frontend/src/test/entete.test.tsx`, `frontend/src/test/kit.test.tsx`, `frontend/src/test/aide.test.tsx`, `frontend/help-capture/recette-v0110.mjs`, `frontend/help-capture/recette.mjs`, `docs/essais/preuves-echec.mjs`, `docs/SECURITE.md` (section 0.11.1), `docs/fr/ACCESSIBILITE.md`, `docs/nl/ACCESSIBILITE.md`, `docs/en/ACCESSIBILITE.md`, `backend/config/notes-version.json` (note 0.11.1), `README.md`, `docs/nl/README.md`, `docs/en/README.md` et les trois `REFERENCE.md` (numéro de version), les deux `package.json` et leurs verrous (numéro de version seul), `ETAT.md`, `CHANGELOG.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md`, captures de l'aide refaites (le bas du menu montre `v0.11.1`).
- Nouveau : `NOTES_LIVRAISON_v0.11.1.md`.
- Supprimés : aucun.

## Dépendances et migration

- Aucune dépendance ajoutée, retirée ni changée dans les deux dossiers ; numéros de version passés à 0.11.1 dans les deux `package.json` et leurs verrous.
- Migration `025_menu_parcours` (colonne `ui_menu_view` de `users`).
- Nouveau script `help:contrast` dans `frontend/package.json` (contrôle de contraste et de largeur sur l'instance de démonstration).

## Suites jouées le 16/12/2026 sur la 0.11.1 (Node v22.23.5, atelier)

| Suite | Commande | Résultat recopié de la sortie |
| --- | --- | --- |
| Serveur sur sql.js | `cd backend && npm test` | tests 479, pass 479, fail 0, skipped 0 |
| Serveur sur PostgreSQL 16.15 réel | `cd backend && DB_ENGINE=postgres npm test` | tests 479, pass 479, fail 0, skipped 0 |
| Écrans | `cd frontend && npx vitest run` | Test Files 32 passed (32) ; Tests 454 passed, 1 skipped (455) |
| Contrôle strict des captures | `npm run help:check` | Tests 25 passed (25) |
| Fiches contre écrans réels | `npm run help:audit` | 1 passed |
| Contraste et largeur | `npm run help:contrast` | 1 passed ; 178 mesures, 0 défaut (clair et sombre, 360, 768 et 1280 px) |
| Typage, accessibilité statique, construction | `npx tsc -b`, `npm run a11y`, `npm run build` | 0 erreur, 0 erreur, construite |
| Audits de production | `npm audit --omit=dev` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Audits complets | `npm audit` dans les deux dossiers | found 0 vulnerabilities (deux fois) |
| Preuves d'échec | `node docs/essais/preuves-echec.mjs serveur 0.11.0`, `interface 0.11.0`, puis `interface 0.11.1` | 1 sur 1, 14 sur 14 (un motif repris sur le code actuel et rejoué seul), 4 sur 4 détectés ; 256 motifs du jeu complet présents une fois |
| Référence générée | `cd backend && npm run docs:reference` | `docs/fr/REFERENCE.md`, `docs/nl/REFERENCE.md` et `docs/en/REFERENCE.md` réécrits, contrôlés par `documentation.test.js` |
| Recette sur l'instance de démonstration, limites de NIXUS | `HELP_DEMO_LIMITES=1 node help-capture/demo-server.cjs`, puis `node help-capture/recette-tout.mjs` | dix-huit scripts, 615 contrôles conformes ; en échec : six contrôles de nginx de `recette-v093.mjs` (sans objet sur la démonstration) et un contrôle neuf de `recette-v0110.mjs` (icône invisible comptée), corrigé puis rejoué seul : 79 sur 79 |
| Reprise après la limite d'écritures (E122) | scripts lancés pendant 125 écritures simultanées sur la démonstration limitée | reprises après 45 à 59 s, scripts conformes |
| Recette de la 0.11.0 sur NIXUS | `recette-tout.mjs`, une session | 618 contrôles conformes, dix-sept scripts conformes, une reprise après la limite ; un échec (E125), corrigé par cette version |

Les suites du serveur et des écrans, `help:check`, le typage, l'accessibilité statique, la construction et les audits sont joués depuis une extraction propre de l'archive ; `help:audit`, `help:contrast`, les captures et la recette de démonstration le sont sur l'arbre de travail.

Non jouées : Docker, Node 20 de l'image, CodeQL (sur GitHub).

## Fichiers nouveaux depuis la 0.10.2 (15)

- `NOTES_LIVRAISON_v0.11.0.md`
- `NOTES_LIVRAISON_v0.11.1.md`
- `docs/fonctionnel/menu.md`
- `frontend/help-capture/contraste.spec.ts`
- `frontend/help-capture/recette-v0110.mjs`
- `frontend/public/help/fr/help-menu.jpg`
- `frontend/public/help/nl/help-menu.jpg`
- `frontend/src/help/faq.ts`
- `frontend/src/help/journeys.ts`
- `frontend/src/kit/SideMenu.tsx`
- `frontend/src/kit/header.ts`
- `frontend/src/kit/kit.css`
- `frontend/src/kit/menu.tsx`
- `frontend/src/test/entete.test.tsx`
- `frontend/src/test/kit.test.tsx`

## Fichiers modifiés depuis la 0.10.2 (59, plus 64 captures de l'aide refaites)

- `CHANGELOG.md`
- `DECISIONS.md`
- `ECARTS-CDC.md`
- `ETAT.md`
- `README.md`
- `backend/config/notes-version.json`
- `backend/package-lock.json`
- `backend/package.json`
- `backend/src/database.js`
- `backend/src/routes/auth.js`
- `backend/src/schemas.js`
- `backend/tests/api.test.js`
- `docs/APRES-DEPLOIEMENT.md`
- `docs/SECURITE.md`
- `docs/en/ACCESSIBILITE.md`
- `docs/en/ARCHITECTURE.md`
- `docs/en/README.md`
- `docs/en/REFERENCE.md`
- `docs/essais/preuves-echec.mjs`
- `docs/fonctionnel/aide.md`
- `docs/fr/ACCESSIBILITE.md`
- `docs/fr/ARCHITECTURE.md`
- `docs/fr/REFERENCE.md`
- `docs/nl/ACCESSIBILITE.md`
- `docs/nl/ARCHITECTURE.md`
- `docs/nl/README.md`
- `docs/nl/REFERENCE.md`
- `frontend/help-capture/audit-fiches.spec.ts`
- `frontend/help-capture/capture.spec.ts`
- `frontend/help-capture/demo-server.cjs`
- `frontend/help-capture/playwright.help.config.ts`
- `frontend/help-capture/recette-agent.mjs`
- `frontend/help-capture/recette-tout.mjs`
- `frontend/help-capture/recette-v063.mjs`
- `frontend/help-capture/recette-v093.mjs`
- `frontend/help-capture/recette.mjs`
- `frontend/help-capture/session.mjs`
- `frontend/package-lock.json`
- `frontend/package.json`
- `frontend/public/help/report-fr.txt`
- `frontend/public/help/report-nl.txt`
- `frontend/src/App.tsx`
- `frontend/src/components/AppLayout.tsx`
- `frontend/src/components/SecuritySettingsCard.tsx`
- `frontend/src/contexts/AuthContext.tsx`
- `frontend/src/help/HelpButton.tsx`
- `frontend/src/help/RichText.tsx`
- `frontend/src/help/TopicView.tsx`
- `frontend/src/help/index.ts`
- `frontend/src/help/topics/help.ts`
- `frontend/src/help/topics/search.ts`
- `frontend/src/help/types.ts`
- `frontend/src/i18n.ts`
- `frontend/src/index.css`
- `frontend/src/main.tsx`
- `frontend/src/pages/HelpPage.tsx`
- `frontend/src/settings.ts`
- `frontend/src/test/aide.test.tsx`
- `frontend/src/test/help.test.ts`
- `frontend/public/help/fr/*.jpg` et `frontend/public/help/nl/*.jpg` : 64 captures dont l'image change (menu clair à groupes repliables, en-tête adaptatif, couleurs corrigées, repères orange)

Ce manifeste est remplacé à chaque version ; il ne se compte pas lui-même.

## Fichiers supprimés depuis la 0.10.2 (0)

Aucun.
