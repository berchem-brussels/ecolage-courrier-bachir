# Notes de livraison, version 0.11.6

Application courrier · version 0.11.6 · livrée le 17/12/2026

Volume de 100 000 courriers fictifs (E64, CN-005). Jusqu'ici, l'application n'avait jamais été mesurée au-delà de quelques centaines de courriers. Un script livré remplit une base PostgreSQL **à part** de 100 000 courriers fictifs, comme s'ils avaient été encodés à l'écran, puis mesure 26 requêtes des écrans principaux. Deux défauts sont apparus à ce volume et sont corrigés (E130) : la recherche d'un numéro exact prenait 11,6 s, la page du registre qui commence à la 50 000e ligne 1,5 s. Avec la 0.11.6 : 26 requêtes sur 26 sous leur seuil.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Script de volume (E64) | `backend/scripts/volume-fictif.js`, commandes `remplir` et `mesurer`. Refusé en production, hors PostgreSQL, pour toute base dont le nom ne finit pas par `_volume`, et pour remplir une base qui contient déjà du courrier. 300 modèles passent par l'API (pièce PDF fictive pour un tiers, attribution, copies, prise en charge, commentaire, clôture), puis PostgreSQL les recopie sur sept années, avec numéros suivis, compteurs des registres, lignes liées et 5 000 contacts ; fichiers des pièces liés. 100 000 courriers en une minute dans l'atelier |
| Recherche par texte (E130) | `backend/src/services/mails.js` : le nom de l'expéditeur se cherche dans `contacts` par une sous-requête. Numéro exact sur 100 000 courriers : 11,6 s → 0,34 s ; recherche d'un mot : 0,59 s → 0,20 s ; recherche globale : 0,37 s → 0,05 s |
| Page du registre (E130) | Même fichier : la page se choisit sur les seuls identifiants, puis ses lignes se lisent dans le même ordre. Page à la 50 000e ligne : 1,5 s → 0,1 s |
| Mesure sur NIXUS | `frontend/help-capture/mesure-perf.mjs` : recherche d'un numéro exact et ouverture d'une pièce rattachée à un courrier du registre (seuil de 2 s) ; avant, la pièce était prise dans la file « À enregistrer », vide sur NIXUS |
| Contrôles | `requetes.test.js` (page choisie sur les identifiants dans le même ordre que la liste entière ; expéditeur cherché par la sous-requête, sur le registre et la recherche globale), nouveau `volume.test.js` (garde-fous ; contre PostgreSQL : base `…_volume` créée, remplie de 800 courriers, contrôlée, mesurée, supprimée) |
| Note de version | 0.11.6 : deux lignes pour tous (recherche, dernières pages d'un long registre), une d'administration (mesure sur 100 000 courriers) |
| Preuves d'échec | 3 sur 3 du serveur ; jeu complet de 279 motifs présents une fois (`docs/SECURITE.md`) |
| Documentation | `docs/POSTGRESQL.md` (deux bullets, section 6 « Volume de 100 000 courriers fictifs » avec le tableau avant et après), `docs/SECURITE.md` (section 0.11.6), README |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E64 mis à jour, E130 clos), `DECISIONS.md` (décision du volume, actions 92 et 93), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

- La mesure du volume sur NIXUS ou sur le serveur cible : elle demande une base à part dans le conteneur de la base, que `courrier-deploy` ne sait pas encore créer (action 93). Les temps du tableau sont ceux de l'atelier (deux processeurs, PostgreSQL 16.15).
- Un index de texte pour la recherche (`pg_trgm`, extension de PostgreSQL, hors du stack sans accord de Renaud) : la recherche lit tous les courriers retenus et tient le seuil (0,2 à 0,35 s pour 80 000 courriers d'une entité).
- Le remède à la lenteur des écritures sur NIXUS (actions 89 et 90), le contraste et les noms lus des fenêtres et des tiroirs (E124, action 92, version 0.11.7), et, comme pour la 0.11.5 : relecture du néerlandais, points 5 à 8 de E115, chiffrement au repos, série 8.4 de `vite`, reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Rien de nouveau : aucune donnée personnelle nouvelle, aucun appel sortant, registre et durées inchangés. Le script de volume n'écrit que dans une base à part, avec des données fictives (contacts « Contact fictif », comptes `@exemple.test`), et refuse de démarrer en production.

## Migration, dépendances, construction

Aucune migration. Aucune dépendance ne change ; verrous inchangés hormis le numéro de version : construction sans `--no-cache`.

## Installation

1. Si ce n'est pas encore fait : `courrier-deploy` version 3 par le conducteur, dans la fenêtre ouverte par Claude (Entrée, puis mot de passe `administrator`, règle 26) ; puis `courrier-deploy pg-fsync` par Claude.
2. Sur le PC : recopier depuis l'archive tous les scripts `.mjs` du dossier `frontend/help-capture/` dans le dossier de recette ; mesure avant par `mesure-perf.mjs` (`RECETTE_PERF_LABEL=avant-0116`).
3. Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 et section 2 : `check 0_11_6`, `backup` (vidage `pg_dump` compris), `extract 0_11_6`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.
4. Recette, puis mesure après (`RECETTE_PERF_LABEL=apres-0116`).

## Liste de contrôle après l'installation

1. `logs` : « [DB] Moteur : PostgreSQL », aucune migration, `API 0.11.6`.
2. `recette-tout.mjs` : dix-neuf scripts conformes (environ 652 contrôles attendus), 0 en échec.
3. `mesure-perf.mjs` : ouverture d'une pièce sous 2 s ; recherche d'un numéro et registre au moins aussi rapides qu'avant.
4. Le bas du menu montre `v0.11.6` ; la note 0.11.6 est dans « Nouveautés ».

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette et les mesures sur NIXUS ; le volume sur les disques et le processeur de NIXUS. Sur l'instance de démonstration, avec les limites de NIXUS : 645 contrôles conformes ; en échec, les six contrôles de `recette-v093.mjs` qui demandent nginx et HTTPS, sans objet sur la démonstration.

## Archive

`courrier-v0_11_6.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
