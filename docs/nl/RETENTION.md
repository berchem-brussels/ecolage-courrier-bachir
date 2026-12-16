# Bewaring van de gegevens

Het Frans is de referentie; deze vertaling moet nog worden nagelezen.

Wat de toepassing bewaart, hoe lang, en wat ze zelf wist. De toepassing past de termijnen toe die men haar opgeeft; ze kiest ze niet. De wettelijke termijnen worden vastgelegd met de functionaris voor gegevensbescherming en de archivaris, en daarna ingevoerd in het scherm "AVG". Bij de installatie is geen enkele termijn ingesteld: niets wordt geanonimiseerd zolang niemand beslist heeft.

## Principe

De toepassing anonimiseert liever dan te verwijderen: het register behoudt het nummer, de data, het type en de dienst, om doorlopend te blijven en voor de statistieken; wat een persoon identificeert of zijn zaak beschrijft, wordt gewist. Een anonimisering kan niet ongedaan worden gemaakt. Alleen een eerdere back-up bevat de gegevens nog, tot zijn eigen vervaldatum.

## Instelbare termijnen

| Termijn | Waar instellen | Eenheid | Standaard |
| --- | --- | --- | --- |
| Inkomende post, per brieftype | "AVG", tabblad "Bewaring"; velden `retention_years` en `retention_ref` van het type | Jaren | Leeg |
| Uitgaande post | Zelfde tabblad, "Algemene termijnen"; parameter `retention.outgoing_years` | Jaren | Leeg |
| Logboek | Parameter `retention.journal_years` | Jaren | Leeg |
| Afgehandelde tickets | Parameter `retention.tickets_years` | Jaren | Leeg |
| Wachtrij "Te registreren" en geweigerde bestanden | "Parameters", ophaling; parameter `intake.purge_days` | Dagen | `31` |
| Zoeken naar dubbels bij de ophaling | Parameter `intake.dedup_days` | Dagen | `30` |

De referentie van een type (`retention_ref`) dient om de regel te noteren die de termijn verantwoordt, bijvoorbeeld de regel van de selectielijst van het archief. De algemene termijnen gelden voor de hele instantie, niet per entiteit.

## Wat de bewaartaak doet

Ze draait één keer per dag. De beheerder kan ze ook starten in het scherm "AVG": "Simuleren" telt wat geraakt zou worden zonder iets te wijzigen, "Nu toepassen" vraagt een bevestiging.

| Gegeven | Wanneer | Wat gewist wordt | Wat blijft |
| --- | --- | --- | --- |
| Inkomende brief | Ontvangstdatum plus de termijn van zijn type | Onderwerp, afzender, nota's, commentaren, taken, visumopmerkingen, oorspronkelijke e-mail; de bestanden worden van de schijf verwijderd | Nummer, data, type, dienst, stand |
| Uitgaande brief | Verzonden of opgegeven, en ofwel is zijn termijn voorbij, ofwel is de brief waarop hij antwoordt geanonimiseerd | Onderwerp, tekst, referentie, ondertekenaar, volgnummer, redenen; het einddocument wordt van de schijf verwijderd | Vertreknummer, data, dienst, verzendwijze |
| Logboek | Na de termijn van het logboek | Regels van het auditlogboek, van het raadplegingslogboek, van de oproepen van de vaktoepassingen en van de beveiligingswaarschuwingen (0.10.0) | De recentere regels |
| Ticket | Opgelost, gesloten, geweigerd of geannuleerd sinds langer dan de termijn | Titel, teksten, context, schermafdruk, berichten | Referentie, type, prioriteit, stand, data |
| Contact van de aard "persoon" | Al zijn brieven, inkomend en uitgaand, zijn geanonimiseerd | Naam, contactgegevens, ondernemingsnummer | De rij, gemarkeerd |

Een ontwerp, een uitgaande brief in validatie en een open ticket worden nooit geraakt. Een brieftype zonder termijn wordt nooit geanonimiseerd. Elke doorloop wordt opgenomen in de geschiedenis van het scherm "AVG" en in het auditlogboek, met aantallen, nooit met inhoud.

## Wat zonder instelling vervalt

| Gegeven | Termijn |
| --- | --- |
| Sessie van een persoon | 8 uur |
| Lopende Microsoft-aanmelding (`auth_pending`) | 10 minuten |
| Bestand van een onderbroken upload | 1 uur |
| Bevestigingstoken van een tool in twee stappen | 5 minuten |
| OAuth-autorisatiecode | 1 minuut |
| OAuth-toegangstoken, vernieuwingstoken | 1 uur, 30 dagen |
| Geschiedenis van de webhookverzendingen | 30 dagen |
| Back-ups bewaard door `backup.sh` | 30 dagen |

## Rechten van de personen

- Inzage: op de fiche van een contact maakt "Zijn gegevens exporteren" een werkmap van alles wat de toepassing over die persoon bewaart; de export wordt in het logboek geschreven.
- Verbetering: een contact wordt verbeterd in het scherm "Contacten"; twee dubbele fiches worden samengevoegd.
- Wissing: ze verloopt via de anonimisering van de brieven van de persoon, dus via de termijnen hierboven. Er is geen knop om een persoon onmiddellijk te wissen: een bewaarplicht kan zich ertegen verzetten, en de beslissing komt toe aan de functionaris voor gegevensbescherming.

De werkwijze van het bestuur en het register van de verwerkingsactiviteiten worden opgesteld in het scherm "AVG", in het Frans en het Nederlands.

## Gekende beperkingen

- Geen verwijdering in plaats van anonimisering.
- Het vervallen logboek wordt gewist, niet geanonimiseerd.
- De auteur van een geanonimiseerd ticket blijft aan zijn account gekoppeld.
- De lokale FAQ heeft geen termijn: ze mag geen persoonsgegevens bevatten, en het scherm herinnert daaraan.
- Geen eigen rol voor de functionaris voor gegevensbescherming: hij leest het scherm "AVG" met de rol van auditor.
- De back-ups bevatten de gegevens zoals ze waren op de dag van de back-up, gedurende dertig dagen.
