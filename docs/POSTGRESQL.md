# Base PostgreSQL 16 — pont, essais, bascule et retour arrière

Version 0.6.0. Document de référence du passage de la maquette (sql.js, fichier `app.db`) à PostgreSQL 16, exigé par le standard
(section 5) avant toute donnée réelle (étape 8 du planning). Écart E85 : le pont de PILOT (`pg-handle.js`, version 1.54) est introuvable ; un pont équivalent a été écrit pour l'application. **La bascule d'une instance demande
l'accord écrit de Renaud Ziegler.** Sans cet accord, l'instance reste sur sql.js : la version 0.6.0 s'installe sans rien changer au moteur.

## 1. Ce qui a été construit

| Fichier | Rôle |
| --- | --- |
| `backend/src/pg-translate.js` | Traduit le SQL de l'application (dialecte SQLite) en SQL PostgreSQL : `datetime('now')`, intervalles, `INSERT OR IGNORE`, clés auto-incrémentées, e-mail insensible à la casse (`CITEXT`), `GLOB`, recherche sans casse (`ILIKE`), paramètres `?` → `$1`. Jamais de réécriture dans un littéral ; une construction inconnue est refusée par PostgreSQL, jamais devinée. |
| `backend/src/pg-worker.js` | Fil d'exécution qui possède l'unique connexion `pg` ; réessaie la connexion au démarrage (conteneur de base pas encore prêt) pendant une minute au plus. |
| `backend/src/pg-handle.js` | Même interface que la couche sql.js (`prepare().run/get/all`, `exec`, `transaction`) : le code applicatif n'a pas changé. Messages d'erreur de contrainte identiques à ceux de la maquette. |
| `backend/scripts/sqlite-vers-postgres.js` | Copie une fois, à la bascule, tout le fichier `app.db` vers PostgreSQL, en une transaction, avec contrôle du nombre de lignes et recalage des compteurs. Refuse une cible déjà remplie et une source pas à jour. |
| `docker-compose.yml` | Service `db` (`postgres:16.15-alpine3.23`), dans le profil `postgres` : il ne démarre que si `.env` contient `COMPOSE_PROFILES=postgres`. Port jamais publié. Volume `pg-data`. |
| `backup.sh` | Ajoute un vidage `pg_dump -Fc` quotidien quand le conteneur `courrier-db` tourne. |

Choix assumés, à connaître :

- **Une seule connexion**, et le fil principal attend chaque requête, exactement comme avec sql.js : même comportement, même ordre
  d'exécution. Suffisant pour l'usage de l'AC et du CPAS ; une montée en charge importante demanderait un pool, donc une réécriture
  asynchrone de la couche de données.
- Les dates restent du texte UTC `AAAA-MM-JJ HH:MM:SS`, comme dans la maquette.
- Le tri alphabétique suit la collation `C.UTF-8` choisie à la création de la base (identique pour tous).
- **Ordre des jointures (0.11.5, action 91).** La connexion règle `join_collapse_limit` à 4 (8 par défaut). La liste et la fiche du
  courrier joignent 13 tables : avec la valeur par défaut, PostgreSQL passait 28 ms à chercher l'ordre des jointures pour 1 ms
  d'exécution (atelier, 17/12/2026), et une bannette vide répondait en 100 ms sur NIXUS. Avec 4, il réordonne encore les quatre
  premières tables (courrier, entité, expéditeur, type) et garde l'ordre écrit des suivantes, des recherches de noms par clé : 2 ms de
  planification, même exécution sur 51 520 courriers fictifs. Avec 1 (aucun réordonnancement), la recherche par texte s'exécutait plus
  lentement. Une requête nouvelle qui joint beaucoup de tables s'écrit donc table principale d'abord.
- **Index du registre (0.11.5, migration `026_ordre_registre`).** Index `(year, seq, id)` sur `mails`, dans l'ordre du tri par défaut du
  registre et des bannettes, lu dans les deux sens. Sur 51 520 courriers fictifs : « À attribuer » 125 ms → 1 ms d'exécution, registre
  de 200 lignes 406 ms → 3 ms, recherche globale 132 ms → 4 ms.
- **Bannette sans objet (0.11.5).** Une bannette qui ne concerne la personne dans aucune entité (« Mon service » pour le secrétariat)
  répond vide sans interroger la base.

