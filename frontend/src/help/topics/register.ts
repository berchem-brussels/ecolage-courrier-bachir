import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "register", path: "/registre", group: "main", titleKey: "nav.register", roles: ["secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran liste les courriers enregistrés dans le registre d'une entité, du plus récent au plus ancien. Vous y retrouvez un courrier, ouvrez sa fiche pour la corriger, lisez ses fichiers ou annulez son enregistrement.", nl: "Dit scherm toont de ingeschreven brieven in het register van een entiteit, van de nieuwste naar de oudste. U vindt er een brief terug, opent zijn fiche om ze te corrigeren, leest zijn bestanden of annuleert zijn inschrijving." },
  layout: [
    { fr: "[[1]] Le bouton {{mail.register}}, en haut à droite, ouvre le formulaire d'enregistrement.", nl: "[[1]] De knop {{mail.register}} rechtsboven opent het inschrijvingsformulier." },
    { fr: "Si vous avez un rôle dans les deux entités, la liste {{layout.entity}} de l'en-tête choisit l'entité dont vous voyez le registre.", nl: "Als u een rol in beide entiteiten hebt, kiest de lijst {{layout.entity}} in de kop van welke entiteit u het register ziet." },
    { fr: "[[2]] La recherche {{common.search}} et les filtres de statut ({{common.all}}, {{mail.status.enregistre}}, {{mail.status.annule}}) et d'année ({{common.year.current}}, {{common.year.previous}}, {{common.year.all}}) limitent la liste.", nl: "[[2]] De zoekfunctie {{common.search}} en de filters op status ({{common.all}}, {{mail.status.enregistre}}, {{mail.status.annule}}) en jaar ({{common.year.current}}, {{common.year.previous}}, {{common.year.all}}) beperken de lijst." },
    { fr: "Le bouton {{filters.title}} ouvre d'autres filtres, et le bouton {{export.menu}} exporte ou imprime la liste affichée avec ses filtres. Un clic sur un titre de colonne trie la liste.", nl: "De knop {{filters.title}} opent andere filters en de knop {{export.menu}} exporteert of drukt de getoonde lijst af met haar filters. Een klik op een kolomtitel sorteert de lijst." },
    { fr: "[[3]] La liste donne le numéro, la date de réception, l'expéditeur, l'objet, le type, l'{{mail.due}} et le statut. Un clic sur une ligne ouvre la fiche du courrier.", nl: "[[3]] De lijst geeft het nummer, de ontvangstdatum, de afzender, het onderwerp, het soort, de {{mail.due}} en de status. Een klik op een rij opent de fiche van de brief." },
  ],
  overviewShot: "register-overview",
  procedures: [
    {
      title: { fr: "Attribuer ou exporter plusieurs courriers à la fois", nl: "Meerdere brieven tegelijk toewijzen of exporteren" },
      when: { fr: "Quand plusieurs courriers du registre vont au même service, ou que vous voulez un fichier de quelques courriers choisis.", nl: "Wanneer meerdere brieven uit het register naar dezelfde dienst gaan, of wanneer u een bestand van enkele gekozen brieven wilt." },
      steps: [
        { fr: "Cochez la case au début de chaque ligne (au plus 100) ; un courrier annulé ne se coche pas.", nl: "Vink het vakje vooraan op elke rij aan (hoogstens 100); een geannuleerde brief kan niet aangevinkt worden." },
        { fr: "Cliquez sur {{batch.attribute}}, choisissez le {{batch.service}}, puis confirmez ; ou ouvrez {{export.menu}} pour un fichier Excel ou CSV de la sélection.", nl: "Klik op {{batch.attribute}}, kies de {{batch.service}} en bevestig; of open {{export.menu}} voor een Excel- of CSV-bestand van de selectie." },
      ],
      result: { fr: "Le {{batch.result}} donne le nombre de courriers attribués et la raison de chaque refus. L'export de la sélection est inscrit au journal comme tout export.", nl: "Het {{batch.result}} geeft het aantal toegewezen brieven en de reden van elke weigering. De export van de selectie staat in het logboek zoals elke export." },
    },
    {
      title: { fr: "Changer le niveau de confidentialité d'un courrier", nl: "Het vertrouwelijkheidsniveau van een brief wijzigen" },
      when: { fr: "Quand un courrier enregistré doit devenir restreint, ou redevenir normal.", nl: "Wanneer een geregistreerde brief beperkt moet worden of weer normaal moet worden." },
      steps: [
        { fr: "Ouvrez la fiche du courrier, puis le cadre {{conf.title}}.", nl: "Open het dossier van de brief en daarna het kader {{conf.title}}." },
        { fr: "Dans {{conf.new_level}}, choisissez {{mail.level.normal}} ou {{mail.level.restreint}}. Un courrier déjà enregistré ne devient pas confidentiel : le pli confidentiel se choisit à l'enregistrement.", nl: "Kies in {{conf.new_level}} {{mail.level.normal}} of {{mail.level.restreint}}. Een reeds geregistreerde brief wordt niet vertrouwelijk: de vertrouwelijke omslag wordt bij de registratie gekozen." },
        { fr: "Pour {{mail.level.restreint}}, choisissez les personnes dans {{mail.designees}}.", nl: "Kies voor {{mail.level.restreint}} de personen in {{mail.designees}}." },
        { fr: "Écrivez le {{conf.reason}} puis cliquez sur {{conf.change}}.", nl: "Schrijf de {{conf.reason}} en klik op {{conf.change}}." },
      ],
      result: { fr: "Le message {{conf.changed}} s'affiche. Le changement est gardé au journal et à l'historique de la fiche, motif compris, lisible du registre seulement ; les personnes qui ne sont plus autorisées ne voient plus le courrier.", nl: "Het bericht {{conf.changed}} verschijnt. De wijziging wordt bewaard in het logboek en de geschiedenis van het dossier, met de reden, enkel leesbaar voor het register; personen die niet meer gemachtigd zijn, zien de brief niet meer." },
      errors: [
        { problem: { fr: "Le bouton {{conf.change}} ne fait rien.", nl: "De knop {{conf.change}} doet niets." }, solution: { fr: "Le motif est vide, ou, pour {{mail.level.restreint}}, aucune personne n'est choisie : le champ manquant est signalé en rouge.", nl: "De reden is leeg of, voor {{mail.level.restreint}}, er is niemand gekozen: het ontbrekende veld wordt rood aangeduid." } },
      ],
    },
    {
      title: { fr: "Répondre à une demande d'enregistrement complet d'un pli", nl: "Op een aanvraag tot volledige registratie van een omslag antwoorden" },
      when: { fr: "Quand la cloche annonce {{notif.kind.demande_enregistrement}} : le destinataire a ouvert le pli et demande qu'il soit enregistré comme un courrier ordinaire.", nl: "Wanneer de bel {{notif.kind.demande_enregistrement}} meldt: de bestemmeling heeft de omslag geopend en vraagt hem als een gewone brief te registreren." },
      steps: [
        { fr: "Ouvrez la fiche du pli depuis la notification ; le cadre {{conf.title}} affiche {{conf.full_request.pending}}, la date, l'auteur et sa note.", nl: "Open de fiche van de omslag via de melding; het kader {{conf.title}} toont {{conf.full_request.pending}}, de datum, de auteur en zijn nota." },
        { fr: "Dans {{conf.new_level}}, choisissez {{mail.level.normal}} ou {{mail.level.restreint}}, écrivez le {{conf.reason}} et cliquez sur {{conf.change}}.", nl: "Kies in {{conf.new_level}} {{mail.level.normal}} of {{mail.level.restreint}}, schrijf de {{conf.reason}} en klik op {{conf.change}}." },
        { fr: "Corrigez ensuite l'objet du courrier et ajoutez le scan, comme pour un courrier ordinaire.", nl: "Verbeter daarna het onderwerp van de brief en voeg de scan toe, zoals voor een gewone brief." },
      ],
      result: { fr: "Le courrier n'est plus confidentiel : il s'attribue et se traite comme les autres. Le changement de niveau est gardé à l'historique avec son motif.", nl: "De brief is niet meer vertrouwelijk: hij wordt toegewezen en behandeld zoals de andere. De niveauwijziging wordt met haar reden in de geschiedenis bewaard." },
      errors: [
        { problem: { fr: "Je ne veux pas lever la confidentialité.", nl: "Ik wil de vertrouwelijkheid niet opheffen." }, solution: { fr: "Gardez le niveau confidentiel et prévenez le destinataire : la demande reste affichée sur la fiche.", nl: "Behoud het vertrouwelijke niveau en verwittig de bestemmeling: de aanvraag blijft op de fiche zichtbaar." } },
      ],
    },
    {
      title: { fr: "Retrouver un courrier", nl: "Een brief terugvinden" },
      when: { fr: "Quand vous cherchez un courrier déjà enregistré.", nl: "Wanneer u een reeds ingeschreven brief zoekt." },
      steps: [
        { fr: "Ouvrez {{nav.register}} dans le menu.", nl: "Open {{nav.register}} in het menu." },
        { fr: "Si la liste {{layout.entity}} de l'en-tête est affichée, choisissez l'entité du courrier.", nl: "Als de lijst {{layout.entity}} in de kop staat, kies de entiteit van de brief." },
        { fr: "Tapez dans {{common.search}} le numéro, un mot de l'objet, le nom de l'expéditeur ou sa référence.", nl: "Typ in {{common.search}} het nummer, een woord uit het onderwerp, de naam van de afzender of zijn referentie." },
        { fr: "Affinez avec les filtres de statut et d'année. Par défaut, seule l'année en cours est affichée : choisissez {{common.year.all}} pour chercher plus loin.", nl: "Verfijn met de filters op status en jaar. Standaard wordt enkel het lopende jaar getoond: kies {{common.year.all}} om verder te zoeken." },
      ],
      result: { fr: "La liste ne garde que les courriers qui correspondent.", nl: "De lijst behoudt enkel de overeenkomende brieven." },
      errors: [
        { problem: { fr: "Le courrier est introuvable.", nl: "De brief is niet te vinden." }, solution: { fr: "Il est peut-être d'une autre année ou de l'autre entité : choisissez {{common.year.all}} puis changez d'entité.", nl: "Hij is misschien van een ander jaar of van de andere entiteit: kies {{common.year.all}} en wissel van entiteit." } },
      ],
    },
    {
      title: { fr: "Corriger un courrier enregistré", nl: "Een ingeschreven brief corrigeren" },
      when: { fr: "Quand une information du courrier est fausse ou incomplète, par exemple une faute dans l'objet.", nl: "Wanneer een gegeven van de brief fout of onvolledig is, bijvoorbeeld een fout in het onderwerp." },
      steps: [
        { fr: "Cliquez sur la ligne du courrier : la fiche {{mail.detail}} s'ouvre à droite.", nl: "Klik op de rij van de brief: de fiche {{mail.detail}} opent rechts." },
        { fr: "Modifiez le champ à corriger.", nl: "Wijzig het te corrigeren veld." },
        { fr: "Cliquez sur {{common.save}}.", nl: "Klik op {{common.save}}." },
      ],
      result: { fr: "Le courrier est corrigé. Son numéro ne change jamais. La correction est inscrite au journal de l'application.", nl: "De brief is gecorrigeerd. Zijn nummer verandert nooit. De correctie wordt in het logboek van de toepassing genoteerd." },
      errors: [
        { problem: { fr: "Le bouton {{common.save}} ne fait rien.", nl: "De knop {{common.save}} doet niets." }, solution: { fr: "Un champ obligatoire est vide : l'expéditeur, l'objet ou le type. Complétez-le.", nl: "Een verplicht veld is leeg: de afzender, het onderwerp of het soort. Vul het aan." } },
      ],
      shots: ["register-fiche"],
    },
    {
      title: { fr: "Annuler un enregistrement", nl: "Een inschrijving annuleren" },
      when: { fr: "Quand un courrier a été enregistré par erreur ou en double. On n'efface jamais un courrier : on l'annule avec un motif.", nl: "Wanneer een brief per vergissing of dubbel ingeschreven is. Een brief wordt nooit gewist: hij wordt met een reden geannuleerd." },
      steps: [
        { fr: "Ouvrez la fiche du courrier.", nl: "Open de fiche van de brief." },
        { fr: "Écrivez le motif dans {{mail.cancel_reason}}.", nl: "Schrijf de reden in {{mail.cancel_reason}}." },
        { fr: "Cliquez sur {{mail.cancel}}, puis sur {{yes}} pour confirmer.", nl: "Klik op {{mail.cancel}} en daarna op {{yes}} om te bevestigen." },
      ],
      result: { fr: "Le courrier passe au statut {{mail.status.annule}} et son numéro apparaît barré. Le numéro reste au registre et n'est jamais réutilisé : le registre n'a aucun trou.", nl: "De brief krijgt de status {{mail.status.annule}} en zijn nummer verschijnt doorgestreept. Het nummer blijft in het register en wordt nooit hergebruikt: het register heeft geen enkel gat." },
      errors: [
        { problem: { fr: "Le bouton {{mail.cancel}} ne répond pas.", nl: "De knop {{mail.cancel}} reageert niet." }, solution: { fr: "Le motif est obligatoire : écrivez-le d'abord.", nl: "De reden is verplicht: schrijf ze eerst." } },
      ],
      shots: ["register-fiche"],
    },
    {
      title: { fr: "Lire ou ajouter un fichier d'un courrier", nl: "Een bestand van een brief lezen of toevoegen" },
      when: { fr: "Quand vous voulez relire le scan d'un courrier ou joindre un fichier oublié.", nl: "Wanneer u de scan van een brief wilt herlezen of een vergeten bestand wilt toevoegen." },
      steps: [
        { fr: "Ouvrez la fiche du courrier : ses fichiers s'affichent à côté des informations.", nl: "Open de fiche van de brief: zijn bestanden verschijnen naast de gegevens." },
        { fr: "S'il y a plusieurs fichiers, choisissez-en un au-dessus de {{piece.viewer}}.", nl: "Als er meerdere bestanden zijn, kies er een boven {{piece.viewer}}." },
        { fr: "Cliquez sur {{piece.open}} pour l'afficher en grand, ou sur {{piece.download}} pour l'enregistrer sur votre poste.", nl: "Klik op {{piece.open}} om het groot te tonen, of op {{piece.download}} om het op uw werkplek op te slaan." },
        { fr: "Pour joindre un fichier, glissez-le dans le cadre {{piece.add}}.", nl: "Om een bestand toe te voegen, sleept u het in het kader {{piece.add}}." },
      ],
      result: { fr: "Le fichier s'affiche ou se télécharge. Chaque lecture est inscrite au journal des consultations.", nl: "Het bestand wordt getoond of gedownload. Elke lezing wordt in het raadplegingslogboek genoteerd." },
      errors: [
        { problem: { fr: "Le fichier est refusé.", nl: "Het bestand wordt geweigerd." }, solution: { fr: "Seuls les PDF, JPEG et PNG sont acceptés, avec une taille maximale affichée dans le cadre de dépôt.", nl: "Enkel pdf, jpeg en png worden aanvaard, met een maximale grootte die in het kader staat." } },
      ],
    },
    {
      title: { fr: "Rouvrir un courrier clos", nl: "Een afgesloten brief heropenen" },
      when: { fr: "Quand un courrier a été clos trop tôt ou qu'un élément nouveau arrive. Cette action revient au secrétariat et au gestionnaire du registre.", nl: "Wanneer een brief te vroeg werd afgesloten of er een nieuw element binnenkomt. Dat komt toe aan het secretariaat en aan de beheerder van het register." },
      steps: [
        { fr: "Ouvrez {{nav.register}} dans le menu et choisissez le statut {{mail.status.clos}}.", nl: "Open {{nav.register}} in het menu en kies de status {{mail.status.clos}}." },
        { fr: "Cliquez sur la ligne du courrier : la fiche s'ouvre à droite.", nl: "Klik op de rij van de brief: de fiche opent rechts." },
        { fr: "Dans le cadre {{treat.title}}, écrivez le {{treat.reopen.reason}}, puis cliquez sur {{treat.reopen}}.", nl: "Schrijf in het kader {{treat.title}} de {{treat.reopen.reason}} en klik daarna op {{treat.reopen}}." },
      ],
      result: { fr: "Le courrier revient en traitement chez la personne qui l'avait pris en charge, qui reçoit une notification. Le motif de la réouverture reste dans l'historique complet.", nl: "De brief gaat terug in behandeling bij de persoon die hem had genomen, die een melding ontvangt. De reden van de heropening blijft in de volledige geschiedenis." },
      errors: [
        { problem: { fr: "Le bouton de réouverture n'apparaît pas.", nl: "De knop om te heropenen verschijnt niet." }, solution: { fr: "Seul un courrier clos se rouvre, et seulement par le secrétariat ou le gestionnaire du registre de l'entité du courrier.", nl: "Enkel een afgesloten brief wordt heropend, en enkel door het secretariaat of de beheerder van het register van de entiteit van de brief." } },
      ],
    },
    {
      title: { fr: "Retrouver les courriers en retard", nl: "De brieven die te laat zijn terugvinden" },
      when: { fr: "Quand vous voulez savoir quels courriers ont dépassé leur échéance.", nl: "Wanneer u wilt weten welke brieven hun vervaldatum overschreden hebben." },
      steps: [
        { fr: "Ouvrez {{nav.register}} dans le menu et cliquez sur {{filters.title}}.", nl: "Open {{nav.register}} in het menu en klik op {{filters.title}}." },
        { fr: "Cochez {{filters.late}}. Un compteur sur le bouton rappelle que le filtre est actif.", nl: "Vink {{filters.late}} aan. Een teller op de knop herinnert eraan dat het filter actief is." },
        { fr: "Cliquez sur le titre {{mail.due}} de la liste pour mettre les échéances les plus anciennes en premier.", nl: "Klik op de kolomtitel {{mail.due}} van de lijst om de oudste vervaldatums bovenaan te zetten." },
      ],
      result: { fr: "La liste ne montre que les courriers en retard, marqués {{due.late}}. Un courrier clos ou annulé n'est jamais en retard. Pour tout voir à nouveau, cliquez sur {{filters.reset}}.", nl: "De lijst toont enkel de brieven die te laat zijn, gemarkeerd {{due.late}}. Een afgesloten of geannuleerde brief is nooit te laat. Om alles opnieuw te zien, klikt u op {{filters.reset}}." },
    },
    {
      title: { fr: "Prolonger une échéance", nl: "Een vervaldatum verlengen" },
      when: { fr: "Quand le service a besoin de plus de temps et que la date limite doit être repoussée.", nl: "Wanneer de dienst meer tijd nodig heeft en de uiterste datum verschoven moet worden." },
      steps: [
        { fr: "Cliquez sur la ligne du courrier pour ouvrir sa fiche.", nl: "Klik op de rij van de brief om zijn fiche te openen." },
        { fr: "Dans le cadre {{due.card}}, choisissez la {{due.new_date}}, postérieure à l'échéance actuelle, et écrivez le {{due.reason}}.", nl: "Kies in het kader {{due.card}} de {{due.new_date}}, na de huidige vervaldatum, en schrijf de {{due.reason}}." },
        { fr: "Cliquez sur {{due.extend}}.", nl: "Klik op {{due.extend}}." },
      ],
      result: { fr: "La nouvelle échéance remplace l'ancienne, marquée {{due.extended}} ; la date d'origine reste visible et le motif se lit dans l'historique. Les rappels repartent pour la nouvelle date.", nl: "De nieuwe vervaldatum vervangt de oude, gemarkeerd {{due.extended}}; de oorspronkelijke datum blijft zichtbaar en de reden staat in de geschiedenis. De herinneringen starten opnieuw voor de nieuwe datum." },
      errors: [
        { problem: { fr: "Le cadre {{due.card}} n'a pas de formulaire.", nl: "Het kader {{due.card}} heeft geen formulier." }, solution: { fr: "Seuls le secrétariat, le gestionnaire du registre et le responsable du service traitant prolongent une échéance, et jamais celle d'un courrier clos ou annulé.", nl: "Enkel het secretariaat, de registerbeheerder en de verantwoordelijke van de behandelende dienst verlengen een vervaldatum, en nooit die van een afgesloten of geannuleerde brief." } },
      ],
    },
    {
      title: { fr: "Envoyer l'accusé de réception", nl: "De ontvangstbevestiging verzenden" },
      when: { fr: "Quand le type du courrier prévoit un accusé de réception et que vous voulez le faire partir.", nl: "Wanneer het soort brief een ontvangstbevestiging voorziet en u ze wilt laten vertrekken." },
      steps: [
        { fr: "Cliquez sur la ligne du courrier pour ouvrir sa fiche et regardez le cadre {{ack.title}} : l'état dit si l'accusé est {{ack.status.a_envoyer}}.", nl: "Klik op de rij van de brief om zijn fiche te openen en kijk naar het kader {{ack.title}}: de status zegt of de bevestiging {{ack.status.a_envoyer}} is." },
        { fr: "Cliquez sur {{ack.open}}. Le texte est celui du modèle de votre entité, dans la langue de l'expéditeur ; vous pouvez changer de langue.", nl: "Klik op {{ack.open}}. De tekst is die van het model van uw entiteit, in de taal van de afzender; u kunt van taal veranderen." },
        { fr: "Si l'expéditeur a une adresse, cliquez sur {{ack.send_email}}. Sinon, cliquez sur {{ack.pdf}}, imprimez la lettre, postez-la, puis cliquez sur {{ack.posted.button}}.", nl: "Als de afzender een adres heeft, klik dan op {{ack.send_email}}. Zo niet, klik op {{ack.pdf}}, druk de brief af, post hem en klik op {{ack.posted.button}}." },
      ],
      result: { fr: "L'état passe à {{ack.status.envoye}} ou {{ack.status.pdf}}, avec la date. Un accusé ne part qu'une fois par courrier.", nl: "De status gaat naar {{ack.status.envoye}} of {{ack.status.pdf}}, met de datum. Een bevestiging vertrekt maar één keer per brief." },
      errors: [
        { problem: { fr: "Le bouton {{ack.send_email}} est grisé.", nl: "De knop {{ack.send_email}} is grijs." }, solution: { fr: "Soit l'expéditeur n'a pas d'adresse de messagerie, soit l'administrateur n'a pas encore réglé la messagerie dans {{nav.settings}}. Dans les deux cas, la lettre PDF reste possible.", nl: "Ofwel heeft de afzender geen e-mailadres, ofwel heeft de beheerder de mail nog niet ingesteld in {{nav.settings}}. In beide gevallen blijft de PDF-brief mogelijk." } },
      ],
    },
    {
      title: { fr: "Transférer un courrier à l'autre entité", nl: "Een brief overdragen aan de andere entiteit" },
      when: { fr: "Quand un courrier enregistré ici est en fait adressé à l'autre entité, par exemple une demande d'aide sociale arrivée à l'Administration communale au lieu du CPAS.", nl: "Wanneer een hier ingeschreven brief eigenlijk gericht is aan de andere entiteit, bijvoorbeeld een aanvraag voor sociale hulp die bij het Gemeentebestuur toekwam in plaats van bij het OCMW." },
      roles: ["secretariat", "gestionnaire"],
      steps: [
        { fr: "Ouvrez la fiche du courrier. Dans le cadre {{transfer.title}}, cliquez sur {{transfer.open}}.", nl: "Open de fiche van de brief. Klik in het kader {{transfer.title}} op {{transfer.open}}." },
        { fr: "Vérifiez l'{{transfer.entity}} et le {{transfer.type}} proposé : c'est le type de même nom dans l'autre entité.", nl: "Controleer de {{transfer.entity}} en het voorgestelde {{transfer.type}}: het is het type met dezelfde naam in de andere entiteit." },
        { fr: "Si utile, écrivez une {{transfer.note}}, puis cliquez sur {{transfer.confirm}}.", nl: "Schrijf zo nodig een {{transfer.note}} en klik daarna op {{transfer.confirm}}." },
        { fr: "Pour prévenir l'expéditeur, cliquez sur {{transfer.inform}} : le message de transmission est prêt avec le nom de l'autre entité.", nl: "Om de afzender te verwittigen, klik op {{transfer.inform}}: het overdrachtsbericht is klaar met de naam van de andere entiteit." },
      ],
      result: { fr: "Le courrier reçoit un numéro dans le registre de l'autre entité et arrive dans sa bannette « À attribuer », avec une copie des pièces ; son secrétariat et son gestionnaire sont prévenus. Ici, le courrier passe au statut {{mail.status.annule}} avec le motif « Transféré » et le lien vers le nouveau numéro. Les notes, commentaires et tâches restent ici.", nl: "De brief krijgt een nummer in het register van de andere entiteit en komt aan in haar bakje « Toe te wijzen », met een kopie van de stukken; haar secretariaat en haar beheerder worden verwittigd. Hier krijgt de brief de status {{mail.status.annule}} met de reden « Overgedragen » en de link naar het nieuwe nummer. Nota's, opmerkingen en taken blijven hier." },
      errors: [
        { problem: { fr: "Le cadre {{transfer.title}} n'apparaît pas.", nl: "Het kader {{transfer.title}} verschijnt niet." }, solution: { fr: "Seul le registre qui a enregistré le courrier le transfère, tant qu'il n'est ni clos, ni annulé, ni confidentiel. Un courrier confidentiel se rend au secrétariat, qui le réenregistre.", nl: "Alleen het register dat de brief inschreef, draagt hem over, zolang hij niet afgesloten, geannuleerd of vertrouwelijk is. Een vertrouwelijke brief gaat terug naar het secretariaat, dat hem opnieuw inschrijft." } },
        { problem: { fr: "Le message « Aucune autre entité n'a de registre d'entrée actif » s'affiche.", nl: "Het bericht « Geen andere entiteit heeft een actief inkomend register » verschijnt." }, solution: { fr: "L'administrateur doit d'abord créer ou réactiver le registre d'entrée de l'autre entité dans {{nav.entities}}.", nl: "De beheerder moet eerst het inkomend register van de andere entiteit aanmaken of heractiveren in {{nav.entities}}." } },
      ],
    },
    {
      title: { fr: "Préparer un transfert, une transmission ou une demande de pièces", nl: "Een doorsturing, een overdracht of een vraag om stukken voorbereiden" },
      when: { fr: "Quand un courrier doit partir vers un autre service, une autre administration ou son expéditeur pour compléter le dossier.", nl: "Wanneer een brief naar een andere dienst, een ander bestuur of zijn afzender moet vertrekken om het dossier aan te vullen." },
      steps: [
        { fr: "Ouvrez la fiche du courrier. Dans le cadre {{ack.title}}, choisissez le message voulu dans {{msg.prepare}}.", nl: "Open de fiche van de brief. Kies in het kader {{ack.title}} het gewenste bericht in {{msg.prepare}}." },
        { fr: "Écrivez le champ propre au message, par exemple les {{msg.field.pieces}}. Le texte se met à jour.", nl: "Schrijf het veld dat bij het bericht hoort, bijvoorbeeld de {{msg.field.pieces}}. De tekst wordt bijgewerkt." },
        { fr: "Cliquez sur {{ack.copy}} pour le coller où vous voulez, ou sur {{ack.open_mail}} pour l'ouvrir dans votre messagerie.", nl: "Klik op {{ack.copy}} om hem te plakken waar u wilt, of op {{ack.open_mail}} om hem in uw mailtoepassing te openen." },
      ],
      result: { fr: "Le message est prêt, avec le numéro du courrier. Rien n'est envoyé par l'application : vous gardez la main.", nl: "Het bericht is klaar, met het nummer van de brief. De toepassing verzendt niets: u houdt de controle." },
    },
    {
      title: { fr: "Corriger la date de réception", nl: "De ontvangstdatum corrigeren" },
      when: { fr: "Quand la date de réception encodée n'est pas la bonne, par exemple d'après le cachet de la poste.", nl: "Wanneer de ingevoerde ontvangstdatum niet de juiste is, bijvoorbeeld volgens het poststempel." },
      steps: [
        { fr: "Cliquez sur la ligne du courrier pour ouvrir sa fiche et descendez au cadre {{rdate.title}}.", nl: "Klik op de rij van de brief om zijn fiche te openen en ga naar het kader {{rdate.title}}." },
        { fr: "Choisissez la {{rdate.new}} : pas dans le futur, et dans l'année du numéro du courrier, car le numéro ne change jamais.", nl: "Kies de {{rdate.new}}: niet in de toekomst, en binnen het jaar van het nummer van de brief, want het nummer verandert nooit." },
        { fr: "Écrivez le {{rdate.reason}}, puis cliquez sur {{rdate.save}}.", nl: "Schrijf de {{rdate.reason}} en klik daarna op {{rdate.save}}." },
      ],
      result: { fr: "La date de réception change, l'échéance se recalcule si elle n'avait pas été prolongée, et l'historique garde l'ancienne date, la nouvelle et le motif. La date d'enregistrement posée par le serveur ne change jamais.", nl: "De ontvangstdatum verandert, de vervaldatum wordt herberekend als ze niet verlengd was, en de geschiedenis bewaart de oude datum, de nieuwe en de reden. De registratiedatum die door de server is vastgelegd, verandert nooit." },
      errors: [
        { problem: { fr: "La date est refusée parce qu'elle sort de l'année du numéro.", nl: "De datum wordt geweigerd omdat ze buiten het jaar van het nummer valt." }, solution: { fr: "Un numéro garde toujours son année. Annulez le courrier avec un motif et enregistrez-le à nouveau : il recevra le numéro de la bonne année.", nl: "Een nummer behoudt altijd zijn jaar. Annuleer de brief met een reden en registreer hem opnieuw: hij krijgt het nummer van het juiste jaar." } },
      ],
    },
    {
      title: { fr: "Relier un courrier à un dossier ou à un autre courrier", nl: "Een brief koppelen aan een dossier of aan een andere brief" },
      when: { fr: "Quand un courrier fait suite à un autre, ou qu'il a un dossier dans une application métier (BOS, STEGA, Population, Finances).", nl: "Wanneer een brief volgt op een andere, of een dossier heeft in een vaktoepassing (BOS, STEGA, Bevolking, Financiën)." },
      steps: [
        { fr: "Ouvrez la fiche du courrier et, dans le cadre {{link.card}}, cliquez sur {{link.add}}.", nl: "Open de fiche van de brief en klik in het kader {{link.card}} op {{link.add}}." },
        { fr: "Choisissez {{link.kind}} : pour un autre courrier, tapez son numéro ; pour un dossier, sa référence, un intitulé et, si vous l'avez, son adresse.", nl: "Kies {{link.kind}}: typ voor een andere brief zijn nummer; voor een dossier de referentie, een titel en, als u het hebt, het adres." },
        { fr: "Validez par {{link.add}}.", nl: "Bevestig met {{link.add}}." },
      ],
      result: { fr: "Le lien paraît sur la fiche ; un lien entre deux courriers se voit depuis les deux. Les notes laissées par une application métier paraissent dans le même cadre.", nl: "De link verschijnt op de fiche; een link tussen twee brieven is vanuit beide zichtbaar. De nota's van een vaktoepassing verschijnen in hetzelfde kader." },
    },
  ],
  faq: [
    { q: { fr: "Comment le numéro d'un courrier est-il choisi ?", nl: "Hoe wordt het nummer van een brief gekozen?" }, a: { fr: "L'application attribue le numéro suivant du registre de l'entité au moment de l'enregistrement. Il suit l'année de la date de réception : un courrier reçu le 31 décembre et enregistré le 2 janvier prend un numéro de l'année écoulée. Deux personnes qui enregistrent en même temps n'obtiennent jamais le même numéro.", nl: "De toepassing kent het volgende nummer van het register van de entiteit toe op het moment van de inschrijving. Het volgt het jaar van de ontvangstdatum: een brief ontvangen op 31 december en ingeschreven op 2 januari krijgt een nummer van het voorbije jaar. Twee personen die gelijktijdig inschrijven krijgen nooit hetzelfde nummer." } },
    { q: { fr: "J'ai enregistré un courrier par erreur. Puis-je le supprimer ?", nl: "Ik heb een brief per vergissing ingeschreven. Kan ik hem wissen?" }, a: { fr: "Non. Ouvrez sa fiche et annulez l'enregistrement avec un motif. Le numéro reste au registre avec la mention « annulé » et n'est jamais réutilisé.", nl: "Nee. Open zijn fiche en annuleer de inschrijving met een reden. Het nummer blijft in het register met de vermelding « geannuleerd » en wordt nooit hergebruikt." } },
    { q: { fr: "Je ne vois pas le courrier du CPAS (ou de la commune). Est-ce normal ?", nl: "Ik zie de post van het OCMW (of van de gemeente) niet. Is dat normaal?" }, a: { fr: "Oui. Chaque entité a son propre registre. Vous ne voyez que celui des entités où vous avez un rôle de secrétariat ou de gestionnaire du registre. L'administrateur règle ces rôles.", nl: "Ja. Elke entiteit heeft haar eigen register. U ziet enkel dat van de entiteiten waarin u de rol van secretariaat of registerbeheerder hebt. De beheerder regelt die rollen." } },
    { q: { fr: "Où attribuer un courrier à un service ?", nl: "Waar wijs ik een brief toe aan een dienst?" }, a: { fr: "Dans la fiche du courrier, cadre {{attr.title}}, ou depuis l'écran {{nav.bannettes}}, onglet {{box.a_attribuer}}. Un courrier que le registre n'a pas encore attribué n'est lu que par le secrétariat et le gestionnaire.", nl: "In de fiche van de brief, kader {{attr.title}}, of vanuit het scherm {{nav.bannettes}}, tabblad {{box.a_attribuer}}. Een brief die het register nog niet heeft toegewezen, wordt enkel door het secretariaat en de registerbeheerder gelezen." } },
    { q: { fr: "Peut-on savoir qui a ouvert un courrier ?", nl: "Kan men weten wie een brief geopend heeft?" }, a: { fr: "Oui. Chaque ouverture de la fiche et chaque lecture d'un fichier sont inscrites au journal des consultations, avec la personne, la date et l'heure. L'auditeur de l'entité consulte ce journal.", nl: "Ja. Elke opening van de fiche en elke lezing van een bestand worden in het raadplegingslogboek genoteerd, met de persoon, de datum en het uur. De auditor van de entiteit raadpleegt dat logboek." } },
  ],
  seeAlso: ["bannettes", "registration", "inbox", "consultations"],
  shots: [
    { id: "register-overview", path: "/registre", marks: [{ sel: ".ant-layout-content .ant-btn-primary" }, { sel: ".ant-layout-content .ant-input-search" }, { sel: ".ant-table" }], caption: { fr: "Registre des entrées", nl: "Inkomende post" } },
    { id: "register-fiche", path: "/registre", actions: [{"clickSel": ".ant-table-row"}, {"wait": 600}, {"scroll": ".ant-drawer button[type=submit] >> nth=1"}, {"wait": 300}], clip: "drawer", marks: [{ sel: ".ant-drawer form", text: "mail.subject" }, { sel: ".ant-drawer .ant-btn-primary", text: "common.save" }], caption: { fr: "Fiche d'un courrier", nl: "Fiche van een brief" } },
  ],
};
export default topic;
