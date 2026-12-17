/**
 * Parcours pas à pas du mode d'emploi (0.11.0, kit de Renaud) : un travail complet, d'une fiche à l'autre. Chaque étape renvoie à une
 * procédure d'une fiche (identifiant tiré de son titre français, voir procId) ; un test vérifie que chaque renvoi existe.
 * Chaque personne ne voit que les parcours de ses rôles.
 */
import type { Journey } from './types';

export const JOURNEYS: Journey[] = [
  {
    id: 'courrier-du-jour',
    title: { fr: 'Enregistrer et répartir le courrier du jour', nl: 'De post van de dag registreren en verdelen' },
    roles: ['secretariat', 'gestionnaire'],
    intro: { fr: "Du scan au service traitant : ce que fait le registre chaque matin, dans l'ordre.", nl: 'Van de scan tot de behandelende dienst: wat het register elke ochtend doet, in volgorde.' },
    steps: [
      { topic: 'inbox', procedure: 'deposer-des-fichiers-scannes', text: { fr: "Déposez les scans du jour dans {{nav.inbox}} ; ceux qui arrivent par courriel ou par les copieurs y sont déjà.", nl: 'Zet de scans van de dag in {{nav.inbox}}; de scans die per e-mail of via de kopieerapparaten binnenkomen, staan er al.' } },
      { topic: 'inbox', procedure: 'enregistrer-un-fichier-de-la-file', text: { fr: 'Enregistrez chaque fichier : le numéro est attribué, le fichier est joint au courrier.', nl: 'Registreer elk bestand: het nummer wordt toegekend, het bestand wordt bij de brief gevoegd.' } },
      { topic: 'registration', procedure: 'enregistrer-un-recommande', text: { fr: "Enregistrez à part les recommandés et les plis remis en main propre, depuis {{nav.registration}}.", nl: 'Registreer de aangetekende zendingen en de persoonlijk afgegeven omslagen apart, via {{nav.registration}}.' } },
      { topic: 'bannettes', procedure: 'attribuer-un-courrier', text: { fr: "Attribuez chaque courrier à son service traitant depuis l'onglet {{box.a_attribuer}} des {{nav.bannettes}}.", nl: 'Wijs elke brief toe aan zijn behandelende dienst via het tabblad {{box.a_attribuer}} van de {{nav.bannettes}}.' } },
      { topic: 'register', procedure: 'envoyer-l-accuse-de-reception', text: { fr: "Envoyez l'accusé de réception quand le type de courrier en demande un.", nl: 'Verstuur het ontvangstbewijs wanneer het brieftype er een vraagt.' } },
    ],
  },
  {
    id: 'traiter-un-courrier',
    title: { fr: 'Traiter un courrier reçu', nl: 'Een ontvangen brief behandelen' },
    roles: ['agent', 'chef_service'],
    intro: { fr: "De la bannette à la clôture : ce que fait l'agent d'un courrier attribué à son service.", nl: 'Van de postbak tot de afsluiting: wat de medewerker doet met een brief die aan zijn dienst is toegewezen.' },
    steps: [
      { topic: 'bannettes', procedure: 'retrouver-le-courrier-de-son-service', text: { fr: 'Ouvrez les {{nav.bannettes}} : le courrier de votre service et celui qui vous est attribué y sont.', nl: 'Open de {{nav.bannettes}}: de post van uw dienst en de post die aan u is toegewezen, staan er.' } },
      { topic: 'bannettes', procedure: 'prendre-un-courrier-en-charge-et-le-clore', text: { fr: 'Prenez le courrier en charge : il devient le vôtre.', nl: 'Neem de brief in behandeling: hij wordt de uwe.' } },
      { topic: 'bannettes', procedure: 'commenter-un-courrier', text: { fr: 'Commentez le courrier pour garder la trace de ce qui est fait.', nl: 'Geef commentaar bij de brief om bij te houden wat er gedaan is.' } },
      { topic: 'tasks', procedure: 'confier-une-tache-a-un-collegue', text: { fr: "Confiez une tâche à un collègue si une partie du travail lui revient ; elle apparaît dans ses {{nav.tasks}}.", nl: 'Vertrouw een taak toe aan een collega als een deel van het werk hem toekomt; ze verschijnt in zijn {{nav.tasks}}.' } },
      { topic: 'outgoing', procedure: 'repondre-a-un-courrier-recu', text: { fr: 'Rédigez la réponse depuis la fiche, si le courrier en demande une.', nl: 'Schrijf het antwoord vanuit de fiche, als de brief er een vraagt.' } },
      { topic: 'bannettes', procedure: 'prendre-un-courrier-en-charge-et-le-clore', text: { fr: 'Clôturez le courrier avec son motif quand il est traité.', nl: 'Sluit de brief af met zijn reden wanneer hij behandeld is.' } },
    ],
  },
  {
    id: 'repondre-et-envoyer',
    title: { fr: 'Répondre et envoyer un courrier', nl: 'Een brief beantwoorden en versturen' },
    roles: ['agent', 'chef_service', 'secretariat', 'gestionnaire'],
    intro: { fr: "Du brouillon à la poste : rédaction, validation, document signé et envoi.", nl: 'Van ontwerp tot post: opstellen, goedkeuren, ondertekend document en verzending.' },
    steps: [
      { topic: 'outgoing', procedure: 'repondre-a-un-courrier-recu', text: { fr: "Rédigez la réponse : elle reste un brouillon tant qu'elle n'est pas soumise.", nl: 'Schrijf het antwoord: het blijft een ontwerp zolang het niet is ingediend.' } },
      { topic: 'outgoing', procedure: 'valider-ou-renvoyer-un-courrier-soumis', text: { fr: 'Le responsable du service ou le registre valide le courrier ; il reçoit alors son numéro de départ.', nl: 'Het diensthoofd of het register keurt de brief goed; hij krijgt dan zijn vertreknummer.' } },
      { topic: 'outgoing', procedure: 'deposer-le-document-final-signe', text: { fr: 'Déposez au besoin le document final signé et scanné.', nl: 'Zet zo nodig het ondertekende en gescande eindstuk erbij.' } },
      { topic: 'outgoing', procedure: 'envoyer-un-courrier-valide', text: { fr: 'Envoyez le courrier par courriel, ou notez son envoi par la poste.', nl: 'Verstuur de brief per e-mail, of noteer de verzending per post.' } },
      { topic: 'outgoing-batch', procedure: 'imprimer-et-poster-le-courrier-du-jour', text: { fr: "Le registre imprime et poste en une fois le courrier validé du jour depuis {{nav.outgoing_batch}}.", nl: 'Het register drukt de goedgekeurde post van de dag in één keer af en post hem via {{nav.outgoing_batch}}.' } },
    ],
  },
  {
    id: 'transferer',
    title: { fr: "Transférer un courrier à l'autre entité", nl: 'Een brief naar de andere entiteit overdragen' },
    roles: ['secretariat', 'gestionnaire'],
    intro: { fr: "Un courrier enregistré à l'administration communale concerne le CPAS, ou l'inverse : il passe au registre de l'autre entité.", nl: 'Een brief die bij het gemeentebestuur is geregistreerd, betreft het OCMW, of omgekeerd: hij gaat naar het register van de andere entiteit.' },
    steps: [
      { topic: 'register', procedure: 'retrouver-un-courrier', text: { fr: 'Retrouvez le courrier dans le {{nav.register}} et ouvrez sa fiche.', nl: 'Zoek de brief in {{nav.register}} en open zijn fiche.' } },
      { topic: 'register', procedure: 'transferer-un-courrier-a-l-autre-entite', text: { fr: "Transférez-le : il reçoit un numéro dans le registre de l'autre entité et l'original est annulé avec le lien.", nl: 'Draag hem over: hij krijgt een nummer in het register van de andere entiteit en het origineel wordt geannuleerd met de koppeling.' } },
      { topic: 'register', procedure: 'preparer-un-transfert-une-transmission-ou-une-demande-de-pieces', text: { fr: "Prévenez l'expéditeur si nécessaire, avec le message préparé.", nl: 'Verwittig de afzender indien nodig, met het voorbereide bericht.' } },
    ],
  },
  {
    id: 'mise-en-place',
    title: { fr: "Mettre l'application en place", nl: 'De toepassing inrichten' },
    roles: ['admin'],
    intro: { fr: "Ce que fait l'administrateur avant la première utilisation, dans l'ordre.", nl: 'Wat de beheerder vóór het eerste gebruik doet, in volgorde.' },
    steps: [
      { topic: 'entities', procedure: 'regler-le-prefixe-et-le-nombre-de-chiffres-d-un-registre', text: { fr: 'Vérifiez les registres de chaque entité dans {{nav.entities}}.', nl: 'Controleer de registers van elke entiteit in {{nav.entities}}.' } },
      { topic: 'import', procedure: 'importer-les-services', text: { fr: 'Importez les services, ou ajoutez-les un par un dans {{nav.services}}.', nl: 'Importeer de diensten, of voeg ze één voor één toe in {{nav.services}}.' } },
      { topic: 'import', procedure: 'importer-les-agents-et-leur-rattachement', text: { fr: 'Importez les agents et leur service.', nl: 'Importeer de medewerkers en hun dienst.' } },
      { topic: 'users', procedure: 'modifier-les-roles-d-un-compte', text: { fr: "Donnez à chacun son rôle dans chaque entité depuis {{nav.users}}.", nl: 'Geef iedereen zijn rol in elke entiteit via {{nav.users}}.' } },
      { topic: 'types', procedure: 'ajouter-un-type-de-courrier', text: { fr: 'Créez les types de courrier et leurs délais.', nl: 'Maak de brieftypes en hun termijnen aan.' } },
      { topic: 'settings', procedure: 'regler-la-messagerie-sortante', text: { fr: 'Réglez la messagerie sortante avec le service informatique.', nl: 'Stel de uitgaande e-mail in met de informaticadienst.' } },
      { topic: 'settings', procedure: 'recevoir-les-alertes-de-securite', text: { fr: 'Indiquez qui reçoit les alertes de sécurité.', nl: 'Geef aan wie de beveiligingswaarschuwingen ontvangt.' } },
    ],
  },
  {
    id: 'controler',
    title: { fr: 'Contrôler les consultations et la conservation', nl: 'De raadplegingen en de bewaring controleren' },
    roles: ['auditeur', 'admin'],
    intro: { fr: "Ce que l'auditeur et l'administrateur vérifient : qui a lu quoi, les chiffres, la conservation.", nl: 'Wat de auditor en de beheerder controleren: wie wat gelezen heeft, de cijfers, de bewaring.' },
    steps: [
      { topic: 'consultations', procedure: 'retrouver-qui-a-ouvert-un-courrier', text: { fr: 'Retrouvez qui a ouvert un courrier dans {{nav.consultations}}.', nl: 'Zoek in {{nav.consultations}} wie een brief geopend heeft.' } },
      { topic: 'consultations', procedure: 'relire-les-consultations-d-une-periode', text: { fr: "Relisez les consultations d'une période.", nl: 'Herlees de raadplegingen van een periode.' } },
      { topic: 'stats', procedure: 'obtenir-les-chiffres-d-un-trimestre', text: { fr: 'Obtenez les chiffres du trimestre dans {{nav.stats}}.', nl: 'Haal de cijfers van het kwartaal op in {{nav.stats}}.' } },
      { topic: 'gdpr', procedure: 'verifier-puis-appliquer-la-conservation', text: { fr: "Vérifiez la conservation dans {{nav.gdpr}} ; seul l'administrateur l'applique.", nl: 'Controleer de bewaring in {{nav.gdpr}}; alleen de beheerder past ze toe.' } },
    ],
  },
];
