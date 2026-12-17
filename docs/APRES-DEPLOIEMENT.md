# Après déploiement

Application courrier · version 0.11.7 · journal des déploiements au 18/12/2026 (0.11.7 livrée le 18/12/2026, à installer et recetter ; 0.11.6 installée, recettée et publiée le 17/12/2026 ; 0.11.5 installée, recettée et publiée le 17/12/2026 ; 0.11.4 installée, recettée et publiée le 17/12/2026 ; 0.11.3 installée, recettée et publiée le 17/12/2026 ; NIXUS passé à PostgreSQL 16 le 17/12/2026 avec la 0.11.2 ; 0.11.2 installée, recettée et publiée le 17/12/2026 ; 0.11.1 installée, recettée et publiée le 17/12/2026 ; 0.11.0 installée, non publiée ; 0.10.2 installée, recettée et publiée ; 0.10.1 installée, non publiée ; 0.10.0 installée, non publiée ; 0.9.4 installée, recettée et publiée ; 0.9.3 installée, non publiée ; 0.9.2 installée, recettée et publiée ; 0.9.1 installée, recettée et publiée ; 0.9.0 installée, non publiée)

Ce fichier reprend en tête les procédures sur NIXUS, puis un bloc par version déployée, la plus récente d'abord. Les commandes se donnent une à une dans la conversation, avec leur résultat attendu, et la suivante n'arrive qu'après le résultat de la précédente. Chaque commande dit sur quelle machine elle s'exécute.

## 1. Procédures

### 1.1 Règles

1. File Station sert seulement à créer le dossier et à téléverser l'archive.
2. Tout le reste se fait en SSH, depuis PowerShell sur le PC : `ssh administrator@192.0.2.10`. Le message `Could not chdir to home directory` est sans conséquence.
3. Aucun fichier ne s'édite à la main sur le NAS. Le `.env` ne se recrée jamais.
4. Une sauvegarde précède toute mise à jour.
5. L'ancien code (`backend`, `frontend`, `docs`) est retiré avant l'extraction.
6. Le script d'atelier écrit dans la base : le conteneur `courrier-api` doit être arrêté pendant qu'il tourne.
7. En cas de problème, les journaux d'abord : `sudo docker logs courrier-api --tail 30`.
8. Aucun mot de passe ni secret dans une capture envoyée à Claude.
9. Les commandes de GitHub se tapent dans PowerShell sur le PC, jamais dans la session SSH de NIXUS : `exit` ferme la session SSH d'abord. L'archive doit être dans `Téléchargements` : si le navigateur l'a rangée dans un dossier OneDrive, la copier d'abord.

### 1.2 Mise à jour (modèle, à adapter au numéro livré)

Sur le PC, dans File Station : téléverser `courrier-vX_Y_Z.tar.gz` dans `docker/courrier`, à côté des archives précédentes.

Sur NIXUS, en SSH, une commande à la fois :

