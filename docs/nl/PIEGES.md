# Ondervonden valkuilen en hun oplossing

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

Fouten die tijdens de bouw van de toepassing echt zijn voorgekomen, met de gekozen oplossing. Elke regel komt uit een vastgesteld gebrek, niet uit een theoretische voorzorg. Lees voor u een deel van de code wijzigt de sectie die erover gaat.

## Afhankelijkheden en bouw

| Valkuil | Oplossing |
| --- | --- |
| Met Vite 8 laat de import `antd/locale/fr_FR` (een CommonJS-bestand) de gebouwde interface in het Engels, met datums in Amerikaans formaat. De tests slagen toch: ze lezen deze bestanden via Node, niet via de bouwmotor | `antd/es/locale/fr_FR` en `antd/es/locale/nl_NL` importeren; de test `frontend/src/test/imports.test.ts` verbiedt de andere paden. Een scherm wordt op de gebouwde interface gecontroleerd |
| `npm install` onder npm 10 stopt op een interne fout wanneer het de lockfile van de interface herschrijft | De lockfile met npm 11 schrijven; `npm ci` onder npm 10 leest hem zonder fout |
| `npm audit` meldde niets over een afhankelijkheid die GitHub tien keer meldde | Bij elke versie de meldingen van Dependabot en CodeQL lezen, bovenop `npm audit --omit=dev` |
| `npm audit fix` verhoogt pakketten zonder dat men het ziet | Verboden. Eén pakket per keer verbeteren met `npm update <paquet>`, daarna de lockfile opnieuw lezen met `npm ci` |
| Een gewijzigde afhankelijkheid maar een image die uit de cache is herbouwd | `docker compose build --no-cache` telkens als een Dockerfile of een afhankelijkheid verandert; de leveringsnota's zeggen het |

## Tests

| Valkuil | Oplossing |
| --- | --- |
| Een bericht van Ant Design dat buiten de weergegeven boom wordt geopend, sluit zichzelf via een timer. Valt die terwijl de testomgeving wordt afgebroken, dan mislukt de suite buiten elke test, hoewel alle tests geslaagd zijn | `frontend/src/test/fin-de-fichier.tsx` geeft deze berichten zonder animatie weer en sluit ze aan het einde van elk bestand |
| Een schermtest leest een waarde voor het laden klaar is en mislukt af en toe | Wachten op de geladen waarde voor men handelt; nooit een wachttijd verlengen om een race te verbergen |
| Een beveiligingstest die altijd slaagt, ook zonder de controle die hij dekt | De controle weghalen, de test zien mislukken, het bewijs noteren in `docs/SECURITE.md`; `docs/essais/preuves-echec.mjs` speelt deze bewijzen opnieuw |
| Op PostgreSQL laat een migratie die een tabel herbouwt de sleutelteller achter | Na de migraties vertrekt de teller na de grootste aanwezige sleutel; de hele suite van de server wordt op PostgreSQL opnieuw gespeeld |
| Met de hand geschreven documentatie blijft op een oude versie staan zonder dat iets dat meldt | `REFERENCE.md` wordt door de code geschreven; `backend/tests/documentation.test.js` mislukt als het niet meer actueel is of als een vertaling een sectie verliest |

## nginx en Docker

| Valkuil | Oplossing |
| --- | --- |
| Een `add_header` in een blok `location` vervangt alle headers van de server | Elk blok dat er een zet, declareert de headers die het nodig heeft opnieuw; een test leest `frontend/nginx.conf` opnieuw |
| Een map met statische bestanden met dezelfde naam als een scherm (`/help`) veroorzaakt een omleiding van nginx | `absolute_redirect off` en `try_files $uri /index.html` |
| nginx geeft de hostnaam door zonder zijn poort: de adressen die aan de connector worden aangekondigd, verliezen een niet-standaardpoort | Header `X-Forwarded-Host $http_host` in elk blok dat naar de API wordt doorgestuurd |
| Een verschillende groottelimiet in Express en in nginx: het verzoek wordt door de ene geweigerd terwijl de andere het aanvaardt | Dezelfde limiet aan beide kanten voor elke route met een eigen limiet |
| De `wget` van de nginx-image volgt de omleiding van HTTP naar HTTPS niet: de gezondheidscontrole mislukt | Gezondheidscontrole met `openssl s_client` |
| De gebruiker van de container wijzigen laat het gegevensvolume bij de oude eigenaar | Eén enkel `chown`-commando, gegeven in de leveringsnota's van de versie die de gebruiker wijzigt |

