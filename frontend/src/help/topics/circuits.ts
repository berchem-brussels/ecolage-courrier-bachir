import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "circuits", path: "/admin/circuits", group: "admin", titleKey: "nav.circuits", roles: ["gestionnaire", "admin"],
  purpose: { fr: "Cet écran règle deux automatismes d'un registre. Les circuits de visa font viser un courrier par des personnes, dans l'ordre, selon son type ou son service. Les règles de proposition préremplissent le type et le service à l'enregistrement. L'administrateur et les gestionnaires des types s'en servent.", nl: "Dit scherm stelt twee automatismen van een register in. De visumcircuits laten een brief in volgorde viseren door personen, volgens zijn type of dienst. De voorstelregels vullen het type en de dienst in bij de registratie. De beheerder en de beheerders van de types gebruiken het." },
  layout: [
    { fr: "[[1]] Les onglets {{circuit.tab.circuits}} et {{circuit.tab.rules}} partagent l'écran ; le choix du {{circuit.entity}} est en haut.", nl: "[[1]] De tabbladen {{circuit.tab.circuits}} en {{circuit.tab.rules}} verdelen het scherm; de keuze van het {{circuit.entity}} staat bovenaan." },
    { fr: "[[2]] Chaque circuit montre ce qui le déclenche, ses étapes et le nombre de courriers {{circuit.running}}.", nl: "[[2]] Elk circuit toont wat het start, zijn stappen en het aantal brieven {{circuit.running}}." },
  ],
  overviewShot: "circuits-overview",
  procedures: [
    {
      title: { fr: "Créer un circuit de visa", nl: "Een visumcircuit aanmaken" },
      when: { fr: "Quand un type de courrier ou un service doit passer par un visa avant traitement, par exemple celui du secrétaire communal.", nl: "Wanneer een brieftype of een dienst een visum moet krijgen voor de behandeling, bijvoorbeeld dat van de gemeentesecretaris." },
      steps: [
        { fr: "Onglet {{circuit.tab.circuits}}, cliquez sur {{circuit.new}}.", nl: "Tabblad {{circuit.tab.circuits}}, klik op {{circuit.new}}." },
        { fr: "Remplissez le {{circuit.name_fr}} et le {{circuit.name_nl}}, puis choisissez un {{circuit.type}} ou un {{circuit.service}}.", nl: "Vul de {{circuit.name_fr}} en de {{circuit.name_nl}} in en kies een {{circuit.type}} of een {{circuit.service}}." },
        { fr: "Pour chaque étape, choisissez la {{circuit.kind}} et {{circuit.actor}} ; {{circuit.step.add}} ajoute la suivante.", nl: "Kies voor elke stap de {{circuit.kind}} en {{circuit.actor}}; {{circuit.step.add}} voegt de volgende toe." },
        { fr: "Cliquez sur {{common.save}}.", nl: "Klik op {{common.save}}." },
      ],
      result: { fr: "Le circuit démarre pour chaque nouveau courrier de ce type ou attribué à ce service, sauf un courrier confidentiel. La personne de la première étape le trouve dans {{box.a_viser}}.", nl: "Het circuit start voor elke nieuwe brief van dat type of toegewezen aan die dienst, behalve een vertrouwelijke brief. De persoon van de eerste stap vindt hem in {{box.a_viser}}." },
      errors: [
        { problem: { fr: "« Cette personne n'a pas de rôle dans ce registre. »", nl: "« Deze persoon heeft geen rol in dit register. »" }, solution: { fr: "Donnez-lui d'abord un rôle dans le registre (écran Utilisateurs), ou choisissez le secrétariat ou le chef du service.", nl: "Geef hem eerst een rol in het register (scherm Gebruikers), of kies het secretariaat of het diensthoofd." } },
      ],
    },
    {
      title: { fr: "Créer une règle de proposition", nl: "Een voorstelregel aanmaken" },
      when: { fr: "Quand un expéditeur, un mot de l'objet ou une boîte de réception indique toujours le même type et le même service.", nl: "Wanneer een afzender, een woord in het onderwerp of een postvak altijd hetzelfde type en dezelfde dienst aanduidt." },
      steps: [
        { fr: "Onglet {{circuit.tab.rules}}, cliquez sur {{rule.new}}.", nl: "Tabblad {{circuit.tab.rules}}, klik op {{rule.new}}." },
        { fr: "Choisissez la {{rule.match}} et sa valeur, puis le {{rule.type}} et le {{rule.service}}.", nl: "Kies de {{rule.match}} en de waarde ervan, daarna het {{rule.type}} en de {{rule.service}}." },
        { fr: "Réglez l'{{rule.position}} si plusieurs règles peuvent correspondre, puis {{common.save}}.", nl: "Stel de {{rule.position}} in als meerdere regels kunnen passen, en dan {{common.save}}." },
      ],
      result: { fr: "À l'enregistrement, la règle préremplit le type et le service ; la personne les vérifie.", nl: "Bij de registratie vult de regel het type en de dienst in; de persoon controleert ze." },
    },
  ],
  faq: [
    { q: { fr: "Que se passe-t-il si je modifie un circuit en cours ?", nl: "Wat gebeurt er als ik een lopend circuit wijzig?" }, a: { fr: "Les nouveaux courriers suivent les nouvelles étapes. Un courrier déjà dans le circuit continue à l'étape où il est.", nl: "De nieuwe brieven volgen de nieuwe stappen. Een brief die al in het circuit zit, gaat verder bij de stap waar hij is." } },
    { q: { fr: "La personne qui vise voit-elle un courrier confidentiel ?", nl: "Ziet de persoon die viseert een vertrouwelijke brief?" }, a: { fr: "Non : un circuit ne démarre jamais pour un courrier confidentiel.", nl: "Neen: een circuit start nooit voor een vertrouwelijke brief." } },
  ],
  seeAlso: ["types", "bannettes", "registration"],
  shots: [
    { id: "circuits-overview", path: "/admin/circuits", marks: [{ sel: ".ant-tabs-nav" }, { sel: ".ant-table" }], caption: { fr: "Circuits de visa", nl: "Visumcircuits" } },
  ],
};
export default topic;
