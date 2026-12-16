# Installation

The French version prevails; this translation is to be proofread.

From an empty server to the first screen. This procedure applies to any local authority: nothing in it is specific to one administration. Addresses, ports and folders are examples; replace them with yours. To update an instance that is already installed, see `EXPLOITATION.md`.

## What you need

| Item | Requirement |
| --- | --- |
| Server | Linux with Docker and Docker Compose; SSH access with `sudo` |
| Network | Two free ports, one for HTTPS and one for HTTP; the agents' workstations must reach the HTTPS port |
| Archive | `courrier-vX_Y_Z.tar.gz`, with its size and SHA-256 fingerprint, given in the delivery notes |
| Backup | A folder outside the application folder, and a way to run a task every day |

The server does not need the Internet once the images are built. No external service is called as long as the administrator has not configured the Microsoft sign-in, the mail server or the mail collection.

## Steps

All commands are typed on the server, in an SSH session, one at a time. Read the result before moving on to the next.

| # | Command | Expected result |
| --- | --- | --- |
| 1 | `sudo mkdir -p /srv/docker/courrier` then `cd /srv/docker/courrier` | The prompt shows the folder |
| 2 | Put the archive in this folder, then `sha256sum courrier-vX_Y_Z.tar.gz` | The fingerprint of the delivery notes |
| 3 | `sudo tar xzf courrier-vX_Y_Z.tar.gz --strip-components=1` | No message |
| 4 | `ls` | `backend`, `frontend`, `docs`, `docker-compose.yml`, `backup.sh`, `verifier-ports.sh` |
| 5 | `sudo sh verifier-ports.sh 8450 8090` | Each port "LIBRE" (free) |
| 6 | Create `.env` (command below) | No message: the secrets are not displayed |
| 7 | `sudo chmod 600 .env` | No message |
| 8 | `sudo sh -c 'date; docker compose build; date'` | No `ERROR` line; a few minutes |
| 9 | `sudo docker compose up -d` | `courrier-api` healthy, `courrier-web` started |
| 10 | `sudo docker compose ps` | Two containers running |
| 11 | `curl -sk https://localhost:8450/api/version` | The version number of the archive |
| 12 | `sudo docker compose exec backend id -u` | `10001` |

The command of step 6 creates the `.env` file with two random secrets, without ever showing them:

```
printf 'APP_NAME=%s\nHTTPS_PORT=%s\nHTTP_PORT=%s\nPUBLIC_HOST=%s\nAPP_ENVIRONMENT=%s\nJWT_SECRET=%s\nCONFIG_ENC_KEY=%s\n' courrier 8450 8090 192.0.2.10 production "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" | sudo tee .env > /dev/null
```

## Variables of the .env file

| Variable | Role |
| --- | --- |
| `APP_NAME` | Name of the Compose project and prefix of the containers |
| `HTTPS_PORT`, `HTTP_PORT` | Published ports; the HTTP port only redirects to HTTPS |
| `PUBLIC_HOST` | Name or address of the server, for the certificate |
| `APP_ENVIRONMENT` | `acceptance` or `production`; fictitious data is refused in production |
| `JWT_SECRET`, `CONFIG_ENC_KEY` | Secrets created at installation; `CONFIG_ENC_KEY` encrypts the secrets entered in the administration screens |
| `DB_ENGINE`, `COMPOSE_PROFILES`, `PG_PASSWORD` | Empty as long as the database is not on PostgreSQL |
| `LOGIN_RATE_MAX` | Empty; raises the sign-in limit on an acceptance instance only |

The `.env` file is never recreated: losing `CONFIG_ENC_KEY` makes the secrets entered in the administration screens unreadable, and they must then be entered again. Keep a copy in the IT department's password vault.

## First screen

1. In a browser, open `https://192.0.2.10:8450`. The certificate is self-signed: accept it, or replace it (see `EXPLOITATION.md`).
2. The installation screen creates the first administrator. It appears only once, on a database without any account.
3. In "Entities and registers", check the names of the entities and the prefixes of the registers. A prefix can no longer be changed after the first number has been assigned.
4. Create the departments and the mail types. Departments can also be loaded from a file, through "Import".
5. Create the accounts, by hand or through "Import", and give each one its role per entity. The administrator does not read the mail: give yourself a secretariat role if you must read some.
6. In "Parameters", set the name of the administration, then, if you use them, the Microsoft sign-in (`SSO.md`), the outgoing mail server and the mail collection.

## Daily backup

Create a scheduled task on the server, run by `root` every day: `bash /srv/docker/courrier/backup.sh`. Run it once by hand and check that an archive appears in `/srv/backups/courrier`. The script keeps thirty days. Also check that the server warns someone when the task fails.

## Before putting real data in it

- The database is on PostgreSQL 16 (switch described in `EXPLOITATION.md`).
- A restore has been played on this server, and its date is noted.
- `APP_ENVIRONMENT` is `production` and `LOGIN_RATE_MAX` is empty.
- The certificate is signed by an authority that the workstations recognise.
- The impact assessment has been made with the data protection officer, and the retention periods are set (`RETENTION.md`).
