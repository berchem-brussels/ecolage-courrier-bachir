# Notes de livraison, version 0.10.2

Application courrier · version 0.10.2 · livrée le 16/12/2026

Correctif de la 0.10.1, qui a été installée et recettée sur NIXUS (541 contrôles conformes) mais n'est pas publiée : CodeQL a signalé une alerte haute sur sa demande de fusion (n° 30). L'archive 0.10.2 reprend tout le contenu de la 0.10.0 et de la 0.10.1 (voir `NOTES_LIVRAISON_v0.10.0.md` et `NOTES_LIVRAISON_v0.10.1.md` : transfert d'un courrier vers l'autre entité, alertes de sécurité, webhooks limités, tests IDOR et de l'algorithme du jeton, `eslint` 10, `exceljs` retiré, scripts de recette corrigés). Aucune ligne de l'application ne change.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Alerte CodeQL de la 0.10.1 (E121, clos) | Demande de fusion n° 30 : alerte haute `js/double-escaping` (n° 34) dans `backend/tests/xlsx-lecteur.js`, lecteur de classeur des tests : le nom de la feuille se décode maintenant en un seul passage. Un test de plus dans `backend/tests/xlsx-writer.test.js` |
| Preuve d'échec | `node docs/essais/preuves-echec.mjs serveur 0.10.2` : 1 contournement, détecté (`docs/SECURITE.md`) |
| Note de version | Entrée 0.10.2 dans `backend/config/notes-version.json` : elle reprend les lignes de la 0.10.0 et ajoute une ligne d'administration |
| Recette | `recette.mjs` attend la 0.10.2 ; `recette-tout.mjs` : dix-sept scripts |
| Tout le contenu de la 0.10.0 et de la 0.10.1 | Migration 024, transfert entre entités, carte Sécurité, webhooks, tests, documentation, scripts de recette corrigés |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md`, `docs/SECURITE.md` (section 0.10.2) |

## Ce qui n'est pas livré

Comme pour la 0.10.0 : points 5 à 8 de E115, chiffrement au repos, bascule PostgreSQL, reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Aucune donnée personnelle nouvelle par rapport à la 0.10.0, aucun appel sortant nouveau, registre et durées inchangés.

## Migration, dépendances, construction

Aucune migration nouvelle (la 024 est appliquée sur NIXUS depuis la 0.10.0). Aucune dépendance changée par rapport à la 0.10.0. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_10_2`, `backup`, `extract 0_10_2`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.

Sur le PC, avant la recette : recopier `recette.mjs` et `recette-tout.mjs` depuis l'archive (dossier `frontend/help-capture/`) dans le dossier de recette, et donner l'adresse HTTP de l'instance dans `RECETTE_HTTP_URL`.

## Liste de contrôle après l'installation

1. `logs` : aucune migration, `API 0.10.2`.
2. `recette-tout.mjs` : dix-sept scripts conformes (541 contrôles attendus), 0 en échec.
3. Le bas du menu montre `v0.10.2`.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub : c'est lui qui dira si l'alerte est fermée) ; la recette sur l'instance.

## Archive

`courrier-v0_10_2.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
