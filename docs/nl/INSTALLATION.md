# Installatie

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

Van de lege server tot het eerste scherm. Deze procedure geldt voor elk lokaal bestuur: niets erin is eigen aan één bestuur. De adressen, poorten en mappen zijn voorbeelden; vervang ze door de uwe. Om een al geïnstalleerde instantie bij te werken, zie `EXPLOITATION.md`.

## Wat nodig is

| Element | Vereiste |
| --- | --- |
| Server | Linux met Docker en Docker Compose; SSH-toegang met `sudo` |
| Netwerk | Twee vrije poorten, één voor HTTPS en één voor HTTP; de werkpost van de agenten moet de HTTPS-poort bereiken |
| Archief | `courrier-vX_Y_Z.tar.gz`, met zijn grootte en zijn SHA-256-vingerafdruk, vermeld in de leveringsnota's |
| Back-up | Een map buiten de map van de toepassing, en een manier om elke dag een taak te starten |

De server heeft geen internet nodig zodra de images gebouwd zijn. Geen enkele externe dienst wordt opgeroepen zolang de beheerder de Microsoft-aanmelding, de mailserver of de ophaling niet heeft ingesteld.

## Stappen

Alle commando's worden op de server getypt, in een SSH-sessie, één per keer. Lees het resultaat voor u naar het volgende gaat.

| # | Commando | Verwacht resultaat |
| --- | --- | --- |
| 1 | `sudo mkdir -p /srv/docker/courrier` en daarna `cd /srv/docker/courrier` | De prompt toont de map |
| 2 | Het archief in deze map zetten, daarna `sha256sum courrier-vX_Y_Z.tar.gz` | De vingerafdruk uit de leveringsnota's |
| 3 | `sudo tar xzf courrier-vX_Y_Z.tar.gz --strip-components=1` | Geen bericht |
| 4 | `ls` | `backend`, `frontend`, `docs`, `docker-compose.yml`, `backup.sh`, `verifier-ports.sh` |
| 5 | `sudo sh verifier-ports.sh 8450 8090` | Elke poort "LIBRE" (vrij) |
| 6 | `.env` aanmaken (commando hieronder) | Geen bericht: de geheimen worden niet getoond |
| 7 | `sudo chmod 600 .env` | Geen bericht |
| 8 | `sudo sh -c 'date; docker compose build; date'` | Geen regel `ERROR`; enkele minuten |
| 9 | `sudo docker compose up -d` | `courrier-api` gezond, `courrier-web` gestart |
| 10 | `sudo docker compose ps` | Twee containers actief |
| 11 | `curl -sk https://localhost:8450/api/version` | Het versienummer van het archief |
| 12 | `sudo docker compose exec backend id -u` | `10001` |

Het commando van stap 6 maakt het bestand `.env` aan met twee willekeurige geheimen, zonder ze ooit te tonen:

```
printf 'APP_NAME=%s\nHTTPS_PORT=%s\nHTTP_PORT=%s\nPUBLIC_HOST=%s\nAPP_ENVIRONMENT=%s\nJWT_SECRET=%s\nCONFIG_ENC_KEY=%s\n' courrier 8450 8090 192.0.2.10 production "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" | sudo tee .env > /dev/null
```

## Variabelen van het bestand .env

| Variabele | Rol |
| --- | --- |
| `APP_NAME` | Naam van het Compose-project en prefix van de containers |
| `HTTPS_PORT`, `HTTP_PORT` | Gepubliceerde poorten; de HTTP-poort leidt alleen om naar HTTPS |
| `PUBLIC_HOST` | Naam of adres van de server, voor het certificaat |
| `APP_ENVIRONMENT` | `acceptance` of `production`; fictieve gegevens worden in productie geweigerd |
| `JWT_SECRET`, `CONFIG_ENC_KEY` | Geheimen aangemaakt bij de installatie; `CONFIG_ENC_KEY` versleutelt de geheimen die in de beheerschermen worden ingevoerd |
| `DB_ENGINE`, `COMPOSE_PROFILES`, `PG_PASSWORD` | Leeg zolang de databank niet op PostgreSQL staat |
| `LOGIN_RATE_MAX` | Leeg; verhoogt de aanmeldlimiet alleen op een acceptatie-instantie |

Het bestand `.env` wordt nooit opnieuw aangemaakt: wie `CONFIG_ENC_KEY` verliest, maakt de in de beheerschermen ingevoerde geheimen onleesbaar, en ze moeten dan opnieuw worden ingevoerd. Bewaar een kopie in de wachtwoordkluis van de IT-dienst.

## Eerste scherm

1. Open in een browser `https://192.0.2.10:8450`. Het certificaat is zelfondertekend: aanvaard het, of vervang het (zie `EXPLOITATION.md`).
2. Het installatiescherm maakt de eerste beheerder aan. Het verschijnt maar één keer, op een databank zonder account.
3. Controleer in "Entiteiten en registers" de namen van de entiteiten en de prefixen van de registers. Een prefix kan niet meer worden gewijzigd na het eerste toegekende nummer.
4. Maak de diensten en de brieftypes aan. De diensten kunnen ook uit een bestand worden geladen, via "Import".
5. Maak de accounts aan, met de hand of via "Import", en geef elk account zijn rol per entiteit. De beheerder leest de post niet: geef uzelf een secretariaatsrol als u post moet lezen.
6. Stel in "Parameters" de naam van het bestuur in en daarna, als u ze gebruikt, de Microsoft-aanmelding (`SSO.md`), de uitgaande mailserver en de ophaling.

## Dagelijkse back-up

Maak een geplande taak op de server aan, elke dag gestart door `root`: `bash /srv/docker/courrier/backup.sh`. Start ze een eerste keer met de hand en controleer dat er een archief verschijnt in `/srv/backups/courrier`. Het script bewaart dertig dagen. Controleer ook dat de server iemand verwittigt wanneer de taak mislukt.

## Voor er echte gegevens in komen

- De databank staat op PostgreSQL 16 (overschakeling beschreven in `EXPLOITATION.md`).
- Er is op deze server een herstel gespeeld, en de datum ervan is genoteerd.
- `APP_ENVIRONMENT` is `production` en `LOGIN_RATE_MAX` is leeg.
- Het certificaat is ondertekend door een autoriteit die de werkposten herkennen.
- De effectbeoordeling is gemaakt met de functionaris voor gegevensbescherming, en de bewaartermijnen zijn ingesteld (`RETENTION.md`).
