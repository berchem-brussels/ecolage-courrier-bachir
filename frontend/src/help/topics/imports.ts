import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "import", path: "/admin/import", group: "admin", titleKey: "nav.import", roles: ["admin"],
  purpose: { fr: "Cet écran charge en une fois les services ou les agents depuis un classeur Excel ou un fichier CSV, par exemple un export de l'outil des ressources humaines. L'administrateur l'utilise à l'installation, puis à chaque réorganisation. L'import ajoute et met à jour ; il ne retire ni ne désactive jamais rien.", nl: "Dit scherm laadt in één keer de diensten of de medewerkers vanuit een Excel-werkmap of een CSV-bestand, bijvoorbeeld een export uit de personeelstool. De beheerder gebruikt het bij de installatie en daarna bij elke reorganisatie. De import voegt toe en werkt bij; hij verwijdert of deactiveert nooit iets." },
  layout: [
    { fr: "[[1]] Les trois temps : {{imp.step.file}}, {{imp.step.mapping}}, {{imp.step.result}}.", nl: "[[1]] De drie stappen: {{imp.step.file}}, {{imp.step.mapping}}, {{imp.step.result}}." },
    { fr: "[[2]] Le choix entre {{imp.resource.services}} et {{imp.resource.agents}}, le bouton {{imp.template}} et la zone de dépôt du fichier.", nl: "[[2]] De keuze tussen {{imp.resource.services}} en {{imp.resource.agents}}, de knop {{imp.template}} en de zone om het bestand neer te leggen." },
    { fr: "[[3]] {{imp.history}} : les imports déjà faits, avec leurs nombres.", nl: "[[3]] {{imp.history}}: de al uitgevoerde imports, met hun aantallen." },
  ],
  overviewShot: "imports-overview",
  procedures: [
    {
      title: { fr: "Importer les services", nl: "De diensten importeren" },
      when: { fr: "À l'installation, ou quand l'organigramme change.", nl: "Bij de installatie, of wanneer het organogram wijzigt." },
      steps: [
        { fr: "Choisissez {{imp.resource.services}}, cliquez sur {{imp.template}} et remplissez le modèle : un service par ligne.", nl: "Kies {{imp.resource.services}}, klik op {{imp.template}} en vul het model in: één dienst per rij." },
        { fr: "Glissez le fichier dans la zone de dépôt.", nl: "Sleep het bestand naar de neerlegzone." },
        { fr: "Vérifiez la correspondance entre les champs et les colonnes du fichier, à l'aide de l'aperçu.", nl: "Controleer de koppeling tussen de velden en de kolommen van het bestand, met behulp van het voorbeeld." },
        { fr: "Cliquez sur {{imp.simulate}} et lisez le résultat : rien n'est encore écrit.", nl: "Klik op {{imp.simulate}} en lees het resultaat: er is nog niets geschreven." },
        { fr: "Si le résultat vous convient, cliquez sur {{imp.run}}.", nl: "Als het resultaat u past, klik op {{imp.run}}." },
      ],
      result: { fr: "Les services nouveaux sont créés, ceux qui existaient sous le même nom français sont mis à jour. Chaque ligne ignorée porte sa raison.", nl: "De nieuwe diensten worden aangemaakt, de diensten die al onder dezelfde Franse naam bestonden, worden bijgewerkt. Elke genegeerde rij vermeldt haar reden." },
      errors: [
        { problem: { fr: "Une ligne est ignorée : « entité inconnue ».", nl: "Een rij wordt genegeerd: « onbekende entiteit »." }, solution: { fr: "La colonne des entités doit porter les codes des registres (écran Entités et registres), séparés par un point-virgule.", nl: "De kolom van de entiteiten moet de codes van de registers bevatten (scherm Entiteiten en registers), gescheiden door een puntkomma." } },
      ],
    },
    {
      title: { fr: "Importer les agents et leur rattachement", nl: "De medewerkers en hun koppeling importeren" },
      when: { fr: "Après l'import des services, pour créer les comptes et les rattacher à leurs services.", nl: "Na de import van de diensten, om de accounts aan te maken en aan hun diensten te koppelen." },
      steps: [
        { fr: "Choisissez {{imp.resource.agents}} et préparez le fichier d'après le modèle : une ligne par personne et par entité, avec son rôle et ses services.", nl: "Kies {{imp.resource.agents}} en bereid het bestand voor volgens het model: één rij per persoon en per entiteit, met zijn rol en zijn diensten." },
        { fr: "Déposez le fichier, vérifiez la correspondance, cliquez sur {{imp.simulate}}, puis sur {{imp.run}}.", nl: "Leg het bestand neer, controleer de koppeling, klik op {{imp.simulate}} en daarna op {{imp.run}}." },
      ],
      result: { fr: "Les comptes absents sont créés ; les comptes présents reçoivent le rôle et les services de la ligne, sans rien perdre. Un compte créé a un mot de passe que personne ne connaît : la personne entre par Microsoft, ou vous lui en donnez un dans l'écran des utilisateurs.", nl: "De ontbrekende accounts worden aangemaakt; de bestaande accounts krijgen de rol en de diensten van de rij, zonder iets te verliezen. Een aangemaakt account heeft een wachtwoord dat niemand kent: de persoon meldt zich aan via Microsoft, of u geeft er een in het scherm van de gebruikers." },
    },
  ],
  faq: [
    { q: { fr: "Que se passe-t-il si j'importe deux fois le même fichier ?", nl: "Wat gebeurt er als ik hetzelfde bestand twee keer importeer?" }, a: { fr: "Rien de plus : les lignes déjà à jour sont comptées « inchangées ». Il n'y a jamais de doublon.", nl: "Niets extra: de rijen die al bijgewerkt zijn, worden als « ongewijzigd » geteld. Er komen nooit dubbels." } },
    { q: { fr: "L'import retire-t-il un agent absent du fichier ?", nl: "Verwijdert de import een medewerker die niet in het bestand staat?" }, a: { fr: "Non. Un départ se traite dans l'écran des utilisateurs, en désactivant le compte.", nl: "Neen. Een vertrek wordt behandeld in het scherm van de gebruikers, door het account te deactiveren." } },
  ],
  seeAlso: ["services", "users", "entities"],
  shots: [
    { id: "imports-overview", path: "/admin/import", marks: [{ sel: ".ant-steps" }, { sel: ".ant-upload-drag" }, { sel: ".ant-card ~ .ant-card" }], caption: { fr: "Import des services et des agents", nl: "Import van de diensten en de medewerkers" } },
  ],
};
export default topic;
