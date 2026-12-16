# Installation

Du serveur vide au premier écran. Cette procédure vaut pour tout pouvoir local : rien n'y est propre à une administration. Les adresses, ports et dossiers sont des exemples ; remplacez-les par les vôtres. Pour mettre à jour une instance déjà installée, voyez `EXPLOITATION.md`.

## Ce qu'il faut

| Élément | Exigence |
| --- | --- |
| Serveur | Linux avec Docker et Docker Compose ; accès SSH avec `sudo` |
| Réseau | Deux ports libres, un pour HTTPS et un pour HTTP ; le poste des agents doit atteindre le port HTTPS |
| Archive | `courrier-vX_Y_Z.tar.gz`, avec sa taille et son empreinte SHA-256, données dans les notes de livraison |
| Sauvegarde | Un dossier hors du dossier de l'application, et de quoi lancer une tâche chaque jour |

Le serveur n'a pas besoin d'Internet après la construction des images. Aucun service extérieur n'est appelé tant que l'administrateur n'a pas réglé la connexion Microsoft, la messagerie ou la relève.

## Étapes

Toutes les commandes se tapent sur le serveur, dans une session SSH, une à la fois. Lisez le résultat avant de passer à la suivante.

| # | Commande | Résultat attendu |
| --- | --- | --- |
| 1 | `sudo mkdir -p /srv/docker/courrier` puis `cd /srv/docker/courrier` | L'invite affiche le dossier |
| 2 | Déposer l'archive dans ce dossier, puis `sha256sum courrier-vX_Y_Z.tar.gz` | L'empreinte des notes de livraison |
| 3 | `sudo tar xzf courrier-vX_Y_Z.tar.gz --strip-components=1` | Aucun message |
| 4 | `ls` | `backend`, `frontend`, `docs`, `docker-compose.yml`, `backup.sh`, `verifier-ports.sh` |
| 5 | `sudo sh verifier-ports.sh 8450 8090` | Chaque port « LIBRE » |
| 6 | Créer `.env` (commande ci-dessous) | Aucun message : les secrets ne s'affichent pas |
| 7 | `sudo chmod 600 .env` | Aucun message |
| 8 | `sudo sh -c 'date; docker compose build; date'` | Aucune ligne `ERROR` ; quelques minutes |
| 9 | `sudo docker compose up -d` | `courrier-api` sain, `courrier-web` démarré |
| 10 | `sudo docker compose ps` | Deux conteneurs en marche |
| 11 | `curl -sk https://localhost:8450/api/version` | Le numéro de version de l'archive |
| 12 | `sudo docker compose exec backend id -u` | `10001` |

La commande de l'étape 6 crée le fichier `.env` avec deux secrets tirés au hasard, sans jamais les montrer :

```
printf 'APP_NAME=%s\nHTTPS_PORT=%s\nHTTP_PORT=%s\nPUBLIC_HOST=%s\nAPP_ENVIRONMENT=%s\nJWT_SECRET=%s\nCONFIG_ENC_KEY=%s\n' courrier 8450 8090 192.0.2.10 production "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" | sudo tee .env > /dev/null
```

## Variables du fichier .env

| Variable | Rôle |
| --- | --- |
| `APP_NAME` | Nom du projet Compose et préfixe des conteneurs |
| `HTTPS_PORT`, `HTTP_PORT` | Ports publiés ; le port HTTP ne fait que rediriger vers HTTPS |
| `PUBLIC_HOST` | Nom ou adresse du serveur, pour le certificat |
| `APP_ENVIRONMENT` | `acceptance` ou `production` ; les données fictives sont refusées en production |
| `JWT_SECRET`, `CONFIG_ENC_KEY` | Secrets créés à l'installation ; `CONFIG_ENC_KEY` chiffre les secrets saisis dans l'administration |
| `DB_ENGINE`, `COMPOSE_PROFILES`, `PG_PASSWORD` | Vides tant que la base n'est pas sur PostgreSQL |
| `LOGIN_RATE_MAX` | Vide ; relève la limite de connexion sur une instance d'acceptance seulement |

Le fichier `.env` ne se recrée jamais : perdre `CONFIG_ENC_KEY` rend illisibles les secrets saisis dans l'administration, et il faut alors les saisir à nouveau. Gardez-en une copie dans le coffre de mots de passe du service informatique.

## Premier écran

1. Dans un navigateur, ouvrez `https://192.0.2.10:8450`. Le certificat est auto-signé : acceptez-le, ou remplacez-le (voir `EXPLOITATION.md`).
2. L'écran d'installation crée le premier administrateur. Il ne s'affiche qu'une fois, sur une base sans compte.
3. Dans « Entités et registres », vérifiez les noms des entités et les préfixes des registres. Un préfixe ne se change plus après le premier numéro attribué.
4. Créez les services et les types de courrier. Les services se chargent aussi depuis un fichier, par « Import ».
5. Créez les comptes, à la main ou par « Import », et donnez à chacun son rôle par entité. L'administrateur ne lit pas le courrier : donnez-vous un rôle de secrétariat si vous devez en lire.
6. Dans « Paramètres », réglez le nom de l'administration, puis, si vous les utilisez, la connexion Microsoft (`SSO.md`), la messagerie sortante et la relève.

## Sauvegarde quotidienne

Créez une tâche planifiée du serveur, lancée par `root` chaque jour : `bash /srv/docker/courrier/backup.sh`. Lancez-la une première fois à la main et vérifiez qu'une archive apparaît dans `/srv/backups/courrier`. Le script garde trente jours. Vérifiez aussi que le serveur prévient quelqu'un quand la tâche échoue.

## Avant d'y mettre des données réelles

- La base est sur PostgreSQL 16 (bascule décrite dans `EXPLOITATION.md`).
- Une restauration a été jouée sur ce serveur, et sa date est notée.
- `APP_ENVIRONMENT` vaut `production` et `LOGIN_RATE_MAX` est vide.
- Le certificat est signé par une autorité que les postes reconnaissent.
- L'analyse d'impact est faite avec le délégué à la protection des données, et les durées de conservation sont réglées (`RETENTION.md`).
