# Hergebruiken en bijdragen

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

De toepassing is gepubliceerd onder de licentie EUPL-1.2 (bestand `LICENCE`). Een ander lokaal bestuur mag ze installeren zoals ze is, aanpassen en zijn wijzigingen onder dezelfde licentie verspreiden. Dit document zegt hoe men ze overneemt en aan welke regels een bijdrage moet voldoen.

## De toepassing hergebruiken

Niets in de code is eigen aan één bestuur. Wat van instantie tot instantie verschilt, is een gegeven of een parameter.

| Wat verschilt | Waar |
| --- | --- |
| Naam van de toepassing en van het bestuur, kleuren, tijdzone | `backend/config/instance.defaut.json`, daarna "Parameters" |
| Entiteiten en registers van een nieuwe databank | `backend/config/registres.defaut.json`, daarna "Entiteiten en registers" |
| Diensten, brieftypes, testcontacten | `backend/instance/atelier.exemple.json` geeft de vorm van een gegevensset; het bestand van een echte instantie komt nooit in de repository |
| Adres, poorten, geheimen | Bestand `.env` van de server |

De installatie staat beschreven in `INSTALLATION.md`. Het configuratiebestand dat een instantie exporteert ("Parameters", kaart "Configuratie") kan in een andere worden geïmporteerd: zo gaat men van acceptatie naar productie zonder alles opnieuw in te voeren.

## Ontwikkelpost

1. Node 20 of recenter; npm 10.
2. `cd backend && npm ci && npm run dev`: de API start op poort `3001`, met een lokale `sql.js`-databank en tijdelijke geheimen.
3. `cd frontend && npm ci && npm run dev`: de ontwikkelinterface stuurt `/api/` door naar de API.
4. Bij de eerste start maakt het installatiescherm de eerste beheerder aan.

Voor een demonstratie-instantie met fictieve gegevens en een kant-en-klaar account: `npm run help:demo` in `frontend/`.

## Regels voor een bijdrage

Ze komen uit de standaard voor gemeentelijke toepassingen en gelden voor elke wijziging, ook van één regel.

| Onderwerp | Regel |
| --- | --- |
| Bouwstenen | Express 4, React 18, Ant Design 5, TypeScript 5, PostgreSQL 16. Geen nieuwe afhankelijkheid, geen wijziging van hoofdversie, zonder schriftelijk akkoord van de verantwoordelijke van de toepassing |
| Gegevens | Met de hand geschreven SQL, gebonden parameters, geen ORM. Elke schemawijziging is een genummerde migratie, zonder gegevensverlies |
| Routes | Elke schrijfroute heeft haar schema, haar rolcontrole, haar eigendomscontrole en haar regel in het auditlogboek, zonder inhoud van de post |
| API en MCP | Wat het scherm toelaat, kan via de API en via een MCP-tool, onder dezelfde rechten, door dezelfde servicefunctie |
| Talen | Elke aangeboden tekst bestaat in het Frans en in het Nederlands |
| Hulp | Elk scherm heeft zijn hulpfiche; elk veld heeft zijn uitleg; `npm run help:audit` vergelijkt elke fiche met het echte scherm |
| Overdraagbaarheid | Geen naam, adres, domein, kleur of drempel die eigen is aan één bestuur in de code |
| Geheimen | Geen geheim, geen adres van een echte server, geen echte gegevens in de repository, de tests, de schermafdrukken of de documenten |
| Beveiliging | Een controle wordt nooit weggehaald om een test te doen slagen. Een nieuwe beveiligingstest komt met het bewijs dat hij mislukt zonder de controle |

## Voor u een wijziging voorstelt

| Controle | Commando |
| --- | --- |
| Suite van de server | `npm test` in `backend/` |
| Suite van de schermen | `npm test` in `frontend/` |
| Bouw en toegankelijkheid | `npm run build` en `npm run a11y` in `frontend/` |
| Productieafhankelijkheden | `npm audit --omit=dev` in beide mappen |
| Referentie | `npm run docs:reference` in `backend/`, als een route, een tool, een tabel of een parameter veranderd is |

Het versienummer is hetzelfde in `backend/package.json` en `frontend/package.json`, en het verandert bij elke geleverde wijziging. `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` en `MANIFESTE.md` worden samen met de code bijgewerkt.

## Pull request

1. Eén branch per versie, met de naam `version/vX.Y.Z`.
2. De pull request start de suites op GitHub Actions (`.github/workflows/ci.yml`) en de CodeQL-analyse.
3. De hoofdbranch is beschermd: het samenvoegen wacht tot de taak `tests` groen is. Een nieuwe CodeQL-melding wordt voor het samenvoegen verbeterd, of in een volgende versie die ze vervangt.
4. Na het samenvoegen: tag `vX.Y.Z` en release met het archief, waarvan de SHA-256-vingerafdruk opnieuw wordt gelezen.

Pull requests van Dependabot die een hoofdversie wijzigen, worden niet zonder akkoord samengevoegd.

## Een gebrek melden

Een functioneel gebrek wordt gemeld via een issue van de repository, zonder echte gegevens of een schermafdruk van een brief. Een beveiligingsgebrek wordt niet publiek beschreven: verwittig eerst de IT-dienst die de repository beheert.
