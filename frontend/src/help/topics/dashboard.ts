import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "dashboard", path: "/tableau-de-bord", group: "main", titleKey: "nav.dashboard", roles: ["agent", "chef_service", "secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran donne, en un coup d'œil, ce qu'il faut faire aujourd'hui : les courriers à traiter, ceux qui sont en retard, les échéances de la semaine, vos tâches et les derniers courriers reçus. Le secrétariat voit en plus la file des fichiers à enregistrer et les courriers sans service.", nl: "Dit scherm toont in één oogopslag wat er vandaag moet gebeuren: de te behandelen brieven, die te laat zijn, de vervaldatums van de week, uw taken en de laatst ontvangen brieven. Het secretariaat ziet bovendien de wachtrij van te registreren bestanden en de brieven zonder dienst." },
  layout: [
    { fr: "[[1]] Le titre rappelle l'entité. Si vous avez un rôle dans les deux entités, la liste {{layout.entity}} de l'en-tête choisit celle dont vous voyez le tableau.", nl: "[[1]] De titel herinnert aan de entiteit. Als u een rol in beide entiteiten hebt, kiest de lijst {{layout.entity}} in de kop welk dashboard u ziet." },
    { fr: "[[2]] Les cases chiffrées : {{dash.a_traiter}}, {{dash.en_retard}} (en rouge s'il y en a), {{dash.echeances_semaine}}, {{dash.taches_ouvertes}}, et pour le secrétariat {{dash.a_enregistrer}} et {{dash.sans_service}}. Le lien {{dash.see}} ouvre la liste qui détaille le chiffre.", nl: "[[2]] De vakken met cijfers: {{dash.a_traiter}}, {{dash.en_retard}} (rood als er zijn), {{dash.echeances_semaine}}, {{dash.taches_ouvertes}}, en voor het secretariaat {{dash.a_enregistrer}} en {{dash.sans_service}}. De link {{dash.see}} opent de lijst die het cijfer toelicht." },
    { fr: "[[3]] Sous les chiffres, la liste {{dash.list.late}}, puis les échéances des 7 prochains jours et les derniers courriers. Un clic sur une ligne ouvre la fiche du courrier.", nl: "[[3]] Onder de cijfers de lijst {{dash.list.late}}, daarna de vervaldatums van de volgende 7 dagen en de laatste brieven. Een klik op een rij opent de fiche van de brief." },
  ],
  overviewShot: "dashboard-overview",
  procedures: [
    {
      title: { fr: "Voir ce qui est en retard", nl: "Zien wat te laat is" },
      when: { fr: "Quand vous commencez la journée ou que vous voulez savoir quels courriers ont dépassé leur échéance.", nl: "Wanneer u de dag begint of wilt weten welke brieven hun vervaldatum overschreden hebben." },
      steps: [
        { fr: "Ouvrez {{nav.dashboard}} dans le menu et regardez la case {{dash.en_retard}}.", nl: "Open {{nav.dashboard}} in het menu en kijk naar het vak {{dash.en_retard}}." },
        { fr: "Lisez la liste {{dash.list.late}} : les plus anciennes échéances sont en premier. Cliquez sur une ligne pour ouvrir le courrier.", nl: "Lees de lijst {{dash.list.late}}: de oudste vervaldatums staan bovenaan. Klik op een rij om de brief te openen." },
        { fr: "Pour voir tous les courriers en retard, cliquez sur {{dash.see}} dans la case {{dash.en_retard}}.", nl: "Om alle brieven die te laat zijn te zien, klikt u op {{dash.see}} in het vak {{dash.en_retard}}." },
      ],
      result: { fr: "Vous voyez les courriers en retard que vous avez le droit de lire. Un courrier clos ou annulé n'y figure jamais.", nl: "U ziet de brieven die te laat zijn en die u mag lezen. Een afgesloten of geannuleerde brief staat er nooit bij." },
      errors: [
        { problem: { fr: "Je ne vois pas un courrier que je sais en retard.", nl: "Ik zie een brief niet waarvan ik weet dat hij te laat is." }, solution: { fr: "Le tableau ne compte que les courriers de votre service et ceux qui vous sont confiés (ou, pour le secrétariat, toute l'entité). Un courrier d'un autre service ne s'y trouve pas.", nl: "Het dashboard telt enkel de brieven van uw dienst en die u zijn toevertrouwd (of, voor het secretariaat, de hele entiteit). Een brief van een andere dienst staat er niet in." } },
      ],
    },
    {
      title: { fr: "Préparer la semaine", nl: "De week voorbereiden" },
      when: { fr: "Quand vous voulez anticiper les échéances qui arrivent.", nl: "Wanneer u de naderende vervaldatums wilt voorzien." },
      steps: [
        { fr: "Ouvrez {{nav.dashboard}} et regardez la case {{dash.echeances_semaine}} : elle compte les courriers dont l'échéance tombe aujourd'hui ou dans les 7 jours.", nl: "Open {{nav.dashboard}} en kijk naar het vak {{dash.echeances_semaine}}: het telt de brieven waarvan de vervaldatum vandaag of binnen 7 dagen valt." },
        { fr: "Descendez à la liste {{dash.list.week}} et ouvrez chaque courrier qui demande du temps.", nl: "Ga naar de lijst {{dash.list.week}} en open elke brief die tijd vraagt." },
        { fr: "Si un délai est trop court, ouvrez la fiche et prolongez l'échéance avec un motif.", nl: "Als een termijn te kort is, open dan de fiche en verleng de vervaldatum met een reden." },
      ],
      result: { fr: "Vous savez ce qui arrive cette semaine, et les rappels vous préviennent aussi dans la cloche.", nl: "U weet wat er deze week aankomt, en de herinneringen waarschuwen u ook in de bel." },
    },
  ],
  faq: [
    { q: { fr: "Pourquoi mon chiffre diffère-t-il de celui d'un collègue ?", nl: "Waarom verschilt mijn cijfer van dat van een collega?" }, a: { fr: "Chacun voit le tableau de son rôle : le secrétariat compte toute l'entité, un agent ne compte que son service et ses propres courriers.", nl: "Iedereen ziet het dashboard van zijn rol: het secretariaat telt de hele entiteit, een bediende telt enkel zijn dienst en zijn eigen brieven." } },
  ],
  seeAlso: ["bannettes", "register"],
  shots: [
    { id: "dashboard-overview", path: "/tableau-de-bord", marks: [{ sel: "h1" }, { sel: ".dashboard-tiles" }, { sel: ".dash-list-late" }], caption: { fr: "Tableau de bord", nl: "Dashboard" } },
  ],
};
export default topic;
