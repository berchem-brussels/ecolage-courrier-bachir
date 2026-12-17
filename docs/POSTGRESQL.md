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
- **Recherche de l'expéditeur par sous-requête (0.11.6, E64).** La recherche par texte du registre, des bannettes et de l'en-tête cherche
  le nom de l'expéditeur dans `contacts` par `m.sender_contact_id IN (SELECT … FROM contacts …)`, et non sur les colonnes du contact
  joint. Écrite sur le contact joint, la condition mêlait la jointure et la recherche : quand peu de courriers répondaient, PostgreSQL
  relisait les 5 000 contacts pour chaque courrier (numéro exact : 11,6 s sur 100 000 courriers fictifs ; 0,3 s après).
- **Page choisie sur les identifiants (0.11.6, E64).** Une liste choisit d'abord les identifiants de sa page (tri, filtres, `LIMIT` et
  `OFFSET`), puis lit leurs lignes complètes par `m.id IN (…)` et les remet dans le même ordre. En une seule requête, chaque ligne
  sautée par `OFFSET` calculait ses colonnes (nombre de pièces, transferts) : 1,5 s pour la page qui commence à la 50 000e ligne ;
  0,1 s après.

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

## 6. Volume de 100 000 courriers fictifs (0.11.6, E64, CN-005)

`backend/scripts/volume-fictif.js` remplit une base PostgreSQL **à part** de courriers fictifs, puis mesure les écrans sur ce volume.
Il refuse la production, un autre moteur que PostgreSQL, toute base dont le nom ne finit pas par `_volume`, et une base qui contient
déjà du courrier : la base d'une instance n'est jamais visée.

```
createdb courrier_volume
cd backend
DB_ENGINE=postgres DATABASE_URL=postgres://utilisateur:motdepasse@hôte:port/courrier_volume VOLUME_DIR=/tmp/volume node scripts/volume-fictif.js remplir 100000
DB_ENGINE=postgres DATABASE_URL=postgres://utilisateur:motdepasse@hôte:port/courrier_volume VOLUME_DIR=/tmp/volume node scripts/volume-fictif.js mesurer rapport.txt
```

- **Remplir** : 300 courriers modèles passent par l'API, comme à l'écran (enregistrement avec un PDF fictif pour un tiers d'entre eux,
  attribution, copies, prise en charge, commentaire, clôture, consultation), avec 16 services, 10 types à délai, 40 contacts et
  18 comptes fictifs. PostgreSQL les recopie ensuite jusqu'au nombre demandé, sur sept années, avec leurs lignes liées (attributions,
  copies, historique, commentaires, pièces, consultations ; ni notifications, ni favoris, ni courriels relevés), des numéros suivis par
  registre et par année et 5 000 contacts ; les fichiers des pièces recopiées sont des liens vers ceux des modèles ; les compteurs des
  registres suivent le plus grand numéro. 100 000 courriers en une minute dans l'atelier.
- **Mesurer** : sept essais par requête après un premier appel non compté, pour le secrétariat de l'AC et pour un agent ; seuils de
  CN-005 (bannette et écran sous 1 s, pièce sous 2 s), 5 s pour les statistiques de sept ans et 10 s pour l'export d'une année.
  `VOLUME_FILTRE` restreint la mesure aux lignes dont le libellé répond à l'expression donnée.
- Le script lance l'application dans son propre processus, sur `127.0.0.1` et un port libre, avec la limite de débit des essais ;
  les comptes fictifs reçoivent un mot de passe aléatoire gardé en mémoire, jamais écrit.
- Essais : `tests/volume.test.js` (garde-fous ; base `…_volume` créée, remplie de 800 courriers, contrôlée, mesurée et supprimée ;
  ignoré, en le disant, sans PostgreSQL ou sans droit de créer une base).

Mesure du 17/12/2026 dans l'atelier (PostgreSQL 16.15, deux processeurs, 100 000 courriers dont 80 000 à l'AC, 33 234 pièces) :

| Requête | 0.11.5 : médiane / maximum | 0.11.6 : médiane / maximum | Seuil |
| --- | --- | --- | --- |
| Compteurs des bannettes (secrétariat ; agent) | 19 / 20 ms ; 116 / 121 ms | 16 / 20 ms ; 95 / 96 ms | 1 s |
| Bannette « À attribuer » (13 334 courriers) | 28 / 37 ms | 22 / 24 ms | 1 s |
| Bannettes de l'agent (« Mon service », « Moi », « En copie », « Clos ») | 20 à 68 ms | 22 à 51 ms | 1 s |
| Registre, 200 premières lignes | 46 / 56 ms | 43 / 56 ms | 1 s |
| Registre, 200 lignes à la 50 000e | **1 456 / 1 512 ms** | 102 / 107 ms | 1 s |
| Registre filtré sur une année ; trié par expéditeur | 26 / 33 ms ; 40 / 44 ms | 25 / 28 ms ; 41 / 52 ms | 1 s |
| Registre, recherche d'un mot (5 001 courriers) | 590 / 644 ms | 196 / 203 ms | 1 s |
| Registre, recherche d'un numéro exact | **11 631 / 13 008 ms** | 340 / 353 ms | 1 s |
| Recherche globale (secrétariat ; agent) | 370 / 429 ms ; 279 / 396 ms | 50 / 56 ms ; 35 / 39 ms | 1 s |
| Courriers en retard (57 068) | 79 / 82 ms | 61 / 65 ms | 1 s |
| Tableau de bord (secrétariat ; agent) | 143 / 152 ms ; 255 / 307 ms | 87 / 91 ms ; 194 / 215 ms | 1 s |
| Statistiques d'une année par service ; de sept ans par mois | 282 / 296 ms ; 489 / 507 ms | 195 / 270 ms ; 434 / 504 ms | 1 s ; 5 s |
| Fiche d'un courrier (récent ; ancien) | 20 / 24 ms ; 22 / 25 ms | 16 / 21 ms ; 14 / 19 ms | 1 s |
| Ouverture d'une pièce (PDF) | 6 / 8 ms | 6 / 10 ms | 2 s |
| Historique du contact le plus chargé (29 courriers) | 14 / 17 ms | 11 / 16 ms | 1 s |
| Export Excel d'une année du registre (11 280 lignes) | 2 872 / 3 172 ms | 2 472 / 2 513 ms | 10 s |

Bilan : 24 requêtes sur 26 sous leur seuil avec la 0.11.5, 26 sur 26 avec la 0.11.6. Ces temps sont ceux de l'atelier : ils mesurent
l'application et ses requêtes à volume réel, pas les disques de NIXUS, dont les écritures suivent la charge du moment (E128). La même
mesure sur NIXUS demande une base à part sur l'instance, que `courrier-deploy` ne sait pas encore créer.
