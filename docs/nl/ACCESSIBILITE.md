# Toegankelijkheid

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

Stand en beperkingen. De toepassing streeft naar niveau AA van de WCAG 2.1-regels. Dit document zegt wat bij elke versie wordt gecontroleerd, wat niet, en wat nog moet gebeuren. Het scherm "Toegankelijkheid" van de toepassing verwijst ernaar.

## Wat er is

- Alle componenten komen van Ant Design 5, dat het toetsenbord, de focus en de ARIA-rollen van menu's, vensters, lijsten en tabellen beheert.
- Een overslaanlink leidt naar de hoofdinhoud; de focus is zichtbaar op de knoppen, de lijsten en de velden.
- De taal van de pagina volgt de taal die de persoon kiest, Frans of Nederlands.
- Elk veld heeft een gekoppeld label; een groep knoppen of vakjes draagt zijn naam via `role="group"` en `aria-labelledby` (component `frontend/src/components/GroupItem.tsx`).
- Elk invoerveld draagt een naam en een attribuut `autocomplete`.
- De schermafdrukken van de hulp hebben een vervangende tekst; de hulp beschrijft elke handeling in tekst, zonder van het beeld af te hangen.
- Licht en donker thema; weergave bruikbaar van 360 px tot een groot scherm; modus "Eenvoudig" die het scherm tot het wezenlijke beperkt.
- Sneltoetsen bij de registratie, de wachtrij en de fiche; de toets `?` geeft de lijst.
- Zijmenu (0.11.0): groepen die met het toetsenbord open- en dichtklappen, veld "Een scherm zoeken" (Enter opent het eerste voorgestelde scherm, Escape maakt het veld leeg), balk die tot pictogrammen inklapt; kop die zich aan de breedte aanpast, zonder horizontaal schuiven van 360 px tot een groot scherm; wat de kop verlaat, houdt zijn naam voor de schermlezer of verhuist naar het menu van de persoon.
- Voorgelezen namen (0.11.5, E125): een pictogram is decoratief en verborgen voor de schermlezer; de opdracht wordt gelezen met alleen haar label ("Nieuwe brief", niet meer "plus Nieuwe brief"). Een pictogram dat op zich een betekenis heeft (paperclip en aantal bestanden) heeft een Franse of Nederlandse naam. De opdrachten van Ant Design met enkel een pictogram (paginering, zoekknop, pijlen van een getal, veld wissen, extra tabbladen) en de Engelse namen die Ant Design vast schrijft ("Select all", "segmented control", "Increase Value") krijgen een naam in de taal van de persoon (`frontend/src/kit/icon-names.ts`, door de taalprovider op de hele pagina toegepast).

## Controles die bij elke versie worden gespeeld

