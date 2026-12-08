import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "outgoing", path: "/sortant", group: "main", titleKey: "nav.outgoing", roles: ["agent", "chef_service", "secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran sert à rédiger, faire valider et envoyer le courrier sortant de votre entité, en réponse à un courrier reçu ou de votre propre initiative. Le numéro de départ n'est donné qu'à la validation, pour que le registre n'ait pas de trou.", nl: "Dit scherm dient om de uitgaande post van uw entiteit op te stellen, te laten valideren en te verzenden, als antwoord op een ontvangen brief of op eigen initiatief. Het vertreknummer wordt pas bij de validatie toegekend, zodat het register geen gaten heeft." },
  layout: [
    { fr: "[[1]] Le titre rappelle l'entité. Si vous avez un rôle dans les deux, la liste {{layout.entity}} de l'en-tête choisit celle dont vous voyez le courrier sortant.", nl: "[[1]] De titel herinnert aan de entiteit. Als u een rol in beide hebt, kiest de lijst {{layout.entity}} in de kop van welke u de uitgaande post ziet." },
    { fr: "[[2]] Au-dessus de la liste, la recherche et le filtre par statut : {{out.status.brouillon}}, {{out.status.en_validation}}, {{out.status.valide}}, {{out.status.envoye}} ou {{out.status.abandonne}}.", nl: "[[2]] Boven de lijst de zoekfunctie en de filter op status: {{out.status.brouillon}}, {{out.status.en_validation}}, {{out.status.valide}}, {{out.status.envoye}} of {{out.status.abandonne}}." },
    { fr: "[[3]] La liste donne le {{out.col.number}} (ou {{out.no_number}} pour un brouillon), le statut, le destinataire et l'objet. Un clic sur une ligne ouvre la fiche. Le secrétariat voit tous les courriers de l'entité ; les autres, les leurs et ceux de leur service.", nl: "[[3]] De lijst geeft het {{out.col.number}} (of {{out.no_number}} voor een ontwerp), de status, de bestemmeling en het onderwerp. Een klik op een rij opent de fiche. Het secretariaat ziet alle brieven van de entiteit; de anderen, hun eigen brieven en die van hun dienst." },
  ],
  overviewShot: "outgoing-overview",
  procedures: [
    {
      title: { fr: "Écrire un courrier sortant", nl: "Een uitgaande brief opstellen" },
      when: { fr: "Quand vous devez écrire à quelqu'un de votre propre initiative, sans réponse à un courrier reçu.", nl: "Wanneer u op eigen initiatief aan iemand moet schrijven, zonder antwoord op een ontvangen brief." },
      steps: [
        { fr: "Ouvrez {{nav.outgoing}} dans le menu et cliquez sur {{out.new}}.", nl: "Open {{nav.outgoing}} in het menu en klik op {{out.new}}." },
        { fr: "Choisissez le {{out.recipient}} (tapez deux lettres, ou créez un contact), la {{out.lang}}, l'{{out.subject}} et le {{out.body}}. Ne mettez ni formule d'appel ni formule finale : elles viennent du modèle de votre entité.", nl: "Kies de {{out.recipient}} (typ twee letters, of maak een contact aan), de {{out.lang}}, het {{out.subject}} en de {{out.body}}. Zet geen aanspreking of slotformule: die komen uit het model van uw entiteit." },
        { fr: "Cliquez sur {{out.create}}, puis rouvrez le courrier dans la liste pour le relire. Le bouton {{out.pdf}} montre la lettre telle qu'elle partira.", nl: "Klik op {{out.create}} en open de brief daarna in de lijst om hem te herlezen. De knop {{out.pdf}} toont de brief zoals hij zal vertrekken." },
        { fr: "Quand le texte est prêt, cliquez sur {{out.validate_now}} (ou {{out.submit}} si votre entité fait valider les courriers) et confirmez.", nl: "Wanneer de tekst klaar is, klik op {{out.validate_now}} (of {{out.submit}} als uw entiteit de brieven laat valideren) en bevestig." },
      ],
      result: { fr: "Sans circuit de validation, le courrier est validé tout de suite et reçoit son numéro de départ. Avec un circuit, il passe en validation et le numéro viendra du responsable. Un courrier validé ne se modifie plus : une erreur se corrige par un nouveau courrier.", nl: "Zonder validatiecircuit wordt de brief meteen gevalideerd en krijgt hij zijn vertreknummer. Met een circuit gaat hij naar validatie en het nummer komt van de verantwoordelijke. Een gevalideerde brief wordt niet meer gewijzigd: een fout verbetert u met een nieuwe brief." },
      errors: [
        { problem: { fr: "La validation est refusée parce que le texte est vide.", nl: "De validatie wordt geweigerd omdat de tekst leeg is." }, solution: { fr: "Écrivez le texte de la lettre, enregistrez le brouillon, puis validez à nouveau.", nl: "Schrijf de tekst van de brief, sla het ontwerp op en valideer opnieuw." } },
        { problem: { fr: "Je dois choisir un service et je n'en ai pas.", nl: "Ik moet een dienst kiezen en ik heb er geen." }, solution: { fr: "Un agent écrit au nom de son service : demandez à l'administrateur de vous rattacher à un service dans l'entité.", nl: "Een bediende schrijft in naam van zijn dienst: vraag de beheerder u aan een dienst in de entiteit te koppelen." } },
      ],
    },
    {
      title: { fr: "Répondre à un courrier reçu", nl: "Een ontvangen brief beantwoorden" },
      when: { fr: "Quand un courrier d'entrée demande une réponse.", nl: "Wanneer een inkomende brief om een antwoord vraagt." },
      steps: [
        { fr: "Ouvrez la fiche du courrier reçu et cliquez sur {{reply.button}} dans le cadre {{reply.title}}.", nl: "Open de fiche van de ontvangen brief en klik op {{reply.button}} in het kader {{reply.title}}." },
        { fr: "Le brouillon s'ouvre dans {{nav.outgoing}} avec le destinataire, la langue, la référence et l'objet repris. Écrivez le texte et validez comme pour un autre courrier.", nl: "Het ontwerp opent in {{nav.outgoing}} met de bestemmeling, de taal, het kenmerk en het onderwerp overgenomen. Schrijf de tekst en valideer zoals voor een andere brief." },
      ],
      result: { fr: "Quand la réponse est envoyée, le courrier reçu passe à {{reply.answered}} et son historique cite le numéro de départ. Pour un pli confidentiel, l'objet n'est pas repris : vous l'écrivez.", nl: "Wanneer het antwoord is verzonden, krijgt de ontvangen brief de vermelding {{reply.answered}} en zijn geschiedenis noemt het vertreknummer. Voor een vertrouwelijke omslag wordt het onderwerp niet overgenomen: u schrijft het zelf." },
      errors: [
        { problem: { fr: "Le bouton Répondre n'apparaît pas.", nl: "De knop Beantwoorden verschijnt niet." }, solution: { fr: "Vous devez lire le courrier et avoir un rôle d'agent ou de secrétariat dans l'entité ; un courrier annulé ne se répond pas.", nl: "U moet de brief mogen lezen en een rol van bediende of secretariaat in de entiteit hebben; een geannuleerde brief wordt niet beantwoord." } },
      ],
    },
    {
      title: { fr: "Valider ou renvoyer un courrier soumis", nl: "Een ingediende brief valideren of terugsturen" },
      when: { fr: "Quand votre entité fait valider les courriers sortants et qu'un courrier de votre service attend votre décision.", nl: "Wanneer uw entiteit de uitgaande brieven laat valideren en een brief van uw dienst op uw beslissing wacht." },
      steps: [
        { fr: "Dans {{nav.outgoing}}, filtrez sur le statut {{out.status.en_validation}} et ouvrez le courrier.", nl: "Filter in {{nav.outgoing}} op de status {{out.status.en_validation}} en open de brief." },
        { fr: "Relisez le texte, éventuellement avec {{out.pdf}}. Si tout est bon, cliquez sur {{out.validate}}.", nl: "Herlees de tekst, eventueel met {{out.pdf}}. Als alles goed is, klik op {{out.validate}}." },
        { fr: "Sinon, cliquez sur {{out.return}} et écrivez le {{out.reason.return}} : le rédacteur le lira en haut de son brouillon.", nl: "Zo niet, klik op {{out.return}} en schrijf de {{out.reason.return}}: de opsteller leest ze bovenaan zijn ontwerp." },
      ],
      result: { fr: "Un courrier validé reçoit son numéro de départ et peut partir. Un courrier renvoyé redevient un brouillon que son rédacteur corrige puis soumet de nouveau.", nl: "Een gevalideerde brief krijgt zijn vertreknummer en kan vertrekken. Een teruggestuurde brief wordt weer een ontwerp dat de opsteller verbetert en opnieuw indient." },
    },
    {
      title: { fr: "Envoyer un courrier validé", nl: "Een gevalideerde brief verzenden" },
      when: { fr: "Quand le courrier est validé et prêt à partir.", nl: "Wanneer de brief gevalideerd is en klaar om te vertrekken." },
      steps: [
        { fr: "Ouvrez le courrier validé et cliquez sur {{out.send}}.", nl: "Open de gevalideerde brief en klik op {{out.send}}." },
        { fr: "Choisissez le {{out.send.mode}} : par courriel, la lettre PDF part en pièce jointe (ou le document final, s'il est déposé) ; par la poste ou en main propre, imprimez la lettre avec {{out.pdf}} ; pour un recommandé, écrivez aussi le {{out.tracking}}. Le secrétariat peut aussi poster plusieurs courriers en une fois par {{nav.outgoing_batch}}.", nl: "Kies de {{out.send.mode}}: per e-mail vertrekt de PDF-brief als bijlage (of het definitieve document, als het is neergelegd); per post of persoonlijk, druk de brief af met {{out.pdf}}; voor een aangetekende zending schrijft u ook het {{out.tracking}}. Het secretariaat kan ook meerdere brieven in één keer posten via {{nav.outgoing_batch}}." },
        { fr: "Confirmez avec {{out.send}}.", nl: "Bevestig met {{out.send}}." },
      ],
      result: { fr: "Le courrier passe à {{out.status.envoye}}, avec la date, le mode et le suivi. La réponse liée fait passer le courrier reçu à {{reply.answered}}.", nl: "De brief krijgt de status {{out.status.envoye}}, met de datum, de wijze en het volgnummer. Het gekoppelde antwoord geeft de ontvangen brief de vermelding {{reply.answered}}." },
      errors: [
        { problem: { fr: "L'envoi par courriel est refusé.", nl: "Het verzenden per e-mail wordt geweigerd." }, solution: { fr: "Soit le destinataire n'a pas d'adresse de messagerie, soit la messagerie sortante n'est pas réglée dans {{nav.settings}}. Choisissez alors la poste ou la main propre.", nl: "Ofwel heeft de bestemmeling geen e-mailadres, ofwel is de uitgaande mail niet ingesteld in {{nav.settings}}. Kies dan post of persoonlijke overhandiging." } },
      ],
    },
    {
      title: { fr: "Déposer le document final signé", nl: "Het ondertekende definitieve document neerleggen" },
      when: { fr: "Quand la lettre a été imprimée, signée à la main puis scannée, ou produite dans un autre logiciel, et que c'est cette version qui doit faire foi.", nl: "Wanneer de brief is afgedrukt, met de hand ondertekend en gescand, of in een ander programma is gemaakt, en die versie rechtsgeldig moet zijn." },
      steps: [
        { fr: "Ouvrez le courrier sortant. Le cadre {{out.doc.title}} apparaît tant que le courrier n'est ni envoyé ni abandonné.", nl: "Open de uitgaande brief. Het kader {{out.doc.title}} verschijnt zolang de brief niet verzonden of opgegeven is." },
        { fr: "Cliquez sur {{out.doc.add}} et choisissez le fichier PDF.", nl: "Klik op {{out.doc.add}} en kies het PDF-bestand." },
        { fr: "Vérifiez-le avec {{out.doc.open}}. S'il faut le corriger, {{out.doc.replace}} dépose une nouvelle version.", nl: "Controleer het met {{out.doc.open}}. Moet het verbeterd worden, dan legt {{out.doc.replace}} een nieuwe versie neer." },
      ],
      result: { fr: "Le document est rangé avec le courrier et cité dans son historique. Envoyé par courriel, c'est lui qui part ; une version remplacée reste conservée.", nl: "Het document wordt bij de brief bewaard en in zijn geschiedenis vermeld. Bij verzending per e-mail vertrekt dit document; een vervangen versie blijft bewaard." },
      errors: [
        { problem: { fr: "Le fichier est refusé.", nl: "Het bestand wordt geweigerd." }, solution: { fr: "Le document final doit être un PDF. Enregistrez ou scannez-le en PDF, puis déposez-le de nouveau.", nl: "Het definitieve document moet een PDF zijn. Sla het op of scan het als PDF en leg het opnieuw neer." } },
      ],
    },
  ],
  faq: [
    { q: { fr: "Pourquoi un brouillon n'a-t-il pas de numéro ?", nl: "Waarom heeft een ontwerp geen nummer?" }, a: { fr: "Le numéro de départ n'est donné qu'à la validation : les brouillons abandonnés ne laissent donc aucun trou dans le registre.", nl: "Het vertreknummer wordt pas bij de validatie toegekend: laten vallen ontwerpen laten dus geen gat in het register." } },
    { q: { fr: "Puis-je corriger un courrier déjà validé ?", nl: "Kan ik een reeds gevalideerde brief verbeteren?" }, a: { fr: "Non. Une erreur se corrige par un nouveau courrier ; l'ancien garde son numéro et son historique.", nl: "Nee. Een fout verbetert u met een nieuwe brief; de oude behoudt zijn nummer en zijn geschiedenis." } },
  ],
  seeAlso: ["outgoing-batch", "register", "types"],
  shots: [
    { id: "outgoing-overview", path: "/sortant", marks: [{ sel: "h1" }, { sel: ".page-header ~ .ant-space" }, { sel: ".ant-table-wrapper" }], caption: { fr: "Courrier sortant", nl: "Uitgaande post" } },
  ],
};
export default topic;