## Beveiliging

| Valkuil | Oplossing |
| --- | --- |
| Een dubbelzinnige reguliere expressie op een ontvangen adres of tekst kan de server blokkeren met een vervalste invoer | Controle door een functie in lineaire tijd, zonder reguliere expressie; duurtest |
| HTML opschonen met reguliere expressies laat opnieuw samengestelde tags door | Lezing teken per teken, entiteiten in één doorgang gedecodeerd; de tekst wordt nooit opnieuw als HTML getoond |
| Een pad van een tijdelijk bestand dat uit het verzoek komt | Het pad wordt opnieuw opgebouwd uit de tijdelijke map en een door de server gegenereerde naam; elk ander pad betekent "bestand ontbreekt" |
| Een terugkeer na aanmelding die gecontroleerd wordt met "begint met `/`" aanvaardt `//site` en leidt om naar een andere site | Strikte controle, identiek aan de serverkant en aan de interfacekant, met een test |
| Een beheerder neemt zichzelf zijn rol af en verliest de toegang | De server weigert dat iemand zijn eigen rol wijzigt of zijn eigen account deactiveert |
| Een echt adres, een echte poort of een echte naam overgenomen in een document van de publieke repository | `backend/tests/depot.test.js` weigert ze; de documenten dragen voorbeeldwaarden |

## Gegevens

| Valkuil | Oplossing |
| --- | --- |
| Bij de import van een configuratie werd de tekst van het bestand bijgeknipt voor de vergelijking, niet de opgeslagen tekst: een bestand dat op dezelfde instantie opnieuw werd geïmporteerd, kondigde een wijziging aan | Beide teksten na dezelfde opmaak vergelijken |
| Een brief opnieuw toewijzen aan de dienst die hem in kopie had, werd geweigerd | De nieuwe behandelende dienst verlaat de lijst van de kopieën |
| Een pdf-brief met voettekst liep over twee pagina's | De brief wordt pagina per pagina getekend |

## Acceptatietest en uitrol

| Valkuil | Oplossing |
| --- | --- |
| Een acceptatiescript maakt testgegevens aan met een vaste titel: bij de volgende doorloop botsen ze met die van de vorige doorloop | Unieke titel bij elke doorloop; opruiming aan het einde, ook bij een mislukking |
| Zes acceptatiescripts na elkaar bereiken de aanmeldlimiet | `frontend/help-capture/recette-tout.mjs` opent één sessie voor alle scripts |
| Een script dat buiten een controle werd onderbroken, noemde zichzelf conform | Elke onderbreking telt als een mislukking, met een afsluitcode verschillend van nul |
| Een script opende de eerste brief van het register, die geannuleerd of vertrouwelijk kon zijn | De eerste brief kiezen die bij de controle past, niet de eerste van de lijst |
| De verzoekclient van Playwright stuurt geen `Secure`-cookie naar een lokaal HTTP-adres | Aanmelden via de aanmeldpagina |
| Een archief dat de browser elders dan verwacht heeft opgeslagen, of dat afgekapt is | De SHA-256-vingerafdruk controleren voor het uitpakken; het archief testen voor de oude code wordt verwijderd |
| Een commando van de werkpost getypt in de SSH-sessie van de server, of omgekeerd | Elk commando zegt op welke machine het getypt wordt; de SSH-sessie sluiten voor de commando's van de werkpost |
