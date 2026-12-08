import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "types", path: "/admin/types", group: "admin", titleKey: "nav.types", roles: ["gestionnaire", "admin"],
  purpose: { fr: "Cet écran tient la liste des types de courrier d'une entité : demande d'un citoyen, plainte, candidature spontanée et autres. Le gestionnaire du registre et l'administrateur l'adaptent sans livraison de l'application.", nl: "Dit scherm houdt de lijst van de soorten brieven van een entiteit bij: aanvraag van een burger, klacht, spontane sollicitatie en andere. De registerbeheerder en de beheerder passen ze aan zonder nieuwe versie van de toepassing." },
  layout: [
    { fr: "[[1]] Le bouton {{type.new}}, en haut à droite, ouvre le formulaire de création.", nl: "[[1]] De knop {{type.new}} rechtsboven opent het aanmaakformulier." },
    { fr: "Sous la liste, le cadre {{deadlines.title}} règle les rappels, les escalades et les jours fériés de l'entité.", nl: "Onder de lijst regelt het kader {{deadlines.title}} de herinneringen, de escalaties en de feestdagen van de entiteit." },
    { fr: "Plus bas, le cadre {{tpl.title}} tient les textes de l'accusé de réception et des messages types, en français et en néerlandais.", nl: "Verderop houdt het kader {{tpl.title}} de teksten van de ontvangstbevestiging en de standaardberichten bij, in het Frans en het Nederlands." },
    { fr: "Tout en bas, le cadre {{letter.title}} règle l'en-tête, la formule finale, la signature et le pied de page des lettres du courrier sortant, et dit si le responsable du service doit valider les courriers.", nl: "Helemaal onderaan regelt het kader {{letter.title}} de hoofding, de slotformule, de handtekening en de voettekst van de brieven van de uitgaande post, en zegt of de dienstverantwoordelijke de brieven moet valideren." },
    { fr: "Si vous avez un rôle dans les deux entités, la liste {{layout.entity}} de l'en-tête choisit l'entité dont vous tenez les types.", nl: "Als u een rol in beide entiteiten hebt, kiest de lijst {{layout.entity}} in de kop van welke entiteit u de soorten beheert." },
    { fr: "[[2]] La liste donne le libellé en français et en néerlandais, le {{type.deadline}}, l'{{type.ack}}, le statut ({{common.active}} ou {{common.inactive}}) et les boutons {{common.edit}} et {{common.deactivate}}.", nl: "[[2]] De lijst geeft het label in het Frans en in het Nederlands, de {{type.deadline}}, de {{type.ack}}, de status ({{common.active}} of {{common.inactive}}) en de knoppen {{common.edit}} en {{common.deactivate}}." },
  ],
  overviewShot: "types-overview",
  procedures: [
    {
      title: { fr: "Ajouter un type de courrier", nl: "Een soort brief toevoegen" },
      when: { fr: "Quand un courrier revient souvent et qu'aucun type existant ne le décrit.", nl: "Wanneer een soort brief vaak terugkomt en geen bestaand soort hem beschrijft." },
      steps: [
        { fr: "Cliquez sur {{type.new}}.", nl: "Klik op {{type.new}}." },
        { fr: "Encodez {{type.label_fr}} : un nom court, au singulier, que tout le secrétariat comprend.", nl: "Vul {{type.label_fr}} in: een korte naam in het enkelvoud die het hele secretariaat begrijpt." },
        { fr: "Encodez {{type.label_nl}}. Si vous n'êtes pas sûr de la traduction, cochez {{common.nl_to_validate}}.", nl: "Vul {{type.label_nl}} in. Als u niet zeker bent van de vertaling, vink {{common.nl_to_validate}} aan." },
        { fr: "Si le courrier doit être traité dans un délai, encodez {{type.deadline_days}}, choisissez la nature des jours ({{type.days.calendrier}} ou {{type.days.ouvrable}}) et, si elle existe, la {{type.legal_ref}}. Cochez {{type.ack_required}} si l'expéditeur doit recevoir un accusé de réception.", nl: "Als de brief binnen een termijn behandeld moet worden, vul dan {{type.deadline_days}} in, kies de soort dagen ({{type.days.calendrier}} of {{type.days.ouvrable}}) en, indien ze bestaat, de {{type.legal_ref}}. Vink {{type.ack_required}} aan als de afzender een ontvangstbevestiging moet krijgen." },
        { fr: "Cliquez sur {{common.save}}.", nl: "Klik op {{common.save}}." },
      ],
      result: { fr: "Le type est proposé dans le formulaire d'enregistrement de cette entité. L'échéance de chaque nouveau courrier de ce type se calcule à l'enregistrement.", nl: "Het soort wordt voorgesteld in het inschrijvingsformulier van deze entiteit. De vervaldatum van elke nieuwe brief van dit soort wordt bij de inschrijving berekend." },
      errors: [
        { problem: { fr: "Le bouton {{common.save}} ne fait rien.", nl: "De knop {{common.save}} doet niets." }, solution: { fr: "Le libellé en français est obligatoire.", nl: "Het Franse label is verplicht." } },
      ],
    },
    {
      title: { fr: "Corriger ou désactiver un type", nl: "Een soort corrigeren of deactiveren" },
      when: { fr: "Quand un libellé est faux ou qu'un type ne doit plus être utilisé.", nl: "Wanneer een label fout is of een soort niet meer gebruikt mag worden." },
      steps: [
        { fr: "Pour corriger, cliquez sur {{common.edit}} sur la ligne du type, modifiez le libellé et cliquez sur {{common.save}}.", nl: "Om te corrigeren, klikt u op {{common.edit}} op de rij van het soort, wijzigt u het label en klikt u op {{common.save}}." },
        { fr: "Pour retirer le type des choix, cliquez sur {{common.deactivate}}, écrivez le motif dans {{common.reason}} et confirmez.", nl: "Om het soort uit de keuzes te halen, klikt u op {{common.deactivate}}, schrijft u de reden in {{common.reason}} en bevestigt u." },
      ],
      result: { fr: "Un type désactivé n'est plus proposé pour les nouveaux courriers, mais les courriers déjà enregistrés le gardent : rien n'est supprimé.", nl: "Een gedeactiveerd soort wordt niet meer voorgesteld voor nieuwe brieven, maar de reeds ingeschreven brieven behouden het: niets wordt gewist." },
    },
    {
      title: { fr: "Régler les rappels, les escalades et les jours de fermeture", nl: "De herinneringen, escalaties en sluitingsdagen regelen" },
      when: { fr: "Quand vous voulez changer le moment des rappels, ou ajouter un jour où l'administration est fermée et qui ne doit pas compter dans les délais en jours ouvrables.", nl: "Wanneer u het moment van de herinneringen wilt wijzigen, of een dag wilt toevoegen waarop het bestuur gesloten is en die niet mag meetellen in de termijnen in werkdagen." },
      steps: [
        { fr: "Ouvrez {{nav.types}} dans le menu et descendez jusqu'au cadre {{deadlines.title}}.", nl: "Open {{nav.types}} in het menu en ga naar het kader {{deadlines.title}}." },
        { fr: "Dans {{deadlines.settings}}, changez le nombre de jours de {{deadlines.reminder_days}}, d'{{deadlines.escalation_days}} ou d'{{deadlines.escalation2_days}}, puis cliquez sur {{common.save}}. Le chiffre 0 supprime le rappel ou l'escalade.", nl: "Wijzig in {{deadlines.settings}} het aantal dagen van {{deadlines.reminder_days}}, {{deadlines.escalation_days}} of {{deadlines.escalation2_days}} en klik daarna op {{common.save}}. Het cijfer 0 schaft de herinnering of de escalatie af." },
        { fr: "Dans {{deadlines.holidays}}, choisissez l'{{deadlines.year}}. Les jours fériés légaux belges y sont déjà. Pour fermer l'administration un jour de plus, choisissez le {{deadlines.day}}, écrivez le {{deadlines.label_fr}} et cliquez sur {{deadlines.add}}.", nl: "Kies in {{deadlines.holidays}} het {{deadlines.year}}. De Belgische wettelijke feestdagen staan er al. Om het bestuur een dag extra te sluiten, kiest u de {{deadlines.day}}, schrijft u de {{deadlines.label_fr}} en klikt u op {{deadlines.add}}." },
      ],
      result: { fr: "Les nouveaux réglages valent pour les courriers à venir ; les échéances déjà calculées ne changent pas. Un jour de fermeture compte dès maintenant dans les délais en jours ouvrables des courriers enregistrés ensuite.", nl: "De nieuwe instellingen gelden voor de volgende brieven; de reeds berekende vervaldatums veranderen niet. Een sluitingsdag telt vanaf nu mee in de termijnen in werkdagen van de daarna geregistreerde brieven." },
      errors: [
        { problem: { fr: "Un jour férié légal est en trop ou en moins.", nl: "Een wettelijke feestdag is te veel of te weinig." }, solution: { fr: "Retirez-le avec {{deadlines.remove}} ou ajoutez-le comme jour de fermeture : la liste est la vôtre.", nl: "Verwijder hem met {{deadlines.remove}} of voeg hem toe als sluitingsdag: de lijst is van u." } },
      ],
    },
    {
      title: { fr: "Adapter un modèle de message", nl: "Een berichtmodel aanpassen" },
      when: { fr: "Quand le texte de l'accusé de réception ou d'un message type ne convient pas à votre administration.", nl: "Wanneer de tekst van de ontvangstbevestiging of van een standaardbericht niet past bij uw bestuur." },
      steps: [
        { fr: "Ouvrez {{nav.types}} dans le menu et descendez au cadre {{tpl.title}}.", nl: "Open {{nav.types}} in het menu en ga naar het kader {{tpl.title}}." },
        { fr: "Choisissez l'onglet voulu, par exemple {{msg.code.accuse}}. Le texte français et le texte néerlandais s'y trouvent.", nl: "Kies het gewenste tabblad, bijvoorbeeld {{msg.code.accuse}}. De Franse en de Nederlandse tekst staan daar." },
        { fr: "Changez le {{tpl.subject}} et le {{tpl.body}}. Vous pouvez utiliser les champs permis écrits entre doubles accolades ; une ligne dont le champ est vide disparaît du message.", nl: "Wijzig het {{tpl.subject}} en de {{tpl.body}}. U kunt de toegestane velden tussen dubbele accolades gebruiken; een regel waarvan het veld leeg is, verdwijnt uit het bericht." },
        { fr: "Cliquez sur {{common.save}}. Pour revenir au texte livré avec l'application, cliquez sur {{tpl.reset}}.", nl: "Klik op {{common.save}}. Om terug te keren naar de tekst die met de toepassing wordt geleverd, klikt u op {{tpl.reset}}." },
      ],
      result: { fr: "Les prochains messages utilisent votre texte. Les messages déjà envoyés ne changent pas.", nl: "De volgende berichten gebruiken uw tekst. De reeds verzonden berichten veranderen niet." },
      errors: [
        { problem: { fr: "L'enregistrement est refusé avec un nom entre doubles accolades.", nl: "Het opslaan wordt geweigerd met een naam tussen dubbele accolades." }, solution: { fr: "Ce champ n'existe pas pour ce modèle : corrigez son orthographe ou retirez-le. Les champs permis sont listés sous le texte.", nl: "Dit veld bestaat niet voor dit model: verbeter de spelling of verwijder het. De toegestane velden staan onder de tekst." } },
      ],
    },
    {
      title: { fr: "Gérer les motifs de clôture", nl: "De redenen van afsluiting beheren" },
      when: { fr: "Quand vous voulez ajouter, corriger ou retirer un motif proposé aux agents qui closent un courrier de l'entité.", nl: "Wanneer u een reden die aan de bedienden wordt voorgesteld bij het afsluiten van een brief van de entiteit, wilt toevoegen, verbeteren of weghalen." },
      steps: [
        { fr: "Ouvrez {{nav.types}} dans le menu. Sous la liste des types, le cadre {{closereason.title}} montre les motifs de l'entité choisie.", nl: "Open {{nav.types}} in het menu. Onder de lijst van soorten toont het kader {{closereason.title}} de redenen van de gekozen entiteit." },
        { fr: "Pour en ajouter un, cliquez sur {{closereason.new}}, écrivez le {{closereason.label_fr}} et, si vous l'avez, le {{closereason.label_nl}}, puis cliquez sur {{common.save}}.", nl: "Om er een toe te voegen, klikt u op {{closereason.new}}, schrijft u het {{closereason.label_fr}} en, indien u het hebt, het {{closereason.label_nl}} en klikt u daarna op {{common.save}}." },
        { fr: "Pour en retirer un, cliquez sur {{common.deactivate}} sur sa ligne, écrivez le motif dans {{common.reason}} et confirmez.", nl: "Om er een weg te halen, klikt u op {{common.deactivate}} op zijn rij, schrijft u de reden in {{common.reason}} en bevestigt u." },
      ],
      result: { fr: "Le nouveau motif est proposé à la prochaine clôture. Un motif désactivé n'est plus proposé, mais les courriers déjà clos avec ce motif le gardent : rien n'est supprimé.", nl: "De nieuwe reden wordt bij de volgende afsluiting voorgesteld. Een gedeactiveerde reden wordt niet meer voorgesteld, maar reeds afgesloten brieven behouden ze: niets wordt gewist." },
    },
  ],
  faq: [
    { q: { fr: "Pourquoi ne puis-je pas enregistrer de courrier ?", nl: "Waarom kan ik geen brief inschrijven?" }, a: { fr: "Si aucun type n'est défini pour l'entité, le formulaire d'enregistrement l'indique. Créez au moins un type ici.", nl: "Als voor de entiteit geen soort gedefinieerd is, meldt het inschrijvingsformulier dat. Maak hier minstens een soort aan." } },
  ],
  seeAlso: ["registration", "settings"],
  shots: [
    { id: "types-overview", path: "/admin/types", marks: [{ sel: ".page-header button" }, { sel: ".ant-table" }], caption: { fr: "Types de courrier", nl: "Soorten brieven" } },
  ],
};
export default topic;
