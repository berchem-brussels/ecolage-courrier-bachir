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

## Controles die bij elke versie worden gespeeld

| Controle | Commando | Bereik |
| --- | --- | --- |
| Statische regels | `npm run a11y` in `frontend/` | Alle code van de schermen, met `eslint-plugin-jsx-a11y`; 0 fouten vereist |
| Audit van de weergegeven schermen | `npm test` in `frontend/` | `axe-core` op de schermen en vensters die de tests weergeven; geen enkele overtreding toegelaten |
| Labels | `npm test` in `frontend/` | Elk label wijst naar een veld; geen veld zonder naam |
| Opmerkingen van de browser | `frontend/help-capture/recette.mjs` | Op de geïnstalleerde instantie: geen opmerking van Chrome over de labels en velden van de bezochte schermen |

## Beperkingen van de controles

- De tests geven de schermen weer in `jsdom`, dat geen kleuren berekent: het contrast wordt niet gemeten door de automatische audit. Het steunt op het palet van de standaard en op een visuele controle.
- De regel `region` van `axe-core` is uitgeschakeld in de tests die een venster alleen weergeven, buiten de volledige pagina.
- Een automatische audit vindt maar een deel van de gebreken. Er is geen test met een schermlezer gedaan, en ook geen test met de betrokken personen.
- Het volledige traject met het toetsenbord wordt niet bij elke versie door een script opnieuw gespeeld.

## Gekende beperkingen van de toepassing

- De voorvertoning van een geüpload bestand wordt getoond door de pdf-lezer van de browser: de toegankelijkheid hangt af van de browser en van het bestand. Een gescande brief is een beeld zonder tekst; de toepassing doet geen tekenherkenning.
- De pdf-brieven en -lijsten die de toepassing maakt, zijn geen getagde pdf's.
- De statistieken zijn een tabel met balken getekend in CSS; de waarden staan in de tabel, leesbaar zonder de balken.
- De rondleiding en de sneltoetsen bestaan maar op een deel van de schermen.
- De Nederlandse teksten van de interface en van de hulp moeten worden nagelezen door iemand met Nederlands als moedertaal.

## Wat nog moet gebeuren voor de productie

1. Het contrast van beide thema's meten op de gebouwde interface, in een browser.
2. De belangrijkste trajecten spelen met alleen het toetsenbord en met een schermlezer: een brief registreren, toewijzen, behandelen, beantwoorden.
3. De toegankelijkheidsverklaring van het bestuur publiceren, met het contact om een gebrek te melden. De toepassing geeft een melding al door via de knop "Melden".
