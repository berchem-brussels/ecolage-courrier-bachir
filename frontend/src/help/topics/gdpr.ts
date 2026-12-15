import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "gdpr", path: "/rgpd", group: "admin", titleKey: "nav.gdpr", roles: ["admin", "auditeur"],
  purpose: { fr: "Cet écran réunit ce que demande la protection des données pour le courrier : durées de conservation par type, droits des personnes, registre article 30, analyse d'impact, tiers destinataires et journal des consultations. L'administrateur le modifie ; l'auditeur le lit. Il ne montre aucun courrier.", nl: "Dit scherm brengt samen wat de gegevensbescherming voor de post vraagt: bewaartermijnen per type, rechten van de personen, register artikel 30, effectbeoordeling, derde ontvangers en logboek van de raadplegingen. De beheerder wijzigt het; de auditor leest het. Het toont geen enkele brief." },
  layout: [
    { fr: "[[1]] Les onglets {{gdpr.tab.retention}}, {{gdpr.tab.rights}}, {{gdpr.tab.register}}, {{gdpr.tab.aipd}}, {{gdpr.tab.recipients}} et {{gdpr.tab.journal}} partagent l'écran.", nl: "[[1]] De tabbladen {{gdpr.tab.retention}}, {{gdpr.tab.rights}}, {{gdpr.tab.register}}, {{gdpr.tab.aipd}}, {{gdpr.tab.recipients}} en {{gdpr.tab.journal}} verdelen het scherm." },
    { fr: "[[2]] Dans {{gdpr.tab.retention}}, chaque type de courrier a sa durée en années et sa référence ; un bandeau rappelle que ces durées ne sont pas encore appliquées.", nl: "[[2]] In {{gdpr.tab.retention}} heeft elk brieftype zijn termijn in jaren en zijn referentie; een balk herinnert eraan dat deze termijnen nog niet toegepast worden." },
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
      result: { fr: "La durée est enregistrée et notée au journal d'audit. Elle sera appliquée par la tâche de conservation quand celle-ci sera livrée ; aujourd'hui, rien n'est effacé.", nl: "De termijn is bewaard en in het auditlogboek genoteerd. Hij wordt toegepast door de bewaartaak zodra die geleverd is; vandaag wordt niets gewist." },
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
      ],
      result: { fr: "Vous avez la liste des courriers que vous voyez. L'export en un fichier de toutes les données d'une personne arrivera avec la tâche de conservation.", nl: "U hebt de lijst van de brieven die u ziet. De export in één bestand van alle gegevens van een persoon komt samen met de bewaartaak." },
    },
  ],
  faq: [
    { q: { fr: "Pourquoi les durées ne s'appliquent-elles pas encore ?", nl: "Waarom worden de termijnen nog niet toegepast?" }, a: { fr: "L'anonymisation à l'échéance est une étape à part du planning. Les durées se préparent maintenant pour qu'elle trouve des valeurs validées par le DPO.", nl: "De anonimisering bij het verstrijken is een aparte stap van de planning. De termijnen worden nu voorbereid zodat ze door de DPO goedgekeurde waarden vindt." } },
    { q: { fr: "Que veut dire « Active » dans les tiers destinataires ?", nl: "Wat betekent « Actief » bij de derde ontvangers?" }, a: { fr: "Que l'instance est réglée pour envoyer des données à ce tiers : par exemple, la messagerie est réglée, ou la connexion Microsoft est en service.", nl: "Dat de instantie ingesteld is om gegevens naar die derde te sturen: bijvoorbeeld, de mail is ingesteld, of de Microsoft-aanmelding is in dienst." } },
  ],
  seeAlso: ["consultations", "types", "contacts"],
  shots: [
    { id: "gdpr-overview", path: "/rgpd", marks: [{ sel: ".ant-tabs-nav" }, { sel: ".ant-table" }], caption: { fr: "Écran RGPD, onglet Conservation", nl: "AVG-scherm, tabblad Bewaring" } },
  ],
};
export default topic;
