import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "contacts", path: "/contacts", group: "main", titleKey: "nav.contacts", roles: ["secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran tient la liste des expéditeurs : personnes et organisations. Vous créez un contact avant ou pendant l'enregistrement d'un courrier, vous le corrigez et vous le désactivez quand il ne sert plus.", nl: "Dit scherm houdt de lijst van afzenders bij: personen en organisaties. U maakt een contact aan voor of tijdens de inschrijving van een brief, corrigeert het en deactiveert het wanneer het niet meer dient." },
  layout: [
    { fr: "[[1]] Le bouton {{contact.new}}, en haut à droite, ouvre le formulaire de création.", nl: "[[1]] De knop {{contact.new}} rechtsboven opent het aanmaakformulier." },
    { fr: "[[2]] La recherche {{common.search}} cherche dans le nom, l'organisation, l'adresse e-mail et le numéro d'entreprise ; les boutons {{common.active}}, {{common.inactive}} et {{common.all}} limitent la liste.", nl: "[[2]] De zoekfunctie {{common.search}} zoekt in de naam, de organisatie, het e-mailadres en het ondernemingsnummer; de knoppen {{common.active}}, {{common.inactive}} en {{common.all}} beperken de lijst." },
    { fr: "[[3]] Chaque ligne a les boutons {{contact.open}}, {{common.edit}} et {{common.deactivate}}. {{contact.open}} ouvre la fiche du contact : ses coordonnées, son organisation, les courriers reçus de lui et envoyés à lui, et, pour une organisation, les personnes qui lui sont reliées.", nl: "[[3]] Elke rij heeft de knoppen {{contact.open}}, {{common.edit}} en {{common.deactivate}}. {{contact.open}} opent de fiche van het contact: zijn gegevens, zijn organisatie, de brieven die van hem ontvangen en naar hem verzonden werden en, voor een organisatie, de personen die eraan gekoppeld zijn." },
  ],
  overviewShot: "contacts-overview",
  procedures: [
    {
      title: { fr: "Créer un contact", nl: "Een contact aanmaken" },
      when: { fr: "Quand un expéditeur n'est pas encore dans la liste.", nl: "Wanneer een afzender nog niet in de lijst staat." },
      steps: [
        { fr: "Cherchez d'abord le nom dans {{common.search}} pour éviter un doublon.", nl: "Zoek eerst de naam in {{common.search}} om een dubbel te vermijden." },
        { fr: "Cliquez sur {{contact.new}} et choisissez {{contact.kind}} : {{contact.kind.personne}} ou {{contact.kind.organisation}}.", nl: "Klik op {{contact.new}} en kies {{contact.kind}}: {{contact.kind.personne}} of {{contact.kind.organisation}}." },
        { fr: "Encodez le nom et la {{contact.lang}}. Ajoutez l'adresse e-mail, le téléphone et l'adresse postale si vous les connaissez.", nl: "Vul de naam en de {{contact.lang}} in. Voeg het e-mailadres, de telefoon en het postadres toe als u ze kent." },
        { fr: "Pour une personne qui écrit au nom d'une organisation, choisissez cette organisation dans {{contact.organisation_id}} : tapez au moins deux lettres de son nom. Pour une organisation, le {{contact.company_number}} est contrôlé : un numéro BCE faux est refusé.", nl: "Voor een persoon die namens een organisatie schrijft, kiest u die organisatie in {{contact.organisation_id}}: typ minstens twee letters van haar naam. Voor een organisatie wordt het {{contact.company_number}} gecontroleerd: een fout KBO-nummer wordt geweigerd." },
        { fr: "Cliquez sur {{common.save}}.", nl: "Klik op {{common.save}}." },
      ],
      result: { fr: "Le contact apparaît dans la liste et peut être choisi comme expéditeur.", nl: "Het contact verschijnt in de lijst en kan als afzender gekozen worden." },
      errors: [
        { problem: { fr: "Le bouton {{common.save}} ne fait rien.", nl: "De knop {{common.save}} doet niets." }, solution: { fr: "Le nom est obligatoire, et l'adresse e-mail doit être valable, par exemple prenom.nom@exemple.be.", nl: "De naam is verplicht en het e-mailadres moet geldig zijn, bijvoorbeeld voornaam.naam@voorbeeld.be." } },
        { problem: { fr: "Le numéro d'entreprise est refusé.", nl: "Het ondernemingsnummer wordt geweigerd." }, solution: { fr: "Le numéro BCE compte dix chiffres et commence par 0 ou 1, par exemple 0123.456.749 ; ses deux derniers chiffres sont une clé de contrôle. Recopiez-le depuis un courrier ou depuis la Banque-Carrefour des Entreprises.", nl: "Het KBO-nummer telt tien cijfers en begint met 0 of 1, bijvoorbeeld 0123.456.749; de laatste twee cijfers zijn een controlesleutel. Neem het over van een brief of uit de Kruispuntbank van Ondernemingen." } },
      ],
      shots: ["contacts-create"],
    },
    {
      title: { fr: "Corriger un contact", nl: "Een contact corrigeren" },
      when: { fr: "Quand une adresse ou un nom est faux ou a changé.", nl: "Wanneer een adres of een naam fout is of veranderd is." },
      steps: [
        { fr: "Retrouvez le contact avec {{common.search}}.", nl: "Zoek het contact met {{common.search}}." },
        { fr: "Cliquez sur {{common.edit}} sur sa ligne, corrigez le champ, puis cliquez sur {{common.save}}.", nl: "Klik op {{common.edit}} op zijn rij, corrigeer het veld en klik op {{common.save}}." },
      ],
      result: { fr: "Le contact est corrigé. Les courriers déjà enregistrés gardent le lien vers ce contact.", nl: "Het contact is gecorrigeerd. De reeds ingeschreven brieven behouden de koppeling naar dit contact." },
    },
    {
      title: { fr: "Voir la fiche et l'historique d'un contact", nl: "De fiche en de geschiedenis van een contact bekijken" },
      when: { fr: "Quand vous voulez savoir ce qu'un expéditeur a déjà envoyé, ou ce que l'administration lui a écrit.", nl: "Wanneer u wilt weten wat een afzender al verzonden heeft, of wat het bestuur hem geschreven heeft." },
      steps: [
        { fr: "Retrouvez le contact avec {{common.search}}, puis cliquez sur {{contact.open}} sur sa ligne.", nl: "Zoek het contact met {{common.search}} en klik op {{contact.open}} op zijn rij." },
        { fr: "Lisez les deux tableaux {{contact.history.incoming}} et {{contact.history.outgoing}}. Le numéro permet de retrouver le courrier dans {{nav.register}} ou dans {{nav.outgoing}}.", nl: "Lees de twee tabellen {{contact.history.incoming}} en {{contact.history.outgoing}}. Met het nummer vindt u de brief terug in {{nav.register}} of in {{nav.outgoing}}." },
      ],
      result: { fr: "Vous ne voyez que les courriers de vos registres : un agent de l'AC ne voit pas ceux du CPAS, ni les courriers confidentiels hors de son accès. Une organisation montre aussi ses {{contact.members}}.", nl: "U ziet alleen de brieven van uw registers: een personeelslid van het GB ziet die van het OCMW niet, noch de vertrouwelijke brieven buiten zijn toegang. Een organisatie toont ook haar {{contact.members}}." },
    },
    {
      title: { fr: "Fusionner deux contacts en doublon", nl: "Twee dubbele contacten samenvoegen" },
      when: { fr: "Quand le même expéditeur existe deux fois, par exemple avec et sans accent.", nl: "Wanneer dezelfde afzender twee keer bestaat, bijvoorbeeld met en zonder accent." },
      steps: [
        { fr: "Ouvrez la fiche du doublon à faire disparaître avec {{contact.open}}.", nl: "Open de fiche van de dubbel die moet verdwijnen met {{contact.open}}." },
        { fr: "Cliquez sur {{contact.merge}}.", nl: "Klik op {{contact.merge}}." },
        { fr: "Dans {{contact.merge.into}}, tapez au moins deux lettres et choisissez le contact à garder. Seuls les contacts actifs de même nature sont proposés.", nl: "Typ in {{contact.merge.into}} minstens twee letters en kies het te behouden contact. Alleen actieve contacten van dezelfde aard worden voorgesteld." },
        { fr: "Écrivez le motif dans {{common.reason}}, puis cliquez sur {{contact.merge.confirm}}.", nl: "Schrijf de reden in {{common.reason}} en klik op {{contact.merge.confirm}}." },
      ],
      result: { fr: "Tous les courriers reçus et envoyés du doublon, et les personnes qui lui étaient reliées, passent sur le contact gardé, dans l'AC comme au CPAS. Le doublon est désactivé avec la mention {{contact.merged}} ; sa fiche renvoie au contact gardé. La fusion est inscrite au journal d'audit et ne se défait pas d'un clic : vérifiez le contact choisi avant de confirmer.", nl: "Alle ontvangen en verzonden brieven van de dubbel en de personen die eraan gekoppeld waren, gaan over naar het behouden contact, zowel bij het GB als bij het OCMW. De dubbel wordt gedeactiveerd met de vermelding {{contact.merged}}; zijn fiche verwijst naar het behouden contact. De samenvoeging wordt in het auditlogboek ingeschreven en kan niet met één klik ongedaan gemaakt worden: controleer het gekozen contact voor u bevestigt." },
      errors: [
        { problem: { fr: "Le contact à garder n'est pas proposé.", nl: "Het te behouden contact wordt niet voorgesteld." }, solution: { fr: "On ne fusionne pas une personne dans une organisation, ni dans un contact désactivé. Réactivez-le ou corrigez sa nature d'abord.", nl: "Men voegt geen persoon samen met een organisatie, noch met een gedeactiveerd contact. Heractiveer het of corrigeer eerst zijn aard." } },
      ],
    },
    {
      title: { fr: "Désactiver un contact", nl: "Een contact deactiveren" },
      when: { fr: "Quand un contact ne doit plus être proposé, par exemple une organisation dissoute ou un doublon.", nl: "Wanneer een contact niet meer voorgesteld mag worden, bijvoorbeeld een ontbonden organisatie of een dubbel." },
      steps: [
        { fr: "Cliquez sur {{common.deactivate}} sur la ligne du contact.", nl: "Klik op {{common.deactivate}} op de rij van het contact." },
        { fr: "Écrivez le motif dans {{common.reason}} et confirmez.", nl: "Schrijf de reden in {{common.reason}} en bevestig." },
      ],
      result: { fr: "Le contact n'est plus proposé pour les nouveaux courriers. Rien n'est supprimé : les courriers déjà enregistrés le gardent, et le bouton {{common.inactive}} le montre.", nl: "Het contact wordt niet meer voorgesteld voor nieuwe brieven. Niets wordt gewist: de reeds ingeschreven brieven behouden het en de knop {{common.inactive}} toont het." },
    },
    {
      title: { fr: "Exporter les données d'une personne", nl: "De gegevens van een persoon exporteren" },
      when: { fr: "Quand une personne exerce son droit d'accès.", nl: "Wanneer een persoon zijn recht op toegang uitoefent." },
      roles: ["secretariat", "gestionnaire"],
      steps: [
        { fr: "Ouvrez la fiche de la personne.", nl: "Open de fiche van de persoon." },
        { fr: "Cliquez sur {{contact.export}}.", nl: "Klik op {{contact.export}}." },
      ],
      result: { fr: "Un fichier Excel est téléchargé : fiche, courriers reçus et envoyés, pièces. L'export est noté au journal d'audit.", nl: "Een Excel-bestand wordt gedownload: fiche, ontvangen en verzonden brieven, stukken. De export wordt in het auditlogboek genoteerd." },
    },
  ],
  faq: [
    { q: { fr: "Les contacts de démonstration portent la mention « Fictif ». Que faire ?", nl: "De demonstratiecontacten dragen de vermelding « Fictief ». Wat moet ik doen?" }, a: { fr: "Ce sont des données d'essai. Ne les utilisez pas pour du courrier réel.", nl: "Dit zijn proefgegevens. Gebruik ze niet voor echte post." } },
  ],
  seeAlso: ["registration", "register"],
  shots: [
    { id: "contacts-overview", path: "/contacts", marks: [{ sel: ".page-header button" }, { sel: ".ant-layout-content .ant-input-search" }, { sel: ".ant-table" }], caption: { fr: "Liste des contacts", nl: "Lijst van contacten" } },
    { id: "contacts-create", path: "/contacts", actions: [{"click": "contact.new"}, {"wait": 500}], clip: "modal", marks: [{ sel: "#name" }], caption: { fr: "Création d'un contact", nl: "Een contact aanmaken" } },
  ],
};
export default topic;
