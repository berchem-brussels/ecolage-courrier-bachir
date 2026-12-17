# Architectuur

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

Toepassing courrier: beheer van de inkomende en uitgaande post van twee entiteiten, het gemeentebestuur en het OCMW. Dit document beschrijft hoe ze gebouwd is. De volledige lijsten (migraties, tabellen, routes, MCP-tools, parameters) staan in `REFERENCE.md`, dat bij elke versie door de code wordt geschreven.

## Overzicht

Twee Docker Compose-containers, een derde na de overschakeling van de databank.

| Container | Rol |
| --- | --- |
| `courrier-web` | nginx: levert de gebouwde interface, stuurt `/api/` door naar de API, beëindigt HTTPS, leidt HTTP om naar HTTPS, zet de beveiligingsheaders |
| `courrier-api` | Node 20 en Express 4, interne poort `3001`, nooit gepubliceerd; gebruiker `appuser` (`10001`), niet root |
| `courrier-db` | PostgreSQL 16, alleen met het profiel `postgres`; poort nooit gepubliceerd (zie `EXPLOITATION.md`) |

De naam van de containers komt uit `APP_NAME` in `.env`. Niets varieert in `docker-compose.yml`: alles wat van instantie tot instantie verschilt, komt uit `.env` of uit de parameters die in de beheerschermen worden ingevoerd.

## Gegevens op schijf

Het volume `db-data` is in de API gekoppeld op `/app/data`. Het bevat alles wat moet worden geback-upt.

| Pad | Inhoud |
| --- | --- |
| `/app/data/app.db` | Databank `sql.js`, zolang de overschakeling naar PostgreSQL niet gebeurd is |
| `/app/data/pieces/` | Bestanden van de inkomende post, onder een door de server gegenereerde naam, geordend per jaar en per maand |
| `/app/data/pieces/tmp/` | Bestanden in ontvangst, gewist aan het einde van de upload en, bij een onderbroken upload, na één uur |
| `/app/data/pieces/sortant/` | Einddocumenten bij een uitgaande brief, geordend per jaar en per maand |
| `/app/data/depot/` | Aflevermap van de kopieerapparaten, één submap per entiteitscode; te vervangen door `DEPOT_DIR` |

Geen enkel bestand wordt door nginx geleverd: een stuk wordt gelezen via een route van de API die het recht van de persoon controleert. Het volume `ssl-certs` bevat het certificaat; het volume `pg-data` bevat de PostgreSQL-databank.

## Lagen van de server

| Laag | Bestanden | Regel |
| --- | --- | --- |
| Opstart | `backend/src/config.js`, `backend/src/index.js` | In productie stopt een ontbrekend, te kort of voorbeeldgeheim de opstart |
| Databank | `backend/src/database.js`, `backend/src/pg-handle.js` | Met de hand geschreven SQL, gebonden parameters, geen ORM; genummerde migraties, toegepast bij de opstart, nooit gewijzigd na levering |
| Rechten | `backend/src/auth.js`, `backend/src/rights.js`, `backend/src/services/access.js` | Sessie via cookie; rollen per entiteit; het recht om een brief te lezen wordt op één plaats beslist |
| Services | `backend/src/services/` | Eén functie per actie, opgeroepen door zowel de route als de MCP-tool: dezelfde controles aan beide kanten |
| Routes | `backend/src/routes/`, `backend/src/schemas.js` | Elke schrijfroute heeft een ajv-schema dat elk onbekend veld weigert |
| MCP | `backend/src/mcp.js` | Tools beschreven in het Frans en het Nederlands; een tool die annuleert, werkt in twee stappen |
| Taken | `backend/src/jobs.js` | Timers in het proces van de API; nooit in testmodus |

Een geslaagd antwoord heeft de vorm `{ data, meta }`, waarbij `meta` altijd `envelope: 1` draagt; een fout heeft de vorm `{ error: true, code, message }`, met het bericht vertaald in de taal van de persoon. Geen enkele fout geeft een technisch spoor terug.

## Rollen en rechten

Een rol geldt voor één entiteit. Een persoon kan een rol hebben bij het gemeentebestuur en een andere bij het OCMW; een rol in de ene geeft niets in de andere.

| Rol | Bereik | Wat de rol doet |
| --- | --- | --- |
| `admin` | Toepassing | Accounts, entiteiten, registers, diensten, parameters, connectoren. Leest de inhoud van de post niet zonder registerrol |
| `secretariat` | Entiteit | Registreert, verbetert, wijst toe, annuleert; beheert de wachtrij van de bestanden; heropent een afgesloten brief |
| `gestionnaire` | Entiteit | Zoals het secretariaat, plus de brieftypes, de sjablonen, de visumcircuits en de lokale FAQ |
| `chef_service` | Entiteit | Leest de post van zijn diensten, duidt de agent aan, sluit af, valideert een uitgaande brief |
| `agent` | Entiteit | Leest de post van zijn diensten of die hem bij naam noemt, neemt ze in behandeling, geeft commentaar, sluit af |
| `auditeur` | Entiteit | Raadplegingslogboek, statistieken, AVG-scherm in leesmodus; nooit de inhoud van een brief |

