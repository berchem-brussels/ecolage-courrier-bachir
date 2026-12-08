import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "outgoing-batch", path: "/sortant/serie", group: "main", titleKey: "nav.outgoing_batch", roles: ["secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran sert au secrétariat à poster en une fois le courrier sortant validé : imprimer toutes les lettres d'un coup, noter leur envoi par la poste, puis imprimer la liste à remettre au guichet de la poste.", nl: "Dit scherm dient het secretariaat om de gevalideerde uitgaande post in één keer te posten: alle brieven tegelijk afdrukken, hun verzending per post noteren en daarna de lijst afdrukken die u aan het postloket afgeeft." },
  layout: [
    { fr: "[[1]] Le titre rappelle l'entité, choisie par la liste {{layout.entity}} de l'en-tête ; à droite, le {{batch.date}} dont vous préparez l'envoi, aujourd'hui par défaut.", nl: "[[1]] De titel herinnert aan de entiteit, gekozen met de lijst {{layout.entity}} in de kop; rechts de {{batch.date}} waarvan u de verzending voorbereidt, standaard vandaag." },
    { fr: "[[2]] Le cadre {{batch.to_print}} liste les courriers validés ce jour ou avant et pas encore envoyés, avec leur adresse. La colonne {{batch.document}} dit si la lettre est dans le PDF de la série ou s'il faut imprimer le document final déposé, par son lien.", nl: "[[2]] Het kader {{batch.to_print}} geeft de brieven die op die dag of eerder gevalideerd zijn en nog niet verzonden, met hun adres. De kolom {{batch.document}} zegt of de brief in de PDF van de reeks zit of dat u het neergelegde definitieve document via zijn link moet afdrukken." },
    { fr: "[[3]] Le cadre {{batch.posted}} liste les courriers notés comme envoyés ce jour par la poste ou en recommandé ; le bouton {{batch.deposit_list}} en fait la liste à remettre à la poste.", nl: "[[3]] Het kader {{batch.posted}} geeft de brieven die op die dag als verzonden per post of aangetekend zijn genoteerd; de knop {{batch.deposit_list}} maakt er de lijst van die u aan de post afgeeft." },
  ],
  overviewShot: "outgoing-batch-overview",
  procedures: [
    {
      title: { fr: "Imprimer et poster le courrier du jour", nl: "De post van de dag afdrukken en posten" },
      when: { fr: "En fin de journée, quand les courriers validés doivent partir par la poste.", nl: "Op het einde van de dag, wanneer de gevalideerde brieven per post moeten vertrekken." },
      steps: [
        { fr: "Ouvrez {{nav.outgoing_batch}} dans le menu. Le jour proposé est aujourd'hui.", nl: "Open {{nav.outgoing_batch}} in het menu. De voorgestelde dag is vandaag." },
        { fr: "Cliquez sur {{batch.print}} : un seul PDF rassemble les lettres, une par page. Sans coche, il prend toute la liste ; avec des coches, seulement les courriers cochés.", nl: "Klik op {{batch.print}}: één PDF bundelt de brieven, één per pagina. Zonder vinkje neemt hij de hele lijst; met vinkjes enkel de aangevinkte brieven." },
        { fr: "Pour une ligne marquée {{batch.document.final}}, ouvrez le lien {{out.doc.open}} et imprimez ce document à part.", nl: "Voor een rij gemarkeerd {{batch.document.final}}, open de link {{out.doc.open}} en druk dat document apart af." },
        { fr: "Une fois les lettres mises sous enveloppe, cochez celles qui partent par la poste ordinaire et cliquez sur {{batch.mark_sent}}, puis confirmez.", nl: "Zodra de brieven in een omslag zitten, vink de brieven aan die per gewone post vertrekken en klik op {{batch.mark_sent}}, en bevestig." },
      ],
      result: { fr: "Les courriers cochés passent à {{out.status.envoye}}, mode poste, à la date du jour ; une réponse fait passer le courrier reçu à {{reply.answered}}. Ils quittent la liste {{batch.to_print}} et rejoignent {{batch.posted}}.", nl: "De aangevinkte brieven krijgen de status {{out.status.envoye}}, wijze post, met de datum van vandaag; een antwoord geeft de ontvangen brief de vermelding {{reply.answered}}. Ze verlaten de lijst {{batch.to_print}} en komen in {{batch.posted}}." },
      errors: [
        { problem: { fr: "Le bouton {{batch.print}} est grisé.", nl: "De knop {{batch.print}} is grijs." }, solution: { fr: "Aucune lettre produite par l'application n'est à imprimer : la liste est vide, ou tous les courriers cochés ont un document final, à imprimer par son lien.", nl: "Er is geen brief van de toepassing af te drukken: de lijst is leeg, of alle aangevinkte brieven hebben een definitief document, af te drukken via zijn link." } },
        { problem: { fr: "Un recommandé est dans la liste.", nl: "Een aangetekende zending staat in de lijst." }, solution: { fr: "Ne le cochez pas : ouvrez-le par son numéro et envoyez-le depuis sa fiche avec {{out.send}}, en écrivant le numéro de suivi.", nl: "Vink hem niet aan: open hem via zijn nummer en verzend hem vanuit de fiche met {{out.send}}, met het volgnummer." } },
      ],
    },
    {
      title: { fr: "Imprimer la liste de dépôt pour la poste", nl: "De afgiftelijst voor de post afdrukken" },
      when: { fr: "Avant de porter le courrier au guichet de la poste.", nl: "Voordat u de post naar het postloket brengt." },
      steps: [
        { fr: "Dans {{nav.outgoing_batch}}, vérifiez que le cadre {{batch.posted}} contient tous les courriers du jour, y compris les recommandés envoyés depuis leur fiche.", nl: "Controleer in {{nav.outgoing_batch}} dat het kader {{batch.posted}} alle brieven van de dag bevat, ook de aangetekende die vanuit hun fiche zijn verzonden." },
        { fr: "Cliquez sur {{batch.deposit_list}} et imprimez le PDF.", nl: "Klik op {{batch.deposit_list}} en druk de PDF af." },
        { fr: "Au guichet, signez le cadre prévu et faites apposer le cachet de la poste.", nl: "Onderteken aan het loket het voorziene kader en laat de poststempel aanbrengen." },
      ],
      result: { fr: "La liste donne, pour chaque courrier, son numéro de départ, son destinataire et son adresse, son mode et son numéro de suivi, avec le total par mode. Elle est dans la langue de votre écran.", nl: "De lijst geeft voor elke brief het vertreknummer, de bestemmeling en het adres, de wijze en het volgnummer, met het totaal per wijze. Ze is in de taal van uw scherm." },
      errors: [
        { problem: { fr: "Le bouton {{batch.deposit_list}} est grisé.", nl: "De knop {{batch.deposit_list}} is grijs." }, solution: { fr: "Aucun courrier n'a été noté comme envoyé ce jour par la poste ou en recommandé. Notez d'abord leur envoi.", nl: "Geen enkele brief is op die dag als verzonden per post of aangetekend genoteerd. Noteer eerst hun verzending." } },
      ],
    },
  ],
  faq: [
    { q: { fr: "Pourquoi un courrier validé hier est-il encore dans la liste ?", nl: "Waarom staat een brief die gisteren is gevalideerd nog in de lijst?" }, a: { fr: "Il n'a pas été noté comme envoyé. Il reste dans la série jusqu'à ce que son envoi soit noté, pour qu'aucun courrier ne soit oublié.", nl: "Zijn verzending is niet genoteerd. Hij blijft in de reeks tot zijn verzending is genoteerd, zodat geen enkele brief vergeten wordt." } },
    { q: { fr: "Pourquoi le document final n'est-il pas dans le PDF de la série ?", nl: "Waarom zit het definitieve document niet in de PDF van de reeks?" }, a: { fr: "L'application crée des PDF mais ne sait pas en assembler. Le document déposé s'imprime donc par son lien, à part.", nl: "De toepassing maakt PDF's maar kan ze niet samenvoegen. Het neergelegde document wordt dus apart via zijn link afgedrukt." } },
  ],
  seeAlso: ["outgoing", "register"],
  shots: [
    { id: "outgoing-batch-overview", path: "/sortant/serie", marks: [{ sel: "h1" }, { sel: ".ant-card", text: "batch.to_print" }, { sel: ".ant-card", text: "batch.posted" }], caption: { fr: "Envoi en série", nl: "Verzending in reeks" } },
  ],
};
export default topic;
