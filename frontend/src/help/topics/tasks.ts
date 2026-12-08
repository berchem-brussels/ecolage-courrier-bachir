import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "tasks", path: "/taches", group: "main", titleKey: "nav.tasks", roles: ["agent", "chef_service", "secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran rassemble les tâches qu'un collègue vous a confiées sur un courrier, ou que vous avez confiées vous-même. Une tâche dit ce qu'il faut faire, pour quand, et sur quel courrier. Quand vous la terminez, la personne qui l'a créée en est prévenue.", nl: "Dit scherm verzamelt de taken die een collega u op een brief heeft toevertrouwd, of die u zelf hebt toevertrouwd. Een taak zegt wat er moet gebeuren, tegen wanneer en op welke brief. Wanneer u ze afwerkt, wordt de persoon die ze aanmaakte verwittigd." },
  layout: [
    { fr: "[[1]] Le titre {{tasks.mine.title}} rappelle l'écran. Un nombre rouge sur la cloche annonce une nouvelle tâche.", nl: "[[1]] De titel {{tasks.mine.title}} herinnert aan het scherm. Een rood getal op de bel kondigt een nieuwe taak aan." },
    { fr: "[[2]] Les boutons choisissent le statut ({{tasks.status.ouverte}}, {{tasks.status.faite}}, {{common.all}}) et la portée ({{tasks.scope.assigned}} ou {{tasks.scope.created}}).", nl: "[[2]] De knoppen kiezen de status ({{tasks.status.ouverte}}, {{tasks.status.faite}}, {{common.all}}) en het bereik ({{tasks.scope.assigned}} of {{tasks.scope.created}})." },
    { fr: "[[3]] Chaque ligne donne le numéro du courrier, la consigne, la date voulue, l'auteur et le statut. Une étiquette {{due.late}} signale une tâche dont la date est passée.", nl: "[[3]] Elke rij geeft het nummer van de brief, de opdracht, de gewenste datum, de auteur en de status. Een label {{due.late}} wijst op een taak waarvan de datum voorbij is." },
  ],
  overviewShot: "tasks-overview",
  procedures: [
    {
      title: { fr: "Voir et terminer mes tâches", nl: "Mijn taken bekijken en afwerken" },
      when: { fr: "Quand la cloche annonce une tâche ou que vous voulez savoir ce qui vous reste à faire.", nl: "Wanneer de bel een taak aankondigt of u wilt weten wat u nog moet doen." },
      steps: [
        { fr: "Ouvrez {{nav.tasks}} dans le menu. Par défaut, vous voyez les tâches {{tasks.status.ouverte}} qui vous sont confiées.", nl: "Open {{nav.tasks}} in het menu. Standaard ziet u de {{tasks.status.ouverte}} taken die u zijn toevertrouwd." },
        { fr: "Cliquez sur {{tasks.open}} pour lire le courrier concerné et sa consigne.", nl: "Klik op {{tasks.open}} om de betrokken brief en zijn opdracht te lezen." },
        { fr: "Une fois la tâche faite, revenez à l'écran et cliquez sur {{tasks.done}}.", nl: "Keer na het uitvoeren van de taak terug naar het scherm en klik op {{tasks.done}}." },
      ],
      result: { fr: "La tâche passe à {{tasks.status.faite}} et la personne qui l'avait créée reçoit une notification. Elle ne se rouvre pas : s'il reste du travail, demandez une nouvelle tâche.", nl: "De taak gaat naar {{tasks.status.faite}} en de persoon die ze aanmaakte krijgt een melding. Ze gaat niet meer open: als er nog werk is, vraag dan een nieuwe taak." },
      errors: [
        { problem: { fr: "Je ne vois pas une tâche que je dois faire.", nl: "Ik zie een taak niet die ik moet doen." }, solution: { fr: "Vérifiez que le bouton {{tasks.scope.assigned}} est choisi et que le statut est {{tasks.status.ouverte}}. Une tâche d'un courrier que vous ne lisez plus n'apparaît pas.", nl: "Controleer of de knop {{tasks.scope.assigned}} gekozen is en de status {{tasks.status.ouverte}} is. Een taak van een brief die u niet meer leest, verschijnt niet." } },
      ],
    },
    {
      title: { fr: "Confier une tâche à un collègue", nl: "Een taak aan een collega toevertrouwen" },
      when: { fr: "Quand une personne doit faire quelque chose sur un courrier : vérifier une pièce, préparer une réponse, appeler l'expéditeur.", nl: "Wanneer iemand iets moet doen met een brief: een stuk controleren, een antwoord voorbereiden, de afzender bellen." },
      steps: [
        { fr: "Ouvrez la fiche du courrier, depuis le registre ou les bannettes.", nl: "Open de fiche van de brief, vanuit het register of de bakken." },
        { fr: "Dans le cadre {{tasks.title}}, choisissez la personne dans {{tasks.assignee}}. Seules celles qui lisent ce courrier sont proposées.", nl: "Kies in het kader {{tasks.title}} de persoon in {{tasks.assignee}}. Enkel wie deze brief leest, wordt voorgesteld." },
        { fr: "Écrivez la {{tasks.instruction}} et, si vous le voulez, la date dans {{tasks.due_date}}.", nl: "Schrijf de {{tasks.instruction}} en, indien u wilt, de datum in {{tasks.due_date}}." },
        { fr: "Cliquez sur {{tasks.create}}.", nl: "Klik op {{tasks.create}}." },
      ],
      result: { fr: "La tâche apparaît dans la fiche et dans {{nav.tasks}} de la personne, qui reçoit une notification. Vous pouvez l'annuler avec {{tasks.cancel}} tant qu'elle est ouverte.", nl: "De taak verschijnt in de fiche en in {{nav.tasks}} van de persoon, die een melding krijgt. U kunt ze annuleren met {{tasks.cancel}} zolang ze open is." },
      errors: [
        { problem: { fr: "Le cadre {{tasks.title}} n'a pas de formulaire.", nl: "Het kader {{tasks.title}} heeft geen formulier." }, solution: { fr: "Seuls le secrétariat, le gestionnaire, l'agent nommé et les membres du service traitant créent une tâche ; jamais sur un pli confidentiel ni sur un courrier annulé.", nl: "Enkel het secretariaat, de beheerder, de aangeduide bediende en de leden van de behandelende dienst maken een taak aan; nooit op een vertrouwelijke omslag of een geannuleerde brief." } },
      ],
    },
    {
      title: { fr: "Mentionner un collègue dans un commentaire", nl: "Een collega vermelden in een opmerking" },
      when: { fr: "Quand vous voulez qu'une personne précise lise votre commentaire sans attendre.", nl: "Wanneer u wilt dat een bepaalde persoon uw opmerking meteen leest." },
      steps: [
        { fr: "Ouvrez la fiche du courrier, descendez au cadre {{treat.title}} et choisissez la portée du commentaire dans {{treat.comment.scope}}.", nl: "Open de fiche van de brief, ga naar het kader {{treat.title}} en kies het bereik van de opmerking in {{treat.comment.scope}}." },
        { fr: "Écrivez {{treat.comment.body}}, puis choisissez les personnes dans {{treat.mentions}}. Seules celles qui liront le commentaire sont proposées.", nl: "Schrijf {{treat.comment.body}} en kies daarna de personen in {{treat.mentions}}. Enkel wie de opmerking zal lezen, wordt voorgesteld." },
        { fr: "Cliquez sur {{treat.comment.add}}.", nl: "Klik op {{treat.comment.add}}." },
      ],
      result: { fr: "Chaque personne mentionnée reçoit une notification « Vous êtes mentionné dans un commentaire ». La notification porte le numéro du courrier, jamais le texte.", nl: "Elke vermelde persoon krijgt een melding « U wordt vermeld in een opmerking ». De melding draagt het nummer van de brief, nooit de tekst." },
    },
  ],
  faq: [
    { q: { fr: "Une tâche remplace-t-elle une clôture ou une attribution ?", nl: "Vervangt een taak een afsluiting of een toewijzing?" }, a: { fr: "Non. Une tâche est une petite demande à une personne ; le courrier garde son service traitant, son agent nommé et son statut.", nl: "Nee. Een taak is een kleine vraag aan een persoon; de brief behoudt zijn behandelende dienst, zijn aangeduide bediende en zijn status." } },
  ],
  seeAlso: ["bannettes", "register"],
  shots: [
    { id: "tasks-overview", path: "/taches", marks: [{ sel: "h1" }, { sel: ".tasks-filters" }, { sel: ".ant-table" }], caption: { fr: "Mes tâches", nl: "Mijn taken" } },
  ],
};
export default topic;
