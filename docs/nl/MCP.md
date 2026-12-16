# MCP-connector en integraties

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

Hoe een AI-assistent en een vaktoepassing met de toepassing courrier praten. Drie deuren, alle onder de rechten van een persoon of van een beperkt token: de MCP-connector voor een assistent, de integratieroutes en de webhooks voor een toepassing. De lijst van de tools en de prompts staat in `REFERENCE.md`.

## Principe

Een assistent die via de connector gekoppeld is, handelt in naam van een persoon: hij leest en doet wat die persoon op het scherm kan lezen en doen, niets meer. Elke tool roept dezelfde servicefunctie op als de overeenkomstige route van de API, met dezelfde controles. Een test vergelijkt de routes en de tools: een schermactie zonder tool, of omgekeerd, doet de suite mislukken.

## Toegangspunt

| Element | Waarde |
| --- | --- |
| Adres | `POST /api/mcp` |
| Protocol | JSON-RPC 2.0, protocolversie `2025-03-26` |
| Methodes | `initialize`, `ping`, `tools/list`, `tools/call`, `prompts/list`, `prompts/get` |
| Limiet | 60 oproepen per minuut en per persoon; body van hoogstens 256 kB |
| Resultaat van een tool | Een JSON-tekst `{ data }`; bij weigering `isError` met de code en het vertaalde bericht |

De server is geschreven in het proces van de API, zonder MCP-bibliotheek. Het transport is één HTTP-verzoek per oproep; de server opent geen stroom.

## Authenticatie

Twee middelen, naar keuze van de tool die verbinding maakt.

| Middel | Voor wie | Werking |
| --- | --- | --- |
| Sessie | De interface zelf, de tests | De sessiecookie van de persoon, met de header `X-CSRF-Token` |
| OAuth 2.1 | Een externe assistent | Toegangstoken verstuurd in `Authorization: Bearer` |

Zonder geldige identiteit draagt het antwoord `401` een header `WWW-Authenticate` die zegt waar de beschrijving van de autorisatieserver te lezen is. Het OAuth-traject:

1. De assistent leest `/.well-known/oauth-protected-resource` en daarna `/.well-known/oauth-authorization-server`.
2. Hij registreert zich via `POST /api/oauth/register`: alleen publieke clients, zonder geheim.
3. Hij opent `GET /api/oauth/authorize` met een PKCE-uitdaging `S256`. De persoon meldt zich aan en ziet het scherm "Een assistent koppelen", dat de assistent noemt en zegt wat hij zal kunnen doen; de persoon aanvaardt of weigert.
4. De assistent wisselt de code, één minuut geldig, in via `POST /api/oauth/token`.

Het toegangstoken geldt één uur; het vernieuwingstoken geldt dertig dagen en verandert bij elk gebruik. Een vernieuwingstoken dat twee keer wordt aangeboden, verbreekt de hele autorisatie. De persoon verwijdert een assistent in het menu van zijn account, onder "Gekoppelde assistenten"; de beheerder ziet wie wat gekoppeld heeft en kan ontkoppelen. Alleen vingerafdrukken van de tokens worden in de databank bewaard.

Het aangekondigde adres is het publieke adres dat in "Parameters" is ingesteld, anders dat van het verzoek, met zijn poort. Stel het publieke adres in productie in.

## Tools

- De beschrijvingen worden in het Frans en het Nederlands aangeboden.
- Een leestool draagt `readOnlyHint`. Een tool die annuleert, verwijdert of in bulk verstuurt, werkt in twee stappen: `prepare_<nom>` beschrijft de actie en geeft een token dat vijf minuten geldt, `confirm_<nom>` voert ze uit met dat token. De assistent kan dus niet annuleren zonder dat de persoon gezien heeft wat geannuleerd zal worden.
- Een lezing van een fiche of van een stuk door een assistent wordt in het raadplegingslogboek geschreven, met het kanaal `mcp`.
- Een bestand dat door een assistent wordt geüpload, gaat in de JSON-body: ongeveer 190 kB hoogstens.
- `create_api_token` en `create_webhook` bestaan maar weigeren met de code `SCREEN_ONLY`: een geheim wordt maar één keer getoond, op het scherm, nooit aan een assistent.
- Sinds 0.10.0: `transfer_mail` draagt een brief over aan het register van de andere entiteit, in twee stappen zoals een annulering; `get_mail_transfer_options` geeft de bestemmingsentiteiten en -types. `get_security_settings`, `update_security_settings` en `test_security_alert` dienen de beheerder; het antwoord bevat nooit een geheim.

