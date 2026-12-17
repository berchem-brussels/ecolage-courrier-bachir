# Courrier

Versie 0.11.6 van 17/12/2026. Het Frans is de referentie; deze vertaling moet nog worden nagelezen. Webtoepassing voor het beheer van de inkomende en uitgaande post van twee entiteiten, het gemeentebestuur en het OCMW. Ze is gebouwd om het tot nu toe gebruikte markthulpmiddel te vervangen, en om door een ander lokaal bestuur te worden overgenomen. Licentie EUPL-1.2.

Deze repository is een opleidingsoefening. De toepassing draait op een acceptatie-instantie, met fictieve gegevens: ze is niet in productie. Wat nog moet gebeuren voor ze daar komt, staat in `ETAT.md`.

Nederlands: `docs/nl/README.md` · English: `docs/en/README.md`

## Wat de toepassing doet

- Inkomende post: bestanden uploaden en ophalen, registratie, nummering per register en per jaar, annulering met reden.
- Twee afgeschermde entiteiten, elk met haar registers, haar brieftypes en haar rollen; een brief die in de verkeerde entiteit ingeschreven is, wordt aan de andere overgedragen.
- Toewijzing aan een dienst en aan een agent, kopieën, postbakken, in behandeling nemen, commentaren, taken, afsluiten en heropenen.
- Drie vertrouwelijkheidsniveaus, waaronder de gesloten overhandigde omslag.
- Termijnen per type, feestdagen, herinneringen, escalaties, meldingen op het scherm en per e-mail.
- Visumcircuits, regels die het type en de dienst voorstellen.
- Uitgaande post: ontwerp, validatie, vertreknummer, pdf-brief, verzending, verzending in reeks, lijst voor postafgifte.
- Zoeken, opgeslagen filters, favorieten, exports, dashboard, statistieken.
- AVG-scherm: toegepaste bewaartermijnen, export van de gegevens van een persoon, raadplegingslogboek.
- Microsoft-aanmelding, gedocumenteerde API, MCP-connector voor een AI-assistent, toepassingstokens en webhooks voor de vaktoepassingen.
- Interface in het Frans en het Nederlands, menu eigen aan elke rol (per thema of per traject, met "Een scherm zoeken"), handleiding met stap-voor-stapparcours en hulp per scherm, melding van een gebrek vanuit elk scherm.

## Structuur van de repository

| Map | Inhoud |
| --- | --- |
| `backend/` | API: Node 20, Express 4, met de hand geschreven SQL; databank `sql.js` voor de maquette, PostgreSQL 16 voor echte gegevens |
| `frontend/` | Interface: React 18, Ant Design 5, TypeScript, gebouwd door Vite en geleverd door nginx |
| `docs/` | Technische documentatie in drie talen, functionele fiches, beveiligingslogboek, uitrollogboek |
| `docker-compose.yml`, `backup.sh`, `verifier-ports.sh` | Uitrol, dagelijkse back-up, controle van de poorten voor de installatie |
| `.github/workflows/ci.yml` | Suites die bij elke pull request opnieuw worden gespeeld |

## Documentatie

De technische documentatie wordt in het Frans bijgehouden in `docs/fr/`, in het Nederlands in `docs/nl/` en in het Engels in `docs/en/`. De Franse tekst is bepalend.

| Document | Inhoud |
| --- | --- |
| `ARCHITECTURE.md` | Containers, gegevens, lagen van de server, rollen, functionele domeinen |
| `REFERENCE.md` | Migraties, tabellen, routes, MCP-tools en parameters, door de code geschreven |
| `INSTALLATION.md` | Van de lege server tot het eerste scherm |
| `EXPLOITATION.md` | Geheimen, update, back-up, herstel, certificaat, PostgreSQL-databank |
| `MCP.md` | Connector voor een AI-assistent, integratieroutes, webhooks |
| `SSO.md` | Microsoft-aanmelding |
| `SECURITE.md` | Methode en stand van het beveiligingsrooster |
| `RETENTION.md` | Bewaartermijnen en rechten van de personen |
| `ACCESSIBILITE.md` | Stand en beperkingen |
| `PIEGES.md` | Ondervonden fouten en oplossingen |
| `CONTRIBUTING.md` | De toepassing hergebruiken, een wijziging voorstellen |

Alleen in het Frans: de functionele fiches van `docs/fonctionnel/`, het beveiligingslogboek `docs/SECURITE.md`, het uitrollogboek `docs/APRES-DEPLOIEMENT.md`, de overschakeling naar PostgreSQL `docs/POSTGRESQL.md`, en in de hoofdmap `ETAT.md`, `CHANGELOG.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `MANIFESTE.md` en de leveringsnota's van elke versie.

## Starten in ontwikkeling

```
cd backend && npm ci && npm run dev
cd frontend && npm ci && npm run dev
```

Bij de eerste start maakt het installatiescherm de eerste beheerder aan. De beheerder regelt de accounts en hun rollen; hij leest de inhoud van de post niet zonder een rol van secretariaat of registerbeheerder.

## Tests

| Commando | Map |
| --- | --- |
| `npm test` | `backend/` en `frontend/` |
| `npm run build`, `npm run a11y`, `npm run help:check` | `frontend/` |
| `npm run help:contrast` (demonstratie-instantie) | `frontend/` |
| `npm audit --omit=dev` | `backend/` en `frontend/` |

De tellingen van elke versie staan in `MANIFESTE.md`. De suite van de server wordt op PostgreSQL 16 opnieuw gespeeld met `DB_ENGINE=postgres`.

## Installatie

Zie `INSTALLATION.md`. De adressen, poorten en mappen die in deze repository worden genoemd, zijn voorbeelden: die van een echte server staan er nooit in.
