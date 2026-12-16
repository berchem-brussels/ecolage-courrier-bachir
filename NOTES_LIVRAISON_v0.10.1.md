# Notes de livraison, version 0.10.1

Application courrier · version 0.10.1 · livrée le 16/12/2026

Correctif de la 0.10.0, qui a été installée sur NIXUS le 16/12/2026 mais n'est pas publiée. L'archive 0.10.1 reprend tout le contenu de la 0.10.0 (voir `NOTES_LIVRAISON_v0.10.0.md` : transfert d'un courrier vers l'autre entité, alertes de sécurité, webhooks limités, tests IDOR et de l'algorithme du jeton, `eslint` 10, `exceljs` retiré) et corrige deux scripts de recette. Aucune ligne de l'application ne change.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Scripts de recette (E120, clos) | `frontend/help-capture/recette-v0100.mjs` : sur `429 TOO_MANY` (limite de 120 écritures par minute de l'instance, atteinte quand le script suit les seize autres dans la même minute), attente de la fin de la fenêtre puis une seule reprise de l'appel. `frontend/help-capture/recette-v091.mjs` : contrôle de la note de version en service et du nombre de notes gardées (cinq au plus) au lieu de la présence de la note de la 0.9.0, sortie de la liste avec la 0.10.0 |
| Note de version | Entrée 0.10.1 dans `backend/config/notes-version.json` : elle reprend les lignes de la 0.10.0 (presque personne ne les a vues, la 0.10.0 n'ayant tourné que pour sa recette) et ajoute une ligne d'administration |
| Recette | `recette.mjs` attend la 0.10.1 ; `recette-tout.mjs` : dix-sept scripts |
| Tout le contenu de la 0.10.0 | Migration 024, transfert entre entités, carte Sécurité, webhooks, tests et preuves d'échec, documentation |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md`, `docs/SECURITE.md` (section 0.10.1) |

## Ce qui n'est pas livré

Comme pour la 0.10.0 : points 5 à 8 de E115, chiffrement au repos, bascule PostgreSQL, reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Aucune donnée personnelle nouvelle par rapport à la 0.10.0, aucun appel sortant nouveau, registre et durées inchangés. Celles de la 0.10.0 valent (voir ses notes).

## Migration, dépendances, construction

Aucune migration nouvelle : la 024 est déjà appliquée sur NIXUS par la 0.10.0 ; sur une instance en 0.9.4, elle s'applique au démarrage de la 0.10.1. Aucune dépendance changée par rapport à la 0.10.0. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_10_1`, `backup`, `extract 0_10_1`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante. Résultats attendus : section 2 du même fichier.

Sur le PC, avant la recette : recopier `recette.mjs`, `recette-tout.mjs`, `recette-v091.mjs` et `recette-v0100.mjs` depuis l'archive (dossier `frontend/help-capture/`) dans le dossier de recette, et donner l'adresse HTTP de l'instance dans `RECETTE_HTTP_URL`.

## Liste de contrôle après l'installation

1. `logs` : aucune migration (sur NIXUS), `API 0.10.1`.
2. `recette-tout.mjs` : dix-sept scripts conformes, 0 en échec.
3. Le bas du menu montre `v0.10.1` ; la fenêtre « Nouveautés de l'application » montre la note de la 0.10.1.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette sur l'instance (la reprise après la limite d'écritures a été rejouée sur l'instance de démonstration, limite active).

## Archive

`courrier-v0_10_1.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
