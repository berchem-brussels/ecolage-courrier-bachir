import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "gdpr", path: "/rgpd", group: "admin", titleKey: "nav.gdpr", roles: ["admin", "auditeur"],
  purpose: { fr: "Cet écran réunit ce que demande la protection des données pour le courrier : durées de conservation par type, droits des personnes, registre article 30, analyse d'impact, tiers destinataires et journal des consultations. L'administrateur le modifie ; l'auditeur le lit. Il ne montre aucun courrier.", nl: "Dit scherm brengt samen wat de gegevensbescherming voor de post vraagt: bewaartermijnen per type, rechten van de personen, register artikel 30, effectbeoordeling, derde ontvangers en logboek van de raadplegingen. De beheerder wijzigt het; de auditor leest het. Het toont geen enkele brief." },
  layout: [
    { fr: "[[1]] Les onglets {{gdpr.tab.retention}}, {{gdpr.tab.rights}}, {{gdpr.tab.register}}, {{gdpr.tab.aipd}}, {{gdpr.tab.recipients}} et {{gdpr.tab.journal}} partagent l'écran.", nl: "[[1]] De tabbladen {{gdpr.tab.retention}}, {{gdpr.tab.rights}}, {{gdpr.tab.register}}, {{gdpr.tab.aipd}}, {{gdpr.tab.recipients}} en {{gdpr.tab.journal}} verdelen het scherm." },
    { fr: "[[2]] Dans {{gdpr.tab.retention}}, chaque type de courrier a sa durée en années et sa référence ; un bandeau rappelle qu'elles sont appliquées chaque nuit ; les boutons {{gdpr.simulate}} et {{gdpr.run}} et l'historique des anonymisations sont en bas.", nl: "[[2]] In {{gdpr.tab.retention}} heeft elk brieftype zijn termijn in jaren en zijn referentie; een balk herinnert eraan dat ze elke nacht toegepast worden; de knoppen {{gdpr.simulate}} en {{gdpr.run}} en de geschiedenis van de anonimiseringen staan onderaan." },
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
        { fr: "Onglet {{gdpr.tab.retention}}, cliquez sur {{gdpr.simulate}} : le nombre de courriers et de contacts à anonymiser s'affiche ; rien n'est modifié.", nl: "Tabblad {{gdpr.tab.retention}}, klik op {{gdpr.simulate}}: het aantal te anonimiseren brieven en contacten verschijnt; er wordt niets gewijzigd." },
        { fr: "Pour appliquer tout de suite, cliquez sur {{gdpr.run}} et confirmez.", nl: "Om onmiddellijk toe te passen, klik op {{gdpr.run}} en bevestig." },
      ],
      result: { fr: "Les courriers échus sont anonymisés, leurs pièces supprimées ; une ligne s'ajoute à l'historique. L'action ne se défait pas.", nl: "De vervallen brieven worden geanonimiseerd, hun stukken verwijderd; een rij komt bij de geschiedenis. De handeling kan niet ongedaan worden." },
    },
  ],
  faq: [
    { q: { fr: "Que reste-t-il d'un courrier anonymisé ?", nl: "Wat blijft er over van een geanonimiseerde brief?" }, a: { fr: "Son numéro, ses dates, son type et son service, pour les statistiques. L'objet, l'expéditeur, les commentaires et les pièces disparaissent. Un type sans durée n'est jamais anonymisé.", nl: "Zijn nummer, zijn data, zijn type en zijn dienst, voor de statistieken. Het onderwerp, de afzender, de opmerkingen en de stukken verdwijnen. Een type zonder termijn wordt nooit geanonimiseerd." } },
    { q: { fr: "Que veut dire « Active » dans les tiers destinataires ?", nl: "Wat betekent « Actief » bij de derde ontvangers?" }, a: { fr: "Que l'instance est réglée pour envoyer des données à ce tiers : par exemple, la messagerie est réglée, ou la connexion Microsoft est en service.", nl: "Dat de instantie ingesteld is om gegevens naar die derde te sturen: bijvoorbeeld, de mail is ingesteld, of de Microsoft-aanmelding is in dienst." } },
  ],
  seeAlso: ["consultations", "types", "contacts"],
  shots: [
    { id: "gdpr-overview", path: "/rgpd", marks: [{ sel: ".ant-tabs-nav" }, { sel: ".ant-table" }], caption: { fr: "Écran RGPD, onglet Conservation", nl: "AVG-scherm, tabblad Bewaring" } },
  ],
};
export default topic;
