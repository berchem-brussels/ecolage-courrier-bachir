import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "help", path: "/help", group: "help", titleKey: "nav.help", roles: ["agent", "chef_service", "secretariat", "gestionnaire", "auditeur", "admin"],
  purpose: { fr: "Le mode d'emploi de tous les écrans que vos rôles ouvrent : des parcours pas à pas pour un travail complet, une fiche par écran avec ses procédures, les questions générales et les nouveautés. Cherchez un mot dans tout le mode d'emploi ou imprimez-le.", nl: "De handleiding van alle schermen die uw rollen openen: stap-voor-stapparcours voor een volledig werk, een fiche per scherm met zijn procedures, de algemene vragen en de nieuwigheden. Zoek een woord in de hele handleiding of druk ze af." },
  layout: [
    { fr: "[[1]] La recherche {{help.search}} trouve un mot dans les titres, les étapes et les questions de toutes vos fiches.", nl: "[[1]] De zoekfunctie {{help.search}} vindt een woord in de titels, de stappen en de vragen van al uw fiches." },
    { fr: "[[2]] Le bouton {{help.print}} ouvre tout le mode d'emploi dans un nouvel onglet, prêt à imprimer. L'administrateur et le gestionnaire du registre y trouvent aussi {{help.faq.add}}.", nl: "[[2]] De knop {{help.print}} opent de hele handleiding in een nieuw tabblad, klaar om af te drukken. De beheerder en de registerbeheerder vinden er ook {{help.faq.add}}." },
    { fr: "[[3]] La liste de gauche donne les {{help.journeys}}, les fiches des écrans rangées comme le menu, les {{help.general}} et les {{help.info}} : nouveautés et contact du support.", nl: "[[3]] De lijst links geeft de {{help.journeys}}, de fiches van de schermen ingedeeld zoals het menu, de {{help.general}} en de {{help.info}}: nieuwigheden en contact van de ondersteuning." },
    { fr: "[[4]] À droite, le contenu choisi : un parcours, une fiche avec {{help.where}} et {{help.open_screen}}, ou les questions.", nl: "[[4]] Rechts de gekozen inhoud: een parcours, een fiche met {{help.where}} en {{help.open_screen}}, of de vragen." },
  ],
  overviewShot: "help-overview",
  procedures: [
    {
      title: { fr: "Suivre un parcours pas à pas", nl: "Een parcours stap voor stap volgen" },
      when: { fr: "Quand vous découvrez l'application, un nouveau rôle ou un travail que vous faites rarement.", nl: "Wanneer u de toepassing, een nieuwe rol of een werk dat u zelden doet, ontdekt." },
      steps: [
        { fr: "Ouvrez {{nav.help}} dans le menu, ou cliquez sur {{help.full}} dans le panneau {{help.button}} d'un écran.", nl: "Open {{nav.help}} in het menu, of klik op {{help.full}} in het paneel {{help.button}} van een scherm." },
        { fr: "Dans la liste de gauche, sous {{help.journeys}}, choisissez le travail à faire.", nl: "Kies in de lijst links, onder {{help.journeys}}, het werk dat u wilt doen." },
        { fr: "Lisez chaque étape ; le lien sous une étape ouvre la procédure de la fiche qui convient.", nl: "Lees elke stap; de link onder een stap opent de procedure van de juiste fiche." },
      ],
      result: { fr: "Vous suivez le travail d'un bout à l'autre, d'un écran à l'autre, sans chercher la bonne fiche.", nl: "U volgt het werk van begin tot einde, van scherm tot scherm, zonder de juiste fiche te zoeken." },
    },
    {
      title: { fr: "Chercher dans le mode d'emploi", nl: "In de handleiding zoeken" },
      when: { fr: "Quand vous cherchez comment faire une action précise.", nl: "Wanneer u zoekt hoe u een bepaalde handeling uitvoert." },
      steps: [
        { fr: "Tapez au moins deux lettres dans {{help.search}}, par exemple le nom d'un bouton ; les accents et les majuscules ne comptent pas.", nl: "Typ minstens twee letters in {{help.search}}, bijvoorbeeld de naam van een knop; accenten en hoofdletters tellen niet." },
        { fr: "Cliquez sur un résultat : la fiche s'ouvre sur la procédure trouvée.", nl: "Klik op een resultaat: de fiche opent op de gevonden procedure." },
      ],
      result: { fr: "Les fiches, procédures et questions qui contiennent le mot sont listées ; un clic ouvre la bonne.", nl: "De fiches, procedures en vragen die het woord bevatten, worden opgesomd; een klik opent de juiste." },
      errors: [
        { problem: { fr: "Rien ne s'affiche.", nl: "Er verschijnt niets." }, solution: { fr: "Essayez un mot plus court ou un autre mot. Vous pouvez aussi poser la question avec {{tickets.report}}.", nl: "Probeer een korter woord of een ander woord. U kunt de vraag ook stellen met {{tickets.report}}." } },
      ],
    },
    {
      title: { fr: "Imprimer le mode d'emploi", nl: "De handleiding afdrukken" },
      when: { fr: "Quand vous voulez un exemplaire papier, par exemple pour une formation.", nl: "Wanneer u een papieren exemplaar wilt, bijvoorbeeld voor een opleiding." },
      steps: [
        { fr: "Cliquez sur {{help.print}}.", nl: "Klik op {{help.print}}." },
        { fr: "Dans le nouvel onglet, la fenêtre d'impression de votre navigateur s'ouvre : choisissez l'imprimante ou l'enregistrement en PDF.", nl: "In het nieuwe tabblad opent het afdrukvenster van uw browser: kies de printer of opslaan als pdf." },
      ],
      result: { fr: "Vos parcours, puis vos fiches, une par page et procédures dépliées, puis les questions générales sortent dans la langue de l'interface.", nl: "Uw parcours, dan uw fiches, één per pagina en met uitgeklapte procedures, en dan de algemene vragen worden afgedrukt in de taal van de interface." },
    },
    {
      title: { fr: "Trouver un écran dans le menu", nl: "Een scherm in het menu vinden" },
      when: { fr: "Quand vous ne savez plus dans quel groupe du menu se trouve un écran.", nl: "Wanneer u niet meer weet in welke groep van het menu een scherm staat." },
      steps: [
        { fr: "Tapez une partie du nom de l'écran, ou un mot voisin (« scan », « poste », « absence »), dans {{menu.find}} au-dessus du menu.", nl: "Typ een deel van de naam van het scherm, of een verwant woord (« scan », « post », « afwezigheid »), in {{menu.find}} boven het menu." },
        { fr: "La liste des écrans trouvés remplace le menu, avec le groupe de chacun ; cliquez sur l'écran, ou appuyez sur Entrée pour ouvrir le premier.", nl: "De lijst van de gevonden schermen vervangt het menu, met de groep van elk scherm; klik op het scherm, of druk op Enter om het eerste te openen." },
        { fr: "Échap vide le champ et rend le menu.", nl: "Escape maakt het veld leeg en toont het menu weer." },
      ],
      result: { fr: "L'écran s'ouvre et son groupe se déplie dans le menu. Seuls les écrans de vos rôles sont proposés.", nl: "Het scherm opent en zijn groep klapt open in het menu. Alleen de schermen van uw rollen worden voorgesteld." },
      shots: ["help-menu"],
    },
    {
      title: { fr: "Ranger le menu par thèmes ou par parcours", nl: "Het menu per thema of per traject indelen" },
      when: { fr: "Quand vous préférez retrouver les écrans dans l'ordre du travail plutôt que par thème, ou l'inverse.", nl: "Wanneer u de schermen liever in de volgorde van het werk dan per thema terugvindt, of omgekeerd." },
      steps: [
        { fr: "Au-dessus du menu, cliquez sur {{menu.view.themes}} ou sur {{menu.view.journey}}.", nl: "Klik boven het menu op {{menu.view.themes}} of op {{menu.view.journey}}." },
        { fr: "Cliquez sur le titre d'un groupe pour l'ouvrir ; le groupe ouvert jusque-là se referme.", nl: "Klik op de titel van een groep om ze te openen; de groep die open stond, klapt dicht." },
      ],
      result: { fr: "Les mêmes écrans sont rangés autrement : {{menu.view.journey}} suit le travail ({{nav.journey.receive}}, {{nav.journey.distribute}}, {{nav.journey.treat}}, {{nav.journey.answer}}, {{nav.journey.follow}}, {{nav.journey.configure}}). Le choix est gardé sur votre compte et vous le retrouvez sur un autre poste.", nl: "Dezelfde schermen worden anders ingedeeld: {{menu.view.journey}} volgt het werk ({{nav.journey.receive}}, {{nav.journey.distribute}}, {{nav.journey.treat}}, {{nav.journey.answer}}, {{nav.journey.follow}}, {{nav.journey.configure}}). De keuze wordt op uw account bewaard en u vindt ze terug op een andere computer." },
    },
    {
      title: { fr: "Relier un assistant IA à votre compte", nl: "Een AI-assistent aan uw account koppelen" },
      when: { fr: "Quand vous utilisez un assistant IA qui sait se connecter à un outil par un connecteur (MCP).", nl: "Wanneer u een AI-assistent gebruikt die zich via een connector (MCP) met een tool kan verbinden." },
      steps: [
        { fr: "Cliquez sur votre nom, en haut à droite, puis sur {{grant.title}} : copiez l'adresse du connecteur.", nl: "Klik rechtsboven op uw naam en dan op {{grant.title}}: kopieer het adres van de connector." },
        { fr: "Dans votre assistant, ajoutez un connecteur avec cette adresse : il ouvre l'application dans votre navigateur.", nl: "Voeg in uw assistent een connector toe met dit adres: hij opent de toepassing in uw browser." },
        { fr: "Connectez-vous si besoin, lisez l'écran {{oauth.title}}, puis cliquez sur {{oauth.approve}}.", nl: "Meld u indien nodig aan, lees het scherm {{oauth.title}} en klik op {{oauth.approve}}." },
      ],
      result: { fr: "L'assistant lit et agit avec vos droits, jamais davantage ; il vous soumet toute annulation. Vous le déconnectez quand vous voulez dans {{grant.title}}.", nl: "De assistent leest en handelt met uw rechten, nooit meer; hij legt u elke annulering voor. U koppelt hem los wanneer u wilt in {{grant.title}}." },
    },
  ],
  faq: [
    { q: { fr: "Une procédure ne correspond pas à ce que je vois. Que faire ?", nl: "Een procedure komt niet overeen met wat ik zie. Wat moet ik doen?" }, a: { fr: "Signalez-le avec {{tickets.report}} en indiquant la fiche concernée : le mode d'emploi doit toujours décrire l'écran réel.", nl: "Meld het met {{tickets.report}} en vermeld de betrokken fiche: de handleiding moet altijd het echte scherm beschrijven." } },
    { q: { fr: "Une fenêtre « Nouveautés » s'est ouverte à ma connexion. Comment la relire ?", nl: "Bij het aanmelden ging een venster « Nieuw » open. Hoe lees ik het opnieuw?" }, a: { fr: "Après chaque mise à jour, l'application vous dit une seule fois ce qui change pour vous ; {{release.ok}} la referme pour de bon. Pour la relire, ouvrez le menu de votre compte, en haut à droite, et choisissez {{release.menu}} : vous y trouvez aussi les notes des versions précédentes. Elles sont aussi ici, dans la liste de gauche, sous {{help.info}}.", nl: "Na elke update zegt de toepassing u één keer wat voor u verandert; {{release.ok}} sluit het venster voorgoed. Om het opnieuw te lezen, open het menu van uw account rechtsboven en kies {{release.menu}}: u vindt er ook de nota's van de vorige versies. Ze staan ook hier, in de lijst links, onder {{help.info}}." } },
    { q: { fr: "À quoi sert le bouton rond en bas à droite ?", nl: "Waarvoor dient de ronde knop rechtsonder?" }, a: { fr: "Il ouvre {{chat.title}} : tapez une question courte, en français ou en néerlandais (« déposer un scan », « liste de dépôt postal »). La réponse renvoie à l'écran qui convient, avec {{chat.go}} si votre rôle l'ouvre. L'assistant fonctionne dans votre navigateur, sans intelligence artificielle : votre question n'est ni envoyée ni gardée.", nl: "Hij opent de {{chat.title}}: typ een korte vraag, in het Nederlands of het Frans (« bestand neerleggen », « lijst van postafgifte »). Het antwoord verwijst naar het juiste scherm, met {{chat.go}} als uw rol het opent. De assistent werkt in uw browser, zonder artificiële intelligentie: uw vraag wordt niet verstuurd of bewaard." } },
  ],
  seeAlso: ["tickets", "accessibility"],
  shots: [
    { id: "help-overview", path: "/help", marks: [{ sel: ".app-help-side .ant-input-search" }, { sel: ".app-help-side button", text: "help.print" }, { sel: ".app-help-menu" }, { sel: ".app-help-main" }], caption: { fr: "Mode d'emploi", nl: "Handleiding" } },
    { id: "help-menu", path: "/registre", marks: [{ sel: ".app-menu-find" }, { sel: ".app-menu-view" }, { sel: ".app-nav .ant-menu-submenu-open" }], caption: { fr: "Menu : « Trouver un écran », organisation du menu, groupe ouvert", nl: "Menu: « Een scherm zoeken », indeling van het menu, open groep" } },
  ],
};
export default topic;