`backend/src/services/access.js` beslist wie een brief leest (`canSeeMail`) en wat hij ermee mag doen (`mailRights`). Het resultaat komt terug in het veld `rights` van de fiche: het scherm stelt alleen voor wat de server zal aanvaarden. Dezelfde controle dient voor de lijsten, de tellers, het zoeken, de exports, de meldingen en de MCP-tools.

## Functionele domeinen

| Domein | Services | Belangrijkste tabellen |
| --- | --- | --- |
| Referentiegegevens | `entities.js`, `org-services.js`, `mail-types.js`, `contacts.js`, `users.js` | `entities`, `registers`, `org_services`, `mail_types`, `contacts`, `users`, `user_roles`, `user_services` |
| Inkomende post | `mails.js`, `pieces.js`, `corrections.js`, `transfer.js` | `mails`, `register_counters`, `pieces`, `mail_date_changes` |
| Toewijzing en behandeling | `attribution.js`, `processing.js`, `tasks.js`, `batch.js` | `mail_attributions`, `mail_copies`, `mail_events`, `mail_comments`, `mail_tasks` |
| Vertrouwelijkheid | `confidentiality.js` | `mail_designees`, `mail_confidentiality_changes` |
| Termijnen en herinneringen | `deadlines.js`, `reminders.js`, `notifications.js`, `notify-mail.js` | `holidays`, `entity_deadline_settings`, `mail_due_changes`, `reminder_log`, `notifications` |
| Visumcircuits | `circuits.js` | `circuits`, `circuit_steps`, `mail_circuits`, `mail_circuit_events`, `proposal_rules` |
| Uitgaande post | `outgoing.js`, `outgoing-batch.js`, `letters.js`, `templates.js`, `acks.js`, `mailer.js` | `outgoing_mails`, `outgoing_events`, `outgoing_documents`, `letter_templates`, `message_templates` |
| Ophaling | `intake.js` | `inbound_emails` |
| Sturing | `dashboard.js`, `stats.js`, `exports.js`, `favorites.js` | `mail_favorites`, `saved_filters` |
| AVG | `gdpr.js`, `retention.js`, `consultations.js` | `consultations`, `audit_log`, `anonymisation_runs` |
| Connectoren | `oauth.js`, `api-tokens.js`, `webhooks.js`, `links.js`, `imports.js`, `config-transfer.js` | `oauth_clients`, `oauth_tokens`, `api_tokens`, `webhooks`, `webhook_deliveries`, `mail_links`, `mail_college`, `import_runs`, `config_transfers` |
| Beveiliging | `security-alerts.js` | `security_alerts` |
| Hulp en ondersteuning | `faq.js`, `tickets.js`, `release-notes.js` | `help_faq`, `tickets`, `ticket_messages` |
| Vervangingen | `substitutions.js` | `substitutions`, `mail_acting` |

Elk domein heeft zijn functionele fiche in `docs/fonctionnel/`, in het Frans.

## Nummering

Elke entiteit heeft een register voor inkomende en een register voor uitgaande post, met een prefix en een aantal cijfers. Het nummer wordt in een transactie toegekend: aanmaak van de teller van het jaar indien nodig, verhoging, lezing, invoeging. Het jaar is dat van de ontvangstdatum voor een inkomende brief, dat van de validatie voor een uitgaande brief. Een geannuleerd nummer blijft in het register en wordt nooit hergebruikt. De prefix ligt vast vanaf het eerste toegekende nummer.

## Vertrouwelijkheid

Drie niveaus, gekozen bij de registratie: normaal, beperkt (gelezen door het register en de aangeduide personen) en vertrouwelijk (gesloten overhandigde omslag: gelezen door het register en de bestemmeling, zonder onderwerp of bestand). Het niveau wordt bij elke controle opnieuw in de databank gelezen. Een vertrouwelijke brief geeft een AI-assistent geen onderwerp, geen nota en geen stuk, ook niet voor een persoon die de brief op het scherm leest.

## API

