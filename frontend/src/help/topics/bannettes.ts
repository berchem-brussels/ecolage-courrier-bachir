import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "bannettes", path: "/bannettes", group: "main", titleKey: "nav.bannettes", roles: ["agent", "chef_service", "secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran regroupe le courrier à traiter, par bannette. Le secrétariat y attribue les courriers aux services. Les agents et les responsables de service y retrouvent le courrier de leur service, celui qui leur est confié et celui qu'ils reçoivent en copie.", nl: "Dit scherm groepeert de te behandelen post per bakje. Het secretariaat wijst er de brieven toe aan de diensten. De bedienden en diensthoofden vinden er de post van hun dienst terug, die aan hen toevertrouwd is en die ze in kopie ontvangen." },
  layout: [
    { fr: "[[1]] Les onglets sont les bannettes. Le nombre entre parenthèses est le nombre de courriers qu'elle contient. Le secrétariat voit {{box.a_enregistrer}} et {{box.a_attribuer}}. Les agents et les responsables voient {{box.mon_service}}, {{box.moi}} et {{box.en_copie}}.", nl: "[[1]] De tabbladen zijn de bakjes. Het aantal tussen haakjes is het aantal brieven erin. Het secretariaat ziet {{box.a_enregistrer}} en {{box.a_attribuer}}. De bedienden en diensthoofden zien {{box.mon_service}}, {{box.moi}} en {{box.en_copie}}." },
    { fr: "[[2]] La liste montre le courrier de la bannette choisie. Un clic sur une ligne ouvre la fiche du courrier, avec son attribution.", nl: "[[2]] De lijst toont de post van het gekozen bakje. Een klik op een rij opent de fiche van de brief, met zijn toewijzing." },
    { fr: "Si vous avez un rôle dans les deux entités, la liste {{layout.entity}} de l'en-tête choisit l'entité dont vous voyez les bannettes.", nl: "Als u een rol in beide entiteiten hebt, kiest de lijst {{layout.entity}} in de kop van welke entiteit u de bakjes ziet." },
    { fr: "Un clic sur {{box.a_enregistrer}} ouvre la file des fichiers déposés, à enregistrer.", nl: "Een klik op {{box.a_enregistrer}} opent de wachtrij van de neergelegde bestanden, die geregistreerd moeten worden." },
    { fr: "Les agents et les responsables voient aussi l'onglet {{box.clos}} : il garde les courriers clos de leur service, qui ne figurent plus dans les autres onglets.", nl: "Bedienden en diensthoofden zien ook het tabblad {{box.clos}}: daarin staan de afgesloten brieven van hun dienst, die niet meer in de andere tabbladen staan." },
  ],
  overviewShot: "bannettes-overview",
  procedures: [
    {
      title: { fr: "Traiter plusieurs courriers à la fois", nl: "Meerdere brieven tegelijk verwerken" },
      when: { fr: "Quand plusieurs courriers demandent le même geste : les attribuer au même service, les prendre en charge ou les clore avec le même motif.", nl: "Wanneer meerdere brieven dezelfde handeling vragen: ze aan dezelfde dienst toewijzen, ze in behandeling nemen of ze met dezelfde reden afsluiten." },
      steps: [
        { fr: "Cochez la case au début de chaque ligne concernée (au plus 100).", nl: "Vink het vakje vooraan op elke betrokken rij aan (hoogstens 100)." },
        { fr: "Secrétariat : cliquez sur {{batch.attribute}}, choisissez le {{batch.service}} et, pour un courrier qui a déjà un service, le {{batch.reason}}.", nl: "Secretariaat: klik op {{batch.attribute}}, kies de {{batch.service}} en, voor een brief die al een dienst heeft, de {{batch.reason}}." },
        { fr: "Agent : cliquez sur {{batch.take}}, ou sur {{batch.close}} puis choisissez le {{batch.close_reason}}.", nl: "Bediende: klik op {{batch.take}}, of op {{batch.close}} en kies dan de {{batch.close_reason}}." },
        { fr: "Lisez le {{batch.result}} : il compte les courriers traités et donne la raison de chaque refus.", nl: "Lees het {{batch.result}}: het telt de verwerkte brieven en geeft de reden van elke weigering." },
      ],
      result: { fr: "Chaque courrier est traité comme si vous l'aviez fait sur sa fiche : mêmes droits, même historique, même journal. Un courrier refusé n'empêche pas les autres.", nl: "Elke brief wordt verwerkt alsof u het op zijn fiche had gedaan: dezelfde rechten, dezelfde geschiedenis, hetzelfde logboek. Een geweigerde brief houdt de andere niet tegen." },
    },
    {
      title: { fr: "Marquer un courrier comme favori", nl: "Een brief als favoriet markeren" },
      when: { fr: "Quand vous voulez retrouver vite un courrier que vous suivez.", nl: "Wanneer u een brief die u opvolgt snel wilt terugvinden." },
      steps: [
        { fr: "Cliquez sur l'étoile {{fav.add}} au début de sa ligne, ou à côté du numéro dans la fiche.", nl: "Klik op de ster {{fav.add}} vooraan op zijn rij, of naast het nummer in de fiche." },
        { fr: "Retrouvez vos favoris dans l'onglet {{box.favoris}} des {{nav.bannettes}}.", nl: "Vind uw favorieten terug in het tabblad {{box.favoris}} van de {{nav.bannettes}}." },
      ],
      result: { fr: "L'étoile est la vôtre : personne d'autre ne la voit. Un courrier que vous ne voyez plus, par exemple réattribué à un autre service, quitte vos favoris.", nl: "De ster is van u: niemand anders ziet ze. Een brief die u niet meer ziet, bijvoorbeeld toegewezen aan een andere dienst, verdwijnt uit uw favorieten." },
    },
    {
      title: { fr: "Enregistrer un filtre", nl: "Een filter bewaren" },
      when: { fr: "Quand vous refaites souvent la même recherche, par exemple les courriers en retard d'un service.", nl: "Wanneer u vaak dezelfde zoekopdracht doet, bijvoorbeeld de brieven van een dienst die te laat zijn." },
      steps: [
        { fr: "Réglez la liste : onglet, recherche, filtres et tri.", nl: "Stel de lijst in: tabblad, zoekopdracht, filters en sortering." },
        { fr: "Cliquez sur {{filters.saved.save}}, tapez un {{filters.saved.name}} et cliquez sur {{common.save}}.", nl: "Klik op {{filters.saved.save}}, typ een {{filters.saved.name}} en klik op {{common.save}}." },
        { fr: "Plus tard, choisissez-le dans la liste {{filters.saved}} : la liste se règle d'un coup.", nl: "Kies hem later in de lijst {{filters.saved}}: de lijst wordt in één keer ingesteld." },
      ],
      result: { fr: "Vos filtres sont propres à vous et à cet écran (30 au plus). {{filters.saved.delete}} retire le filtre choisi sans changer la liste.", nl: "Uw filters zijn van u en van dit scherm (hoogstens 30). {{filters.saved.delete}} verwijdert de gekozen filter zonder de lijst te wijzigen." },
    },
    {
      title: { fr: "Recevoir les notifications par courriel", nl: "De meldingen per e-mail ontvangen" },
      when: { fr: "Quand vous voulez être prévenu par courriel d'un courrier attribué, d'un rappel, d'une échéance, d'une tâche ou d'une mention, sans garder l'application ouverte.", nl: "Wanneer u per e-mail verwittigd wilt worden van een toegewezen brief, een herinnering, een vervaldatum, een taak of een vermelding, zonder de toepassing open te houden." },
      steps: [
        { fr: "Ouvrez votre menu, en haut à droite, sur votre nom, puis choisissez {{notifmail.title}}.", nl: "Open uw menu, rechtsboven, op uw naam, en kies daarna {{notifmail.title}}." },
        { fr: "Choisissez {{notifmail.immediate}} ou {{notifmail.quotidien}}, puis cliquez sur {{common.save}}.", nl: "Kies {{notifmail.immediate}} of {{notifmail.quotidien}} en klik daarna op {{common.save}}." },
      ],
      result: { fr: "Les notifications créées à partir de maintenant partent aussi par courriel, à votre adresse de connexion : quelques minutes après, réunies en un message, ou en un résumé chaque matin. Le courriel donne le numéro du courrier, son type et un lien, jamais l'objet ni l'expéditeur. Une notification déjà lue dans la cloche ne part pas.", nl: "De meldingen die vanaf nu ontstaan, vertrekken ook per e-mail naar uw aanmeldadres: enkele minuten later, samen in één bericht, of in een overzicht elke ochtend. De e-mail geeft het nummer van de brief, het type en een link, nooit het onderwerp of de afzender. Een melding die al in de bel gelezen is, vertrekt niet." },
      errors: [
        { problem: { fr: "Je ne reçois aucun courriel.", nl: "Ik ontvang geen enkele e-mail." }, solution: { fr: "La fenêtre le dit quand la messagerie de l'application n'est pas encore réglée : l'administrateur la règle dans Paramètres. Vérifiez aussi le dossier des indésirables, et qu'une notification n'a pas déjà été lue dans la cloche.", nl: "Het venster meldt het wanneer de berichtendienst van de toepassing nog niet ingesteld is: de beheerder stelt hem in bij Parameters. Controleer ook de map ongewenste e-mail, en of een melding niet al in de bel gelezen werd." } },
      ],
    },
    {
      title: { fr: "Attribuer un courrier", nl: "Een brief toewijzen" },
      when: { fr: "Quand un courrier vient d'être enregistré et doit être confié à un service. Cette action revient au secrétariat et au gestionnaire du registre.", nl: "Wanneer een brief net geregistreerd is en aan een dienst moet worden toevertrouwd. Deze actie komt toe aan het secretariaat en aan de registerbeheerder." },
      steps: [
        { fr: "Ouvrez {{nav.bannettes}} dans le menu, puis l'onglet {{box.a_attribuer}}.", nl: "Open {{nav.bannettes}} in het menu en daarna het tabblad {{box.a_attribuer}}." },
        { fr: "Cliquez sur la ligne du courrier : la fiche s'ouvre à droite.", nl: "Klik op de rij van de brief: de fiche opent rechts." },
        { fr: "Dans le cadre {{attr.title}}, choisissez le {{attr.service}}. Un seul service traite un courrier à la fois.", nl: "Kies in het kader {{attr.title}} de {{attr.service}}. Telkens behandelt maar één dienst een brief." },
        { fr: "Si vous le souhaitez, choisissez un {{attr.agent}} du service, et des {{attr.copies}} qui recevront le courrier pour information.", nl: "Kies desgewenst een {{attr.agent}} van de dienst en {{attr.copies}} die de brief ter informatie ontvangen." },
        { fr: "Cliquez sur {{attr.submit}}.", nl: "Klik op {{attr.submit}}." },
      ],
      result: { fr: "Le courrier quitte {{box.a_attribuer}}. Il apparaît dans la bannette du service, ou dans celle de l'agent nommé, et les personnes concernées reçoivent une notification. Le changement est inscrit à l'historique de l'attribution.", nl: "De brief verlaat {{box.a_attribuer}}. Hij verschijnt in het bakje van de dienst, of in dat van de aangeduide bediende, en de betrokken personen ontvangen een melding. De wijziging wordt in de geschiedenis van de toewijzing genoteerd." },
      errors: [
        { problem: { fr: "Je change le service d'un courrier déjà attribué et l'enregistrement est refusé.", nl: "Ik wijzig de dienst van een reeds toegewezen brief en de opslag wordt geweigerd." }, solution: { fr: "Un motif est obligatoire dans ce cas : écrivez-le dans {{attr.reason}}.", nl: "In dat geval is een reden verplicht: schrijf ze in {{attr.reason}}." } },
        { problem: { fr: "Le service que je cherche n'est pas dans la liste.", nl: "De dienst die ik zoek staat niet in de lijst." }, solution: { fr: "La liste ne propose que les services de l'entité du courrier. Demandez à l'administrateur de rattacher le service à cette entité.", nl: "De lijst stelt enkel de diensten van de entiteit van de brief voor. Vraag de beheerder de dienst aan die entiteit te koppelen." } },
      ],
      shots: ["bannettes-attribution"],
    },
    {
      title: { fr: "Retrouver le courrier de son service", nl: "De post van zijn dienst terugvinden" },
      when: { fr: "Quand vous traitez le courrier d'un service, comme agent ou comme responsable.", nl: "Wanneer u de post van een dienst behandelt, als bediende of als diensthoofd." },
      steps: [
        { fr: "Ouvrez {{nav.bannettes}} dans le menu.", nl: "Open {{nav.bannettes}} in het menu." },
        { fr: "Choisissez {{box.mon_service}} pour le courrier confié à votre service, {{box.moi}} pour celui qui vous est confié personnellement, ou {{box.en_copie}} pour celui que vous recevez pour information.", nl: "Kies {{box.mon_service}} voor de post die aan uw dienst is toevertrouwd, {{box.moi}} voor de post die persoonlijk aan u is toevertrouwd, of {{box.en_copie}} voor de post die u ter informatie ontvangt." },
        { fr: "Cliquez sur une ligne pour ouvrir la fiche et lire le courrier et ses fichiers.", nl: "Klik op een rij om de fiche te openen en de brief en zijn bestanden te lezen." },
      ],
      result: { fr: "Vous lisez le courrier. Vous ne le modifiez pas : seul le secrétariat corrige, attribue ou annule un courrier. Chaque ouverture est inscrite au journal des consultations.", nl: "U leest de brief. U wijzigt hem niet: enkel het secretariaat corrigeert, wijst toe of annuleert een brief. Elke opening wordt in het raadplegingslogboek genoteerd." },
      errors: [
        { problem: { fr: "Mes bannettes restent vides alors que mon service reçoit du courrier.", nl: "Mijn bakjes blijven leeg terwijl mijn dienst post ontvangt." }, solution: { fr: "Vous n'êtes peut-être rattaché à aucun service : l'écran l'indique en haut de la page. Demandez à l'administrateur de vous rattacher à votre service.", nl: "U bent misschien aan geen enkele dienst gekoppeld: het scherm meldt dat bovenaan de pagina. Vraag de beheerder u aan uw dienst te koppelen." } },
      ],
    },
    {
      title: { fr: "Nommer ou changer l'agent d'un courrier", nl: "De bediende van een brief aanduiden of wijzigen" },
      when: { fr: "Quand le courrier d'un service doit être confié à une personne précise. Le responsable du service le fait sans passer par le secrétariat.", nl: "Wanneer de post van een dienst aan een bepaalde persoon moet worden toevertrouwd. Het diensthoofd doet dit zonder via het secretariaat te gaan." },
      steps: [
        { fr: "Ouvrez la fiche du courrier depuis {{box.mon_service}}.", nl: "Open de fiche van de brief vanuit {{box.mon_service}}." },
        { fr: "Dans le cadre {{attr.title}}, choisissez la personne dans {{attr.agent}}. Seules les personnes du service sont proposées.", nl: "Kies in het kader {{attr.title}} de persoon in {{attr.agent}}. Enkel de personen van de dienst worden voorgesteld." },
        { fr: "Cliquez sur {{attr.agent.set}}.", nl: "Klik op {{attr.agent.set}}." },
      ],
      result: { fr: "Le courrier entre dans la bannette {{box.moi}} de la personne nommée, qui reçoit une notification. Pour retirer la nomination, videz le champ et enregistrez : le courrier reste dans la bannette du service.", nl: "De brief komt in het bakje {{box.moi}} van de aangeduide persoon, die een melding ontvangt. Om de aanduiding in te trekken, maakt u het veld leeg en slaat u op: de brief blijft in het bakje van de dienst." },
    },
    {
      title: { fr: "Renvoyer un courrier au secrétariat", nl: "Een brief terugsturen naar het secretariaat" },
      when: { fr: "Quand un courrier attribué à votre service n'est pas le sien.", nl: "Wanneer een aan uw dienst toegewezen brief niet voor die dienst is." },
      steps: [
        { fr: "Ouvrez la fiche du courrier depuis {{box.mon_service}}.", nl: "Open de fiche van de brief vanuit {{box.mon_service}}." },
        { fr: "Écrivez le motif dans {{attr.return.reason}}, par exemple le service qui devrait le traiter.", nl: "Schrijf de reden in {{attr.return.reason}}, bijvoorbeeld de dienst die hem zou moeten behandelen." },
        { fr: "Cliquez sur {{attr.return}}, puis sur {{yes}} pour confirmer.", nl: "Klik op {{attr.return}} en daarna op {{yes}} om te bevestigen." },
      ],
      result: { fr: "Le courrier quitte votre bannette et revient dans {{box.a_attribuer}}, où le secrétariat lit votre motif et le réattribue. Vous ne le voyez plus.", nl: "De brief verlaat uw bakje en keert terug naar {{box.a_attribuer}}, waar het secretariaat uw reden leest en hem opnieuw toewijst. U ziet hem niet meer." },
      errors: [
        { problem: { fr: "Le bouton {{attr.return}} ne répond pas.", nl: "De knop {{attr.return}} reageert niet." }, solution: { fr: "Le motif est obligatoire : écrivez-le d'abord. Un service qui reçoit seulement le courrier en copie ne peut pas le renvoyer.", nl: "De reden is verplicht: schrijf ze eerst. Een dienst die de brief enkel in kopie ontvangt, kan hem niet terugsturen." } },
      ],
    },
    {
      title: { fr: "Suivre ses notifications", nl: "Zijn meldingen opvolgen" },
      when: { fr: "Quand vous voulez savoir quel courrier vous a été confié ou renvoyé.", nl: "Wanneer u wilt weten welke brief aan u is toevertrouwd of teruggestuurd." },
      steps: [
        { fr: "Cliquez sur la cloche {{notif.title}}, en haut de l'écran. Le chiffre indique les notifications non lues.", nl: "Klik op de bel {{notif.title}} bovenaan het scherm. Het cijfer geeft de ongelezen meldingen aan." },
        { fr: "Cliquez sur une notification : la fiche du courrier s'ouvre.", nl: "Klik op een melding: de fiche van de brief opent." },
        { fr: "Cliquez sur {{notif.mark_all}} pour vider le compteur sans ouvrir chaque courrier.", nl: "Klik op {{notif.mark_all}} om de teller te legen zonder elke brief te openen." },
      ],
      result: { fr: "Une notification donne seulement la nature de l'événement et le numéro du courrier, jamais son objet. Une notification d'un courrier que vous ne pouvez plus lire disparaît.", nl: "Een melding geeft enkel de aard van de gebeurtenis en het nummer van de brief, nooit het onderwerp. Een melding van een brief die u niet meer kunt lezen verdwijnt." },
    },
    {
      title: { fr: "Prendre un courrier en charge et le clore", nl: "Een brief in behandeling nemen en afsluiten" },
      when: { fr: "Quand un courrier vous est confié personnellement et que vous le traitez. La prise en charge revient à la personne nommée pour le courrier ; la clôture revient à cette personne ou au responsable du service.", nl: "Wanneer een brief u persoonlijk is toevertrouwd en u hem behandelt. De inbehandelingname komt toe aan de persoon die voor de brief is aangeduid; de afsluiting aan die persoon of aan het diensthoofd." },
      steps: [
        { fr: "Ouvrez {{nav.bannettes}} dans le menu, puis l'onglet {{box.moi}}.", nl: "Open {{nav.bannettes}} in het menu en daarna het tabblad {{box.moi}}." },
        { fr: "Cliquez sur la ligne du courrier : la fiche s'ouvre à droite.", nl: "Klik op de rij van de brief: de fiche opent rechts." },
        { fr: "Dans le cadre {{treat.title}}, cliquez sur {{treat.take}}. Votre nom apparaît sur la fiche et le courrier passe en traitement.", nl: "Klik in het kader {{treat.title}} op {{treat.take}}. Uw naam verschijnt op de fiche en de brief gaat in behandeling." },
        { fr: "Quand le traitement est terminé, choisissez le {{treat.close_reason}}, ajoutez si vous le souhaitez une {{treat.close.note}}, puis cliquez sur {{treat.close}}.", nl: "Wanneer de behandeling afgerond is, kiest u de {{treat.close_reason}}, voegt u desgewenst een {{treat.close.note}} toe en klikt u op {{treat.close}}." },
      ],
      result: { fr: "Le courrier est clos. Il quitte les onglets {{box.mon_service}} et {{box.moi}} et se retrouve dans l'onglet {{box.clos}}. Le secrétariat reçoit une notification, et chaque étape est inscrite à l'historique complet de la fiche.", nl: "De brief is afgesloten. Hij verlaat de tabbladen {{box.mon_service}} en {{box.moi}} en staat in het tabblad {{box.clos}}. Het secretariaat ontvangt een melding en elke stap staat in de volledige geschiedenis van de fiche." },
      errors: [
        { problem: { fr: "Je ne vois pas le bouton de prise en charge.", nl: "Ik zie de knop om in behandeling te nemen niet." }, solution: { fr: "Si un agent est nommé pour ce courrier, lui seul peut le prendre en charge : demandez au responsable du service ou au secrétariat de vous nommer dans le cadre {{attr.title}}. Si personne n'est nommé, tout membre du service traitant le peut ; vérifiez que vous êtes rattaché à ce service.", nl: "Als er een bediende is aangeduid, kan enkel die persoon de brief in behandeling nemen: vraag het diensthoofd of het secretariaat u aan te duiden in het kader {{attr.title}}. Is niemand aangeduid, dan kan elk lid van de behandelende dienst dat; controleer of u aan die dienst bent gekoppeld." } },
        { problem: { fr: "Je veux modifier le courrier alors qu'il est clos.", nl: "Ik wil de brief wijzigen terwijl hij afgesloten is." }, solution: { fr: "Un courrier clos se rouvre d'abord : cette action revient au secrétariat et au gestionnaire du registre, avec un motif.", nl: "Een afgesloten brief wordt eerst heropend: dat komt toe aan het secretariaat en aan de beheerder van het register, met een reden." } },
      ],
      roles: ["agent", "chef_service"],
    },
    {
      title: { fr: "Commenter un courrier", nl: "Een opmerking bij een brief plaatsen" },
      when: { fr: "Quand vous voulez laisser une remarque sur le traitement : une précision pour votre service, ou une information pour toute l'entité.", nl: "Wanneer u een opmerking over de behandeling wilt achterlaten: een toelichting voor uw dienst of een mededeling voor de hele entiteit." },
      steps: [
        { fr: "Ouvrez la fiche du courrier depuis {{nav.bannettes}}.", nl: "Open de fiche van de brief via {{nav.bannettes}}." },
        { fr: "Dans le cadre {{treat.title}}, sous {{treat.comments}}, choisissez {{treat.comment.scope}} : {{treat.scope.service}} ou {{treat.scope.entity}}. Le choix est à refaire à chaque commentaire.", nl: "Kies in het kader {{treat.title}}, onder {{treat.comments}}, {{treat.comment.scope}}: {{treat.scope.service}} of {{treat.scope.entity}}. De keuze moet bij elke opmerking opnieuw gemaakt worden." },
        { fr: "Écrivez {{treat.comment.body}}, puis cliquez sur {{treat.comment.add}}.", nl: "Schrijf {{treat.comment.body}} en klik daarna op {{treat.comment.add}}." },
      ],
      result: { fr: "Le commentaire apparaît dans la liste et dans l'historique. Il ne se modifie pas et ne se supprime pas : on le complète par un autre. L'agent nommé reçoit une notification, sans le texte du commentaire.", nl: "De opmerking verschijnt in de lijst en in de geschiedenis. Ze kan niet gewijzigd of gewist worden: men vult ze aan met een andere. De aangeduide bediende ontvangt een melding, zonder de tekst van de opmerking." },
      errors: [
        { problem: { fr: "Un collègue d'un autre service ne voit pas mon commentaire.", nl: "Een collega van een andere dienst ziet mijn opmerking niet." }, solution: { fr: "Un commentaire réservé au service traitant n'est lu que par ce service et par le registre. Choisissez {{treat.scope.entity}} pour qu'il soit lu de toutes les personnes qui voient le courrier.", nl: "Een opmerking voor de behandelende dienst wordt enkel door die dienst en het register gelezen. Kies {{treat.scope.entity}} zodat ze gelezen wordt door iedereen die de brief ziet." } },
      ],
    },
    {
      title: { fr: "Demander l'enregistrement complet d'un pli confidentiel", nl: "De volledige registratie van een vertrouwelijke omslag aanvragen" },
      when: { fr: "Quand vous avez reçu et ouvert un pli confidentiel qui doit finalement être traité comme un courrier ordinaire.", nl: "Wanneer u een vertrouwelijke omslag hebt ontvangen en geopend die uiteindelijk als een gewone brief behandeld moet worden." },
      steps: [
        { fr: "Ouvrez la fiche du pli depuis {{nav.bannettes}}, puis le cadre {{conf.title}}.", nl: "Open de fiche van de omslag via {{nav.bannettes}} en daarna het kader {{conf.title}}." },
        { fr: "Écrivez, si vous le voulez, une {{conf.full_request.note}} : l'objet en quelques mots et le service concerné, sans donnée sensible.", nl: "Schrijf eventueel een {{conf.full_request.note}}: het onderwerp in enkele woorden en de betrokken dienst, zonder gevoelige gegevens." },
        { fr: "Cliquez sur {{conf.full_request}}.", nl: "Klik op {{conf.full_request}}." },
      ],
      result: { fr: "Le message {{conf.full_request.done}} s'affiche. Le secrétariat et le gestionnaire du registre reçoivent une notification ; ils changent le niveau du courrier, complètent l'objet et ajoutent le scan.", nl: "Het bericht {{conf.full_request.done}} verschijnt. Het secretariaat en de registerbeheerder krijgen een melding; zij wijzigen het niveau van de brief, vullen het onderwerp aan en voegen de scan toe." },
      errors: [
        { problem: { fr: "Le bouton {{conf.full_request}} n'apparaît pas.", nl: "De knop {{conf.full_request}} verschijnt niet." }, solution: { fr: "Seul le destinataire nommé le voit, après la remise du pli, et une seule demande peut être en cours. Si le registre n'a pas encore enregistré la remise, demandez-le-lui.", nl: "Enkel de genoemde bestemmeling ziet hem, na de overhandiging van de omslag, en er kan maar één aanvraag lopen. Als het register de overhandiging nog niet heeft geregistreerd, vraag het hem dan." } },
      ],
    },
    {
      title: { fr: "Viser un courrier", nl: "Een brief viseren" },
      when: { fr: "Quand un circuit de visa vous désigne : le courrier est dans l'onglet {{box.a_viser}}.", nl: "Wanneer een visumcircuit u aanduidt: de brief staat in het tabblad {{box.a_viser}}." },
      steps: [
        { fr: "Ouvrez l'onglet {{box.a_viser}} et cliquez sur le courrier.", nl: "Open het tabblad {{box.a_viser}} en klik op de brief." },
        { fr: "Dans le cadre {{circuit.card}}, cliquez sur {{circuit.act.vise}} ; pour ajouter une remarque, écrivez-la puis cliquez sur {{circuit.act.vise_remarque}}.", nl: "Klik in het kader {{circuit.card}} op {{circuit.act.vise}}; om een opmerking toe te voegen, schrijf ze en klik op {{circuit.act.vise_remarque}}." },
        { fr: "Si le courrier n'est pas pour ce circuit, écrivez pourquoi et cliquez sur {{circuit.act.reoriente}}.", nl: "Als de brief niet voor dit circuit is, schrijf waarom en klik op {{circuit.act.reoriente}}." },
      ],
      result: { fr: "Le courrier passe à l'étape suivante, ou le circuit est terminé ; une réorientation prévient le secrétariat.", nl: "De brief gaat naar de volgende stap, of het circuit is afgerond; een heroriëntatie verwittigt het secretariaat." },
    },
  ],
  faq: [
    { q: { fr: "Qui voit un courrier ?", nl: "Wie ziet een brief?" }, a: { fr: "Le secrétariat et le gestionnaire du registre voient tout le registre de leur entité. Un agent ou un responsable voit les courriers attribués à son service, ceux où son service est en copie et ceux où il est nommé. Les autres personnes, l'administrateur compris, ne voient rien.", nl: "Het secretariaat en de registerbeheerder zien het hele register van hun entiteit. Een bediende of diensthoofd ziet de brieven die aan zijn dienst zijn toegewezen, die waar zijn dienst in kopie staat en die waarvoor hij is aangeduid. De andere personen, de beheerder inbegrepen, zien niets." } },
    { q: { fr: "Un courrier de l'autre entité peut-il m'être attribué ?", nl: "Kan een brief van de andere entiteit aan mij worden toegewezen?" }, a: { fr: "Non. Un rôle vaut pour une seule entité : un agent de l'administration communale ne voit jamais le courrier du CPAS, même si son service est commun aux deux entités.", nl: "Nee. Een rol geldt voor één enkele entiteit: een bediende van het gemeentebestuur ziet nooit de post van het OCMW, ook al is zijn dienst gemeenschappelijk voor beide entiteiten." } },
    { q: { fr: "Quelle est la différence entre {{box.mon_service}} et {{box.moi}} ?", nl: "Wat is het verschil tussen {{box.mon_service}} en {{box.moi}}?" }, a: { fr: "{{box.mon_service}} montre tout le courrier confié à votre service, y compris celui d'un collègue. {{box.moi}} montre seulement celui dont vous êtes l'agent nommé.", nl: "{{box.mon_service}} toont alle post die aan uw dienst is toevertrouwd, ook die van een collega. {{box.moi}} toont enkel de post waarvoor u de aangeduide bediende bent." } },
    { q: { fr: "Un courrier renvoyé au secrétariat est-il perdu ?", nl: "Is een naar het secretariaat teruggestuurde brief verloren?" }, a: { fr: "Non. Il revient dans {{box.a_attribuer}} avec le motif du renvoi, et l'historique de la fiche garde toutes les étapes. Le secrétariat le réattribue au bon service.", nl: "Nee. Hij keert terug naar {{box.a_attribuer}} met de reden van de terugsturing, en de geschiedenis van de fiche bewaart alle stappen. Het secretariaat wijst hem opnieuw toe aan de juiste dienst." } },
  ],
  seeAlso: ["register", "inbox", "users"],
  shots: [
    { id: "bannettes-overview", path: "/bannettes", marks: [{ sel: ".ant-tabs-nav" }, { sel: ".ant-table" }], caption: { fr: "Bannettes du courrier", nl: "Postbakken" } },
    { id: "bannettes-attribution", path: "/bannettes", actions: [{ "clickSel": ".ant-table-row" }, { "wait": 600 }, { "scroll": ".ant-drawer form >> nth=0" }, { "wait": 300 }], clip: "drawer", marks: [{ sel: ".ant-drawer .ant-card", text: "attr.title" }, { sel: ".ant-drawer button.ant-btn-primary", text: "attr.submit" }], caption: { fr: "Attribution d'un courrier", nl: "Toewijzing van een brief" } },
  ],
};
export default topic;
