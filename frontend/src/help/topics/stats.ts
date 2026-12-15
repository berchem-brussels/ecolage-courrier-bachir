import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "stats", path: "/statistiques", group: "main", titleKey: "nav.stats", roles: ["secretariat", "gestionnaire", "auditeur", "admin"],
  purpose: { fr: "Cet écran compte le courrier d'un registre sur une période : reçus, envoyés, clos, délai moyen, respect des échéances et retards du jour. Il ne montre ni objet ni expéditeur. Le secrétariat, les gestionnaires, les auditeurs et l'administrateur y ont accès.", nl: "Dit scherm telt de post van een register over een periode: ontvangen, verzonden, afgesloten, gemiddelde termijn, naleving van de vervaldagen en achterstand van vandaag. Het toont geen onderwerp of afzender. Het secretariaat, de beheerders, de auditors en de beheerder hebben er toegang toe." },
  layout: [
    { fr: "[[1]] En haut : le {{stats.entity}}, la {{stats.period}} et {{stats.group}}.", nl: "[[1]] Bovenaan: het {{stats.entity}}, de {{stats.period}} en {{stats.group}}." },
    { fr: "[[2]] Le tableau donne une ligne par groupe, avec une barre pour les reçus ; {{stats.export}} télécharge le même tableau.", nl: "[[2]] De tabel geeft een rij per groep, met een balk voor de ontvangen brieven; {{stats.export}} downloadt dezelfde tabel." },
  ],
  overviewShot: "stats-overview",
  procedures: [
    {
      title: { fr: "Obtenir les chiffres d'un trimestre", nl: "De cijfers van een kwartaal opvragen" },
      when: { fr: "Pour un rapport au collège, au conseil ou à la direction.", nl: "Voor een verslag aan het college, de raad of de directie." },
      steps: [
        { fr: "Choisissez le {{stats.entity}} et la {{stats.period}}.", nl: "Kies het {{stats.entity}} en de {{stats.period}}." },
        { fr: "Choisissez {{stats.group}} : {{stats.group.service}}, {{stats.group.type}}, {{stats.group.channel}}, {{stats.group.lang}} ou {{stats.group.month}}.", nl: "Kies {{stats.group}}: {{stats.group.service}}, {{stats.group.type}}, {{stats.group.channel}}, {{stats.group.lang}} of {{stats.group.month}}." },
        { fr: "Cliquez sur {{stats.export}} pour garder le tableau.", nl: "Klik op {{stats.export}} om de tabel te bewaren." },
      ],
      result: { fr: "Vous avez un fichier Excel avec les chiffres de la période.", nl: "U hebt een Excel-bestand met de cijfers van de periode." },
    },
    {
      title: { fr: "Activer le rapport trimestriel", nl: "Het driemaandelijkse verslag activeren" },
      when: { fr: "Pour que les gestionnaires reçoivent les chiffres sans les demander.", nl: "Opdat de beheerders de cijfers krijgen zonder erom te vragen." },
      roles: ["admin"],
      steps: [
        { fr: "Dans le cadre {{stats.report}}, cochez {{stats.report.enabled}}.", nl: "Vink in het kader {{stats.report}} {{stats.report.enabled}} aan." },
        { fr: "Pour vérifier, cliquez sur {{stats.report.send}}.", nl: "Klik ter controle op {{stats.report.send}}." },
      ],
      result: { fr: "Au début de chaque trimestre, les gestionnaires de chaque registre reçoivent un courriel avec le fichier du trimestre écoulé.", nl: "Bij het begin van elk kwartaal krijgen de beheerders van elk register een e-mail met het bestand van het voorbije kwartaal." },
    },
  ],
  faq: [
    { q: { fr: "Les courriers confidentiels sont-ils comptés ?", nl: "Worden de vertrouwelijke brieven geteld?" }, a: { fr: "Oui, dans les totaux, sans qu'aucun contenu ne soit montré.", nl: "Ja, in de totalen, zonder dat er inhoud getoond wordt." } },
  ],
  seeAlso: ["register", "dashboard"],
  shots: [
    { id: "stats-overview", path: "/statistiques", marks: [{ sel: ".ant-form, .ant-space" }, { sel: ".ant-table" }], caption: { fr: "Statistiques", nl: "Statistieken" } },
  ],
};
export default topic;