| Controle | Commando | Bereik |
| --- | --- | --- |
| Statische regels | `npm run a11y` in `frontend/` | Alle code van de schermen, met `eslint-plugin-jsx-a11y`; 0 fouten vereist |
| Audit van de weergegeven schermen | `npm test` in `frontend/` | `axe-core` op de schermen en vensters die de tests weergeven; geen enkele overtreding toegelaten |
| Labels | `npm test` in `frontend/` | Elk label wijst naar een veld; geen veld zonder naam |
| Opmerkingen van de browser | `frontend/help-capture/recette.mjs` | Op de geïnstalleerde instantie: geen opmerking van Chrome over de labels en velden van de bezochte schermen |
| Contrast en breedte | `npm run help:contrast` in `frontend/` | In Chrome, op de demonstratie-instantie: regel `color-contrast` van `axe-core` op elk scherm van het menu, het hulpcentrum, het hulppaneel en het geopende menu, licht en donker, op 360, 768 en 1280 px, en geen horizontaal schuiven; sinds 0.11.7 een tweede test op de vensters en laden die vanuit een scherm opengaan (`help-capture/fenetres.mjs`: fiche van een brief en haar vensters, fiches van een contact, een uitgaande brief en een ticket, aanmaakformulieren, vensters van het persoonlijke menu, bevestigingen), elk apart gemeten, elke tekst inbegrepen (ook buiten het zichtbare deel van een lade), volledig binnen de schermbreedte en zonder Engelse naam; 0 gebreken vereist |
| Menu, kop en hulp op de instantie | `frontend/help-capture/recette-v0110.mjs` | Op de geïnstalleerde instantie: contrast van het menu, de kop en het hulpcentrum, licht en donker; geen horizontaal schuiven op 360, 768 en 1280 px |
| Voorgelezen namen op elk scherm | `npm test` in `frontend/` (`icones.test.tsx`, `pages.test.tsx`) | Op elk scherm dat de tests weergeven, in het Frans en het Nederlands: geen pictogram met zijn Engelse naam gelezen, geen Engelse naam van Ant Design, elke knop heeft een naam; in de code heeft elke gesegmenteerde keuze en elk vakje "alles selecteren" een naam |
| Voorgelezen namen op de instantie | `frontend/help-capture/recette-v0115.mjs` | Op de geïnstalleerde instantie, in Chrome: toegankelijkheidsboom van elk scherm van het menu, de fiche van een brief en de kop; geen pictogramnaam of Engelse naam van Ant Design gelezen, elke knop heeft een naam |
| Vensters en laden op de instantie | `frontend/help-capture/recette-v0117.mjs` | Op de geïnstalleerde instantie, in Chrome, licht en donker: AA-contrast van elke tekst van de vensters en laden uit de catalogus (behalve de bevestiging « De bewaring toepassen », alleen op de demonstratie gemeten) en voorgelezen namen; telling vooraf en achteraf die bewijst dat niets wordt opgeslagen |

## Beperkingen van de controles

- De schermtests geven de schermen weer in `jsdom`, dat geen kleuren berekent. Sinds 0.11.0 wordt het contrast apart gemeten, in Chrome, met `npm run help:contrast`; sinds 0.11.7 ook de vensters en laden die vanuit een scherm opengaan (E124 gesloten). Een venster dat niet in de catalogus `help-capture/fenetres.mjs` staat, wordt niet gemeten: elk nieuw venster wordt eraan toegevoegd.
- De regel `region` van `axe-core` is uitgeschakeld in de tests die een venster alleen weergeven, buiten de volledige pagina.
- Een automatische audit vindt maar een deel van de gebreken. Er is geen test met een schermlezer gedaan, en ook geen test met de betrokken personen.
- Het volledige traject met het toetsenbord wordt niet bij elke versie door een script opnieuw gespeeld.

## Gekende beperkingen van de toepassing

- De voorvertoning van een geüpload bestand wordt getoond door de pdf-lezer van de browser: de toegankelijkheid hangt af van de browser en van het bestand. Een gescande brief is een beeld zonder tekst; de toepassing doet geen tekenherkenning.
- De pdf-brieven en -lijsten die de toepassing maakt, zijn geen getagde pdf's.
- De statistieken zijn een tabel met balken getekend in CSS; de waarden staan in de tabel, leesbaar zonder de balken.
- De rondleiding en de sneltoetsen bestaan maar op een deel van de schermen.
- De Nederlandse teksten van de interface en van de hulp moeten worden nagelezen door iemand met Nederlands als moedertaal.
- De voorgelezen namen worden automatisch gecontroleerd op de schermen, de fiche van een brief en de kop (0.11.5, E125 gesloten); sinds 0.11.7 ook de vensters en laden uit de catalogus `help-capture/fenetres.mjs`, op de demonstratie en op de instantie (actie 92); de vensters om te wijzigen (geopend op bestaande gegevens) worden alleen door de schermtests nagelezen.

## Wat nog moet gebeuren voor de productie

1. De meting van het contrast van beide thema's uitbreiden naar de vensters en laden (fiche van een brief, aanmaakformulieren); de schermen van het menu worden sinds 0.11.0 gemeten.
2. De belangrijkste trajecten spelen met alleen het toetsenbord en met een schermlezer: een brief registreren, toewijzen, behandelen, beantwoorden.
3. De toegankelijkheidsverklaring van het bestuur publiceren, met het contact om een gebrek te melden. De toepassing geeft een melding al door via de knop "Melden".
