import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "settings", path: "/admin/parametres", group: "admin", titleKey: "nav.settings", roles: ["admin"],
  purpose: { fr: "Cet écran, réservé à l'administrateur, règle l'application sans livraison : la taille des fichiers déposés, la messagerie, les files et les délais des tickets, la connexion, les alertes de sécurité, et l'export ou l'import de la configuration. Chaque changement s'inscrit au journal de l'application.", nl: "Dit scherm, voorbehouden aan de beheerder, stelt de toepassing in zonder nieuwe versie: de grootte van de geplaatste bestanden, de mail, de wachtrijen en termijnen van de tickets, de aanmelding, de beveiligingswaarschuwingen, en de export of import van de configuratie. Elke wijziging wordt in het logboek van de toepassing genoteerd." },
  layout: [
    { fr: "[[1]] La carte {{settings.pieces}} règle la taille maximale d'un fichier déposé et celle d'un fichier lu par un assistant.", nl: "[[1]] De kaart {{settings.pieces}} stelt de maximale grootte van een geplaatst bestand en van een door een assistent gelezen bestand in." },
    { fr: "[[2]] La carte {{settings.mail}} règle l'envoi des accusés de réception par courriel : serveur, compte et adresse d'expédition.", nl: "[[2]] De kaart {{settings.mail}} regelt het verzenden van de ontvangstbevestigingen per e-mail: server, account en afzenderadres." },
    { fr: "Plus bas, la carte {{settings.tickets}} règle les rôles de chaque file, les délais par priorité et le délai de réouverture.", nl: "Verderop de kaart {{settings.tickets}} stelt de rollen van elke wachtrij, de termijnen per prioriteit en de heropeningstermijn in." },
    { fr: "Plus bas encore, la carte {{settings.auth}} règle le mode de connexion et l'inscription de l'application chez Microsoft.", nl: "Nog verder de kaart {{settings.auth}} stelt de aanmeldmodus en de registratie van de toepassing bij Microsoft in." },
    { fr: "Ensuite, la carte {{settings.security}} règle les adresses qui reçoivent les alertes de sécurité, le seuil de refus de connexion et les hôtes admis pour les webhooks ; elle liste les dernières alertes.", nl: "Daarna stelt de kaart {{settings.security}} de adressen in die de beveiligingswaarschuwingen ontvangen, de drempel van geweigerde aanmeldingen en de toegelaten hosts voor webhooks; ze toont de laatste waarschuwingen." },
    { fr: "Tout en bas, la carte {{config.title}} exporte le paramétrage dans un fichier et l'importe depuis un fichier : boutons {{config.export}} et {{config.choose}}, puis la liste des derniers exports et imports.", nl: "Helemaal onderaan de kaart {{config.title}} exporteert de instellingen naar een bestand en importeert ze uit een bestand: knoppen {{config.export}} en {{config.choose}}, en daarna de lijst van de laatste exports en imports." },
  ],
  overviewShot: "settings-overview",
  procedures: [
    {
      title: { fr: "Régler la taille des fichiers", nl: "De grootte van de bestanden instellen" },
      when: { fr: "Quand des scans sont refusés parce qu'ils sont trop volumineux.", nl: "Wanneer scans geweigerd worden omdat ze te groot zijn." },
      steps: [
        { fr: "Dans la carte {{settings.pieces}}, modifiez {{settings.max_mb}} : de 1 à 50 mégaoctets.", nl: "Wijzig in de kaart {{settings.pieces}} {{settings.max_mb}}: van 1 tot 50 megabyte." },
        { fr: "Cliquez sur {{common.save}}.", nl: "Klik op {{common.save}}." },
      ],
      result: { fr: "Le nouveau plafond s'applique tout de suite, sans nouvelle version. Le cadre de dépôt l'affiche.", nl: "De nieuwe limiet geldt meteen, zonder nieuwe versie. Het plaatsingskader toont hem." },
      errors: [
        { problem: { fr: "La valeur est refusée.", nl: "De waarde wordt geweigerd." }, solution: { fr: "50 mégaoctets est le plafond technique du serveur web : choisissez une valeur entre 1 et 50.", nl: "50 megabyte is het technische maximum van de webserver: kies een waarde tussen 1 en 50." } },
      ],
    },
    {
      title: { fr: "Régler les files et les délais des tickets", nl: "De wachtrijen en termijnen van de tickets instellen" },
      when: { fr: "Quand l'équipe qui traite les questions change, ou que les délais de prise en charge doivent évoluer.", nl: "Wanneer het team dat de vragen behandelt verandert, of de termijnen voor de behandeling moeten evolueren." },
      steps: [
        { fr: "Dans la carte {{settings.tickets}}, cochez les rôles de {{settings.tickets.business_roles}} : par défaut le gestionnaire du registre, qui traite dans son entité.", nl: "Vink in de kaart {{settings.tickets}} de rollen van {{settings.tickets.business_roles}} aan: standaard de registerbeheerder, die in zijn entiteit behandelt." },
        { fr: "Cochez les rôles de {{settings.tickets.it_roles}} : par défaut l'administrateur.", nl: "Vink de rollen van {{settings.tickets.it_roles}} aan: standaard de beheerder." },
        { fr: "Encodez les heures de prise en charge et de résolution de chaque priorité, puis le délai de réouverture.", nl: "Vul de uren voor de behandeling en de oplossing van elke prioriteit in en daarna de heropeningstermijn." },
        { fr: "Cliquez sur {{common.save}} sous la carte.", nl: "Klik op {{common.save}} onder de kaart." },
      ],
      result: { fr: "Les nouveaux rôles et délais valent pour les tickets existants et nouveaux. L'ancienne et la nouvelle valeur sont inscrites au journal.", nl: "De nieuwe rollen en termijnen gelden voor bestaande en nieuwe tickets. De oude en de nieuwe waarde worden in het logboek genoteerd." },
      errors: [
        { problem: { fr: "Aucun rôle n'est coché pour une file.", nl: "Voor een wachtrij is geen enkele rol aangevinkt." }, solution: { fr: "Chaque file doit garder au moins un rôle, sinon personne ne traiterait ses tickets : cochez-en un.", nl: "Elke wachtrij moet minstens een rol behouden, anders zou niemand haar tickets behandelen: vink er een aan." } },
      ],
    },
    {
      title: { fr: "Régler la messagerie sortante", nl: "De uitgaande mail instellen" },
      when: { fr: "Quand le service informatique vous a donné le serveur de messagerie et que vous voulez envoyer les accusés de réception par courriel.", nl: "Wanneer de informaticadienst u de mailserver heeft gegeven en u de ontvangstbevestigingen per e-mail wilt verzenden." },
      steps: [
        { fr: "Dans la carte {{settings.mail}}, choisissez {{settings.mail.transport.smtp}} dans {{settings.mail.transport}}.", nl: "Kies in de kaart {{settings.mail}} {{settings.mail.transport.smtp}} in {{settings.mail.transport}}." },
        { fr: "Encodez l'{{settings.mail.host}}, le {{settings.mail.port}} et la {{settings.mail.secure}}, puis le {{settings.mail.user}} et son {{settings.mail.password}}.", nl: "Vul het {{settings.mail.host}}, de {{settings.mail.port}} en de {{settings.mail.secure}} in, daarna het {{settings.mail.user}} en zijn {{settings.mail.password}}." },
        { fr: "Encodez l'{{settings.mail.from_address}} et, si vous le voulez, le {{settings.mail.from_name}}, puis cliquez sur {{common.save}}.", nl: "Vul het {{settings.mail.from_address}} in en, indien u wilt, de {{settings.mail.from_name}}, en klik daarna op {{common.save}}." },
        { fr: "Dans {{settings.mail.test}}, écrivez votre adresse et cliquez sur {{settings.mail.test.send}}.", nl: "Schrijf in {{settings.mail.test}} uw adres en klik op {{settings.mail.test.send}}." },
      ],
      result: { fr: "Le message d'essai arrive dans votre boîte et l'état de la carte passe à {{settings.mail.ready}}. Le mot de passe est chiffré et ne s'affiche plus ensuite.", nl: "Het testbericht komt in uw mailbox aan en de status van de kaart gaat naar {{settings.mail.ready}}. Het wachtwoord is versleuteld en verschijnt daarna niet meer." },
      errors: [
        { problem: { fr: "Le message d'essai n'arrive pas.", nl: "Het testbericht komt niet aan." }, solution: { fr: "Le serveur a refusé ou ne répond pas : vérifiez l'adresse du serveur, le port, la sécurité, le compte et l'adresse d'expédition avec le service informatique. L'écran ne donne pas le détail technique ; il est dans le journal du serveur.", nl: "De server heeft geweigerd of antwoordt niet: controleer met de informaticadienst het serveradres, de poort, de beveiliging, het account en het afzenderadres. Het scherm geeft de technische details niet; ze staan in het logboek van de server." } },
      ],
    },
    {
      title: { fr: "Préparer la connexion Microsoft", nl: "De Microsoft-aanmelding voorbereiden" },
      when: { fr: "Quand le service informatique a créé l'inscription de l'application chez Microsoft et vous a donné l'annuaire, l'identifiant et le secret.", nl: "Wanneer de informaticadienst de registratie van de toepassing bij Microsoft heeft aangemaakt en u de directory, de id en het geheim heeft gegeven." },
      steps: [
        { fr: "Dans la carte {{settings.auth}}, encodez {{settings.tenant}}, {{settings.client_id}} et {{settings.client_secret}}.", nl: "Vul in de kaart {{settings.auth}} {{settings.tenant}}, {{settings.client_id}} en {{settings.client_secret}} in." },
        { fr: "Encodez {{settings.public_url}} : l'adresse que les agents tapent, en https. Copiez l'adresse de retour affichée sous les champs dans l'inscription chez Microsoft.", nl: "Vul {{settings.public_url}} in: het adres dat de medewerkers typen, in https. Kopieer het terugkeeradres dat onder de velden staat in de registratie bij Microsoft." },
        { fr: "Indiquez les {{settings.domains}} des adresses e-mail acceptées. Cliquez sur {{common.save}} puis sur {{settings.test}}.", nl: "Geef de {{settings.domains}} van de aanvaarde e-mailadressen op. Klik op {{common.save}} en daarna op {{settings.test}}." },
        { fr: "Choisissez {{settings.mode.sso_optional}} d'abord : agents et administrateurs gardent aussi le mot de passe. Passez à {{settings.mode.sso}} seulement après une connexion Microsoft réussie.", nl: "Kies eerst {{settings.mode.sso_optional}}: medewerkers en beheerders behouden ook het wachtwoord. Ga pas naar {{settings.mode.sso}} na een geslaagde Microsoft-aanmelding." },
      ],
      result: { fr: "Le message de test confirme que l'annuaire répond chez Microsoft. Il ne vérifie ni l'identifiant ni le secret : la première connexion les vérifie.", nl: "Het testbericht bevestigt dat de directory bij Microsoft antwoordt. Het controleert noch de id noch het geheim: de eerste aanmelding controleert ze." },
      errors: [
        { problem: { fr: "Le mode {{settings.mode.sso}} est refusé.", nl: "De modus {{settings.mode.sso}} wordt geweigerd." }, solution: { fr: "Aucun administrateur actif ne pourrait plus se connecter. Activez l'accès de secours d'au moins un administrateur dans {{nav.users}}.", nl: "Geen enkele actieve beheerder zou zich nog kunnen aanmelden. Schakel de noodtoegang van minstens een beheerder in bij {{nav.users}}." } },
        { problem: { fr: "Le secret n'apparaît plus après l'enregistrement.", nl: "Het geheim verschijnt niet meer na het opslaan." }, solution: { fr: "C'est voulu : le secret est chiffré et jamais réaffiché. Laissez le champ vide pour le garder, ou encodez-en un nouveau pour le remplacer.", nl: "Dat is de bedoeling: het geheim is versleuteld en wordt nooit opnieuw getoond. Laat het veld leeg om het te behouden of vul een nieuw in om het te vervangen." } },
      ],
    },
    {
      title: { fr: "Régler la relève automatique des boîtes aux lettres", nl: "De automatische ophaling van de postvakken instellen" },
      when: { fr: "Quand le service informatique a inscrit l'application dans Entra ID avec la permission Mail.ReadWrite.", nl: "Wanneer de IT-dienst de toepassing in Entra ID heeft geregistreerd met de toelating Mail.ReadWrite." },
      roles: ["admin"],
      steps: [
        { fr: "Dans le cadre {{intake.title}}, remplissez l'{{intake.tenant_id}}, l'{{intake.client_id}} et le {{intake.client_secret}}.", nl: "Vul in het kader {{intake.title}} de {{intake.tenant_id}}, de {{intake.client_id}} en het {{intake.client_secret}} in." },
        { fr: "Cliquez sur {{intake.mailbox.add}} pour chaque boîte : adresse, registre, usage et dossier des courriels traités.", nl: "Klik op {{intake.mailbox.add}} voor elk postvak: adres, register, gebruik en map van de verwerkte e-mails." },
        { fr: "Cliquez sur {{common.save}}, puis {{intake.test}} : chaque boîte doit répondre.", nl: "Klik op {{common.save}} en daarna op {{intake.test}}: elk postvak moet antwoorden." },
        { fr: "Cochez {{intake.enabled}} et enregistrez.", nl: "Vink {{intake.enabled}} aan en bewaar." },
      ],
      result: { fr: "Les courriels arrivent dans « À enregistrer » toutes les 5 minutes ; le secret n'est jamais réaffiché.", nl: "De e-mails komen om de 5 minuten in « Te registreren »; het geheim wordt nooit opnieuw getoond." },
    },
    {
      title: { fr: "Recevoir les alertes de sécurité", nl: "De beveiligingswaarschuwingen ontvangen" },
      when: { fr: "Une fois la messagerie sortante réglée, pour que le service informatique soit prévenu d'un événement de sécurité.", nl: "Zodra de uitgaande mail ingesteld is, opdat de IT-dienst verwittigd wordt van een beveiligingsgebeurtenis." },
      roles: ["admin"],
      steps: [
        { fr: "Dans la carte {{settings.security}}, encodez les {{settings.security.alert_emails}}, séparées par des virgules : par exemple la boîte du service informatique.", nl: "Vul in de kaart {{settings.security}} de {{settings.security.alert_emails}} in, gescheiden door komma's: bijvoorbeeld de mailbox van de IT-dienst." },
        { fr: "Gardez {{settings.security.login_fail_threshold}} à 10, sauf si le service informatique en décide autrement.", nl: "Behoud {{settings.security.login_fail_threshold}} op 10, tenzij de IT-dienst anders beslist." },
        { fr: "Cliquez sur {{common.save}}, puis sur {{settings.security.test}}.", nl: "Klik op {{common.save}} en daarna op {{settings.security.test}}." },
      ],
      result: { fr: "L'alerte d'essai arrive dans chaque boîte et s'inscrit dans {{settings.security.last}}. Ensuite, une alerte part à chaque rafale de refus de connexion (une par heure au plus), à chaque droit d'administrateur donné, à chaque réglage de connexion, de relève ou de sécurité changé, et à chaque jeton d'application ou webhook créé. Elle nomme le compte qui a agi, jamais un mot de passe ni un secret.", nl: "De testwaarschuwing komt in elke mailbox aan en verschijnt in {{settings.security.last}}. Daarna vertrekt een waarschuwing bij elke reeks geweigerde aanmeldingen (hoogstens één per uur), bij elk toegekend beheerdersrecht, bij elke gewijzigde aanmeldings-, ophaal- of beveiligingsinstelling en bij elk aangemaakt toepassingstoken of webhook. Ze noemt het account dat handelde, nooit een wachtwoord of geheim." },
      errors: [
        { problem: { fr: "L'essai est refusé : la messagerie n'est pas réglée.", nl: "De test wordt geweigerd: de mail is niet ingesteld." }, solution: { fr: "Les alertes partent par la messagerie sortante. Réglez d'abord la carte {{settings.mail}} et envoyez son message d'essai.", nl: "De waarschuwingen vertrekken via de uitgaande mail. Stel eerst de kaart {{settings.mail}} in en verstuur haar testbericht." } },
        { problem: { fr: "Quelqu'un a retiré les adresses.", nl: "Iemand heeft de adressen verwijderd." }, solution: { fr: "Les anciennes adresses reçoivent quand même l'alerte de ce changement : vous en êtes prévenu. Le journal de l'application garde l'auteur.", nl: "De vorige adressen ontvangen toch de waarschuwing van die wijziging: u wordt verwittigd. Het logboek van de toepassing bewaart de auteur." } },
      ],
    },
    {
      title: { fr: "Admettre un webhook vers une application interne", nl: "Een webhook naar een interne toepassing toelaten" },
      when: { fr: "Quand une application métier du réseau de l'administration doit recevoir les événements, à une adresse interne ou en http.", nl: "Wanneer een vaktoepassing op het netwerk van het bestuur de gebeurtenissen moet ontvangen, op een intern adres of in http." },
      roles: ["admin"],
      steps: [
        { fr: "Demandez au service informatique le nom d'hôte exact de l'application.", nl: "Vraag aan de IT-dienst de exacte hostnaam van de toepassing." },
        { fr: "Dans la carte {{settings.security}}, ajoutez-le dans {{settings.security.webhook_allowed_hosts}} et cliquez sur {{common.save}}.", nl: "Voeg hem in de kaart {{settings.security}} toe in {{settings.security.webhook_allowed_hosts}} en klik op {{common.save}}." },
        { fr: "Créez ensuite le webhook dans {{nav.connectors}}.", nl: "Maak daarna de webhook aan in {{nav.connectors}}." },
      ],
      result: { fr: "Ce seul hôte est admis ; les autres webhooks restent limités au https vers une adresse publique. Le changement envoie une alerte de sécurité.", nl: "Alleen deze host wordt toegelaten; de andere webhooks blijven beperkt tot https naar een openbaar adres. De wijziging verstuurt een beveiligingswaarschuwing." },
    },
    {
      title: { fr: "Exporter la configuration dans un fichier", nl: "De configuratie naar een bestand exporteren" },
      when: { fr: "Avant une mise en production ou une grosse modification, pour garder le paramétrage ou le reporter sur une autre instance.", nl: "Vóór een ingebruikname of een grote wijziging, om de instellingen te bewaren of naar een andere instantie over te brengen." },
      roles: ["admin"],
      steps: [
        { fr: "Descendez jusqu'à la carte {{config.title}}.", nl: "Ga naar beneden tot de kaart {{config.title}}." },
        { fr: "Cliquez sur {{config.export}} : le navigateur enregistre un fichier « courrier-configuration » daté du jour.", nl: "Klik op {{config.export}}: de browser bewaart een bestand « courrier-configuration » met de datum van vandaag." },
      ],
      result: { fr: "Le fichier contient les entités, les registres, les services, les types de courrier, les motifs de clôture, les jours fériés, les rappels, les modèles, les circuits de visa, les règles de proposition, la FAQ locale et les paramètres généraux. Il ne contient aucun mot de passe, aucun secret, aucun compte, aucun contact et aucun courrier. L'export est noté au journal avec l'empreinte du fichier.", nl: "Het bestand bevat de entiteiten, de registers, de diensten, de brieftypes, de afsluitredenen, de feestdagen, de herinneringen, de sjablonen, de visumcircuits, de voorstelregels, de lokale FAQ en de algemene instellingen. Het bevat geen enkel wachtwoord, geheim, account, contact of brief. De export wordt in het logboek genoteerd met de vingerafdruk van het bestand." },
    },
    {
      title: { fr: "Importer une configuration depuis un fichier", nl: "Een configuratie uit een bestand importeren" },
      when: { fr: "Quand vous préparez une nouvelle instance avec le paramétrage d'une autre, ou que vous rétablissez un paramétrage exporté.", nl: "Wanneer u een nieuwe instantie voorbereidt met de instellingen van een andere, of geëxporteerde instellingen herstelt." },
      roles: ["admin"],
      steps: [
        { fr: "Dans la carte {{config.title}}, cliquez sur {{config.choose}} et choisissez le fichier exporté.", nl: "Klik in de kaart {{config.title}} op {{config.choose}} en kies het geëxporteerde bestand." },
        { fr: "Cliquez sur {{config.simulate}} : rien n'est écrit. Le tableau montre, par section, ce qui serait créé, mis à jour, inchangé ou ignoré ; dépliez une ligne pour lire la raison de chaque ligne ignorée.", nl: "Klik op {{config.simulate}}: er wordt niets geschreven. De tabel toont per sectie wat aangemaakt, bijgewerkt, ongewijzigd of genegeerd zou worden; klap een rij open om de reden van elke genegeerde regel te lezen." },
        { fr: "Si le bilan vous convient, cliquez sur {{config.import}} dans le quart d'heure et confirmez.", nl: "Als het overzicht u past, klik binnen het kwartier op {{config.import}} en bevestig." },
      ],
      result: { fr: "L'import fait exactement ce que la simulation a annoncé, en une fois : tout ou rien. Il ajoute et met à jour ; il ne supprime, ne désactive ni ne réactive rien. La liste des derniers imports garde la date, l'auteur, l'empreinte du fichier et le bilan.", nl: "De import doet precies wat de simulatie aangekondigd heeft, in één keer: alles of niets. Hij voegt toe en werkt bij; hij verwijdert, deactiveert of heractiveert niets. De lijst van de laatste imports bewaart de datum, de auteur, de vingerafdruk van het bestand en het overzicht." },
      errors: [
        { problem: { fr: "Le bouton {{config.import}} reste gris.", nl: "De knop {{config.import}} blijft grijs." }, solution: { fr: "L'import n'est possible qu'après la simulation du même fichier, pendant un quart d'heure. Cliquez d'abord sur {{config.simulate}}.", nl: "De import is alleen mogelijk na de simulatie van hetzelfde bestand, gedurende een kwartier. Klik eerst op {{config.simulate}}." } },
        { problem: { fr: "Une ligne est ignorée : « entité inconnue de cette instance ».", nl: "Een regel wordt genegeerd: « entiteit onbekend in deze instantie »." }, solution: { fr: "Le fichier cite une entité qui n'existe pas ici et qui n'est pas dans sa section des entités. Créez-la dans {{nav.entities}} ou reprenez un fichier complet.", nl: "Het bestand vermeldt een entiteit die hier niet bestaat en niet in zijn sectie entiteiten staat. Maak ze aan in {{nav.entities}} of neem een volledig bestand." } },
        { problem: { fr: "Un registre est ignoré : sa numérotation ne change plus.", nl: "Een register wordt genegeerd: zijn nummering verandert niet meer." }, solution: { fr: "C'est voulu : un registre qui a déjà attribué un numéro garde son préfixe et son nombre de chiffres, pour que le registre reste sans trou.", nl: "Dat is de bedoeling: een register dat al een nummer toegekend heeft, behoudt zijn prefix en zijn aantal cijfers, zodat het register zonder gaten blijft." } },
        { problem: { fr: "Un circuit est ignoré : agent nommé introuvable.", nl: "Een circuit wordt genegeerd: aangeduide medewerker niet gevonden." }, solution: { fr: "Une étape nomme une personne par son adresse : créez d'abord son compte avec un rôle dans l'entité ({{nav.users}} ou {{nav.import}}), puis rejouez l'import.", nl: "Een stap duidt een persoon aan met zijn adres: maak eerst zijn account aan met een rol in de entiteit ({{nav.users}} of {{nav.import}}) en speel de import daarna opnieuw." } },
      ],
    },
  ],
  faq: [
    { q: { fr: "Le fichier de configuration contient-il des mots de passe ?", nl: "Bevat het configuratiebestand wachtwoorden?" }, a: { fr: "Non. Ni le mot de passe de la messagerie, ni les secrets Microsoft, ni les secrets des webhooks, ni les jetons n'y entrent ; les réglages de connexion, de messagerie et de relève non plus : ils se règlent à la main sur chaque instance. La seule donnée de personne est l'adresse de travail d'un agent nommé à une étape d'un circuit.", nl: "Nee. Noch het wachtwoord van de mail, noch de Microsoft-geheimen, noch de geheimen van de webhooks, noch de tokens komen erin; de instellingen voor aanmelding, mail en ophaling evenmin: ze worden op elke instantie met de hand ingesteld. Het enige persoonsgegeven is het werkadres van een medewerker die bij een stap van een circuit aangeduid is." } },
    { q: { fr: "Pourquoi un webhook vers une adresse interne est-il refusé ?", nl: "Waarom wordt een webhook naar een intern adres geweigerd?" }, a: { fr: "Pour qu'un compte administrateur volé ne puisse pas se servir de l'application pour atteindre les serveurs du réseau. Seuls les hôtes inscrits dans {{settings.security.webhook_allowed_hosts}} font exception ; le contrôle est refait à chaque envoi.", nl: "Opdat een gestolen beheerdersaccount de toepassing niet kan gebruiken om de servers van het netwerk te bereiken. Alleen de hosts in {{settings.security.webhook_allowed_hosts}} vormen een uitzondering; de controle wordt bij elke verzending herhaald." } },
    { q: { fr: "Où donner le secret de l'inscription ?", nl: "Waar geef ik het geheim van de registratie op?" }, a: { fr: "Uniquement dans cet écran. Ne l'écrivez jamais dans un message, un ticket ou un fichier.", nl: "Enkel in dit scherm. Schrijf het nooit in een bericht, een ticket of een bestand." } },
  ],
  seeAlso: ["users", "tickets"],
  shots: [
    { id: "settings-overview", path: "/admin/parametres", marks: [{ sel: ".ant-card" }, { sel: ".ant-card ~ .ant-card" }], caption: { fr: "Paramètres", nl: "Instellingen" } },
  ],
};
export default topic;