## 2. Preuves (mesurées le 25/11/2026 sur PostgreSQL 16.15 réel, pilote `pg` 8.23.1)

- Suite serveur complète rejouée sur PostgreSQL (`DB_ENGINE=postgres npm test`) : **340 tests sur 340 réussis**, comme sur sql.js.
- Essais du pont (`tests/postgres.test.js`) : traducteur, synchronisme, clés, nombres, valeurs piégées (jamais exécutées), messages
  de contrainte, transactions (validation, annulation, imbrication), `CITEXT`, `ILIKE`, dates UTC, isolement des schémas.
- Essais de la copie (`tests/sqlite-vers-postgres.test.js`) : une vraie base remplie par l'application est copiée ; l'application
  redémarrée sur PostgreSQL accepte le même mot de passe, retrouve les mêmes numéros et continue la numérotation sans trou ni doublon.
- **Non vérifié ici** : le fonctionnement dans Docker sur NIXUS (ni Docker ni NIXUS ne sont joignables depuis l'atelier) ; la tenue en
  charge ; Node 20 (l'image) — les essais ont tourné sous Node 22.

Pour rejouer les essais sur un poste de développement : un PostgreSQL 16 joignable, puis
`DB_ENGINE=postgres DATABASE_URL=postgres://utilisateur:motdepasse@hôte:port/base npm test` dans `backend`
(un schéma neuf par fichier d'essai, supprimé à la fin).

## 3. Bascule d'une instance (après accord écrit de Renaud)

Toutes les commandes se tapent **sur NIXUS, dans la session SSH**, dossier `/srv/docker/courrier`, une à la fois, en lisant le
résultat avant la suivante. La version installée doit déjà être la 0.6.0 et avoir démarré au moins une fois sur sql.js (migrations
012 à 015 appliquées au fichier `app.db`).

1. Sauvegarde complète (résultat attendu : « sauvegarde terminée ») :
   `sudo sh backup.sh`
2. Arrêt de l'API seule (résultat attendu : `Container courrier-api Stopped`) :
   `sudo docker compose stop backend`
3. Mot de passe de la base, ajouté à `.env` sans jamais l'afficher (aucun résultat affiché) :
   `printf 'PG_PASSWORD=%s\n' "$(openssl rand -hex 32)" | sudo tee -a .env > /dev/null`
4. Profil et moteur (aucun résultat affiché) :
   `printf 'COMPOSE_PROFILES=postgres\nDB_ENGINE=postgres\n' | sudo tee -a .env > /dev/null`
5. Démarrage de la base seule (résultat attendu : `Container courrier-db Started`), puis attendre l'état `healthy` :
   `sudo docker compose up -d db` puis `sudo docker compose ps db`
6. Copie du fichier vers PostgreSQL, dans un conteneur de l'API à usage unique (résultat attendu :
   « [COPIE] … lignes copiées et vérifiées (comptes : …, courriers : …, contacts : …) ») :
   `sudo docker compose run --rm --no-deps backend node scripts/sqlite-vers-postgres.js /app/data/app.db`
7. Démarrage de l'API sur PostgreSQL (résultat attendu : `courrier-api` à l'état `healthy` ; le journal montre « [DB] Moteur : PostgreSQL ») :
   `sudo docker compose up -d backend` puis `sudo docker compose logs --tail 20 backend`
8. Recette par scripts depuis le PC (recette.mjs et suivants), comme à chaque version.

Le fichier `app.db` reste en place, intact : il est la sauvegarde de l'état d'avant la bascule.

## 4. Retour arrière

Si la recette échoue : sur NIXUS, retirer de `.env` les lignes `DB_ENGINE=postgres` et `COMPOSE_PROFILES=postgres`, puis
`sudo docker compose up -d backend`. L'API repart sur le fichier `app.db` d'avant la bascule. Tout ce qui a été saisi pendant l'essai
sur PostgreSQL est alors perdu pour l'application (le vidage `pg_dump` du jour le conserve). Le conteneur `courrier-db` peut ensuite être
arrêté : `sudo docker compose stop db`.

## 5. Restauration d'un vidage PostgreSQL

API arrêtée, base démarrée : `sudo docker exec -i courrier-db pg_restore -U courrier -d courrier --clean --if-exists < /chemin/du/vidage.dump`.