| # | Commande | Résultat attendu |
| --- | --- | --- |
| 1 | `cd /srv/docker/courrier` | L'invite affiche le dossier |
| 2 | `ls -l courrier-vX_Y_Z.tar.gz` | Le fichier, à la taille annoncée dans les notes de livraison |
| 3 | `sudo bash backup.sh` | `sauvegarde terminée, N sauvegardes conservées` ; N proche du nombre de jours depuis le 13/10/2026 |
| 4 | `sudo rm -rf backend frontend docs` | Aucun message |
| 5 | `sudo tar xzf courrier-vX_Y_Z.tar.gz --strip-components=1` | Aucun message |
| 6 | `ls backend frontend` | Le contenu des deux dossiers |
| 7 | `sudo sh -c 'date; docker compose build; date'`, avec `build --no-cache` quand les notes l'annoncent (Dockerfile ou dépendance modifiés) | Aucune ligne `ERROR` ; `naming to docker.io/library/courrier-backend` et `courrier-frontend` |
| 8 | Seulement si les notes le demandent : `sudo docker compose stop backend`, puis la commande ponctuelle des notes (script d'atelier, changement de propriétaire du volume) | `Container courrier-api Stopped`, puis la sortie annoncée |
| 9 | `sudo docker compose up -d` | `courrier-api Healthy`, `courrier-web Started` |
| 10 | `sudo docker compose ps` | Les deux conteneurs `Up (healthy)` |
| 11 | `curl -sk https://localhost:8450/api/version` | `{"data":{"version":"X.Y.Z"},"meta":{"envelope":1,"version":"X.Y.Z"}}` |

Puis, dans le navigateur du PC : `https://192.0.2.10:8450`, recharger avec Ctrl + F5, et suivre la liste de contrôle des notes de livraison.

Retour arrière : rejouer les étapes 3 à 11 avec l'archive précédente, restée dans le dossier, sans le script d'atelier. La base ne se restaure (depuis `/srv/backups/courrier`) que si la version retirée a appliqué une migration.

### 1.3 Première installation

Faite le 13/10/2026 (bloc 0.1.0). La procédure complète est dans `NOTES_LIVRAISON_v0.1.0.md` de l'archive. Elle ne se rejoue pas : le dossier, le `.env`, les volumes et la tâche de sauvegarde existent.

### 1.4 Déploiement par `courrier-deploy` (depuis le 08/12/2026, E97)

Sur l'hôte, `sudo courrier-deploy <action>` sans mot de passe, pour `administrator` seulement ; tout autre `sudo` demande le mot de passe. Actions : `backup`, `check X_Y_Z` (taille, empreinte, nombre d'entrées), `extract X_Y_Z` (retire `backend`, `frontend`, `docs` puis extrait ; refuse une archive illisible), `env-acceptance` (ajoute `LOGIN_RATE_MAX=1000` si `.env` est en acceptance), `env-limite-standard` (retire la ligne), `build [--no-cache]`, `up`, `ps`, `logs [N]`, `version` ; depuis la version 2, les actions de la bascule vers PostgreSQL (1.5) ; depuis la version 3 (0.11.4, action 89), `pg-fsync` : vitesse des écritures synchrones du disque de la base (`pg_test_fsync` dans le conteneur de la base, fichier d'essai effacé) et réglages d'écriture en vigueur, sans rien écrire dans la base. Chaque appel est noté dans un journal de l'hôte. L'archive se copie depuis le PC par `scp -O <archive> <hôte>:<dossier>/`. Retrait : `sudo sh courrier-deploy-retrait.sh` (action 51). Une mise à jour majeure de DSM peut effacer la règle : le programme demande alors le mot de passe.

### 1.5 Bascule vers PostgreSQL par `courrier-deploy` version 2 (faite le 17/12/2026)

Installation de la version 2, une fois, par le conducteur (action 83) : Claude copie `courrier-deploy` et `courrier-deploy-install.sh` dans `/tmp` sur NIXUS ; dans une session SSH ouverte depuis PowerShell sur le PC, le conducteur tape `sudo sh /tmp/courrier-deploy-install.sh` puis son mot de passe `administrator`. Résultat attendu : `INSTALLATION_OK`. Toutes les actions de la version 1 restent les mêmes.

Puis Claude, une action à la fois, résultat lu avant la suivante (`docs/POSTGRESQL.md`, section 3) :

| # | Action (NIXUS) | Résultat attendu |
| --- | --- | --- |
| 1 | `backup` | « sauvegarde terminée » |
| 2 | `stop-api` | `courrier-api` arrêté ; l'interface répond sans API |
| 3 | `pg-prepare` | « PG_PASSWORD : créé », « bien formé : 1 » ; le mot de passe n'est jamais affiché |
| 4 | `pg-on` | `COMPOSE_PROFILES=postgres` et `DB_ENGINE=postgres` dans `.env` |
| 5 | `db-up`, puis `ps` | `courrier-db` démarré, puis `healthy` |
| 6 | `pg-copy` | « [COPIE] … lignes copiées et vérifiées » |
| 7 | `pg-count` | comptes, courriers, sortants, contacts, pièces, historique |
| 8 | `up`, `ps`, `logs`, `version` | `courrier-api` sain ; « [DB] Moteur : PostgreSQL » ; version inchangée |
| 9 | Recette par scripts (PC) | `recette-tout.mjs` : tous les scripts conformes |
| 10 | `backup`, puis `pg-restore-test` | vidage PostgreSQL écrit ; restauré dans une base jetable : comptes identiques, base d'essai effacée |

Retour arrière : `pg-off`, puis `up` (l'API repart sur `app.db`, gardé intact par la bascule), puis `db-stop`. Ce qui a été saisi sur PostgreSQL entre-temps reste dans le vidage du jour.

Faite le 17/12/2026, de 15:56 à 16:14, par Claude depuis le PC du conducteur. Installation de la version 2 à 15:54 : Claude a ouvert sur le PC la fenêtre « Installation courrier-deploy v2 », commande prête, et le conducteur n'y a tapé que le mot de passe (règle 26) ; un premier essai, laissé sans saisie, a été abandonné par `sudo` après 5 minutes sans rien changer. Vérifié ensuite sur NIXUS : empreinte du programme `ea91fdb1aab33720f8150858d310c1ac1575b3a248ae08cb37eec1ed20d3a608`, règle sans mot de passe relue, fichiers de `/tmp` effacés.

| # | Résultat lu le 17/12/2026 |
| --- | --- |
| Avant | Mesure de rapidité sur sql.js (`rapport-perf-sqlite.txt`) |
| 1 | « sauvegarde terminée, 62 sauvegardes conservées » |
| 2 | `Container courrier-api Stopped` ; interface 200, `/api/version` 504 |
| 3 | « PG_PASSWORD : créé (64 caractères hexadécimaux, non affiché) », « bien formé : 1 » |
| 4 | `COMPOSE_PROFILES=postgres`, `DB_ENGINE=postgres` |
| 5 | Image `postgres:16.15-alpine3.23` chargée, volume `courrier_pg-data` créé, `courrier-db` démarré en 36 s, `healthy` 40 s après |
| 6 | 25 migrations appliquées à la base vide ; « [COPIE] 65 tables, 8449 lignes copiées et vérifiées (comptes : 312, courriers : 291, contacts : 144) » en 77 s |
| 7 | 312 comptes, 291 courriers, 82 sortants, 144 contacts, 14 pièces, 198 événements |
| 8 | `courrier-api` `Healthy` en 50 s ; « [DB] Moteur : PostgreSQL », `API 0.11.2` ; `{"data":{"version":"0.11.2"}` ; trois conteneurs sains |
| 9 | `recette-tout.mjs` de 16:01:56 à 16:08:17 : 620 conformes ; `recette-agent.mjs` 66 conformes et 3 en échec (fiche lue avant la fin de son chargement, E128), rejoué seul : 69 sur 69 ; total 623 sur 623 ; mesure après la bascule (`rapport-perf-postgresql.txt`) |
| 10 | « vidage PostgreSQL : 1 conservés », 63 sauvegardes conservées ; `pg-restore-test` : vidage `courrier-pg-20261217-1613.dump` (373 200 octets), 331 comptes, 307 courriers, 86 sortants, 153 contacts, 14 pièces, 209 événements en service et restaurés : « Comptes : IDENTIQUES ; base d'essai effacée » |

Depuis la bascule, sur NIXUS : `up` démarre aussi `courrier-db` (profil `postgres` dans `.env`) ; `ps` montre trois conteneurs ; `backup` ajoute un vidage `pg_dump` (`courrier-pg-AAAAMMJJ-HHMM.dump`) ; une version se déploie comme avant (1.4), sans étape de plus ; `pg-restore-test` se rejoue après une sauvegarde pour vérifier un vidage. Journaux sur le PC : `projet demo courrier\v0.11.2\journaux\postgresql`.

## 2. Version 0.11.7, livrée le 18/12/2026, à installer et recetter

Contraste et noms lus des fenêtres et des tiroirs (E124, action 92). Aucune migration ; les verrous ne changent pas (numéro de version seul) : construction sans `--no-cache`. Déploiement par `courrier-deploy`, après l'accord du jour du conducteur (« accord pour aujourd'hui ? » : l'accord donné valait pour le 17/12/2026).

| Étape | Résultat attendu |
| --- | --- |
| `courrier-deploy` version 3 (conducteur, règle 26), si pas encore fait | Dans la fenêtre ouverte par Claude : Entrée, puis le mot de passe `administrator` ; `INSTALLATION_OK` ; puis `courrier-deploy pg-fsync` par Claude (action 89) |
| Scripts de recette (PC) | Recopier de l'archive tous les `.mjs` de `frontend/help-capture` dans le dossier de recette, dont les nouveaux `fenetres.mjs`, `noms-lus.mjs` et `recette-v0117.mjs` |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_11_7` (NIXUS) | Même taille, même SHA-256 |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée », vidage `pg_dump` compris |
| `courrier-deploy extract 0_11_7` (NIXUS) | version 0.11.7 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | trois conteneurs sains ; « [DB] Moteur : PostgreSQL » ; aucune migration ; `API 0.11.7` ; `{"data":{"version":"0.11.7"}` |
| Recette par scripts (PC) | `recette-tout.mjs`, une session, vingt scripts : environ 708 contrôles conformes, dont ceux de `recette-v0117.mjs` (contraste et noms lus des fenêtres et des tiroirs, en clair et en sombre ; relevé avant et après identique) |
| À l'écran | Note 0.11.7 dans « Nouveautés » ; bas du menu `v0.11.7` ; libellés plus foncés dans la fiche d'un courrier et d'un ticket |

## 3. Version 0.11.6, installée, recettée par scripts et publiée le 17/12/2026

Volume de 100 000 courriers fictifs (E64) et deux corrections de lecture (E130). Aucune migration ; construction sans `--no-cache`. Faite par Claude depuis le PC du conducteur, par `courrier-deploy`, dans le cadre de son accord du jour ; une action à la fois, résultat lu avant la suivante. Le volume lui-même n'est pas versé sur NIXUS (base à part, action 93).

| Étape | Résultat |
| --- | --- |
| `courrier-deploy` version 3 (conducteur, règle 26) | Pas installé (version 2, `ea91fdb1…`, 22:06) : fenêtre de 19:08 fermée sans installation ; nouvelle fenêtre ouverte par Claude à la clôture ; `pg-fsync` ensuite (action 89) |
| Mesure avant (PC, 22:06) | `mesure-perf.mjs` de la 0.11.6 sur la 0.11.5, étiquette `avant-0116` : pièce 217 ms en médiane (502 au plus), recherche d'un numéro 35 ms |
| Archive déposée sur le PC, copiée par `scp -O` | 5 867 358 octets, SHA-256 `4d487c6498113994a540659f52432dc80af082ead25d640a2cc9bb248f25e467` |
| `courrier-deploy check 0_11_6` | Même taille, même empreinte, 567 entrées |
| `courrier-deploy backup` | « sauvegarde terminée, 67 sauvegardes conservées », vidage `pg_dump` compris (5 conservés) |
| `courrier-deploy extract 0_11_6` | version 0.11.6 dans les deux `package.json` |
| `courrier-deploy build` | 5 min 35 s, code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` | 90 s ; trois conteneurs sains ; « [DB] Moteur : PostgreSQL », aucune migration, `API 0.11.6` ; `{"data":{"version":"0.11.6"}` |
| Scripts de recette (PC) | Vingt-trois `.mjs` recopiés de l'archive, empreintes identiques |
| Recette par scripts (PC, 22:28 à 22:37) | `recette-tout.mjs`, une session : 652 contrôles conformes sur 652 au premier passage, dix-neuf scripts, aucune reprise |
| Mesure après (PC, 22:38) | Étiquette `apres-0116`, NIXUS chargé (charge d'entrées-sorties 7,1) : pièce 736 ms en médiane (1 753 au plus, seuil 2 s) ; lectures pures inchangées ou plus rapides ; une fiche à 4,4 s une fois (écriture au journal sous charge, E128) |
| GitHub | Demande de fusion n° 38, contrôles verts, aucune alerte CodeQL ; fusion `f4e80a0` ; étiquette `v0.11.6` ; publication avec l'archive, empreinte relue identique |

Journaux sur le PC : dossier `projet demo courrier\v0.11.6\journaux` (une trace par action, recette, rapports des scripts dans `rapports`, mesures dans `mesures`, texte de la demande de fusion).

## 4. Version 0.11.5, installée, recettée par scripts et publiée le 17/12/2026

Installée sur NIXUS le 17/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur, dans le cadre de son accord du jour (archive copiée par `scp -O` ; contrôle : 5 845 043 octets, SHA-256 `e7d03a9ee3bb95ae8eefe503d01195bc4162aadb507e2e55bbe8820647489c14`, 564 entrées ; sauvegarde avec vidage `pg_dump`, 66 conservées ; construction en 5 min 16 s (NIXUS chargé), code 0, aucune erreur ; « [DB] Moteur : PostgreSQL », « [DB] Migration 026_ordre_registre appliquée », `API 0.11.5` ; version 0.11.5 ; trois conteneurs sains). Scripts de recette recopiés de l'archive (vingt-trois `.mjs`, empreintes identiques après copie). Recette `recette-tout.mjs`, une session, de 20:51 à 21:00 (9 min 18 s, NIXUS chargé) : 652 contrôles conformes sur 652 au premier passage, dix-neuf scripts conformes, aucune reprise ; `recette-v0115.mjs` : 29 sur 29, 1 266 commandes nommées relues, aucun nom anglais lu. Publiée sur GitHub le 17/12/2026 : demande de fusion n° 37 (commit `0003257`, 4 `A`, 98 `M` dont 58 captures, aucun `D`), `tests` vert (4 min 13 s), analyses CodeQL et CodeQL verts, aucune alerte CodeQL sur la demande ; fusion `8fc1683`, branche supprimée ; étiquette `v0.11.5` ; publication avec l'archive, empreinte relue après téléchargement identique ; sur `main` : `tests` vert (5 min 22 s, file d'attente comprise) et CodeQL vert, aucune alerte CodeQL ouverte ; aucune alerte Dependabot ouverte.

Mesures sur NIXUS (`journaux\mesures`) : avant, à 20:30 (0.11.4) ; après, à 21:01 (0.11.5), NIXUS chargé, charge d'entrées-sorties relevée par `uptime` ; bannettes vides de 109–118 à 15–20 ms (`ETAT.md`, section 1 quadragies ; action 91). `courrier-deploy` version 3 : toujours en attente du conducteur (règle 26) ; `pg-fsync` ensuite.

Bannettes sur PostgreSQL (action 91) et noms lus par le lecteur d'écran (E125, action 81). Migration `026_ordre_registre` : un index sur `mails`, créé au démarrage de l'API, sans donnée touchée ; les verrous ne changent pas : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| `courrier-deploy` version 3 (conducteur, règle 26), si pas encore fait | Dans la fenêtre ouverte par Claude : Entrée, puis le mot de passe `administrator` ; `INSTALLATION_OK` ; empreinte du programme installé `94fc827e…` ; `/tmp` nettoyé ; puis `courrier-deploy pg-fsync` par Claude, avec `uptime` avant et après |
| Scripts de recette (PC) | Recopier de l'archive tous les `.mjs` de `frontend/help-capture` dans le dossier de recette, dont `recette-v0115.mjs` |
| Mesure avant (PC) | `mesure-perf.mjs`, étiquette `avant-0115`, sur la 0.11.4 : bannettes vides vers 100 ms |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_11_5` (NIXUS) | Même taille, même SHA-256 |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée », vidage `pg_dump` compris |
| `courrier-deploy extract 0_11_5` (NIXUS) | version 0.11.5 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | trois conteneurs sains ; « [DB] Moteur : PostgreSQL » ; « [DB] Migration 026_ordre_registre appliquée » ; `API 0.11.5` ; `{"data":{"version":"0.11.5"}` |
| Recette par scripts (PC) | `recette-tout.mjs`, une session, dix-neuf scripts : environ 652 contrôles conformes, dont ceux de `recette-v0115.mjs` (chaque écran du menu, la fiche, l'en-tête) |
| Mesure après (PC) | `mesure-perf.mjs`, étiquette `apres-0115`, au calme : bannettes vides nettement sous 100 ms ; registre et fiche au moins aussi rapides qu'avant |
| À l'écran | Note 0.11.5 dans « Nouveautés » ; bas du menu `v0.11.5` ; rien d'autre ne change à l'œil |

## 5. Version 0.11.4, installée, recettée par scripts et publiée le 17/12/2026

Installée sur NIXUS le 17/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur, dans le cadre de son accord du jour (archive copiée par `scp -O` ; contrôle : 5 823 196 octets, SHA-256 `b33cbf16f9e3bc3131ae586e7ec7bcc355b11c390b9758fde24524f0d1c7a9ca`, 560 entrées ; sauvegarde avec vidage `pg_dump`, 65 conservées ; construction en 2 min 20 s, code 0, aucune erreur, `npm ci` rejoué (numéro de version des `package.json`) ; aucune migration ; « [DB] Moteur : PostgreSQL », `API 0.11.4` ; version 0.11.4 ; trois conteneurs sains). Scripts de recette recopiés de l'archive (vingt-deux `.mjs`, empreintes identiques après copie). Recette `recette-tout.mjs`, une session, de 18:45:36 à 18:51:37 : 623 contrôles conformes sur 623 au premier passage, dix-huit scripts conformes, aucune reprise (6 min 1 s, contre 10 min 28 s pour la 0.11.3). Publiée sur GitHub le 17/12/2026 : demande de fusion n° 36 (commit `4b2f046`, 1 `A`, 81 `M` dont 58 captures, aucun `D`), `tests` vert (5 min 17 s), analyses CodeQL et CodeQL verts, aucune alerte CodeQL sur la demande ; fusion `74e4160`, branche supprimée ; étiquette `v0.11.4` ; publication avec l'archive, empreinte relue après téléchargement identique ; sur `main` : `tests` vert (3 min 33 s) et CodeQL vert, aucune alerte CodeQL ouverte ; aucune alerte Dependabot ouverte.

Mesures sur NIXUS (`journaux\mesures`) : avant, à 18:30 (0.11.3) ; après, à 18:52 (0.11.4), au calme, avec la charge d'entrées-sorties relevée par `uptime` ; écriture d'une ligne de 58 à 95 ms en médiane, fiche de 99 à 150 ms (`ETAT.md`, section 1 novotricies ; E128). `courrier-deploy` version 3 : copié et vérifié dans `/tmp` de NIXUS, installation par le conducteur en attente (règle 26) ; `pg-fsync` ensuite.

Mesure de rapidité (E129, E128). Aucune ligne de l'application ne change, hormis la note de version ; aucune migration ; les verrous ne changent pas : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| Scripts de recette (PC) | Recopier de l'archive tous les `.mjs` de `frontend/help-capture` dans le dossier de recette, dont `mesure-perf.mjs` |
| Mesure avant (PC) | `mesure-perf.mjs`, étiquette `avant-0114`, sur la 0.11.3 : lecture simple vers 25 ms, écriture minimale de 0,2 à 2 s, aucune reprise ni arrêt |
| `courrier-deploy` version 3 (conducteur, règle 26) | Programme et installeur copiés dans `/tmp` de NIXUS par `scp -O`, empreintes vérifiées ; `sudo sh /tmp/courrier-deploy-install.sh` tapé par le conducteur dans la fenêtre ouverte par Claude : `INSTALLATION_OK` ; empreinte du programme installé `94fc827e…` ; `sudo -n courrier-deploy` sans mot de passe ; `/tmp` nettoyé |
| `courrier-deploy pg-fsync` (NIXUS) | Système de fichiers des données ; opérations par seconde de `pg_test_fsync` ; « Fichier d’essai effacé » ; réglages en vigueur (`fsync = on`, `synchronous_commit = on` attendus) |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_11_4` (NIXUS) | Même taille, même SHA-256 |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée », vidage `pg_dump` compris |
| `courrier-deploy extract 0_11_4` (NIXUS) | version 0.11.4 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | trois conteneurs sains ; « [DB] Moteur : PostgreSQL » ; aucune migration ; `API 0.11.4` ; `{"data":{"version":"0.11.4"}` |
| Recette par scripts (PC) | `recette-tout.mjs`, une session, dix-huit scripts : 623 contrôles conformes |
| Mesure après (PC) | `mesure-perf.mjs`, étiquette `apres-0114`, au calme : mêmes ordres de grandeur que la mesure avant (aucun code de l'application ne change) |
| À l'écran | Note 0.11.4 dans « Nouveautés » ; bas du menu `v0.11.4` ; rien d'autre ne change |
| Retour arrière | Archive 0.11.3, sans restauration de base (aucune migration) ; `courrier-deploy` version 2 (dossier `deploy-v2` de la 0.11.2) par le même installeur, si la version 3 posait un problème |

## 6. Version 0.11.3, installée, recettée par scripts et publiée le 17/12/2026

Installée sur NIXUS le 17/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur, dans le cadre de son accord du jour (archive copiée par `scp -O` ; contrôle : 5 810 080 octets, SHA-256 `a46c13279e8b686914d4a22a99eeaa670dab99dc735431121103e2bfa06acc96`, 559 entrées ; sauvegarde avec vidage `pg_dump`, 64 conservées ; construction en 5 min 58 s, code 0, aucune erreur, `npm ci` rejoué (numéro de version des `package.json`) ; aucune migration ; « [DB] Moteur : PostgreSQL », `API 0.11.3` ; version 0.11.3 ; trois conteneurs sains). Recette `recette-tout.mjs`, une session, de 17:31:34 à 17:42:02 : 623 contrôles conformes sur 623 au premier passage, dix-huit scripts conformes, aucune reprise nécessaire. Publiée sur GitHub le 17/12/2026 : demande de fusion n° 35 (commit `1a85c59`, 3 `A`, 97 `M`, aucun `D`), `tests` vert (5 min 8 s), analyses CodeQL et CodeQL verts, aucune alerte, fusion `36a5a9f`, branche supprimée, étiquette `v0.11.3`, publication `v0.11.3` avec l'archive, empreinte relue après téléchargement : identique ; 0 alerte CodeQL et 0 alerte Dependabot ouvertes. Journaux sur le PC, dossier `projet demo courrier\v0.11.3\journaux` (mesures dans `mesures`, rapports des scripts dans `rapports`).

Mesures sur NIXUS (`journaux\mesures`) : avant, à 17:06 (0.11.2) ; après, à 17:42 (premier passage arrêté par un défaut du script, E129 ; second passage complet) et à 17:44 au calme ; diagnostic lecture contre écriture à 17:45 et 17:53 : lectures plus rapides, toute écriture de 0,2 à 2 s (`ETAT.md`, section 1 octotricies ; E128).

Rapidité sur PostgreSQL (E128) et scripts de recette (E127). Aucune migration ; les verrous ne changent pas : construction sans `--no-cache`. Première installation sur la base PostgreSQL : la sauvegarde fait aussi le vidage `pg_dump`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante ; mesure de rapidité avant et après.

| Étape | Résultat attendu |
| --- | --- |
| Mesure avant (PC) | `mesure-perf.mjs` sur la 0.11.2, étiquette `avant-0113` : fiche d'un courrier vers 0,6 s |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_11_3` (NIXUS) | Même taille, même SHA-256 |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée », vidage `pg_dump` compris |
| `courrier-deploy extract 0_11_3` (NIXUS) | version 0.11.3 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | trois conteneurs sains ; « [DB] Moteur : PostgreSQL » ; aucune migration ; `API 0.11.3` ; `{"data":{"version":"0.11.3"}` |
| Recette par scripts (PC) | Recopier de l'archive tous les `.mjs` de `frontend/help-capture` dans le dossier de recette ; `recette-tout.mjs`, une session, dix-huit scripts : 623 contrôles conformes |
| Mesure après (PC) | `mesure-perf.mjs`, étiquette `apres-0113` : fiche d'un courrier nettement sous 0,6 s |
| À l'écran | Note 0.11.3 dans « Nouveautés » ; bas du menu `v0.11.3` ; rien d'autre ne change |
| Retour arrière | Archive 0.11.2, sans restauration de base (aucune migration) |

## 7. Version 0.11.2, installée, recettée par scripts et publiée le 17/12/2026

Installée sur NIXUS le 17/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur, dans le cadre de son accord du jour : archive copiée par `scp -O` ; `check 0_11_2` : 5 793 494 octets, SHA-256 `b8ad2ddf894676b9246be4a7f447fbcf76c23065db6edee0f54918de900a9718`, 556 entrées ; `backup` : 61 conservées à 14:10:25 ; `extract 0_11_2` : 0.11.2 dans les deux `package.json` ; `build` : 2 min 33 s, code 0, aucune erreur ; `up`, `ps`, `logs`, `version` : `courrier-api` sain, aucune migration, `API 0.11.2`, version 0.11.2. Recette `recette-tout.mjs` de 14:13:16 à 14:18:50 : 622 contrôles conformes ; `recette-v090.mjs` : un `429` sur une requête sans session (E127), rejoué seul à 14:19:11 : 47 sur 47 ; au total 623 sur 623. Publiée sur GitHub le 17/12/2026 : demande de fusion n° 34, fusion `093e05a`, étiquette `v0.11.2`, archive jointe, empreinte relue après téléchargement : identique. Journaux sur le PC du conducteur, dossier `projet demo courrier\v0.11.2\journaux`.

Version de sécurité (E126) : `vite` 8.3.8 dans le verrou de l'interface. Aucune ligne de l'application ne change, aucune migration ; le verrou change, la construction refait l'étape `npm ci` de l'interface : sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_11_2` (NIXUS) | Même taille, même SHA-256, 556 entrées |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_11_2` (NIXUS) | version 0.11.2 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` ; `npm ci` de l'interface rejoué |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration ; `API 0.11.2` ; `{"data":{"version":"0.11.2"}` |
| Recette par scripts (PC) | Recopier de l'archive `recette.mjs` et `recette-v0110.mjs` dans le dossier de recette ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session, dix-huit scripts : 44, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11, 39, 46 et 79 contrôles conformes (623) |
| À l'écran | Note 0.11.2 dans « Nouveautés » (version technique) ; bas du menu `v0.11.2` ; rien d'autre ne change |
| Retour arrière | Archive 0.11.1, sans restauration de base |

## 8. Version 0.11.1, installée, recettée par scripts et publiée le 17/12/2026

Installée sur NIXUS le 17/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur, avec son accord du jour : archive copiée par `scp -O` ; `check 0_11_1` : 5 783 628 octets, SHA-256 `70a4ee8751ef1067e0c8908d33672d603fb263ea7edfb0d49e6ca14fc6d7d118`, 555 entrées ; `backup` : 60 conservées à 12:42:15 ; `extract 0_11_1` : 0.11.1 dans les deux `package.json` ; `build` : 2 min 24 s, code 0, aucune erreur ; `up`, `ps`, `logs`, `version` : `courrier-api` sain, aucune migration, `API 0.11.1`, version 0.11.1. Recette `recette-tout.mjs` de 12:45:02 à 12:50:42 : 623 contrôles conformes sur 623, dix-huit scripts conformes, aucune écriture rejouée. Publiée sur GitHub le 17/12/2026 : demande de fusion n° 33, fusion `5d8a9c0`, étiquette `v0.11.1`, archive jointe, empreinte relue après téléchargement : identique. Journaux sur le PC du conducteur, dossier `projet demo courrier\v0.11.1\journaux` (`check`, `backup`, `extract`, `build`, `up`, `ps`, `logs`, `version`, `recette-0111.log`, rapports des scripts, captures, demande de fusion, contrôles, publication).

Correctif de la 0.11.0 (E125 pour les menus et le mode d'emploi, script de recette du kit), dont elle reprend tout le contenu. Aucune migration nouvelle (la 025 est appliquée depuis la 0.11.0), aucune dépendance changée : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_11_1` (NIXUS) | Même taille, même SHA-256, 555 entrées |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_11_1` (NIXUS) | version 0.11.1 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration ; `API 0.11.1` ; `{"data":{"version":"0.11.1"}` |
| Recette par scripts (PC) | Recopier de l'archive `recette.mjs` et `recette-v0110.mjs` dans le dossier de recette ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session, dix-huit scripts : 44, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11, 39, 46 et 79 contrôles conformes (623) |
| À l'écran | Note 0.11.1 dans « Nouveautés » ; menu clair à groupes repliables ; menu de la personne lu sans nom d'icône |
| Retour arrière | Archive 0.11.0 (mêmes écrans, noms d'icônes lus) ou 0.10.2 (la colonne `ui_menu_view` reste en base, ignorée) |

## 9. Version 0.11.0, installée le 16/12/2026, non publiée, remplacée par la 0.11.1

Installée sur NIXUS le 16/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur : archive copiée par `scp -O` ; `check 0_11_0` : 5 809 990 octets, SHA-256 `d00b06883a050413c76386f4fbcde7bccc760659ac500ff519d8d508e2e95770`, 554 entrées ; `backup` : 59 conservées à 15:12:38 ; `extract 0_11_0` : 0.11.0 dans les deux `package.json` ; `build` : 2 min 26 s, code 0, aucune erreur ; `up`, `ps`, `logs`, `version` : `courrier-api` sain, migration `025_menu_parcours` appliquée, `API 0.11.0`, version 0.11.0. Recette `recette-tout.mjs` de 15:15:14 à 15:20:22 : 618 contrôles conformes, dix-sept scripts conformes, une écriture rejouée après la limite (E122) ; `recette-v0110.mjs` : 74 conformes, 1 en échec (E125). Non publiée, remplacée par la 0.11.1. Journaux sur le PC du conducteur, dossier `projet demo courrier\v0.11.0\journaux`.

Kit de Renaud (menu, style, mode d'emploi), en-tête adaptatif et contraste (E123), reprise des scripts de recette après la limite d'écritures (E122). Migration `025_menu_parcours` (une colonne ajoutée à `users`). Aucune dépendance changée : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_11_0` (NIXUS) | Même taille, même SHA-256, 554 entrées |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_11_0` (NIXUS) | version 0.11.0 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; migration `025_menu_parcours` appliquée ; `API 0.11.0` ; `{"data":{"version":"0.11.0"}` |
| Recette par scripts (PC) | Recopier de l'archive dans le dossier de recette `session.mjs`, `recette.mjs`, `recette-tout.mjs`, `recette-agent.mjs`, `recette-v063.mjs`, `recette-v093.mjs` et le nouveau `recette-v0110.mjs` ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session, dix-huit scripts : 44, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11, 39, 46 et 77 contrôles conformes (621) ; reprises après la limite d'écritures comptées au bilan, jamais en échec |
| À l'écran | Fenêtre « Nouveautés de l'application » : note 0.11.0 ; menu clair à groupes repliables, « Trouver un écran », « Par thèmes » / « Par parcours » ; mode d'emploi ouvert sur « Enregistrer et répartir le courrier du jour » |
| Retour arrière | Archive 0.10.2 : la colonne `ui_menu_view` reste en base, ignorée par la 0.10.2 |

## 10. Version 0.10.2, installée, recettée par scripts et publiée le 16/12/2026

Installée sur NIXUS le 16/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur (contrôle de l'archive : 5 727 380 octets, SHA-256 `e935d102a45622b244313e6c0d046df40a18de478c117eb3e78d7d9351c65f4b`, 540 entrées ; sauvegarde, 58 conservées à 12:43:33 ; construction en 7 min 44 s, aucune erreur ; aucune migration ; `API 0.10.2` ; version 0.10.2). Recette `recette-tout.mjs`, une session : de 12:52:55 à 12:58:07, 500 contrôles conformes au premier passage ; trois scripts (`recette-v080.mjs`, `recette-v090.mjs`, `recette-v091.mjs`) arrêtés par la limite de 120 écritures par minute de l'instance (E122) ; objets fictifs restés (webhook, courrier `AC-2026-000241`, contact) retirés par un script ponctuel ; second passage de ces trois scripts à 13:00:05 : 105 contrôles conformes sur 105 ; au total 541 contrôles conformes sur 541. Publiée sur GitHub le 16/12/2026 : demande de fusion n° 31 (commit `a5f86b7`), `tests` vert (4 min 42 s), analyses CodeQL vertes, CodeQL vert, aucune alerte sur la demande de fusion, fusion `de0ae48`, étiquette `v0.10.2`, publication `v0.10.2` avec l'archive, empreinte relue après téléchargement, 0 alerte CodeQL ouverte après l'analyse de `main` ; 0 alerte Dependabot ouverte ; demandes de fusion de Dependabot n° 8, 14 et 15 fermées comme remplacées, branches supprimées.

Journaux gardés sur le PC du conducteur, dossier `projet demo courrier\v0.10.2\journaux`.

Correctif de la 0.10.1 (E121), dont elle reprend tout le contenu avec celui de la 0.10.0. Aucune ligne de l'application ne change ; aucune migration nouvelle, aucune dépendance changée : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

Ce qui était attendu, et qui a été relevé à chaque étape :

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_10_2` (NIXUS) | Même taille, même SHA-256, 540 entrées |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_10_2` (NIXUS) | version 0.10.2 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration ; `API 0.10.2` ; `{"data":{"version":"0.10.2"}` |
| Recette par scripts (PC) | `recette.mjs` et `recette-tout.mjs` recopiés de l'archive dans le dossier de recette ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session, dix-sept scripts : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11, 39 et 46 contrôles conformes (541), dont 47, 47 et 11 au second passage (E122) |
| À l'écran | Fenêtre « Nouveautés de l'application » : note 0.10.2 (lignes du transfert et de la carte Sécurité) ; Paramètres › Sécurité ; cadre « Autre entité » sur la fiche d'un courrier ouvert, pour le registre |
| Retour arrière | Archive 0.10.1 ou 0.10.0 (outils de test seulement en moins) ; archive 0.9.4 comme dit pour la 0.10.0 |

## 11. Version 0.10.1, installée le 16/12/2026, non publiée, remplacée par la 0.10.2

Installée sur NIXUS le 16/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur (contrôle de l'archive : 5 723 071 octets, SHA-256 `5bc06c10c85fb8a86be2d658958fe6e2304b38a56ffa5f8e02374b6a67314e79`, 539 entrées ; sauvegarde, 57 conservées à 12:12:18 ; construction en 3 min 2 s, aucune erreur ; aucune migration ; `API 0.10.1` ; version 0.10.1). Recette `recette-tout.mjs`, une session, de 12:15:23 à 12:18:59 : 541 contrôles conformes sur 541, 0 script en échec ; `recette-v0100.mjs` : 46 sur 46, une reprise après la limite d'écritures (2 s) ; transfert `AC-2026-000228` vers `CPAS-2026-000002`, lu par le compte de test du secrétariat du CPAS, annulé, compte désactivé. Demande de fusion n° 30 (commit `874facb`, 15 `A`, 128 `M`, 1 `D`) : `tests` vert (4 min 13 s), analyses CodeQL faites, CodeQL en échec sur une alerte haute `js/double-escaping` (n° 34, `backend/tests/xlsx-lecteur.js`, lecteur de classeur des tests, hors de l'image) : non fusionnée, fermée, branche supprimée (E121). Journaux dans `projet demo courrier\v0.10.1\journaux` : `build-0101.log`, `up-0101.log`, `recette-0101.log`, les rapports des dix-sept scripts, `pr-0101.md`, `checks-30.log`.

Ce qui était attendu à la livraison :

Correctif de la 0.10.0 (E120), dont elle reprend tout le contenu. Aucune ligne de l'application ne change ; aucune migration nouvelle sur NIXUS (la 024 y est appliquée), aucune dépendance changée par rapport à la 0.10.0 : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_10_1` (NIXUS) | Même taille, même SHA-256, même nombre d'entrées que dans les notes de livraison |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_10_1` (NIXUS) | version 0.10.1 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration ; `API 0.10.1` ; `{"data":{"version":"0.10.1"}` |
| Recette par scripts (PC) | `recette.mjs`, `recette-tout.mjs`, `recette-v091.mjs` et `recette-v0100.mjs` recopiés de l'archive dans le dossier de recette ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session, dix-sept scripts : les seize scripts précédents conformes (495 contrôles) et `recette-v0100.mjs` conforme, 0 script en échec |
| À l'écran | Fenêtre « Nouveautés de l'application » : note 0.10.1 (lignes du transfert et de la carte Sécurité) ; Paramètres › Sécurité ; cadre « Autre entité » sur la fiche d'un courrier ouvert, pour le registre |
| Après l'installation | Comme pour la 0.10.0 : rien n'est réglé dans Paramètres › Sécurité ; aucune alerte ne part tant que la messagerie sortante et des adresses ne sont pas réglées (actions 57 et 69) |
| Retour arrière | Archive 0.10.0 (scripts de recette seulement en moins) ; archive 0.9.4 comme dit pour la 0.10.0 ; retour complet : restaurer la sauvegarde prise avant la 0.10.0 |

## 12. Version 0.10.0, installée le 16/12/2026, non publiée, remplacée par la 0.10.1

Installée sur NIXUS le 16/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur (contrôle de l'archive : 5 720 274 octets, SHA-256 `80b82faf34a6278b17b07b22b70648d76202189760e7213870ef599cdbc3e75b`, 538 entrées ; sauvegarde, 56 conservées à 11:37:24 ; construction en 2 min 33 s, aucune erreur ; migration `024_transfert_alertes` appliquée ; `API 0.10.0` ; version 0.10.0). Recette `recette-tout.mjs`, une session, de 11:42:56 à 11:46:16 : 510 contrôles conformes, deux scripts en échec, par défaut des scripts et non de l'application (E120) : `recette-v091.mjs`, 10 sur 11 (il cherchait la note de la 0.9.0, sortie des cinq notes gardées avec la note de la 0.10.0) ; `recette-v0100.mjs`, 16 sur 27 (à partir du troisième bloc, ses écritures ont reçu `429 TOO_MANY` de la limite de 120 écritures par minute, atteinte par les seize scripts précédents dans la même minute ; le transfert n'a pas pu être joué). Rien n'est resté sur l'instance hormis un jeton fictif révoqué. Non publiée : la recette de la 0.10.0 n'était pas complète ; la branche préparée sur le PC a été abandonnée avant tout envoi. Journaux dans `projet demo courrier\v0.10.0\journaux` : `build-0100.log`, `up-0100.log`, `recette-0100.log`, les rapports des dix-sept scripts.

Ce qui était attendu à la livraison :

Étape 13 (transfert entre entités) et points 1 à 4 de E115. Migration `024_transfert_alertes` (colonnes de transfert du courrier, table `security_alerts`, type de notification `transfere`), appliquée au démarrage. Verrous changés (outils de développement seulement : `eslint` 10, `exceljs` retiré) : la construction refait l'étape `npm ci` ; sans `--no-cache`. `frontend/nginx.conf` et `docker-compose.yml` inchangés. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_10_0` (NIXUS) | Même taille, même SHA-256, même nombre d'entrées que dans les notes de livraison |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_10_0` (NIXUS) | version 0.10.0 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; `[DB] Migration 024_transfert_alertes` ; `API 0.10.0` ; `{"data":{"version":"0.10.0"}` |
| Recette par scripts (PC) | `recette.mjs`, `recette-tout.mjs` et `recette-v0100.mjs` recopiés de l'archive dans le dossier de recette ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session, dix-sept scripts : 495 contrôles des seize scripts précédents, plus ceux de `recette-v0100.mjs` (46 sur l'instance de démonstration), 0 script en échec |
| À l'écran | Fenêtre « Nouveautés de l'application » : note 0.10.0 ; Paramètres › Sécurité ; cadre « Autre entité » sur la fiche d'un courrier ouvert, pour le registre |
| Après l'installation | Rien n'est réglé dans Paramètres › Sécurité : aucune alerte ne part tant que la messagerie sortante et des adresses ne sont pas réglées (actions 57 et 69). Un webhook existant en `http` ou vers une adresse interne ne part plus : l'admettre par son hôte dans la carte Sécurité. Sur NIXUS, aucun webhook n'est abonné |
| Retour arrière | Archive 0.9.4 : la migration 024 n'ajoute que des colonnes, un type de notification et une table, que l'ancien code ignore ; un courrier transféré resterait annulé à l'origine et enregistré à destination. Retour complet : restaurer la sauvegarde prise avant l'installation |

## 13. Version 0.9.4, installée, recettée par scripts et publiée le 16/12/2026

Installée sur NIXUS le 16/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur (contrôle de l'archive : 5 680 787 octets, SHA-256 `84599669f22347b21ff9142ed712e1955f69650b8d1740ab49e2c5fc31656cf6`, 525 entrées ; sauvegarde, 55 conservées à 01:00:38 ; construction en 5 min 43 s, aucune erreur ; aucune migration ; `API 0.9.4` ; version 0.9.4). Recette `recette-tout.mjs`, une session : de 01:07:11 à 01:11:55, 495 contrôles conformes sur 495, 0 script en échec ; `recette-v080.mjs` : 47 sur 47 au premier passage ; `recette-v093.mjs` : 39 sur 39, redirection de HTTP vers HTTPS comprise. Publiée sur GitHub le 16/12/2026 : demande de fusion n° 29 (commit `35fd13b`), `tests` vert (4 min 30 s) et CodeQL vert, aucune alerte sur la demande de fusion, fusion `d43405a`, étiquette `v0.9.4`, publication `v0.9.4` avec l'archive, empreinte relue après téléchargement, 0 alerte CodeQL ouverte après l'analyse de `main`.

Journaux gardés sur le PC du conducteur, dossier `projet demo courrier\v0.9.4\journaux`.

Correctif de la 0.9.3 (E116, E117), dont elle reprend tout le contenu. Aucune ligne de l'application ne change ; aucune migration, aucune dépendance changée, `frontend/nginx.conf` et `docker-compose.yml` inchangés : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

Ce qui était attendu, et qui a été relevé à chaque étape :

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_9_4` (NIXUS) | Même taille, même SHA-256, 525 entrées |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_9_4` (NIXUS) | version 0.9.4 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration ; `API 0.9.4` ; `{"data":{"version":"0.9.4"}` |
| Recette par scripts (PC) | `recette.mjs`, `recette-tout.mjs` et `recette-v080.mjs` recopiés de l'archive dans le dossier de recette ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11 et 39 contrôles conformes (495), 0 script en échec |
| À l'écran | Fenêtre « Nouveautés de l'application » à la première connexion de chaque compte : note 0.9.4 (version technique) ; rien d'autre ne change |
| Retour arrière | Archive 0.9.3 ou 0.9.2, sans restauration de base |

## 14. Version 0.9.3, installée le 16/12/2026, non publiée, remplacée par la 0.9.4

Installée sur NIXUS le 16/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur (contrôle de l'archive : 5 675 488 octets, SHA-256 `08c8020dd21e80b9b58a73966c4afc14ba43d17b85cd71daabb714c4ca17dac9`, 524 entrées ; sauvegarde, 54 conservées à 00:22:24 ; construction en 6 min 0 s, aucune erreur ; aucune migration ; `API 0.9.3` ; version 0.9.3). Recette `recette-tout.mjs`, une session, de 00:28:55 à 00:33:30 : 494 contrôles conformes sur 495. Un contrôle de `recette-v080.mjs` en échec (« Écran Collège et Bureau permanent : le courrier est à l'écran », 46 sur 47) : course du script, qui lit la page avant l'arrivée de la liste ; second passage de ce script seul : 47 sur 47 (E116). `recette-v093.mjs` : 39 sur 39, redirection de HTTP vers HTTPS comprise. Demande de fusion n° 28 (commit `6317dc9`, 34 `A`, 81 `M`, aucun `D`) : `tests` vert (4 min 13 s), CodeQL en échec sur trois alertes hautes `js/incomplete-sanitization` (n° 31 à 33 : échappement incomplet dans `backend/scripts/doc-reference.js` et `backend/tests/documentation.test.js`, outils de documentation, aucune ligne servie par l'application) : non fusionnée, fermée, branche supprimée (E117). Corrigée par la 0.9.4. Non publiée.

Journaux gardés sur le PC du conducteur, dossier `projet demo courrier\v0.9.3\journaux` : `build-093.log`, `up-093.log`, `recette-093.log`, `recette-093-v080-second-passage.log`, les rapports des seize scripts, `pr-093.md`.

Ce qui était attendu à la livraison :

Version technique : documentation dans les trois langues (E13) et grille de sécurité rejouée en entier (E115). Aucune ligne de l'application ne change ; aucune migration, aucune dépendance changée, `frontend/nginx.conf` et `docker-compose.yml` inchangés : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_9_3` (NIXUS) | Même taille, même SHA-256, même nombre d'entrées que dans les notes de livraison |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_9_3` (NIXUS) | version 0.9.3 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration ; `API 0.9.3` ; `{"data":{"version":"0.9.3"}` |
| Recette par scripts (PC) | `recette.mjs`, `recette-tout.mjs` et `recette-v093.mjs` recopiés de l'archive dans le dossier de recette ; `RECETTE_HTTP_URL` donnée dans la console ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47, 11 et 39 contrôles conformes (495), 0 script en échec |
| À l'écran | Fenêtre « Nouveautés de l'application » à la première connexion de chaque compte : note 0.9.3 (version technique) ; rien d'autre ne change |
| Retour arrière | Archive 0.9.2, sans restauration de base |

Ce que `recette-v093.mjs` laisse sur l'instance : rien. Les deux écritures qu'il tente (sans jeton anti-CSRF, avec un champ inconnu) sont refusées, c'est ce qu'il contrôle.

## 15. Version 0.9.2, installée, recettée par scripts et publiée le 15/12/2026

Installée sur NIXUS le 15/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur (contrôle de l'archive : 5 571 968 octets, SHA-256 `ac0779f33d0a5f049cb82a59e3eac51a519735519ddf908ee35ab0671eeccb91`, 490 entrées ; sauvegarde, 53 conservées à 22:52:54 ; construction en 5 min 34 s, aucune erreur ; aucune migration ; `API 0.9.2` ; version 0.9.2). Recette `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47 et 11 contrôles conformes (456), 0 script en échec. Publiée sur GitHub le 15/12/2026 : demande de fusion n° 27 (commit `7ae7cf8`), `tests` (4 min 7 s) et CodeQL verts au premier passage, fusion `fa96e8b`, étiquette `v0.9.2`, publication `v0.9.2` avec l'archive, empreinte relue après téléchargement, 0 alerte CodeQL ouverte après l'analyse de `main`.

Journaux gardés sur le PC du conducteur, dossier `projet demo courrier\v0.9.2\journaux`.

Version technique (E114) : seuls les tests d'écran changent. Aucune migration, aucune dépendance changée, `frontend/nginx.conf` et `docker-compose.yml` inchangés : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

Ce qui était attendu, et qui a été relevé à chaque étape :

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_9_2` (NIXUS) | Même taille, même SHA-256, 490 entrées |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_9_2` (NIXUS) | version 0.9.2 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration ; `API 0.9.2` ; `{"data":{"version":"0.9.2"}` |
| Recette par scripts (PC) | `recette.mjs` recopié de l'archive dans le dossier de recette ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47 et 11 contrôles conformes (456), 0 script en échec |
| À l'écran | Fenêtre « Nouveautés de l'application » à la première connexion de chaque compte : note 0.9.2 (version technique) ; rien d'autre ne change |
| Retour arrière | Archive 0.9.1, sans restauration de base |

## 16. Version 0.9.1, installée, recettée par scripts et publiée le 15/12/2026

Installée sur NIXUS le 15/12/2026 par `courrier-deploy`, par Claude depuis le PC du conducteur (contrôle de l'archive : 5 567 558 octets, SHA-256 `2405e70f40a2792979f75c82a4e559c7125974ebca441eadaf101e4a8d5b90cc`, 487 entrées ; sauvegarde, 52 conservées à 20:50:48 ; construction en 5 min 33 s, aucune erreur ; aucune migration nouvelle ; `API 0.9.1` ; version 0.9.1). Recette `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47 et 11 contrôles conformes (456), 0 script en échec ; `recette-v090.mjs` repasse à 47 sur 47. Publiée sur GitHub le 15/12/2026 : demande de fusion n° 26 (commit `33b0638`, 14 `A`, 94 `M`, aucun `D`), CodeQL vert, `tests` vert au second passage (premier passage : les 413 tests d'écran réussis, mais une erreur hors test pendant `suppleances.test.tsx`, test préexistant instable, E114), fusion `907c83a`, étiquette `v0.9.1`, publication `v0.9.1` avec l'archive, empreinte relue après téléchargement, 0 alerte CodeQL ouverte après l'analyse de `main`.

Journaux gardés sur le PC du conducteur, dossier `projet demo courrier\v0.9.1\journaux` : `build-091.log`, `recette-091.log`, les rapports des quinze scripts, `pr-091.md`, `ci-pr26-echec.log` (premier passage de `tests`), et le journal de la recette de la 0.9.0 (`recette-090-sur-0.9.0.log`).

Correctif de la 0.9.0 (E113). Sans migration, aucune dépendance changée, `frontend/nginx.conf` inchangé : construction sans `--no-cache`. Déploiement par `courrier-deploy` (1.4), une action à la fois, résultat lu avant la suivante.

Ce qui était attendu, et qui a été relevé à chaque étape :

| Étape | Résultat attendu |
| --- | --- |
| Archive déposée sur le PC puis copiée sur NIXUS (`scp -O`) | Taille et empreinte des notes de livraison |
| `courrier-deploy check 0_9_1` (NIXUS) | Même taille, même SHA-256, 487 entrées |
| `courrier-deploy backup` (NIXUS) | « sauvegarde terminée » |
| `courrier-deploy extract 0_9_1` (NIXUS) | version 0.9.1 dans les deux `package.json` |
| `courrier-deploy build` (NIXUS) | code 0, aucune ligne `ERROR` |
| `courrier-deploy up`, `ps`, `logs`, `version` (NIXUS) | `courrier-api` sain, `courrier-web` démarré ; aucune migration nouvelle ; `API 0.9.1` ; `{"data":{"version":"0.9.1"}` |
| Recette par scripts (PC) | Dossier de recette mis à jour depuis l'archive (`recette.mjs`, `recette-tout.mjs`, `recette-v091.mjs`) ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47, 47 et 11 contrôles conformes (456), 0 script en échec |

Ce que `recette-v091.mjs` laisse sur l'instance : une question fictive de la FAQ locale, désactivée ; deux lignes d'historique de configuration (un export, un import sans changement).

## 17. Version 0.9.0, installée le 15/12/2026, non publiée, remplacée par la 0.9.1

Installée sur NIXUS le 15/12/2026 par `courrier-deploy` (contrôle de l'archive : 5 558 814 octets, SHA-256 `4befa94d…eed4553b3`, 485 entrées ; sauvegarde, 51 conservées à 20:03:26 ; construction en 6 min 25 s, aucune erreur ; migration 023 appliquée ; version 0.9.0 ; adresses OAuth annoncées avec le port de l'instance : E109 vérifié derrière le vrai nginx). Recette `recette-tout.mjs` : 442 contrôles conformes sur 445. Trois contrôles de `recette-v090.mjs` en échec pour un même défaut : l'import du fichier tout juste exporté annonçait une mise à jour et l'a faite (la question n° 2 de la FAQ locale, « Question de recette automatique (ne pas garder) », fictive et désactivée, créée par une recette du 17/11/2026 avec des espaces de bord : l'import l'a rognée, sans autre effet). Défaut E113, corrigé par la 0.9.1. Demande de fusion n° 25 : contrôles verts, non fusionnée, fermée au profit de celle de la 0.9.1. Non publiée.

Ce qui était attendu à la livraison :

Migration 023 (sauvegarde obligatoire ; sept colonnes et une table ajoutées, aucune table reconstruite). Aucune dépendance de production changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé ; `frontend/nginx.conf` change (en-tête `X-Forwarded-Host`, bloc `/api/config-transfer/`), il est repris par la construction de `courrier-web`. Déploiement par `courrier-deploy` depuis le PC (section 1.4), accord du conducteur pour le jour même.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_9_0.tar.gz` déposée dans `projet demo courrier\v0.9.0`, copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_9_0` puis `extract 0_9_0` : versions 0.9.0 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 023_note_conservation_configuration appliquée`, `[APP] API 0.9.0 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.9.0"},"meta":{"envelope":1,"version":"0.9.0"}}` |
| Découverte OAuth | `/.well-known/oauth-protected-resource` annonce l'adresse de l'instance **avec son port** (E109), sans adresse publique réglée |
| Recette par scripts (PC) | Dossier de recette mis à jour depuis l'archive (`recette.mjs`, `recette-tout.mjs`, `recette-v090.mjs`) ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47 et 47 contrôles conformes (445) |
| À l'écran | Fenêtre « Nouveautés de l'application » à la première connexion de chaque compte existant ; « Nouveautés » dans le menu du compte ; carte « Configuration » au bas de Paramètres ; « Durées générales » dans RGPD › Conservation |
| Après l'installation | Aucune durée générale n'est réglée sur NIXUS : la conservation n'efface rien de plus. La recette pose puis retire une durée de 100 ans, exporte la configuration et réimporte le même fichier (aucun changement, deux lignes d'historique) ; elle n'inscrit pas la note de version comme lue |
| Retour arrière | Archive 0.8.0 sans restauration de base : la 0.8.0 ignore les colonnes et la table de la migration 023 ; la sauvegarde reste là en cas de doute |

## 18. Version 0.8.0, installée, recettée par scripts et publiée le 15/12/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | Déposée dans `projet demo courrier\v0.8.0` ; `scp -O` code 0 ; `check 0_8_0` : 5 454 638 octets, SHA-256 `54cf815f76ceeb7e45a56f37ea7e25274751ae0fb0e07fc3291b4294098e74f6`, identique au PC ; 473 entrées |
| Sauvegarde | `sauvegarde terminée, 50 sauvegardes conservées.` à 17:27:59 |
| Extraction | `"version": "0.8.0"` dans les deux `package.json` |
| Construction | 3 min 10 s (190 s), code 0, aucune ligne `ERROR` ; journal `v0.8.0\journaux\build-080.log` |
| Démarrage | `courrier-api` Healthy ; `[DB] Migration 022_import_webhooks_oauth appliquée`, `[APP] API 0.8.0 sur le port 3001` |
| Version | `{"data":{"version":"0.8.0"},"meta":{"envelope":1,"version":"0.8.0"}}` |
| Recette par scripts (PC) | Lancée par Claude dans sa console ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27 et 47 contrôles conformes (398) ; trace fictive `AC-2026-000135` (annulé) ; journaux dans `v0.8.0\journaux` |
| Découverte OAuth | `/.well-known/oauth-protected-resource` répond, mais annonce `https://192.0.2.10/api/mcp` sans le port 8450 : adresse publique non réglée sur NIXUS (E109) |
| Dépôt GitHub | Branche `version/v0.8.0` (commit `bc5d61e`), demande de fusion n° 24, `tests` (4 min 01 s) et CodeQL verts, fusion `453c368`, étiquette et version `v0.8.0`, archive retéléchargée : même SHA-256 ; 0 alerte CodeQL ouverte |

Ce qui était attendu :

Migration 022 (sauvegarde obligatoire ; onze tables ajoutées, aucune table existante modifiée). Aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé ; `frontend/nginx.conf` change (bloc `/.well-known/oauth-`), il est repris par la construction de `courrier-web`. Déploiement par `courrier-deploy` depuis le PC (section 1.4), accord du conducteur pour le jour même.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_8_0.tar.gz` déposée dans `projet demo courrier\v0.8.0`, copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_8_0` puis `extract 0_8_0` : versions 0.8.0 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 022_import_webhooks_oauth appliquée`, `[APP] API 0.8.0 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.8.0"},"meta":{"envelope":1,"version":"0.8.0"}}` |
| Recette par scripts (PC) | Dossier de recette mis à jour depuis l'archive (`recette.mjs`, `recette-tout.mjs`, `recette-v080.mjs`) ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27 et 47 contrôles conformes (398) |
| À l'écran | Menus « Collège et Bureau », « Import » et « API et connecteurs » ; cadre « Liens et applications » sur la fiche d'un courrier ; « Assistants connectés » dans le menu du compte |
| Après l'installation | Aucun webhook, aucun jeton d'application et aucun assistant n'est réglé sur NIXUS : rien ne sort de l'application. La recette crée puis révoque un jeton et un webhook fictifs, et laisse un client OAuth fictif sans autorisation (effacé après 30 jours) |
| Retour arrière | Archive 0.7.1 sans restauration de base : la 0.7.1 ignore les tables de la migration 022 ; la sauvegarde reste là en cas de doute |

## 19. Version 0.7.1, installée, recettée par scripts et publiée le 15/12/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | Déposée dans `projet demo courrier\v0.7.1` ; `scp -O` code 0 ; `check 0_7_1` : 4 990 211 octets, SHA-256 `b1c45dc47f632e2037d299651eaf04c41ed3cf47012b6df1549c01628e60eda2`, identique au PC ; 446 entrées |
| Sauvegarde | `sauvegarde terminée, 49 sauvegardes conservées.` à 15:34:06 |
| Extraction | `"version": "0.7.1"` dans les deux `package.json` |
| Construction | 3 min 10 s (190 s), code 0, aucune ligne `ERROR` ; journal `v0.7.1\journaux\build-071.log` |
| Démarrage | `courrier-api` Healthy ; aucune migration ; `[APP] API 0.7.1 sur le port 3001` |
| Version | `{"data":{"version":"0.7.1"},"meta":{"envelope":1,"version":"0.7.1"}}` |
| Recette par scripts (PC) | `recette.mjs` recopié ; `recette-tout.mjs`, une session : 351 contrôles conformes ; trace fictive `AC-2026-000122` (annulé) |
| Dépôt GitHub | Branche `version/v0.7.1` (commit `34db058` sur la 0.7.0 `3971f13`), demande de fusion n° 23 (n° 22 fermée), CodeQL vert, `tests` vert à la seconde exécution, fusion `e623477`, branche supprimée, étiquette `v0.7.1`, publication avec l'archive ; empreinte relue identique ; CodeQL de `main` : aucune alerte ouverte |

Ce qui était attendu :

Correctif CodeQL de la 0.7.0 (`services/intake.js`). Aucune migration, aucune dépendance changée : construction **sans** `--no-cache`. Même procédure que la 0.7.0 (section 15) avec `0_7_1` ; au démarrage, aucune ligne `[DB] Migration` ; `[APP] API 0.7.1 sur le port 3001`. Recette : `recette-tout.mjs` (`recette.mjs` attend désormais 0.7.1), 351 contrôles. Retour arrière : archive 0.7.0.

## 20. Version 0.7.0, installée et recettée par scripts le 15/12/2026, publiée avec la 0.7.1

| Étape | Résultat relevé |
| --- | --- |
| Archive | Déposée dans `projet demo courrier\v0.7.0` ; `scp -O` code 0 ; `check 0_7_0` : 4 988 223 octets, SHA-256 `48832f7808985bbc1044dce0338b009b72229bbf354386222edf8b4d25156fcc`, identique au PC ; 445 entrées |
| Sauvegarde | `sauvegarde terminée, 48 sauvegardes conservées.` à 15:07:43 |
| Extraction | `"version": "0.7.0"` dans les deux `package.json` |
| Construction | 2 min 39 s (159 s), code 0, aucune ligne `ERROR` ; journal `v0.7.0\journaux\build-070.log` |
| Démarrage | `courrier-api` Healthy ; `[DB] Migration 021_releve_circuits_conservation appliquée`, `[APP] API 0.7.0 sur le port 3001` |
| Version | `{"data":{"version":"0.7.0"},"meta":{"envelope":1,"version":"0.7.0"}}` |
| Recette par scripts (PC) | Lancée par Claude dans sa console ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26 et 27 contrôles conformes (351) ; trace fictive `AC-2026-000110` (annulé) |
| Dépôt GitHub | Demande de fusion n° 22 : `tests` vert (4 min 19 s), CodeQL trois alertes élevées dans `services/intake.js` : non fusionnée, corrigée par la 0.7.1 |

Le tableau suivant garde ce qui était attendu.

Migration 021 (sauvegarde obligatoire ; sept tables ajoutées, sept colonnes ajoutées, table `notifications` reconstruite avec ses lignes pour accepter les sortes `visa` et `visa_reoriente`). Aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé : le dossier de dépôt des copieurs est `data/depot` dans le volume des données, inutilisé tant que l'administrateur ne l'allume pas. Installation par `courrier-deploy` (section 1.4) depuis le PC du conducteur ; archive déposée sur le PC dans `projet demo courrier\v0.7.0`, puis copiée sur NIXUS.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_7_0.tar.gz` copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_7_0` puis `extract 0_7_0` : versions 0.7.0 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 021_releve_circuits_conservation appliquée`, `[APP] API 0.7.0 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.7.0"},"meta":{"envelope":1,"version":"0.7.0"}}` |
| Recette par scripts (PC) | Dossier de recette mis à jour depuis l'archive (`recette.mjs`, `recette-agent.mjs`, `recette-tout.mjs`, `recette-v060.mjs`, `recette-v067.mjs`, `recette-v070.mjs`) ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26 et 27 contrôles conformes (351) |
| À l'écran | Menu « Circuits de visa » et « Statistiques » ; onglet « À viser » dans les bannettes ; cadre « Relève automatique du courrier » dans Paramètres (éteint) ; boutons « Simuler » et « Appliquer maintenant » dans RGPD › Conservation |
| Après l'installation | La tâche de conservation tourne la nuit : elle n'agit que sur les types qui ont une durée ; aucun type n'en a sur NIXUS. La relève reste éteinte : ne pas la régler avant l'inscription Entra ID dédiée (action 61) |
| Retour arrière | Archive 0.6.7 sans restauration de base : la 0.6.7 ignore les tables et colonnes de la migration 021 ; la sauvegarde reste là en cas de doute |

## 21. Version 0.6.7, installée, recettée par scripts et publiée le 15/12/2026

Installée le 15/12/2026 par Claude depuis le PC du conducteur (`courrier-deploy`), après son accord du jour. Résultats relevés :

| Étape | Résultat relevé |
| --- | --- |
| Archive | Déposée dans `projet demo courrier\v0.6.7` sur le PC ; `scp -O` code 0 ; `check 0_6_7` : 4 681 158 octets, SHA-256 `c0ff333764cbbaf7a23237eaeb33da4f71619c0023ae6f186ac85ad080cf59e5`, identique au PC ; 425 entrées |
| Sauvegarde | `sauvegarde terminée, 47 sauvegardes conservées.` à 12:28:05 |
| Extraction | `"version": "0.6.7"` dans les deux `package.json` |
| Construction | 2 min 55 s (175 s), code 0, aucune ligne `ERROR` ; journal `v0.6.7\journaux\build-067.log` |
| Démarrage | Conteneurs recréés ; `courrier-api` Healthy ; `[DB] Migration 020_favoris_rgpd appliquée`, `[APP] API 0.6.7 sur le port 3001` |
| Version | `{"data":{"version":"0.6.7"},"meta":{"envelope":1,"version":"0.6.7"}}` |
| Recette par scripts (PC) | Scripts recopiés de l'archive dans le dossier de recette ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16 et 26 contrôles conformes (324), terminée vers 13:59 ; traces fictives `AC-2026-000097`, `AC-2026-000098` (annulés), `D-AC-2026-000016` à `D-AC-2026-000018` |
| Dépôt GitHub | Branche `version/v0.6.7` (commit `c6ece1d`, 16 `A`, 73 `M`, aucun `D`), demande de fusion n° 21, quatre contrôles verts (`tests` 3 min 21 s), fusion `54e55a9`, branche supprimée, étiquette `v0.6.7`, publication avec l'archive ; empreinte relue après téléchargement : identique ; CodeQL de `main` : aucune alerte ouverte |

Le tableau suivant garde ce qui était attendu.

Migration 020 (sauvegarde obligatoire ; deux tables et deux colonnes ajoutées, aucune table reconstruite). Aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé. Installation par `courrier-deploy` (section 1.4), lancée depuis le PC du conducteur après son accord pour la session ; VPN actif si le PC est hors du réseau de la commune. Archive déposée sur le PC dans `projet demo courrier\v0.6.7` (règle du 15/12/2026), puis copiée sur NIXUS.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_7.tar.gz` copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_6_7` puis `extract 0_6_7` : versions 0.6.7 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 020_favoris_rgpd appliquée`, `[APP] API 0.6.7 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.7"},"meta":{"envelope":1,"version":"0.6.7"}}` |
| Recette par scripts (PC) | `recette-tout.mjs` (dossier de recette mis à jour depuis l'archive : `recette.mjs`, `recette-agent.mjs`, `recette-tout.mjs`, `recette-v067.mjs`) : une session du compte de recette ; 41, 5, 36, 69, 37, 49, 21, 15, 9, 16 et 26 contrôles conformes (324) |
| À l'écran | Registre et Bannettes : cases à cocher, étoiles, « Filtres enregistrés » ; onglet « Favoris » ; menu « RGPD » pour l'administrateur et l'auditeur |
| Retour arrière | Archive 0.6.6 sans restauration de base : la 0.6.6 ignore les tables et colonnes de la migration 020 ; la sauvegarde reste là en cas de doute |

## 22. Version 0.6.6, installée, recettée par scripts et publiée le 15/12/2026

Installée le 15/12/2026 par Claude depuis le PC du conducteur (`courrier-deploy`), après son accord du jour. Résultats relevés :

| Étape | Résultat relevé |
| --- | --- |
| Archive | `scp -O` code 0 ; `check 0_6_6` : 4 536 188 octets, SHA-256 `7f575f70fe9fa25a0b41a33af2665df56e815823dbba6145b8fa8e37129c0ce8`, identique au PC ; 409 entrées |
| Sauvegarde | `sauvegarde terminée, 46 sauvegardes conservées.` à 10:53:09 |
| Extraction | `"version": "0.6.6"` dans les deux `package.json` |
| Construction | Premier essai arrêté à l'étape 8 (fenêtre PowerShell du PC fermée ; 0.6.5 restée en service, conteneurs sains) ; relancée à la demande du conducteur : 10 min 27 s (627 s), code 0, aucune ligne `ERROR` |
| Démarrage | Conteneurs recréés ; `courrier-api` Healthy ; `[DB] Migration 019_contacts_liens appliquée`, `[APP] API 0.6.6 sur le port 3001` |
| Version | `{"data":{"version":"0.6.6"},"meta":{"envelope":1,"version":"0.6.6"}}` |
| Recette par scripts (PC) | Scripts recopiés de l'archive dans le dossier de recette ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21, 15, 9 et 16 contrôles conformes (298), terminée à 11:11 ; traces fictives `D-AC-2026-000013` à `D-AC-2026-000015`, trois contacts « Recette … » désactivés |
| Dépôt GitHub | Branche `version/v0.6.6` (commit `fa3707b`, 7 `A`, 41 `M`, aucun `D`), demande de fusion n° 20, quatre contrôles verts (`tests` 3 min 12 s), fusion `c74c3ce`, branche supprimée, étiquette `v0.6.6`, publication avec l'archive ; empreinte relue après téléchargement : identique ; CodeQL de `main` : aucune alerte ouverte |

Le tableau suivant garde ce qui était attendu.

Migration 019 (sauvegarde obligatoire ; deux colonnes et un index ajoutés sur `contacts`, aucune table reconstruite). Aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé. Installation par `courrier-deploy` (section 1.4), lancée depuis le PC du conducteur après son accord pour la session ; VPN actif si le PC est hors du réseau de la commune.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_6.tar.gz` copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_6_6` puis `extract 0_6_6` : versions 0.6.6 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 019_contacts_liens appliquée`, `[APP] API 0.6.6 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.6"},"meta":{"envelope":1,"version":"0.6.6"}}` |
| Recette par scripts (PC) | `recette-tout.mjs` (dossier de recette mis à jour depuis l'archive : `recette.mjs`, `recette-v065.mjs`, `recette-tout.mjs`, `recette-v066.mjs`) : une session du compte de recette ; 41, 5, 36, 69, 37, 49, 21, 15, 9 et 16 contrôles conformes (298) |
| À l'écran | Contacts : bouton « Fiche » sur chaque ligne ; la fiche montre les courriers reçus et envoyés et propose « Fusionner ce doublon dans un autre contact » |
| Retour arrière | Archive 0.6.5 sans restauration de base : la 0.6.5 ignore les deux colonnes de la migration 019 (un contact fusionné y apparaît simplement désactivé, avec son motif) ; la sauvegarde reste là en cas de doute |

## 23. Version 0.6.5, installée, recettée par scripts et publiée le 15/12/2026

Installée le 15/12/2026 par Claude depuis le PC du conducteur (`courrier-deploy`, VPN, accord du jour). Résultats relevés :

| Étape | Résultat relevé |
| --- | --- |
| Archive | Déposée dans `Téléchargements` du PC (empreinte vérifiée) ; `scp -O` code 0 ; `check 0_6_5` : 4 508 873 octets, SHA-256 `3fecdc6f3433f7b395ba0a5e58aaf55e533391ec2583b696147218aa426106ed`, identique au PC ; 402 entrées |
| Sauvegarde | `sauvegarde terminée, 45 sauvegardes conservées.` à 02:01:14 |
| Extraction | `"version": "0.6.5"` dans les deux `package.json` |
| Construction | 8 min 26 s (506 s), code 0, aucune ligne `ERROR` |
| Démarrage | `[DB] Migration 018_notif_courriel appliquée`, `[APP] API 0.6.5 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.5"},"meta":{"envelope":1,"version":"0.6.5"}}` |
| Recette par scripts (PC) | À 06:14 (la fenêtre a attendu le mot de passe depuis 02:10) ; une session : 41, 5, 36, 69, 37, 49, 21, 15 et 9 contrôles conformes (282) ; messagerie non réglée, avertissement affiché ; traces fictives `D-AC-2026-000011` et `D-AC-2026-000012` |
| Dépôt GitHub | Branche `version/v0.6.5` (commit `a2f157c`, 7 `A`, 25 `M`, aucun `D`), demande de fusion n° 19, quatre contrôles verts (`tests` 3 min 6 s), fusion `915c03e`, branche supprimée, étiquette `v0.6.5`, publication avec l'archive ; empreinte relue après téléchargement : identique ; CodeQL de `main` : aucune alerte ouverte |

Le tableau suivant garde ce qui était attendu.


Migration 018 (sauvegarde obligatoire ; quatre colonnes ajoutées, aucune table reconstruite). Aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé. Installation par `courrier-deploy` (section 1.4), lancée depuis le PC du conducteur après son accord pour la session ; VPN actif si le PC est hors du réseau de la commune.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_5.tar.gz` copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_6_5` puis `extract 0_6_5` : versions 0.6.5 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 018_notif_courriel appliquée`, `[APP] API 0.6.5 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.5"},"meta":{"envelope":1,"version":"0.6.5"}}` |
| Recette par scripts (PC) | `recette-tout.mjs` (dossier de recette mis à jour depuis l'archive : `recette.mjs`, `recette-v064.mjs`, `recette-tout.mjs`, `recette-v065.mjs`) : une session du compte de recette ; 41, 5, 36, 69, 37, 49, 21, 15 et 9 contrôles conformes (282) |
| À l'écran | Menu de la personne › « Notifications par courriel » : trois choix ; tant que la messagerie n'est pas réglée, la fenêtre l'annonce |
| Retour arrière | Archive 0.6.4 sans restauration de base : la 0.6.4 ignore les quatre colonnes de la migration 018 ; la sauvegarde reste là en cas de doute |

## 24. Version 0.6.4, installée, recettée par scripts et publiée le 15/12/2026

Installée le 15/12/2026 par Claude depuis le PC du conducteur (`courrier-deploy`, VPN), après son accord du jour. Résultats relevés :

| Étape | Résultat relevé |
| --- | --- |
| Archive | `scp -O` code 0 ; `check 0_6_4` : 4 491 119 octets, SHA-256 `75b3ec9f2d4597710040d98d8031775100dd73eb35d37d20d8d06680c1a7c296`, identique au PC ; 395 entrées |
| Sauvegarde | `sauvegarde terminée, 44 sauvegardes conservées.` à 00:31:54 |
| Extraction | `"version": "0.6.4"` dans les deux `package.json` |
| Construction | 8 min 1 s (481 s), code 0, aucune ligne `ERROR` |
| Démarrage | Conteneurs recréés ; `courrier-api` Healthy ; aucune migration ; `[APP] API 0.6.4 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.4"},"meta":{"envelope":1,"version":"0.6.4"}}` |
| Recette par scripts (PC) | Scripts recopiés de l'archive dans le dossier de recette ; `recette-tout.mjs`, une session : 41, 5, 36, 69, 37, 49, 21 et 15 contrôles conformes (273), de 00:44:46 à 00:46:56 ; traces fictives `D-AC-2026-000008` et `D-AC-2026-000009` |
| Dépôt GitHub | Branche `version/v0.6.4` (commit `9e54f31`, 4 `A`, 24 `M`, aucun `D`), demande de fusion n° 18, quatre contrôles verts (`tests` 4 min 6 s), fusion `ac686cd`, branche supprimée, étiquette `v0.6.4`, publication avec l'archive ; empreinte relue après téléchargement : identique ; CodeQL de `main` : 18 alertes fermées comme corrigées, aucune ouverte |

Le tableau suivant garde ce qui était attendu.


Aucune migration, aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé. Installation par `courrier-deploy` (section 1.4), lancée depuis le PC du conducteur après son accord pour la session (l'accord du 08/12/2026 valait pour ce jour-là) ; VPN actif si le PC est hors du réseau de la commune. La sauvegarde reste faite avant l'extraction, comme à chaque version.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_4.tar.gz` copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_6_4` puis `extract 0_6_4` : versions 0.6.4 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : aucune migration appliquée, `[APP] API 0.6.4 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.4"},"meta":{"envelope":1,"version":"0.6.4"}}` |
| Recette par scripts (PC) | `recette-tout.mjs` (dossier de recette mis à jour depuis l'archive : `recette.mjs`, `recette-v063.mjs`, `recette-tout.mjs`, `recette-v064.mjs`) : une session du compte de recette ; 41, 5, 36, 69, 37, 49, 21 et 15 contrôles conformes (273) |
| À l'écran | Bouton rond en bas à droite : « où déposer un scan ? » répond et propose « Ouvrir l'écran » pour le registre ; « lijst van postafgifte » répond sur l'envoi en série |
| Retour arrière | Archive 0.6.3, sans restauration de base : la 0.6.4 ne change pas la base |

## 25. Version 0.6.3, installée, recettée par scripts et publiée le 08/12/2026

Installée sur NIXUS le 08/12/2026 au soir par Claude depuis le PC du conducteur (`courrier-deploy`, VPN), après un premier essai à 20 h 15 impossible (PC hors réseau de la commune) : archive copiée par `scp`, 4 471 630 octets, SHA-256 `ccacd197…20013e913` identique sur le PC, sur NIXUS et sur GitHub ; 391 entrées ; 43 sauvegardes conservées ; construction sans `--no-cache` en 3 min 20 s environ, code 0, aucune ligne `ERROR` ; `[DB] Migration 017_sortant_document appliquée`, `[APP] API 0.6.3 sur le port 3001` ; deux conteneurs `Up (healthy)`. Recette par `recette-tout.mjs` depuis le PC, mot de passe tapé par le conducteur dans une fenêtre PowerShell, masqué et jamais écrit : une seule session, 41, 5, 36, 69, 37, 49 et 21 contrôles conformes (258). Trace laissée par `recette-v063.mjs` : courriers sortants fictifs `D-AC-2026-000005` (avec un PDF fictif déposé) et `D-AC-2026-000006`, envoyés par la poste par l'envoi en série ; contact fictif désactivé. Publiée sur GitHub le 08/12/2026 : demande de fusion n° 17 (commit `2d8f133`, 11 fichiers nouveaux, 80 modifiés, aucun supprimé), travail `tests` vert au premier passage (3 min 21 s : le test instable ne s'est pas reproduit) ; CodeQL en échec sur 11 alertes nouvelles, analysées et non exploitables (E100) ; fusion `c1c6c25`, étiquette `v0.6.3`, publication avec l'archive, empreinte relue après téléchargement : identique. Le tableau garde ce qui était attendu.

Migration 017 (sauvegarde obligatoire). Aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé. Installation par `courrier-deploy` (section 1.4), lancée depuis le PC du conducteur. Les documents finals déposés sont rangés dans le volume de données, sous `files/sortant/` : la sauvegarde quotidienne les prend avec le reste.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_3.tar.gz` copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_6_3` puis `extract 0_6_3` : versions 0.6.3 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 017_sortant_document appliquée`, `[APP] API 0.6.3 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.3"},"meta":{"envelope":1,"version":"0.6.3"}}` |
| Recette par scripts (PC) | `recette-tout.mjs` : une session du compte de recette ; 41, 5, 36, 69, 37, 49 et 21 contrôles conformes (258) |
| À l'écran | Menu « Envoi en série » pour le registre ; la série du jour, « Imprimer les lettres (PDF) », « Envoyés par la poste », « Liste de dépôt postal (PDF) » ; sur la fiche d'un courrier sortant, le cadre « Document final » ; une lettre avec pied de page tient sur une page |
| Retour arrière | Archive 0.6.2 sans restauration de base : la migration 017 ajoute une table que la 0.6.2 ignore et une nature d'historique (`document`) que la 0.6.2 affiche sans libellé ; la sauvegarde reste là en cas de doute |

## 26. Version 0.6.2, installée, recettée par scripts et publiée le 08/12/2026

Installée sur NIXUS le 08/12/2026 par Claude depuis le PC du conducteur (`courrier-deploy`) : archive copiée par `scp`, 4 275 051 octets, SHA-256 `64a51fc2…f783291` identique sur le PC, sur NIXUS et sur GitHub ; 380 entrées ; 42 sauvegardes conservées ; construction sans `--no-cache` en 15 min 39 s (NAS lent), code 0, aucune ligne `ERROR` ; `[DB] Migration 016_demande_enregistrement appliquée`, `[APP] API 0.6.2 sur le port 3001` ; deux conteneurs `Up (healthy)` ; version 0.6.2 servie en HTTPS. Recette par `recette-tout.mjs` depuis le PC : une seule session du compte de recette, 41, 5, 36, 69, 37 et 49 contrôles conformes (237) en 2 min 47 s. Contrôle ponctuel de la demande d'enregistrement complet (`controle-e60.mjs`) : 14 contrôles conformes (refus avant la remise, droit du seul destinataire, refus au registre, demande, seconde demande refusée, notification du registre, note visible du registre ; pli fictif `AC-2026-000051` annulé et compte de test désactivé). Visite guidée vue à l'écran sur le registre (capture du PC) ; la liste « Entité active » n'apparaît pas pour le compte du conducteur, qui n'a de rôle qu'à l'AC (comportement voulu). Publiée sur GitHub le 08/12/2026 : demande de fusion n° 16 (commit `f8d66bf`, 9 fichiers nouveaux, 99 modifiés, aucun supprimé), CodeQL sans alerte nouvelle, travail `tests` d'abord en échec sur un test d'écran instable préexistant (`sortant.test.tsx`, « le modèle s'enregistre pour la langue de l'onglet », valeur lue avant le chargement), vert au second passage ; fusion `4426867`, étiquette `v0.6.2`, publication avec l'archive ; les deux alertes CodeQL de E98 sont fermées (10 alertes ouvertes, toutes sur `pieces.js`). Le tableau garde ce qui était attendu.

Migration 016 (sauvegarde obligatoire). Aucune dépendance changée : construction **sans** `--no-cache`. `docker-compose.yml` inchangé. Installation par `courrier-deploy` (section 1.4), lancée depuis le PC du conducteur.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_2.tar.gz` copiée par `scp -O` ; taille et SHA-256 donnés dans la conversation, identiques sur le PC et sur NIXUS |
| Sauvegarde | `courrier-deploy backup` : `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | `courrier-deploy check 0_6_2` puis `extract 0_6_2` : versions 0.6.2 dans les deux `package.json` |
| Construction | `courrier-deploy build` ; code 0, aucune ligne `ERROR` |
| Démarrage | `courrier-deploy up` : `[DB] Migration 016_demande_enregistrement appliquée`, `[APP] API 0.6.2 sur le port 3001` ; deux conteneurs `Up (healthy)` |
| Version | `{"data":{"version":"0.6.2"},"meta":{"envelope":1,"version":"0.6.2"}}` |
| Recette par scripts (PC) | `recette-tout.mjs` : une session du compte de recette ; 41, 5, 36, 69, 37 et 49 contrôles conformes |
| À l'écran | Liste « Entité active » dans l'en-tête (compte avec deux entités) ; visite guidée à la première ouverture du registre ; « ? » ouvre la liste des raccourcis ; demande d'enregistrement complet d'un pli par son destinataire, notification au registre |
| Retour arrière | Archive 0.6.1 sans restauration de base : la migration 016 n'ajoute que trois colonnes et une nature de notification permise, que la 0.6.1 ignore ; la sauvegarde reste là en cas de doute |

## 27. Version 0.6.1, installée, recettée par scripts et publiée le 08/12/2026

Installée sur NIXUS le 08/12/2026 : archive copiée depuis le PC par `scp` (empreinte relue sur NIXUS, identique), 41 sauvegardes conservées (rotation), 402 entrées, ancien code retiré, ligne `LOGIN_RATE_MAX=1000` ajoutée à `.env` (`APP_ENVIRONMENT=acceptance` présent), construction avec `--no-cache` en 9 min (deux constructions simultanées, aucune ligne `ERROR`), deux conteneurs `Up (healthy)`, `[APP] API 0.6.1 sur le port 3001`, aucune migration, version 0.6.1 servie en HTTPS. Commandes lancées par Claude depuis le PC du conducteur, par le programme `courrier-deploy` (DECISIONS.md, 08/12/2026 ; E97). Recette par scripts le jour même : 41, 5, 36, 69, 37 et 49 contrôles conformes (237), sans attente entre les scripts (le réglage `LOGIN_RATE_MAX` agit) ; `recette-faq.mjs` interrompu au premier passage par une course de navigation (page d'accueil pendant l'ouverture du registre), conforme au second. Export Excel ouvert dans Microsoft Excel 16.0 sur le PC : aucune réparation, feuille « Registre des entrées », en-têtes en gras, première ligne figée, filtre. Publiée sur GitHub le 08/12/2026 (demande de fusion n° 13, fusion `73f5de6`, étiquette `v0.6.1`, publication avec l'archive jointe), avec tout le contenu de la 0.6.0. Le tableau garde ce qui était attendu.

Aucune migration. Dépendances changées (`exceljs` sort de l'image, `react-router-dom` 7.18.7) : construction **avec `--no-cache`**. `docker-compose.yml` change (il passe `LOGIN_RATE_MAX` au conteneur) : il est remplacé par celui de l'archive.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_1.tar.gz`, taille et SHA-256 donnés dans la conversation ; même empreinte sur le PC et sur NIXUS |
| Sauvegarde avant mise à jour | `sauvegarde terminée, N sauvegardes conservées.` |
| Extraction | Archive testée (`tar tzf`) avant la suppression de l'ancien code ; versions 0.6.1 dans les deux `package.json` |
| Réglage d'acceptance | Une ligne `LOGIN_RATE_MAX=1000` ajoutée à `.env` (ce n'est pas un secret) ; `.env` contient déjà `APP_ENVIRONMENT=acceptance` |
| Construction | `docker compose build --no-cache` ; aucune ligne `ERROR` |
| Démarrage | `[APP] API 0.6.1 sur le port 3001` ; aucune ligne de migration ; `courrier-api Healthy`, `courrier-web Started` ; deux conteneurs |
| Version | `{"data":{"version":"0.6.1"},"meta":{"envelope":1,"version":"0.6.1"}}` |
| Export Excel | Registre › Exporter › Excel : le fichier s'ouvre dans Microsoft Excel sans message de réparation, en-têtes en gras, première ligne figée, filtre |
| Scripts de recette (PC) | Les six scripts à la suite, sans attente : `recette.mjs` 41, `recette-faq.mjs` 5, `recette-e55.mjs` 36, `recette-agent.mjs` 69, `recette-confidentialite.mjs` 37, `recette-v060.mjs` 49 |
| Retour à la limite du standard | Retirer la ligne `LOGIN_RATE_MAX` de `.env`, puis `sudo docker compose up -d` : la limite revient à 15, sans nouvelle version |
| Retour arrière | Archive 0.6.0, sans restauration de base (aucune migration) |

## 28. Version 0.6.0, installée le 25/11/2026, recettée par scripts le 08/12/2026, publiée avec la 0.6.1

Faits de l'installation du 25/11/2026 : empreinte identique sur NIXUS ; 47 sauvegardes conservées ; 409 entrées dans l'archive ; construction avec `--no-cache` en 3 min 13 s (15:50:15 à 15:53:28), 30 étapes, aucune erreur ; `courrier-api` Healthy en 79,9 s, `courrier-web` Started ; migrations 012 à 015 appliquées ; version 0.6.0 servie en HTTPS ; aucun conteneur `courrier-db`. Recette par scripts du 08/12/2026, depuis le PC du projet (`C:\dev\recette-060`, `playwright` 1.64.1) : 41, 5, 36, 69, 37 et 49 contrôles conformes ; deux défauts des scripts corrigés en 0.6.1 (`ECARTS-CDC.md`, section 4) ; la limite de 15 connexions par quart d'heure a été atteinte au cinquième script (attente d'un quart d'heure). Trace laissée : le courrier sortant fictif `D-AC-2026-000001`.

Procédure et attendus d'origine :

Version unique (E94). Migrations 012 à 015, dépendances ajoutées (`exceljs`, `nodemailer` 10, `pdfkit`, `pg`) : construction **avec `--no-cache`**. Le moteur de base ne change pas : sans `DB_ENGINE` ni `COMPOSE_PROFILES` dans `.env`, l'API reste sur `app.db` et le service PostgreSQL ne démarre pas ; `docker compose ps` montre toujours deux conteneurs. La bascule vers PostgreSQL est une étape séparée, après l'accord écrit de Renaud : `docs/POSTGRESQL.md`.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_6_0.tar.gz`, taille et SHA-256 donnés dans la conversation (un fichier de l'archive ne peut pas contenir l'empreinte de l'archive) ; même empreinte sur le PC et sur NIXUS (`sha256sum`) |
| Sauvegarde avant mise à jour | `sauvegarde terminée, N sauvegardes conservées.` (quatre migrations modifient la base : sauvegarde obligatoire) |
| Extraction | Archive testée (`tar tzf`) avant la suppression de l'ancien code ; versions 0.6.0 dans les deux `package.json` ; `docker-compose.yml` et `backup.sh` remplacés par ceux de l'archive (racine) ; `.env` inchangé |
| Construction | `docker compose build --no-cache` ; aucune ligne `ERROR` ; images `courrier-backend` et `courrier-frontend` |
| Démarrage | `[DB] Migration 012_delais appliquée`, `013_contact_accuse`, `014_dates_suppleances`, `015_sortant`, puis `[APP] API 0.6.0 sur le port 3001` ; `courrier-api Healthy` (la route de santé interroge désormais la base), `courrier-web Started` ; aucun conteneur `courrier-db` |
| Version | `{"data":{"version":"0.6.0"},"meta":{"envelope":1,"version":"0.6.0"}}` |
| Scripts de recette (PC) | `recette.mjs` (version attendue 0.6.0 par défaut ; contrôle du menu mis à jour ; trois écrans de plus parcourus) ; `recette-faq.mjs` ; `recette-agent.mjs` ; `recette-e55.mjs` ; `recette-confidentialite.mjs` ; **`recette-v060.mjs`** (nouveau : tableau de bord, recherche et export, jours fériés, tâches, date de réception, accusé et modèles, messagerie, suppléance, courrier sortant). Les comptes de test se désactivent et les courriers fictifs s'annulent à la fin ; un courrier sortant fictif garde son numéro de départ |
| Réglages après installation | Administration › Paramètres › Messagerie sortante : seulement avec le serveur SMTP du service informatique, puis « Envoyer un message d'essai » ; Types de courrier › Modèles de message, Lettre et circuit ; Services › contact |
| Retour arrière | Archive 0.5.0 **avec** restauration de la base de la sauvegarde (les migrations 012 à 015 ont changé le schéma) ; `docker-compose.yml` et `backup.sh` de la 0.5.0 reviennent avec l'archive |

## 29. Version 0.5.0, installée le 24/11/2026, recettée par script et à l'écran, publiée

Déployée le 24/11/2026 (46 sauvegardes, construction en 8 min 7 s, `courrier-api` Healthy en 61,1 s, migration 011 appliquée au démarrage, API 0.5.0, `docker compose ps` : deux conteneurs `Up (healthy)`) ; recettée par script sur NIXUS : 38, 5, 69, 36 et 37 contrôles conformes. Publiée : demande de fusion n° 12, fusion `9e9397b`, étiquette `v0.5.0`, empreinte identique sur le PC, sur NIXUS et sur GitHub. Le tableau garde ce qui était attendu.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_5_0.tar.gz`, taille et SHA-256 donnés dans la conversation et dans les notes de livraison ; même empreinte sur le PC et sur NIXUS (`sha256sum`) |
| Sauvegarde avant mise à jour | `sauvegarde terminée, N sauvegardes conservées.` (la migration 011 modifie la base : sauvegarde obligatoire) |
| Extraction | Archive testée (`tar tzf`) avant la suppression de l'ancien code ; versions 0.5.0 dans les deux `package.json` |
| Construction | `docker compose build` sans `--no-cache` (aucune dépendance changée) ; aucune ligne `ERROR` |
| Démarrage | `[DB] Migration 011_confidentialite appliquée` puis `[APP] API 0.5.0 sur le port 3001` ; `courrier-api Healthy`, `courrier-web Started` |
| Migration | `schema_migrations` : `011_confidentialite` en tête (lecture seule, commande de la conversation) ; tout courrier existant reste « normal » |
| Version | `{"data":{"version":"0.5.0"},"meta":{"envelope":1,"version":"0.5.0"}}` |
| Scripts de recette (PC) | `recette.mjs` 38 contrôles ; `recette-faq.mjs` 5 ; `recette-agent.mjs` 69 ; `recette-e55.mjs` ; `recette-confidentialite.mjs` (sur la démonstration : 36 et 37) ; les comptes de test se désactivent et les courriers fictifs s'annulent à la fin |
| Retour arrière | Archive 0.4.1, **avec** restauration de la base de la sauvegarde (la migration 011 a changé le schéma) |

## 30. Version 0.4.1, installée le 24/11/2026, recettée par script (remplace la 0.4.0, installée le 17/11/2026)

Déployée le 24/11/2026 (44 sauvegardes, construction en 2 min 23 s, `courrier-api` Healthy en 60,6 s, aucune migration appliquée : la 010 datait du 17/11/2026) ; recettée par script et à la main ; publiée (demande de fusion n° 11, `bb5e03c`). Le tableau garde ce qui était attendu.

| Étape | Résultat attendu |
| --- | --- |
| Archive | `courrier-v0_4_1.tar.gz`, taille et SHA-256 donnés dans la conversation et dans les notes de livraison ; même empreinte sur le PC et sur NIXUS (`sha256sum`) |
| Sauvegarde avant mise à jour | `sauvegarde terminée, N sauvegardes conservées.` (la migration 010 modifie la base : sauvegarde obligatoire) |
| Extraction | Archive testée (`tar tzf`) avant la suppression de l'ancien code ; versions 0.4.1 dans les deux `package.json` |
| Construction | `docker compose build` sans `--no-cache` (aucune dépendance changée) ; aucune ligne `ERROR` |
| Démarrage | `[DB] Migration 010_traitement appliquée` puis `[APP] API 0.4.1 sur le port 3001` ; `courrier-api Healthy`, `courrier-web Started` |
| Version | `{"data":{"version":"0.4.1"},"meta":{"envelope":1,"version":"0.4.1"}}` |
| Scripts de recette (PC) | `recette.mjs` 38 contrôles ; `recette-faq.mjs` 5 ; `recette-agent.mjs` 69 (sur la démonstration) ; les comptes de test se désactivent et le courrier fictif s'annule à la fin |
| Retour arrière | Archive 0.3.1, avec restauration de la base de la sauvegarde (la migration 010 a changé le schéma) : sans restauration, la 0.3.1 verrait comme « enregistrés » les courriers déjà pris en charge ou clos |

## 31. Version 0.3.1, déployée, recettée par script et publiée le 17/11/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_3_1.tar.gz`, 3 177 625 octets (déposée par File Station, 16:12) ; SHA-256 `249e56366daaa8e2c3cc53a7ccb557b3eb1287bdabc899d9dc640c0844d46b81` identique sur NIXUS (`sha256sum`), sur le PC (OneDrive puis `Téléchargements`), sur GitHub (publication) et dans l'archive de Claude |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 46 sauvegardes conservées.` à 17:24:34 |
| Extraction | Archive testée (`tar tzf`, « archive lisible ») avant la suppression de l'ancien code ; `recette-agent.mjs` présent, versions 0.3.1 dans les deux `package.json` |
| Construction | `docker compose build` sans `--no-cache` : 30 étapes sur 30, sans erreur ; 17:26:04 à 17:28:20, soit 2 min 15 s (135,2 s) ; contexte du frontend 283 ko ; l'image du frontend garde l'empreinte `ae167b28…` de la 0.3.0 (aucun écran changé) |
| Démarrage | `[APP] API 0.3.1 sur le port 3001`, aucune ligne de migration ; `courrier-api Healthy` en 41,5 s, `courrier-web Started` en 40,7 s ; les deux conteneurs `(healthy)`, ports 8090 et 8450 |
| Version | `{"data":{"version":"0.3.1"},"meta":{"envelope":1,"version":"0.3.1"}}` |
| Script `recette.mjs` (PC, Node v24.11.1, Playwright 1.64.1, Chrome du poste) | 38 contrôles conformes : version `v0.3.1`, onglets « À enregistrer (1) » et « À attribuer (6) », cloche, compteurs, panneau d'aide des bannettes, cadre « Attribution », FAQ, quinze fiches, et aucune remarque de Chrome sur 13 écrans et fenêtres |
| Script `recette-agent.mjs` | 46 contrôles conformes : 17 services actifs dans l'AC, trois comptes de test créés (agent A, agent B, responsable A), rien de lisible avant l'attribution (403), attribution avec un service en copie, un agent ne modifie, n'annule ni n'attribue (403), onglets de l'agent, fiche en lecture seule, nomination par le responsable (409 pour un agent d'un autre service), cloche à 2 non lues, renvoi avec motif depuis l'écran, retour dans « À attribuer » avec le motif, notification du secrétariat, réattribution sans motif au service qui l'avait en copie (le défaut de la 0.3.0), historique, cloisonnement du CPAS (403) ; journal des consultations refusé (403, le compte n'est pas auditeur) ; nettoyage : courrier annulé avec motif, trois comptes désactivés (identifiants 6, 7 et 8) |
| Dépôt GitHub | Branche `version/v0.3.1` (commit `661ad9b`, 95 fichiers : 20 `A`, 75 `M`, aucun `D`) ; `demo-server.cjs` et `recette-faq.mjs` restaurés à leur version du dépôt avant le commit (E49) ; demande de fusion n° 9 créée par `gh`, quatre contrôles verts (`tests` 1 min 36 s, CodeQL actions et JavaScript, CodeQL) ; fusion `f766f1e` (avance rapide depuis `b6d0d20`), branche supprimée ; étiquette `v0.3.1` ; publication `v0.3.1` avec `courrier-v0_3_1.tar.gz` et les notes de livraison de la 0.3.1 ; archive retéléchargée de la publication : même empreinte |
| Constats | Alerte Dependabot n° 30 (1 modérée) signalée par GitHub au `push` ; nouvelle branche `dependabot/npm_and_yarn/frontend/multi-…` ; `gh` installé sur le PC pendant la publication ; un courrier fictif de l'AC annulé et trois comptes désactivés restent sur l'instance d'acceptance (données fictives) |
| Incidents de procédure | `git diff` resté dans le lecteur paginé (`(END)`) : rejoué avec `--no-pager` ; aucun effet sur les données |

## 32. Version 0.3.0, déployée le 17/11/2026, non publiée, remplacée par la 0.3.1

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_3_0.tar.gz`, 3 170 032 octets (déposée par File Station, 15:32:40) ; SHA-256 `8b1e0e379e5223abdfdb747557287f9131b6c162acc6f12cf5cabc32883b0006` identique sur le PC (dossier OneDrive) et dans l'archive de Claude ; taille relevée sur NIXUS : 3170032 |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 45 sauvegardes conservées.` à 16:40:58 |
| Extraction | Archive testée (`tar tzf`, « archive lisible ») avant la suppression de l'ancien code ; `attribution.js`, `BannettesPage.tsx` et `recette-faq.mjs` présents après l'extraction |
| Construction | `docker compose build` sans `--no-cache` : 30 étapes sur 30, sans erreur ; 16:42:23 à 16:50:46, soit 8 min 19 s (499,0 s) ; contexte du frontend 3,00 Mo ; plus long que la durée annoncée (3 à 6 minutes, images lentes à charger comme en 0.2.6) |
| Démarrage | `[DB] Migration 009_attribution appliquée` ; `[APP] API 0.3.0 sur le port 3001` ; `courrier-api Healthy` en 44,1 s, `courrier-web Started` en 41,2 s ; les deux conteneurs `(healthy)`, ports 8090 et 8450 |
| Version | `{"data":{"version":"0.3.0"},"meta":{"envelope":1,"version":"0.3.0"}}` |
| Script `recette.mjs` (PC du conducteur, Node v24.11.1, Playwright 1.64.1, Chrome du poste) | 38 contrôles conformes : version `v0.3.0`, onglets « À enregistrer (1) » et « À attribuer (6) », menu « Bannettes » en premier, cloche, compteurs de l'API, panneau d'aide des bannettes avec deux repères, cadre « Attribution » de la fiche et bouton « Attribuer », FAQ complète, quinze fiches, parcours avec `#`, et **aucune remarque de Chrome ni étiquette mal reliée** sur 13 écrans et fenêtres, dont « Bannettes » et « Modifier les rôles » |
| Script `recette-agent.mjs` | Non joué sur la 0.3.0 : écrit après l'installation, il a trouvé sur la démonstration le défaut corrigé en 0.3.1 ; à jouer sur la 0.3.1 |
| Constats | Contrôle manuel dans le navigateur remplacé par des scripts à la demande du conducteur ; aucun incident de procédure |

## 33. Version 0.2.9, déployée, recettée et publiée le 17/11/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_9.tar.gz`, 2 958 067 octets (déposée par File Station) ; SHA-256 `0bb3efdd06204559e6ed246b7d2073af191de9596ee373e7a385f569f70d837a` identique sur le PC (dossier OneDrive puis `Téléchargements`), sur GitHub et dans l'archive de Claude |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 44 sauvegardes conservées.` à 14:02:51 |
| Extraction | Archive testée (`tar tzf`) avant la suppression de l'ancien code ; `backend` et `frontend` complets (dossier `help-capture` présent) |
| Construction | `docker compose build` sans `--no-cache` : 30 étapes sur 30, sans erreur ; 14:03:56 à 14:09:03, soit 5 min 7 s (305,3 s) ; contexte du frontend 2,60 Mo |
| Démarrage | Aucune migration nouvelle ; `[APP] API 0.2.9 sur le port 3001` ; `courrier-api Healthy` en 57,2 s, `courrier-web Started` en 45,0 s ; les deux conteneurs `(healthy)` |
| Version | `{"data":{"version":"0.2.9"},"meta":{"envelope":1,"version":"0.2.9"}}` |
| Script de recette `recette-0.2.9.mjs` (PC du conducteur, Node v24.11.1, Chrome du poste) | 23 contrôles conformes : version `v0.2.9`, panneau du registre avec capture annotée, trois repères, marge des puces, nginx (HTTP 200 pour `/help` et l'image JPEG), néerlandais, clés brutes, quatorze fiches, parcours avec `#` (14 puis 9), image de « Créer un compte » dans la bonne procédure, et **aucune remarque de Chrome ni étiquette mal reliée ni champ sans nom** sur 11 écrans et fenêtres (Enregistrer un courrier, Contacts, Utilisateurs, Paramètres, Services, Types, Entités et registres : ligne et registre, Tickets, Aide, Registre : fiche d'un courrier). Un échec : la FAQ, par collision du titre d'essai avec la question retirée du lancement de la 0.2.8 (défaut du script) |
| Script `recette-faq.mjs` | Premier essai : échec « Execution context was destroyed » (appel lancé pendant la redirection qui suit la connexion, défaut du script). Version corrigée (`recette-faq-2.mjs`) : nettoyage d'une question d'essai restée active, puis 5 contrôles conformes (création, correction, retrait sans suppression, mention « Retirée », disparition du panneau) |
| Dépôt GitHub | Branche `version/v0.2.9` (commit `0dc99eb`, 113 fichiers : 48 `A`, 65 `M`, aucun `D`) ; alerte CodeQL « High » sur `demo-server.cjs` (3 occurrences) corrigée par le commit `82ca4fa` (3 fichiers) ; demande de fusion n° 7, quatre contrôles verts, commentaires de CodeQL résolus ; fusion `b6d0d20` ; étiquette `v0.2.9` ; publication `v0.2.9` immuable « Latest » avec `courrier-v0_2_9.tar.gz` |
| Constats | La question de FAQ d'essai créée à la main reste active sur l'instance d'acceptance (« Que faire d'une enveloppe abîmée ? (essai) ») ; GitHub ne rappelle plus l'alerte Dependabot n° 29 (E38) ; annonce de GitHub : double authentification obligatoire après le 12/12/2026 |
| Incidents de procédure | Deux commandes PowerShell tapées dans la session SSH puis une phrase terminée par un point copiée dans une commande (`-3.`) : refusées sans effet ; commande de recette lancée avant d'avoir renseigné l'adresse : sans effet |

## 34. Version 0.2.8, déployée le 17/11/2026, non publiée, remplacée par la 0.2.9

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_8.tar.gz`, 2 880 241 octets, même taille sur NIXUS (déposée par File Station) ; SHA-256 `f0075b6be949f678b484b3f23a6fc901ced8c4652fa245ecf3f69f4c81baca26` |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 43 sauvegardes conservées.` à 12:24:22 |
| Construction | `docker compose build` sans `--no-cache` : 30 étapes sur 30, sans erreur ; 12:25:17 à 12:28:03, soit 2 min 46 s (164,6 s) ; contexte du frontend 2,80 Mo (captures) |
| Migration et démarrage | `[DB] Migration 008_faq_locale appliquée`, `[APP] API 0.2.8 sur le port 3001` ; `courrier-api Healthy` en 61,6 s, `courrier-web Started` en 52,9 s ; les deux conteneurs `(healthy)` |
| Version | `{"data":{"version":"0.2.8"},"meta":{"envelope":1,"version":"0.2.8"}}` |
| Recette à la main | Conformes : `v0.2.8` et courriers conservés ; panneau du registre avec capture annotée, trois repères numérotés, marge des puces ; `/help#help-register` ; néerlandais ; `/help` sans redirection (nginx) ; FAQ : fenêtre d'ajout avec cinq champs expliqués, enregistrement, affichage dans le panneau du registre. Remarques de Chrome : « No issues detected » sur Enregistrer un courrier, Utilisateurs › Créer, Paramètres et Tickets › Signaler ; 1 erreur sur Services › Nouveau service |
| Script de recette (PC du conducteur, Node v24.11.1, Chrome du poste) | 16 contrôles conformes sur 21 : version, panneau, marges, nginx (HTTP 200 pour `/help` et l'image JPEG), néerlandais, FAQ (création, correction, retrait sans suppression, disparition du panneau), clés brutes, parcours avec `#` (14 puis 9 fiches). En échec : image de « Créer un compte » (mauvaise procédure, corrigée en 0.2.9), Contacts › Nouveau contact (2 champs sans identifiant ni nom), Services › Nouveau service (`for="entity_ids"`), Entités et registres (aucun bouton « Modifier » : erreur de l'aide, corrigée en 0.2.9), Registre › fiche d'un courrier (3 champs sans identifiant ni nom) |
| Dépôt GitHub | Non publiée : remplacée par la 0.2.9 |
| Incidents de procédure | Mes fichiers de travail ont été réinitialisés entre deux sessions : reconstruits à partir de l'archive livrée, identique à celle installée (même taille) ; Claude ne peut pas atteindre l'adresse interne de NIXUS |

## 35. Version 0.2.7, déployée, recettée et publiée le 03/11/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_7.tar.gz`, 1 373 653 octets, identique au fichier livré ; même taille sur NIXUS ; SHA-256 `0876e9f5376f77326f7071d0d25c8e73b34a6471ff89528bd05d796e1b37d646` identique sur le PC (dans `Téléchargements`), sur GitHub et dans l'archive de Claude |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 33 sauvegardes conservées.` à 16:10:43 |
| Construction | `docker compose build` sans `--no-cache` : 30 étapes sur 30, sans erreur ; 16:12:27 à 16:16:50, soit 4 min 23 s (260,7 s) |
| Démarrage | Aucune migration ; `[APP] API 0.2.7 sur le port 3001` ; `courrier-api Healthy` en 81,1 s, `courrier-web Started` en 66,2 s ; les deux conteneurs `(healthy)` |
| Version | `{"data":{"version":"0.2.7"},"meta":{"envelope":1,"version":"0.2.7"}}` |
| Liste de contrôle à l'écran | 10 points sur 10 conformes : `v0.2.7`, bouton « Aide » à gauche de « Signaler » ; panneau « Mode d'emploi et FAQ » du registre (étiquettes de rôle, zones, quatre procédures, quatre questions) ; procédure « Retrouver un courrier » dépliée avec « Résultat » et « Si ça ne marche pas » ; « Mode d'emploi complet » mène à `/help#help-register` ; parcours « Administrateur » (neuf fiches) puis « Secrétariat » (sept fiches) ; recherche « recommandé » et « zzzzzz » ; impression ; explications de champs ; néerlandais. Les points 7, 8 et 10 sont confirmés oralement, sans capture |
| Remarques de Chrome (E23) | Sur « Enregistrer un courrier » : 4 remarques « No label associated with a form field » ; plus aucune « autocomplete » ni « id or name » |
| Défauts constatés | Clé brute `{{nav.registration}}` dans une question de la fiche « À enregistrer » ; puces des zones collées au bord ; choix « Parcours » écrasé quand l'adresse porte `#help-…` ; tous corrigés en 0.2.8 |
| Dépôt GitHub | Branche `version/v0.2.7` (commit `ea9cf42`, 56 fichiers : 23 `A`, 33 `M`, aucun `D`), demande de fusion n° 6, travail « tests » réussi, fusion `11ac1a6`, branche supprimée, étiquette `v0.2.7`, publication `v0.2.7` immuable « Latest » avec `courrier-v0_2_7.tar.gz` |
| Constats | Alerte Dependabot n° 29 (1 modérée) toujours signalée à l'envoi, non examinée (E38) |
| Incidents de procédure | Une sortie de commande (« Started 66.2s ») collée dans le terminal : refusée par le NAS, sans effet |

## 36. Version 0.2.6, déployée, recettée et publiée le 03/11/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_6.tar.gz`, 1 330 433 octets, identique au fichier livré ; même taille sur NIXUS ; SHA-256 `a28451656f36fc5afa5917a2e932ef0d011e8d8c2d5379019e1b210353ebf313` identique sur le PC (après copie vers `Téléchargements`), sur GitHub et dans l'archive de Claude |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 32 sauvegardes conservées.` à 14:34:48 |
| Construction | `docker compose build` sans `--no-cache` : 30 étapes sur 30, sans erreur ; 14:35:55 à 14:49:09, soit 13 min 14 s (789 s) ; images de base lentes à charger (20 à 38 s) |
| Migration et démarrage | `[DB] Migration 007_tickets appliquée`, `[APP] API 0.2.6 sur le port 3001` ; `courrier-api Healthy` en 129,4 s, `courrier-web Started` en 116,8 s ; les deux conteneurs `(healthy)` |
| Version | `{"data":{"version":"0.2.6"},"meta":{"envelope":1,"version":"0.2.6"}}` |
| Liste de contrôle à l'écran | 8 points sur 8 conformes : `v0.2.6`, bouton « Signaler » dans l'en-tête, « Tickets » dans le groupe Aide, courriers conservés ; sur le registre, fenêtre « Signaler » sans champ de capture et message « Aucune capture sur cet écran… » ; `TCK-2026-00001` (question métier, file « Métier », entité AC) ; sur Contacts, champ « Capture d'écran (facultative) » avec avertissement, `TCK-2026-00002` (incident, file IT) ; écran Tickets avec les deux tickets (compteurs : en cours 1, sans responsable 1 : seule la file IT compte pour l'administrateur) et tiroir de détail ; contexte technique sans donnée de courrier ; carte « Tickets » dans Paramètres (rôles, délais 1 et 8, 4 et 24, 8 et 72, 24 et 240, réouverture 14 jours) ; néerlandais conforme (« Melden », « Rollen van de functionele wachtrij ») |
| Non joué sur NIXUS | La file métier avec un gestionnaire du registre : aucun compte de l'instance n'a ce rôle ; couverte par les tests et par le parcours réel dans Chromium |
| Dépôt GitHub | Branche `version/v0.2.6` (commit `0305ccc`, 43 fichiers : 11 `A`, 32 `M`, aucun `D`), demande de fusion n° 5, travail « tests » réussi en 2 min, fusion `4871a46`, branche supprimée, étiquette `v0.2.6`, publication `v0.2.6` immuable « Latest » avec `courrier-v0_2_6.tar.gz` |
| Constats | À l'envoi, GitHub signale une alerte Dependabot n° 29 (1 modérée, branche principale), non examinée (E38) |
| Incidents de procédure | Archive rangée par le navigateur dans un dossier OneDrive (`files1427`) : retrouvée par `Get-ChildItem`, copiée dans `Téléchargements`, empreinte vérifiée avant l'extraction (règle 9) |

## 37. Version 0.2.5, déployée, recettée et publiée le 03/11/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_5.tar.gz`, 1 298 063 octets, identique au fichier livré ; même taille sur NIXUS ; SHA-256 `e9d5f5f55f5bd54ed4fad3564d90ce8e190361c29fc45d18a19741168e6e6ba6` identique sur le PC, sur GitHub et dans l'archive de Claude |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 31 sauvegardes conservées.` à 12:11:48 |
| Construction | `docker compose build --no-cache` : 30 étapes sur 30, sans erreur ; 12:13:05 à 12:20:19, soit 7 min 14 s (426,4 s) |
| Migration et démarrage | `[DB] Migration 006_connexion_microsoft appliquée`, `[APP] API 0.2.5 sur le port 3001` ; `courrier-api Healthy` en 96,7 s, `courrier-web Started` en 68,1 s ; les deux conteneurs `(healthy)` |
| Version | `{"data":{"version":"0.2.5"},"meta":{"envelope":1,"version":"0.2.5"}}` |
| Liste de contrôle à l'écran | 6 points sur 6 conformes : `v0.2.5` au bas du menu, `AC-2026-000001` à `AC-2026-000006` conservés ; connexion locale inchangée, message « Vous êtes déconnecté. » sur `/login?deconnecte=1` sans reconnexion automatique ; carte « Connexion » dans Paramètres avec explication de chaque champ ; « Tester l'annuaire » sans saisie : « Saisissez d'abord l'annuaire (locataire), puis relancez le test. » ; colonne « Accès de secours » activée pour les deux administrateurs actifs ; néerlandais conforme (« Aanmelden », « Directory testen », « Noodtoegang »). Le septième point (mode « Microsoft obligatoire ») n'a pas été joué : pas d'inscription Entra ID |
| Recette réelle en 7 points | Non jouable avant l'inscription d'application Entra ID et le lien dans Portal |
| Dépôt GitHub | Branche `version/v0.2.5` (commit `bfa1dbe`, 43 fichiers : 12 `A`, 31 `M`, aucun `D`), demande de fusion n° 4, travail « tests » réussi en 1 min, fusion `2d7bb87`, branche supprimée, étiquette `v0.2.5`, publication `v0.2.5` immuable « Latest » avec `courrier-v0_2_5.tar.gz` |
| Constats | Code scanning : 10 alertes ouvertes, toutes sur `pieces.js` (E25), 1 fermée (`ci.yml`, E28) |
| Incidents de procédure | `cd C:\dev\...` tapé dans la session SSH de NIXUS : sans effet, règle 9 ajoutée ; archive rangée par le navigateur dans un dossier OneDrive et non dans `Téléchargements` : copiée avant la section 5 |

## 38. Version 0.2.4, déployée, recettée et publiée le 27/10/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_4.tar.gz`, 1 264 765 octets, identique au fichier livré ; même taille sur NIXUS |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 23 sauvegardes conservées.` à 16:25:34 |
| Construction | `docker compose build` sans `--no-cache` : 30 étapes sur 30, sans erreur ; 16:26:22 à 16:27:53, soit 1 min 31 s (91,3 s) ; la connexion SSH s'est réinitialisée juste après le retour de l'invite, sans effet |
| Démarrage | `courrier-api Healthy` en 42,3 s, `courrier-web Started` en 40,8 s ; les deux conteneurs `(healthy)` |
| Version et compte | `{"data":{"version":"0.2.4"},"meta":{"envelope":1,"version":"0.2.4"}}` ; `id -u` = `10001` |
| Liste de contrôle à l'écran | 5 points sur 5 conformes : `v0.2.4` au bas du menu, courriers `AC-2026-000001` à `AC-2026-000005` conservés ; champ « Reçu le » à `27/10/2026`, calendrier français (« oct. 2026 », « lu ma me je ve sa di », bouton « Aujourd'hui ») ; `Pièce fictive.pdf` resté dans la file, enregistré en `AC-2026-000006` ; nom du fichier intact dans la fiche (« è » correct) ; en néerlandais `27-10-2026`, calendrier en néerlandais (« okt 2026 », « ma di wo do vr za zo »), langue remise en FR. Le champ « Langue du courrier » du formulaire était resté sur « Néerlandais » : valeur reprise du dernier courrier, sans effet |
| Dépôt GitHub | Branche `version/v0.2.4` (commit `8cbd53c`), demande de fusion #3, travail « tests » réussi en 49 s, fusion `0415b2f`, branche supprimée, étiquette `v0.2.4`, publication `v0.2.4` immuable « Latest » avec `courrier-v0_2_4.tar.gz` ; empreinte SHA-256 `e79cdfaa6f087dbe88f3d8e50633def06ca5845dd61f57ca6dccf8ad4b4cfaf5` identique sur le PC et sur GitHub (début relevé à l'écran) |
| Constats | Demandes de fusion ouvertes : 0 (3 fermées dont #1 et #2 de Dependabot) ; alertes Dependabot : 28 fermées, 0 ouverte ; Code scanning : 11 ouvertes, soit les 10 de `pieces.js` (E25) et une nouvelle « Workflow does not contain permissions » (gravité moyenne, `ci.yml` ligne 8, E28) |

## 39. Version 0.2.3, déployée le 27/10/2026, défaut relevé à la recette, remplacée par la 0.2.4

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_3.tar.gz`, 1 261 418 octets, identique au fichier livré ; même taille sur NIXUS |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 22 sauvegardes conservées.` à 15:44:46 |
| Construction | `docker compose build --no-cache` : 30 étapes sur 30, sans erreur ; 15:45:58 à 15:49:12, soit 3 min 14 s (194,0 s) ; `npm ci` de l'interface sous npm 10 a relu le verrou écrit par npm 11 ; `npm run build` en 43,5 s |
| Démarrage | `courrier-api Healthy` en 92,7 s, `courrier-web Started` en 83,5 s ; les deux conteneurs `(healthy)` après environ 1 min 30 |
| Version et compte | `{"data":{"version":"0.2.3"},"meta":{"envelope":1,"version":"0.2.3"}}` ; `id -u` = `10001` |
| Liste de contrôle à l'écran | `v0.2.3` au bas du menu ; `AC-2026-000001` à `AC-2026-000005` conservés avec leurs trombones ; fiche de `AC-2026-000004` avec ses deux fichiers lisibles ; TIFF refusé avec sa raison ; dépôt de `Pièce fictive.pdf` : aperçu et formulaire affichés. Non conforme : sélecteur de date de « Enregistrer ce fichier » en anglais et au format `10/27/2026`. Contrôle interrompu, corrigé en 0.2.4 |
| Dépôt GitHub | Non publiée : le défaut a été relevé avant l'envoi |
| Fichier laissé dans la file | `Pièce fictive.pdf` déposé pendant la recette, non enregistré : il reste dans la file « À enregistrer » de l'entité AC |

## 40. Version 0.2.2, déployée et recettée le 27/10/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_2.tar.gz`, 1 271 020 octets, identique au fichier livré ; même taille sur NIXUS |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 20 sauvegardes conservées.` à 14:05:09 (ancien script) |
| Construction | `docker compose build` : 30 étapes sur 30, sans erreur ; 14:06:06 à 14:08:11, soit 2 min 5 s (124,3 s) ; `npm ci` rejoué, création d'`appuser` et `openssl` réutilisés |
| Démarrage | `courrier-api Healthy` en 47,6 s, `courrier-web Started` en 42,6 s ; `courrier-web` `(healthy)` après environ 1 min 30 (les contrôles lancés avant ce délai affichaient `health: starting`) |
| Version | `{"data":{"version":"0.2.2"},"meta":{"envelope":1,"version":"0.2.2"}}` |
| Dossier des sauvegardes | Seconde sauvegarde avec le nouveau `backup.sh` à 14:11:02 : `21 sauvegardes conservées` ; `sudo ls -t /srv/backups/courrier` : `courrier-20261027-1411`, `-1405`, `-0200`. Même dossier qu'avant. Sans `sudo`, `ls` répond `Permission denied` (dossier de root) : la commande des notes de la 0.2.2 est à corriger dans la 0.2.3 |
| Liste de contrôle à l'écran | 3 points sur 3 conformes : `v0.2.2` au bas du menu ; `AC-2026-000001` (annulé) à `AC-2026-000005` présents avec leurs trombones (1, 2, 1, 1) ; fiche de `AC-2026-000004` avec ses deux fichiers lisibles ; écran « À enregistrer » affiché, file vide. Registre du CPAS et `id -u` non contrôlés |
| Dépôt GitHub | Dépôt créé à la main le 27/10/2026 dans l'organisation (public, description « Exercice de formation, non destiné à la production ») ; l'option « Add README » avait été activée à la création, d'où un premier commit `fddd7e0` écrasé par `git push -u origin main --force` (commit `fa27fa9`, 139 fichiers) ; étiquette `v0.2.2` poussée ; travail « tests » #1 vert en 1 min 47 s ; publication `v0.2.2` immuable (« Latest ») avec `courrier-v0_2_2.tar.gz`, empreinte `sha256:b9597d1e822c…` |
| Constats | Dependabot a ouvert deux demandes de fusion (#1 `@vitest/mocker` et `vitest`, #2 `vite`) et CodeQL s'est configuré tout seul ; l'onglet « Security and quality » affiche 38 signalements : 0 secret, 28 Dependabot (10 hautes sur `multer`, 15 sur `vite`, `launch-editor`, `vitest`, `esbuild`), 10 CodeQL sur `pieces.js` ; rien n'est fermé |
| Protection de `main` | Règle `protection-main` créée et active : demande de fusion, travail « tests » obligatoire, suppression et `--force` interdits, liste de contournement vide, cible `main` |

## 41. Version 0.2.1, déployée le 20/10/2026, recettée le 27/10/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_1.tar.gz`, 1 439 023 octets, identique au fichier livré |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 12 sauvegardes conservées.` à 19:24:52 |
| Construction | `docker compose build` : 30 étapes sur 30, sans erreur ; 19:27:09 à 19:32:30, soit 5 min 21 s (315,2 s). Les `npm ci` sont rejoués parce que le numéro de version change `package.json` ; création d'`appuser` et `openssl` réutilisés |
| Démarrage | `courrier-api Healthy` en 63,0 s, `courrier-web Started` en 54,9 s |
| Version et compte | `{"data":{"version":"0.2.1"},"meta":{"envelope":1,"version":"0.2.1"}}` ; `id -u` = `10001` |
| Liste de contrôle à l'écran (27/10/2026) | 6 points sur 6 conformes : version et données conservées ; TIFF glissé refusé avec « Fichier TIFF refusé : réglez le copieur pour produire des PDF. » ; enregistrement depuis la file (`AC-2026-000004`, puis `AC-2026-000005`) et grande barre verte effacée au dépôt suivant ; trombone de `AC-2026-000004` passé à « 2 » sans rechargement ; onglet « Issues » de Chrome à 0 erreur et 0 avertissement (20 remarques d'information, écart E23) ; mention « Valeur livrée » présente après enregistrement |

## 42. Version 0.2.0, déployée le 20/10/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_2_0.tar.gz`, 1 432 687 octets, identique au fichier livré |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 10 sauvegardes conservées.` à 15:34:59 |
| Construction | `docker compose build --no-cache` : 30 étapes sur 30, sans erreur ; 15:36:44 à 15:48:03, soit 11 min 19 s (673,5 s) ; étape `addgroup ... appuser` passée ; interface construite en 107,1 s |
| Arrêt du serveur | `Container courrier-api Stopped` |
| Propriétaire du volume | `chown -R 10001:10001 /app/data` sans message ; `ls -ln` : `app.db` (184 320 octets) en `10001 10001` |
| Démarrage | `courrier-api Healthy` en 90,9 s, `courrier-web Started` en 92,6 s ; deux conteneurs `Up (healthy)` ; ports 8450 et 8090 inchangés |
| Version et compte | `{"data":{"version":"0.2.0"},"meta":{"envelope":1,"version":"0.2.0"}}` ; `id -u` = `10001` |
| Journal du serveur | `[DB] Migration 005_pieces_consultations appliquée`, `[APP] API 0.2.0 sur le port 3001`, aucune erreur |
| Fichiers dans la sauvegarde | `sauvegarde terminée, 11 sauvegardes conservées.` à 16:01:11 ; `data/pieces/2026/10/b801c9216d262cec1c316f9a098d930b.pdf` présent dans l'archive |
| Liste de contrôle à l'écran | 12 points conformes sur 13 : version et menus, données conservées, aperçu PDF lisible dans Chrome, enregistrement depuis la file (`AC-2026-000003`), rejet avec motif, registre et fiche (téléchargement de 668 octets, identique), ajout d'un fichier à `AC-2026-000002`, journal de l'auditeur, taille maximale réglable (refus à 1 Mo), néerlandais, thème sombre, affichage étroit (501 px). Non conforme : point 5 (TIFF écarté sans message). Relevé en marge du point 8 : trombone du registre non mis à jour sans F5. Console : huit signalements d'étiquettes. Corrigés en 0.2.1 |
| Comptes | « Test Auditeur » (AC · Auditeur) créé pour le point 9, puis désactivé ; son mot de passe est passé dans la conversation |

## 43. Version 0.1.1, déployée le 20/10/2026

| Étape | Résultat relevé |
| --- | --- |
| Archive | `courrier-v0_1_1.tar.gz`, 1 045 070 octets, identique au fichier livré |
| Sauvegarde avant mise à jour | `sauvegarde terminée, 9 sauvegardes conservées` à 11:25:37 : la tâche quotidienne tourne depuis le 14/10/2026 |
| Construction | 28 étapes sur 28, sans erreur ; 11:27:30 à 11:39:51, soit 12 min 21 s (739,8 s) ; interface construite en 133 s |
| Script d'atelier | `2 paramètres, 0 services, 0 types, 0 contacts ajoutés ; 21 services mis à jour` |
| Démarrage | `courrier-api Healthy` en 136,4 s, `courrier-web Started` |
| État | Deux conteneurs `Up (healthy)`, recréés |
| Version | `{"data":{"version":"0.1.1"},"meta":{"envelope":1,"version":"0.1.1"}}` |
| Liste de contrôle à l'écran | 8 points sur 8 conformes : onglet « Courrier » et « Briefwisseling », nom de l'administration sur deux lignes, v0.1.1, cadre « Entités », services sans « NL à valider » avec RD et SCAD renommés, seul « Fermer » après création d'un compte, menu mis à jour sans F5, « Inkomende post » entier, données conservées |
| Comptes | « Version Essai » créé pour le test, puis désactivé |

## 44. Version 0.1.0, installée le 13/10/2026

| Étape | Résultat relevé |
| --- | --- |
| Ports | 8450 et 8090 libres côté Docker et côté hôte (contrôle manuel puis `verifier-ports.sh`) |
| `.env` | Sept variables créées par commande, droits 600 |
| Construction | 28 étapes sur 28 ; 16:25:31 à 16:34:11, soit 8 min 40 s (514,6 s) |
| Script d'atelier | Réseau et volumes créés ; migrations 001 à 004 ; entités et registres de référence ; `2 paramètres, 24 services, 15 types, 6 contacts ajoutés` |
| Démarrage | `courrier-api Healthy` en 35,9 s, `courrier-web Started` |
| Version et compte du serveur | `0.1.0` ; `id -u` = 1000 |
| Premier administrateur | Créé par l'écran d'installation ; rôle AC · Secrétariat ajouté ensuite |
| Liste de contrôle à l'écran | Enregistrement `AC-2026-000001`, recherche, fiche, annulation avec motif, `AC-2026-000002` avec nouveau contact, cloisonnement (compte CPAS sans accès à l'AC), néerlandais et `CPAS-2026-000001`, affichage mobile : tout conforme |
| Sauvegarde | Tâche DSM « Sauvegarde courrier » créée, quotidienne à 02:00, utilisateur root ; premier lancement manuel « Normal (0) », fichier `courrier-20261013-1715.tar.gz` de 9 423 octets |
| Défauts relevés | Six défauts d'affichage, corrigés en 0.1.1 |
| Comptes | « CPAS Test » créé pour le cloisonnement, désactivé ensuite |
| Constats hors application | Notification par courriel de DSM en panne (jeton Gmail) ; tâches de PILOT désactivées dans le Planificateur, laissées telles quelles |

Installation de la 0.4.1 le 24/11/2026 : empreinte SHA-256 `018c632e…02d8cf` identique sur le PC et sur NIXUS, taille 3 221 757 octets, sauvegarde (44 conservées), construction sans `--no-cache` en 2 min 23 s, `courrier-api` Healthy en 60,6 s, `[APP] API 0.4.1`. Aucune ligne de migration au démarrage : la 010 était déjà en base (`schema_migrations`, 17/11/2026 19:01 UTC). Retour arrière : l'archive 0.4.0, sans restauration de la base.

Recette par script sur NIXUS le 24/11/2026 : `recette.mjs` 38 contrôles conformes (après correction du script, qui ouvrait en tête du registre un courrier annulé laissé par une recette précédente : correction faite sur le PC, à verser en 0.5.0, E74) ; `recette-faq.mjs` 5 ; `recette-agent.mjs` 69 ; `recette-e55.mjs` (nouveau, à verser en 0.5.0) 37, dont la prise en charge sans agent nommé à l'écran, avec agent nommé, par le responsable, et le refus aux autres services ; aucune remarque de Chrome sur 13 écrans et fenêtres ; sept comptes de test désactivés et quatre courriers fictifs annulés par les scripts. Il reste la recette à la main avec l'utilisatrice clé.

Publiée le 24/11/2026 : branche `version/v0.4.1`, demande de fusion n° 11 (commit `dd22620`), quatre contrôles verts (`tests` en 2 min 7 s, CodeQL sans alerte nouvelle), fusion `bb5e03c`, étiquette `v0.4.1`, publication avec l'archive installée ; empreinte SHA-256 `018c632e…02d8cf` identique sur le PC, sur NIXUS et sur GitHub. La 0.4.0 avait été publiée le 17/11/2026 (demande de fusion n° 10, fusion `4533ec5`, étiquette `v0.4.0`).
