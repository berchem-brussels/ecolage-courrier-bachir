# Notes de livraison, version 0.11.5

Application courrier · version 0.11.5 · livrée le 17/12/2026

Bannettes sur PostgreSQL et noms lus par le lecteur d'écran. Sur NIXUS, les bannettes vides (« Mon service », « Moi », « En copie », « Clos » pour le secrétariat) répondaient en 100 ms, deux fois plus que « À attribuer » avec ses courriers (action 91). Cause trouvée dans l'atelier : ces bannettes ne concernent la personne dans aucune entité, leur condition est toujours fausse, mais la requête partait quand même, et PostgreSQL passait l'essentiel du temps à planifier une requête de 13 tables. Par ailleurs, le lecteur d'écran lisait le nom anglais des icônes avec le libellé des boutons (« plus Nouveau contact ») ou seul (« search », « left ») ; la 0.11.1 l'avait corrigé dans les menus et le mode d'emploi seulement (E125, action 81).

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Bannette sans objet (action 91) | `backend/src/services/mails.js` : une bannette qui ne concerne la personne dans aucune entité répond une liste vide sans interroger la base ; la condition de droits ne change pas |
| Planification (action 91) | `backend/src/pg-worker.js` : `join_collapse_limit` à 4 sur la connexion PostgreSQL. Dans l'atelier : planification de la liste de 28 à 2 ms, même plan d'exécution sur 51 520 courriers fictifs |
| Index du registre (action 91) | Migration `026_ordre_registre` : index `(year, seq, id)` sur `mails`, dans l'ordre du tri par défaut. Sur 51 520 courriers fictifs : « À attribuer » de 125 à 1 ms d'exécution, registre de 200 lignes de 406 à 3 ms, recherche globale de 132 à 4 ms |
| Noms lus (E125, action 81) | `frontend/src/kit/icon-names.ts`, posé par le fournisseur de langue sur toute la page : icône au nom anglais par défaut cachée, commande lue par son libellé seul ; icône nommée en français gardée (trombone et nombre de fichiers) ; commandes d'Ant Design à icône seule nommées dans la langue de la personne (pagination, recherche, flèches d'un nombre, effacement, onglets en trop, fermeture) |
| Noms anglais d'Ant Design | Case « Select all » des trois tableaux à cases : « Tout sélectionner sur cette page » ; « segmented control » des deux sélecteurs de fichier : « Fichier affiché » ; « Increase Value » et « Decrease Value » : « Augmenter » et « Diminuer » ; flèche « to » d'une période : cachée |
| Contrôles | `requetes.test.js` (bannette sans objet sans lecture du courrier, index), `postgres.test.js` (réglage de la connexion), `icones.test.tsx` (règle sur des composants réels en français et en néerlandais ; dans le code, chaque sélecteur segmenté et chaque case « tout sélectionner » nommés), `pages.test.tsx` (chaque écran et la fiche, en français et en néerlandais : aucune icône ni commande lue en anglais, chaque bouton nommé) |
| Recette | Nouveau `recette-v0115.mjs`, lecture seule : arbre d'accessibilité de Chrome sur chaque écran du menu, la fiche d'un courrier et l'en-tête ; ajouté à `recette-tout.mjs` ; `recette.mjs` et `recette-v0110.mjs` attendent la 0.11.5 |
| Note de version | 0.11.5 : une ligne pour tous sur la rapidité, une sur le lecteur d'écran, une d'administration (index) |
| Preuves d'échec | 3 sur 3 du serveur, 6 sur 6 de l'interface ; jeu complet de 276 motifs présents une fois (`docs/SECURITE.md`) |
| Documentation | `docs/SECURITE.md` (section 0.11.5), `docs/POSTGRESQL.md` (ordre des jointures, index, bannette sans objet), `docs/fr|nl|en/ACCESSIBILITE.md`, README (FR, NL, EN), référence régénérée |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E125, E128), `DECISIONS.md` (actions 81 et 91), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

- Le remède à la lenteur des écritures sur NIXUS : il se décide avec Renaud (action 90) ; la vitesse du disque dans PostgreSQL attend l'installation de `courrier-deploy` version 3 par le conducteur (action 89). Aucun réglage du serveur PostgreSQL ne change.
- La mesure sur 100 000 courriers fictifs et celle de l'ouverture d'une pièce (E64).
- Un essai avec un vrai lecteur d'écran ; le contrôle des noms dans les fenêtres de création et de modification sur l'instance (elles le sont par les tests d'écran).
- Comme pour la 0.11.4 : contraste des fenêtres et des tiroirs (E124), relecture du néerlandais (actions 67 et 79), points 5 à 8 de E115, chiffrement au repos, série 8.4 de `vite`, reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Rien de nouveau : aucune donnée personnelle nouvelle, aucun appel sortant, registre et durées inchangés. L'index ne copie aucune donnée ; les noms lus viennent du dictionnaire de l'application.

## Migration, dépendances, construction

Migration `026_ordre_registre` : un index sur `mails`, créé au démarrage de l'API (quelques millisecondes sur les données de NIXUS). Aucune dépendance ne change ; verrous inchangés hormis le numéro de version : sans `--no-cache`.

## Installation

1. Si ce n'est pas encore fait : `courrier-deploy` version 3 par le conducteur, dans la fenêtre ouverte par Claude (Entrée, puis mot de passe `administrator`, règle 26) ; puis `courrier-deploy pg-fsync` par Claude.
2. Sur le PC : recopier depuis l'archive tous les scripts `.mjs` du dossier `frontend/help-capture/` dans le dossier de recette ; mesure avant par `mesure-perf.mjs` (`RECETTE_PERF_LABEL=avant-0115`).
3. Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 et section 2 : `check 0_11_5`, `backup` (vidage `pg_dump` compris), `extract 0_11_5`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.
4. Recette, puis mesure après (`RECETTE_PERF_LABEL=apres-0115`).

## Liste de contrôle après l'installation

1. `logs` : « [DB] Moteur : PostgreSQL », « [DB] Migration 026_ordre_registre appliquée », `API 0.11.5`.
2. `recette-tout.mjs` : dix-neuf scripts conformes (environ 652 contrôles attendus), 0 en échec, dont `recette-v0115.mjs`.
3. `mesure-perf.mjs` : bannettes vides nettement sous 100 ms ; registre et fiche au moins aussi rapides qu'avant.
4. Le bas du menu montre `v0.11.5` ; la note 0.11.5 est dans « Nouveautés ».

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette et les mesures sur NIXUS ; le temps de planification sur le processeur de NIXUS (mesuré sur celui de l'atelier). Sur l'instance de démonstration, avec les limites de NIXUS : 645 contrôles conformes ; en échec, les sept contrôles de `recette-v093.mjs` qui demandent nginx et HTTPS, sans objet sur la démonstration.

## Archive

`courrier-v0_11_5.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
