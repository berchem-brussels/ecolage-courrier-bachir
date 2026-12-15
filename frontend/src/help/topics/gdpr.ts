import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "gdpr", path: "/rgpd", group: "admin", titleKey: "nav.gdpr", roles: ["admin", "auditeur"],
  purpose: { fr: "Cet écran réunit ce que demande la protection des données pour le courrier : durées de conservation par type, droits des personnes, registre article 30, analyse d'impact, tiers destinataires et journal des consultations. L'administrateur le modifie ; l'auditeur le lit. Il ne montre aucun courrier.", nl: "Dit scherm brengt samen wat de gegevensbescherming voor de post vraagt: bewaartermijnen per type, rechten van de personen, register artikel 30, effectbeoordeling, derde ontvangers en logboek van de raadplegingen. De beheerder wijzigt het; de auditor leest het. Het toont geen enkele brief." },
  layout: [
    { fr: "[[1]] Les onglets {{gdpr.tab.retention}}, {{gdpr.tab.rights}}, {{gdpr.tab.register}}, {{gdpr.tab.aipd}}, {{gdpr.tab.recipients}} et {{gdpr.tab.journal}} partagent l'écran.", nl: "[[1]] De tabbladen {{gdpr.tab.retention}}, {{gdpr.tab.rights}}, {{gdpr.tab.register}}, {{gdpr.tab.aipd}}, {{gdpr.tab.recipients}} en {{gdpr.tab.journal}} verdelen het scherm." },
    { fr: "[[2]] Dans {{gdpr.tab.retention}}, chaque type de courrier a sa durée en années et sa référence ; un bandeau rappelle qu'elles sont appliquées chaque nuit ; les boutons {{gdpr.simulate}} et {{gdpr.run}} sont au-dessus du tableau. Sous le tableau, {{gdpr.general.title}} : une durée pour le courrier sortant, une pour le journal, une pour les tickets terminés.", nl: "[[2]] In {{gdpr.tab.retention}} heeft elk brieftype zijn termijn in jaren en zijn referentie; een balk herinnert eraan dat ze elke nacht toegepast worden; de knoppen {{gdpr.simulate}} en {{gdpr.run}} staan boven de tabel. Onder de tabel, {{gdpr.general.title}}: een termijn voor de uitgaande post, een voor het logboek, een voor de afgehandelde tickets." },
  ],
  overviewShot: "gdpr-overview",
  procedures: [
    {
      title: { fr: "Fixer la durée de conservation d'un type de courrier", nl: "De bewaartermijn van een brieftype vastleggen" },
      when: { fr: "Quand le DPO ou l'archiviste a fixé la durée d'un type de courrier, d'après le tableau de tri.", nl: "Wanneer de DPO of de archivaris de termijn van een brieftype heeft vastgelegd, volgens de selectielijst." },
      roles: ["admin"],
      steps: [
        { fr: "Ouvrez {{nav.gdpr}}, onglet {{gdpr.tab.retention}}.", nl: "Open {{nav.gdpr}}, tabblad {{gdpr.tab.retention}}." },
        { fr: "Sur la ligne du type, tapez la durée en années et la {{gdpr.retention.ref}}.", nl: "Typ op de rij van het type de termijn in jaren en de {{gdpr.retention.ref}}." },
        { fr: "Cliquez sur {{common.save}} sur cette ligne.", nl: "Klik op {{common.save}} op die rij." },
      ],
      result: { fr: "La durée est enregistrée et notée au journal d'audit. Elle est appliquée dès la nuit suivante aux courriers de ce type dont la durée est écoulée.", nl: "De termijn is bewaard en in het auditlogboek genoteerd. Hij wordt vanaf de volgende nacht toegepast op de brieven van dat type waarvan de termijn verstreken is." },
    },
    {
      title: { fr: "Fixer les durées générales : courrier sortant, journal et tickets", nl: "De algemene termijnen vastleggen: uitgaande post, logboek en tickets" },
      when: { fr: "Quand le DPO ou l'archiviste a fixé combien de temps garder le courrier sortant, les journaux et les tickets terminés.", nl: "Wanneer de DPO of de archivaris heeft vastgelegd hoelang de uitgaande post, de logboeken en de afgehandelde tickets bewaard worden." },
      roles: ["admin"],
      steps: [
        { fr: "Ouvrez {{nav.gdpr}}, onglet {{gdpr.tab.retention}}, et descendez sous le tableau jusqu'à {{gdpr.general.title}}.", nl: "Open {{nav.gdpr}}, tabblad {{gdpr.tab.retention}}, en ga onder de tabel naar {{gdpr.general.title}}." },
        { fr: "Tapez un nombre d'années, de 1 à 100, dans {{gdpr.retention_outgoing_years}}, {{gdpr.retention_journal_years}} et {{gdpr.retention_tickets_years}}. Un champ laissé vide n'efface rien.", nl: "Typ een aantal jaren, van 1 tot 100, in {{gdpr.retention_outgoing_years}}, {{gdpr.retention_journal_years}} en {{gdpr.retention_tickets_years}}. Een leeg gelaten veld wist niets." },
        { fr: "Cliquez sur {{gdpr.general.save}}, puis sur {{gdpr.simulate}} pour voir ce qui est échu.", nl: "Klik op {{gdpr.general.save}} en daarna op {{gdpr.simulate}} om te zien wat vervallen is." },
      ],
      result: { fr: "Les durées sont enregistrées ; le journal d'audit note l'ancienne et la nouvelle valeur. Dès la nuit suivante : un courrier sortant envoyé ou abandonné depuis plus longtemps perd son objet, son texte et son document final, et garde son numéro de départ et ses dates ; les lignes de journal trop anciennes sont effacées ; un ticket terminé depuis plus longtemps perd son titre, ses textes, sa capture et ses messages.", nl: "De termijnen zijn bewaard; het auditlogboek noteert de oude en de nieuwe waarde. Vanaf de volgende nacht: een uitgaande brief die langer geleden verzonden of opgegeven is, verliest zijn onderwerp, zijn tekst en zijn einddocument en behoudt zijn vertreknummer en zijn data; de te oude logboekregels worden gewist; een ticket dat langer geleden afgehandeld is, verliest zijn titel, teksten, schermafdruk en berichten." },
      errors: [
        { problem: { fr: "Une valeur est refusée.", nl: "Een waarde wordt geweigerd." }, solution: { fr: "Une durée est un nombre entier d'années entre 1 et 100. Pour ne rien effacer, videz le champ.", nl: "Een termijn is een geheel aantal jaren tussen 1 en 100. Maak het veld leeg om niets te wissen." } },
      ],
    },
    {
      title: { fr: "Tenir le registre article 30 et l'état de l'AIPD", nl: "Het register artikel 30 en de stand van de GEB bijhouden" },
      when: { fr: "Quand le DPO vous transmet la fiche du registre des traitements ou que l'analyse d'impact avance.", nl: "Wanneer de DPO u de fiche van het verwerkingsregister bezorgt of de effectbeoordeling vordert." },
      roles: ["admin"],
      steps: [
        { fr: "Onglet {{gdpr.tab.register}} : collez le texte en français dans {{gdpr.register_fr}} et en néerlandais dans {{gdpr.register_nl}}, puis {{common.save}}.", nl: "Tabblad {{gdpr.tab.register}}: plak de tekst in het Frans in {{gdpr.register_fr}} en in het Nederlands in {{gdpr.register_nl}}, en dan {{common.save}}." },
        { fr: "Onglet {{gdpr.tab.aipd}} : choisissez l'{{gdpr.aipd_status}}, notez la {{gdpr.aipd_ref}} et le {{gdpr.dpo_contact}}, puis {{common.save}}.", nl: "Tabblad {{gdpr.tab.aipd}}: kies de {{gdpr.aipd_status}}, noteer de {{gdpr.aipd_ref}} en het {{gdpr.dpo_contact}}, en dan {{common.save}}." },
      ],
      result: { fr: "Les textes sont lisibles par l'auditeur. Le journal d'audit note quels champs ont changé, sans recopier les textes.", nl: "De teksten zijn leesbaar voor de auditor. Het auditlogboek noteert welke velden gewijzigd zijn, zonder de teksten over te nemen." },
    },
    {
      title: { fr: "Répondre à une demande d'accès d'une personne", nl: "Antwoorden op een verzoek om toegang van een persoon" },
      when: { fr: "Quand une personne demande quelles données l'administration a sur elle.", nl: "Wanneer een persoon vraagt welke gegevens het bestuur over hem heeft." },
      steps: [
        { fr: "Lisez l'onglet {{gdpr.tab.rights}} : il rappelle la procédure interne.", nl: "Lees het tabblad {{gdpr.tab.rights}}: het herinnert aan de interne procedure." },
        { fr: "Avec un rôle de registre, ouvrez {{nav.contacts}}, retrouvez la personne et cliquez sur {{contact.open}} : la fiche montre ses courriers reçus et envoyés.", nl: "Open met een registerrol {{nav.contacts}}, zoek de persoon en klik op {{contact.open}}: de fiche toont zijn ontvangen en verzonden brieven." },
        { fr: "Cliquez sur {{contact.export}} : un fichier Excel reprend la fiche, les courriers et les pièces liés à la personne.", nl: "Klik op {{contact.export}}: een Excel-bestand bevat de fiche, de brieven en de stukken die met de persoon verbonden zijn." },
      ],
      result: { fr: "Vous avez un fichier à remettre à la personne. L'export est noté au journal d'audit.", nl: "U hebt een bestand om aan de persoon te bezorgen. De export wordt in het auditlogboek genoteerd." },
    },
    {
      title: { fr: "Vérifier puis appliquer la conservation", nl: "De bewaring controleren en daarna toepassen" },
      when: { fr: "Après avoir changé une durée, pour voir combien de courriers sont échus sans attendre la nuit.", nl: "Na het wijzigen van een termijn, om te zien hoeveel brieven vervallen zijn zonder op de nacht te wachten." },
      roles: ["admin"],
      steps: [
        { fr: "Onglet {{gdpr.tab.retention}}, cliquez sur {{gdpr.simulate}} : le nombre de courriers entrants et sortants, de contacts et de tickets à anonymiser et de lignes de journal à effacer s'affiche ; rien n'est modifié.", nl: "Tabblad {{gdpr.tab.retention}}, klik op {{gdpr.simulate}}: het aantal te anonimiseren inkomende en uitgaande brieven, contacten en tickets en het aantal te wissen logboekregels verschijnt; er wordt niets gewijzigd." },
        { fr: "Pour appliquer tout de suite, cliquez sur {{gdpr.run}} et confirmez.", nl: "Om onmiddellijk toe te passen, klik op {{gdpr.run}} en bevestig." },
      ],
      result: { fr: "Ce qui est échu est anonymisé ou effacé, les fichiers supprimés ; une ligne s'ajoute à l'historique de l'onglet {{gdpr.tab.journal}}, avec les nombres. L'action ne se défait pas.", nl: "Wat vervallen is, wordt geanonimiseerd of gewist, de bestanden verwijderd; een rij komt bij de geschiedenis van het tabblad {{gdpr.tab.journal}}, met de aantallen. De handeling kan niet ongedaan worden." },
    },
  ],
  faq: [
    { q: { fr: "Que reste-t-il d'un courrier anonymisé ?", nl: "Wat blijft er over van een geanonimiseerde brief?" }, a: { fr: "Son numéro, ses dates, son type et son service, pour les statistiques. L'objet, l'expéditeur, les commentaires et les pièces disparaissent. Un type sans durée n'est jamais anonymisé.", nl: "Zijn nummer, zijn data, zijn type en zijn dienst, voor de statistieken. Het onderwerp, de afzender, de opmerkingen en de stukken verdwijnen. Een type zonder termijn wordt nooit geanonimiseerd." } },
    { q: { fr: "Une réponse suit-elle le sort du courrier auquel elle répond ?", nl: "Volgt een antwoord het lot van de brief waarop het antwoordt?" }, a: { fr: "Oui. Quand un courrier entrant est anonymisé, les courriers sortants envoyés ou abandonnés qui lui répondent le sont dans le même passage, même sans durée générale : ils portent les mêmes données. Un brouillon ou un courrier en cours de validation n'est jamais touché.", nl: "Ja. Wanneer een inkomende brief geanonimiseerd wordt, worden de verzonden of opgegeven uitgaande brieven die erop antwoorden in dezelfde doorgang geanonimiseerd, ook zonder algemene termijn: ze bevatten dezelfde gegevens. Een ontwerp of een brief in validatie wordt nooit aangeraakt." } },
    { q: { fr: "Que veut dire « Active » dans les tiers destinataires ?", nl: "Wat betekent « Actief » bij de derde ontvangers?" }, a: { fr: "Que l'instance est réglée pour envoyer des données à ce tiers : par exemple, la messagerie est réglée, ou la connexion Microsoft est en service.", nl: "Dat de instantie ingesteld is om gegevens naar die derde te sturen: bijvoorbeeld, de mail is ingesteld, of de Microsoft-aanmelding is in dienst." } },
  ],
  seeAlso: ["consultations", "types", "contacts"],
  shots: [
    { id: "gdpr-overview", path: "/rgpd", marks: [{ sel: ".ant-tabs-nav" }, { sel: ".ant-table" }], caption: { fr: "Écran RGPD, onglet Conservation", nl: "AVG-scherm, tabblad Bewaring" } },
  ],
};
export default topic;