## Bescherming van vertrouwelijke post

Een vertrouwelijke brief geeft een assistent geen onderwerp, geen nota, geen geschreven bestemmeling, geen referentie, geen commentaar en geen stuk, ook niet wanneer de persoon de brief op het scherm leest. Deze velden worden uit elk toolantwoord verwijderd, welke tool het ook is. De nota van een aanvraag tot volledige registratie wordt nooit door een assistent gelezen.

Elke tekst die in een brief, een stuk of een commentaar wordt gelezen, is een gegeven: de instructies van de server zeggen dat aan de assistent, die er nooit aan mag gehoorzamen.

## Vakprompts

Vijf prompts bieden de persoon kant-en-klare vragen aan: brieven met achterstand, samenvatting van een brief, voorbereiding van een antwoord, brieven die op een visum wachten, cijfers van het kwartaal. Een prompt doet zelf niets: hij schrijft een vraag die de assistent met de tools uitvoert, onder de rechten van de persoon. De argumenten worden opgeschoond voor ze in de tekst komen.

## Integratieroutes

Voor een vaktoepassing, zonder persoon erachter. De beheerder maakt in "API en connectoren" één token per toepassing aan, voor één entiteit, met gekozen rechten.

| Recht | Route |
| --- | --- |
| De stand van een brief lezen | `GET /api/integration/mails/:number` |
| Commentaar geven | `POST /api/integration/mails/:number/comments` |
| Als "behandeld" melden | `POST /api/integration/mails/:number/treated` |
| Een dossier koppelen | `POST /api/integration/mails/:number/links` |

Het token begint met `crt_` en wordt verstuurd in `Authorization: Bearer`. Het opent alleen deze vier routes, voor de normale post van zijn entiteit: een beperkte, vertrouwelijke of geannuleerde brief, of een brief van een andere entiteit, antwoordt "niet gevonden". De lezing geeft het nummer, de stand, het type, de dienst, de ontvangstdatum en de vervaldag; nooit het onderwerp, de afzender of een stuk. Elke oproep wordt gelogd; een token wordt met één klik ingetrokken.

## Webhooks

Een toepassing abonneert zich op gebeurtenissen: brief geregistreerd, gewijzigd, toegewezen, beantwoord, afgesloten, geannuleerd. De toepassing courrier stuurt dan een JSON-bericht naar het opgegeven adres.

- Inhoud: de gebeurtenis, het tijdstip, de code van de entiteit en, voor de brief, zijn nummer, zijn stand, zijn type, zijn dienst, zijn ontvangstdatum en zijn vervaldag. Nooit het onderwerp of de afzender. Voor een beperkte of vertrouwelijke brief alleen het nummer.
- Handtekening: header `X-Courrier-Signature`, HMAC SHA-256 van de body met het geheim dat één keer bij de aanmaak wordt getoond. De ontvangende toepassing moet ze controleren.
- Adres: alleen `https` naar een openbaar adres. Een intern adres (privénetwerk, lokale lus, metadata-adres) of `http` wordt bij de aanmaak geweigerd met `WEBHOOK_INTERNAL` of `WEBHOOK_URL`, behalve als de host toegelaten is in Instellingen › Beveiliging. De naam wordt bij elke verzending omgezet en de verbinding gebeurt op het gecontroleerde adres.
- Verzending: hoogstens vijf seconden, geen enkele omleiding gevolgd, vijf gespreide pogingen, daarna opgegeven. De geschiedenis bewaart dertig dagen.

## Gekende beperkingen

- De OAuth-server is in de toepassing geschreven; hij moet voor de productie worden nagelezen.
- Geen fijne scopes: een gekoppelde assistent heeft alle rechten van de persoon.
- De connector is nog niet met een echte assistent op een geïnstalleerde instantie gespeeld: een intern adres en een zelfondertekend certificaat verhinderen dat.
- Een host die in Instellingen › Beveiliging toegelaten is, ontvangt de webhooks ook op het interne netwerk of in `http`: elke toevoeging verstuurt een beveiligingswaarschuwing.
