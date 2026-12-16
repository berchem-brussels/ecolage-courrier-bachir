# Beveiliging

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

Hoe de beveiliging van de toepassing wordt gecontroleerd, en waar het resultaat te lezen is. Het volledige logboek, versie per versie, met het bewijs van elke controle, staat in `docs/SECURITE.md`, in het Frans. Dit document geeft de methode en de stand bij de laatste volledige herlezing.

## Methode

Het beveiligingsrooster van de standaard telt 53 regels in elf families. Elke regel noemt een lek dat uitgesloten moet worden, de regel die het uitsluit en de controle die dat bewijst.

- Een controle is een automatische test telkens als dat kan. Hij draait bij elke `npm test`, op de werkpost en op GitHub Actions.
- Een beveiligingstest moet mislukken wanneer men de controle weghaalt die hij dekt. Dat bewijs wordt bij de aanmaak van de test gespeeld door `docs/essais/preuves-echec.mjs`, dat de controle in de echte code uitschakelt, de suite start en daarna het bestand herstelt.
- Wat alleen te zien is door naar de server te luisteren (headers, verborgen bestanden, cookie, omleiding), wordt gecontroleerd op de geïnstalleerde instantie, door `frontend/help-capture/recette-v093.mjs` en `frontend/help-capture/recette-v0100.mjs`.
- Een controle die niet gedraaid heeft, wordt "niet gespeeld" genoemd, nooit "conform".
- Drie controles blijven nooit ongespeeld: geheimen in de repository, toegangscontrole aan de serverkant, toegang tot het object van iemand anders.
- GitHub analyseert elke pull request met CodeQL en volgt de afhankelijkheden met Dependabot. Een nieuwe CodeQL-melding wordt voor het samenvoegen verbeterd.

## Waar de controles staan

| Onderwerp | Bestand |
| --- | --- |
| Sessie, CSRF, headers, fouten, SQL zonder interpolatie | `backend/tests/securite.test.js` |
| Publieke repository zonder geheim, zonder echt adres | `backend/tests/depot.test.js`, `backend/tests/portabilite.test.js` |
| Afscherming van de entiteiten, rechten per rol | `backend/tests/courrier.test.js`, `backend/tests/attribution.test.js`, `backend/tests/traitement.test.js` |
| Vertrouwelijkheid, bescherming van de assistent | `backend/tests/confidentialite.test.js` |
| Geüploade bestanden: echt type, grootte, pad | `backend/tests/pieces.test.js`, `backend/tests/defense-e100.test.js` |
| Microsoft-aanmelding | `backend/tests/sso.test.js` |
| Pariteit van de API en de MCP-tools, bevestiging in twee stappen | `backend/tests/mcp.test.js` |
| Tokens, webhooks, OAuth van de connector | `backend/tests/connecteurs.test.js` |
| Gesloten schema's, blootstelling van de antwoorden, limiet van de connector, bouw van de images | `backend/tests/grille.test.js` |
| Gekoppelde routes gelijk aan de geschreven referentie | `backend/tests/documentation.test.js` |
| Toegang tot het object van iemand anders, route per route | `backend/tests/idor.test.js` |
| Beveiligingswaarschuwingen, beperkte webhooks, overdracht tussen entiteiten | `backend/tests/transfert-securite.test.js` |

## Stand bij de volledige herlezing

Het rooster is voor versie 0.9.3 volledig opnieuw gespeeld. Het detail van elke regel staat in `docs/SECURITE.md`.

| Resultaat | Regels |
| --- | --- |
| Conform | 46, waarvan 7 met een voorbehoud |
| Genoteerde afwijking | 3 |
| Regel aanwezig, controle niet gespeeld | 1 |
| Niet gespeeld | 1 |
| Niet van toepassing | 2 |

Sinds versie 0.10.0 zijn vijf voorbehouden of afwijkingen opgeheven: SSRF van de webhooks, beveiligingswaarschuwingen, gegenereerde test van de toegang tot het object van iemand anders, test van het algoritme van het identiteitstoken, waarschuwingen over ontwikkelhulpmiddelen (volledige audit op 0 in beide mappen). De telling wordt 48 conform, waarvan 4 met een voorbehoud, en 1 genoteerde afwijking (afhankelijkheden buiten de lijst).

## Wat open blijft

Deze punten zijn samengebracht in een genummerde afwijking (`ECARTS-CDC.md`, E115) en worden behandeld voor de ingebruikname in productie. De eerste vier zijn gesloten sinds versie 0.10.0.

1. Gesloten in 0.10.0: een webhook vertrekt alleen via `https` naar een openbaar adres; het adres wordt gecontroleerd bij de aanmaak en bij elke verzending, na de omzetting van de naam. Een uitzondering wordt per host ingesteld, in Instellingen › Beveiliging.
2. Gesloten in 0.10.0: een waarschuwing vertrekt per e-mail bij een reeks geweigerde aanmeldingen, een toegekend beheerdersrecht, een gewijzigde aanmeldings-, ophaal- of beveiligingsinstelling, een aangemaakt token of webhook.
3. Gesloten in 0.10.0: `backend/tests/idor.test.js` overloopt alle routes met een id en controleert dat een persoon van een andere entiteit niets leest of wijzigt.
4. Gesloten in 0.10.0: een identiteitstoken zonder handtekening, met HMAC ondertekend met de publieke sleutel, of waarvan de gepubliceerde sleutel geen RSA is, wordt door een eigen test geweigerd.
5. Er is nog geen AI-assistent aan een instantie gekoppeld: de reeks vervalste teksten is niet gespeeld.
6. Het herstel van een back-up is geschreven, nog niet gespeeld.
7. De herlezing van de code door de verantwoordelijke van de toepassing moet nog gebeuren, eerst voor de OAuth-server en de import van de configuratie.
8. De HSTS-header wacht op een erkend certificaat; de tweestapsverificatie wacht op de Microsoft-aanmelding.

## Een lek melden

Een lek wordt niet in een publieke issue beschreven. Verwittig de IT-dienst die de repository beheert; de verbetering komt in een nieuwe versie, met haar test en haar bewijs van mislukking.
