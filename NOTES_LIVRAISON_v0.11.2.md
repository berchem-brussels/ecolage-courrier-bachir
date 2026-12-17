# Notes de livraison, version 0.11.2

Application courrier · version 0.11.2 · livrée le 17/12/2026

Version de sécurité. GitHub a ouvert le 17/12/2026 une alerte Dependabot critique (n° 41) sur `vite` 8.3.5, l'outil qui construit l'interface : son serveur de développement, exposé au réseau, permettait d'exécuter du code à distance (avis GHSA-p4f5-76q4-ffq7, versions 8.3.0 à 8.3.6). Sans effet sur l'instance : sur NIXUS, nginx ne sert que les fichiers déjà construits, et le serveur de développement n'y tourne jamais (E126). Aucune ligne de l'application ne change.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Dépendance | `vite` 8.3.8 (plage `^8.3.8`), même série que la 8.3.5 ; verrou de l'interface écrit par npm 11, relu par `npm ci` sous npm 10 ; `npm audit` complet et de production à 0 dans les deux dossiers |
| Choix de version | La 8.4.4 proposée par Dependabot (demande n° 32) change d'assembleur (`rolldown` 1.5) et de découpage de l'interface construite (code principal de 504 Ko à 1,7 Mo) : non retenue dans une version de sécurité ; la 8.3.8 garde le même découpage (`DECISIONS.md`) |
| Test de garde | `backend/tests/depot.test.js` : aucune version touchée par un avis connu dans les verrous ni dans les plages des `package.json` ; deux preuves d'échec détectées (`docs/SECURITE.md`) |
| Comparaison des pages (règle 8) | 52 pages (26 en français, 26 en néerlandais) comparées entre la 0.11.1 et la 0.11.2 sur deux instances de démonstration : textes et images identiques, hormis le numéro de version et les adresses propres à chaque instance |
| Note de version | Version technique pour tous, une ligne d'administration |
| Recette | `recette.mjs` et `recette-v0110.mjs` attendent la 0.11.2 |
| Documentation | `docs/SECURITE.md` (section 0.11.2), README (FR, NL, EN), référence régénérée |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E126), `DECISIONS.md` (règles 24 et 25, actions 82 et 83), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

- La série 8.4 de `vite` : à reprendre dans une version à part, avec la comparaison des pages.
- Comme pour la 0.11.1 : autres boutons à icône (E125, action 81), contraste des fenêtres et des tiroirs (E124), relecture du néerlandais (action 79), points 5 à 8 de E115, chiffrement au repos, bascule PostgreSQL sur NIXUS (prochaine étape, action 77), reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Rien de nouveau : aucune donnée personnelle nouvelle, aucun appel sortant, registre et durées inchangés.

## Migration, dépendances, construction

Aucune migration. Verrou de l'interface changé (outils de construction seulement) : la construction refait l'étape `npm ci` de l'interface ; sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_11_2`, `backup`, `extract 0_11_2`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.

Sur le PC, avant la recette : recopier depuis l'archive (dossier `frontend/help-capture/`) `recette.mjs` et `recette-v0110.mjs` dans le dossier de recette, et donner l'adresse HTTP de l'instance dans `RECETTE_HTTP_URL`.

## Liste de contrôle après l'installation

1. `logs` : aucune migration, `API 0.11.2`.
2. `recette-tout.mjs` : dix-huit scripts conformes (623 contrôles attendus), 0 en échec.
3. Le bas du menu montre `v0.11.2`.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette sur NIXUS. Sur l'instance de démonstration, avec les limites de NIXUS : 616 contrôles conformes ; en échec, les six contrôles nginx de `recette-v093.mjs`, sans objet sur la démonstration.

## Archive

`courrier-v0_11_2.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
