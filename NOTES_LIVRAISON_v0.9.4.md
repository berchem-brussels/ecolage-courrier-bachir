# Notes de livraison, version 0.9.4

Application courrier · version 0.9.4 · livrée le 16/12/2026

Correctif de la 0.9.3, qui a été installée et recettée sur NIXUS mais n'est pas publiée. L'archive 0.9.4 reprend tout le contenu de la 0.9.3 (voir `NOTES_LIVRAISON_v0.9.3.md`) et corrige deux constats. Aucune ligne de l'application ne change.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Alertes CodeQL de la 0.9.3 (E117, clos) | Demande de fusion n° 28 : trois alertes hautes `js/incomplete-sanitization`. `backend/scripts/doc-reference.js` : une cellule de tableau échappe la barre oblique inverse avant la barre verticale. `backend/tests/documentation.test.js` : plus d'expression régulière construite à partir du numéro de version ; un test de plus sur l'échappement d'une cellule |
| Script de recette (E116, clos) | `frontend/help-capture/recette-v080.mjs` attend la ligne du courrier dans le tableau de l'écran « Collège et Bureau permanent » avant de conclure. À la recette de la 0.9.3, ce contrôle a échoué une fois sur 495, puis réussi au second passage : le script lisait la page dès l'affichage du tableau, encore vide |
| Preuve d'échec | `node docs/essais/preuves-echec.mjs serveur 0.9.4` : 1 contournement, détecté (`docs/SECURITE.md`) |
| Note de version | Entrée 0.9.4 dans `backend/config/notes-version.json`, en français et en néerlandais ; celle de la 0.9.3 reste lisible sous « Nouveautés » |
| Recette | `recette.mjs` attend la 0.9.4 ; `recette-tout.mjs` : seize scripts, 495 contrôles attendus quand `RECETTE_HTTP_URL` est donnée |
| Tout le contenu de la 0.9.3 | Documentation technique en français, néerlandais et anglais, référence écrite par le code, grille de sécurité rejouée en entier, `recette-v093.mjs` |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

Comme pour la 0.9.3 : aucune fonction nouvelle ; le chiffrement au repos, `AIPD.md` et `CONFORMITE.md` ne sont pas écrits ; les points que la grille laisse ouverts restent dans E115.

## Les deux défauts corrigés

1. **Échappement incomplet (CodeQL).** Le générateur de la référence échappait la barre verticale d'une cellule de tableau sans échapper la barre oblique inverse : une valeur terminée par une barre oblique inverse aurait défait l'échappement de la barre suivante. Le test de la documentation construisait une expression régulière à partir du numéro de version en n'échappant que les points. Ces deux fichiers sont des outils de documentation, leurs valeurs viennent du code du dépôt : rien n'était exploitable et rien n'est servi par l'application. La règle du conducteur s'applique quand même : une alerte CodeQL se corrige dans une version suivante, la demande de fusion n'est pas fusionnée.
2. **Course d'un script de recette.** L'écran « Collège et Bureau permanent » affiche son tableau avant d'avoir reçu la liste. Le script attendait le tableau puis lisait la page aussitôt : selon le minutage, il lisait un tableau vide. Présent depuis la 0.8.0. L'application n'était pas en cause : le contrôle précédent lit le même courrier dans la liste par l'API.

## Les trois questions RGPD

Aucune donnée personnelle nouvelle, aucun appel sortant nouveau, registre et durées inchangés.

## Migration, dépendances, construction

Aucune migration. Aucune dépendance ajoutée ni changée. `frontend/nginx.conf` et `docker-compose.yml` inchangés. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_9_4`, `backup`, `extract 0_9_4`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante. Résultats attendus : section 2 du même fichier.

Sur le PC, avant la recette : recopier `recette.mjs`, `recette-tout.mjs` et `recette-v080.mjs` depuis l'archive (dossier `frontend/help-capture/`) dans le dossier de recette, et donner l'adresse HTTP de l'instance dans `RECETTE_HTTP_URL`.

## Liste de contrôle après l'installation

1. `recette-tout.mjs` : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11 et 39 contrôles conformes (495), 0 script en échec.
2. Le bas du menu montre `v0.9.4`.
3. À la première connexion, la fenêtre « Nouveautés de l'application » montre la note de la 0.9.4 (version technique).
4. Rien d'autre ne change à l'écran.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image (joués à l'installation sur NIXUS) ; CodeQL (sur GitHub : c'est lui qui dira si les trois alertes sont fermées) ; la recette sur l'instance. La correction du script de recette ne se prouve que sur l'instance : dans l'atelier, la course ne se reproduit pas à la demande.

## Archive

`courrier-v0_9_4.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