- Sessie via de cookie `app_session`: `HttpOnly`, `SameSite=Strict`, `Secure` over HTTPS, acht uur; alleen een vingerafdruk wordt in de databank bewaard.
- Elke schrijfactie via de cookie vereist de header `X-CSRF-Token`.
- Limieten per minuut en per adres: 3 000 leesacties, 120 schrijfacties; 15 aanmeldingen per kwartier.
- JSON-body van hoogstens 256 kB; eigen limieten voor bestanden, schermafdrukken van tickets en het configuratiebestand, dezelfde in `frontend/nginx.conf`.
- Het OpenAPI-contract wordt gegenereerd uit de routes en hun schema's: `GET /api/openapi.json`.
- De routes die zonder sessie antwoorden, staan in een geschreven lijst; een test weigert elke vrije route die er niet in staat.

## MCP-connector en integraties

`POST /api/mcp` ontvangt JSON-RPC, met de sessie van de persoon of een OAuth 2.1-token: de assistent heeft de rechten van de persoon, nooit meer. Vaktoepassingen beschikken over integratieroutes met token en over ondertekende webhooks. De details staan in `MCP.md`.

## Geplande taken

| Taak | Ritme | Effect |
| --- | --- | --- |
| Herinneringen en escalaties | Eén keer per dag | Meldingen voor en na de vervaldag |
| Bewaring | Eén keer per dag | Anonimisering van vervallen gegevens (zie `RETENTION.md`) |
| Kwartaalrapport | Bij de eerste doorloop van het kwartaal | E-mail aan de registerbeheerders, als het aanstaat |
| Meldingen per e-mail | Om de twee minuten; samenvatting elke ochtend | Volgens de keuze van elke persoon |
| Ophaling | Om de vijf minuten | Gedeelde postvakken en aflevermap van de kopieerapparaten, als de ophaling aanstaat |
| Webhooks | Elke minuut | Verschuldigde verzendingen en nieuwe pogingen; geschiedenis van dertig dagen |

Een taak die mislukt, schrijft een regel `[JOB]` in het logboek van de container en stopt de API niet.

## Interface

React 18, Ant Design 5, TypeScript, gebouwd door Vite. Eén scherm per bestand in `frontend/src/pages/`. `frontend/src/api.ts` is het enige toegangspunt tot de API. Alle teksten staan in `frontend/src/i18n.ts`, in het Frans en het Nederlands; een test weigert een sleutel die maar in één taal bestaat. De hulp van elk scherm is een fiche in `frontend/src/help/topics/`; de schermafdrukken worden door een script gemaakt op een demonstratie-instantie met fictieve gegevens.

Menu, stijl en hulp volgen sinds 0.11.0 de kit van Renaud. Het menu wordt één keer gedefinieerd, in `frontend/src/kit/menu.tsx`: voor elk scherm de rollen die het openen, zijn groep "Per thema", zijn groep "Per traject" en de woorden van de zoekfunctie "Een scherm zoeken". `frontend/src/kit/SideMenu.tsx` toont het met één open groep; de gekozen weergave wordt op de account bewaard (`ui_menu_view`, migratie `025_menu_parcours`). De gemeenschappelijke stijl staat in `frontend/src/kit/kit.css`, op de kleurvariabelen van `frontend/src/index.css`. Het hulpcentrum volgt de indeling van het menu; de stap-voor-stapparcours staan in `frontend/src/help/journeys.ts` en de algemene vragen in `frontend/src/help/faq.ts`. Iedereen ziet er alleen de fiches en parcours van zijn rollen.

## Parametrisering

Geen enkele waarde die eigen is aan één bestuur, staat in de code: naam, kleuren, registers, diensten en types zijn gegevens of parameters. `backend/config/instance.defaut.json` en `backend/config/registres.defaut.json` geven de standaardwaarden van een nieuwe databank. Een overdraagbaarheidstest weigert een echt adres, een echte naam of een echte map in de repository.

## Tests

| Suite | Commando | Wat ze bewijst |
| --- | --- | --- |
| Server | `npm test` in `backend/` | Rechten, afscherming van de entiteiten, validatie, migraties, beveiliging; opnieuw af te spelen op PostgreSQL met `DB_ENGINE=postgres` |
| Schermen | `npm test` in `frontend/` | Weergave, taalpariteit, toegankelijkheid met `axe-core` |
| Hulp | `npm run help:check` en `npm run help:audit` in `frontend/` | Elke fiche beschrijft het scherm zoals het is |
| Contrast | `npm run help:contrast` in `frontend/` | AA-contrast van elk scherm van het menu en van de hulp, en (0.11.7) van de vensters en laden die vanuit een scherm opengaan, licht en donker, op 360, 768 en 1280 px, gemeten in Chrome |
| Acceptatie | `frontend/help-capture/recette-tout.mjs` | Trajecten gespeeld op een geïnstalleerde instantie, vanaf een werkpost die ze bereikt |
