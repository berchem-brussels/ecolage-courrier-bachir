import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "substitutions", path: "/suppleances", group: "main", titleKey: "nav.substitutions", roles: ["agent", "chef_service", "secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran sert à prévoir une absence : vous désignez un collègue qui lira vos bannettes et agira comme un agent pendant la période. Le gestionnaire de l'entité règle aussi les absences des autres. Un courrier restreint ou confidentiel reste réservé aux personnes désignées, même en suppléance.", nl: "Dit scherm dient om een afwezigheid te voorzien: u duidt een collega aan die uw bakken leest en tijdens de periode als bediende handelt. De beheerder van de entiteit regelt ook de afwezigheden van anderen. Een beperkte of vertrouwelijke brief blijft ook bij plaatsvervanging voorbehouden aan de aangeduide personen." },
  layout: [
    { fr: "[[1]] Le titre rappelle l'écran. Si vous avez un rôle dans les deux entités, la liste {{layout.entity}} de l'en-tête choisit l'entité concernée.", nl: "[[1]] De titel herinnert aan het scherm. Als u een rol in beide entiteiten hebt, kiest de lijst {{layout.entity}} in de kop de betrokken entiteit." },
    { fr: "[[2]] Le cadre {{subst.new}} : le {{subst.substitute}}, le {{subst.start}}, le {{subst.end}} et, pour le gestionnaire, la {{subst.absent}}.", nl: "[[2]] Het kader {{subst.new}}: de {{subst.substitute}}, de {{subst.start}}, de {{subst.end}} en, voor de beheerder, de {{subst.absent}}." },
    { fr: "[[3]] La liste {{subst.list}} donne chaque suppléance, sa période et son état : {{subst.status.en_cours}}, {{subst.status.a_venir}}, {{subst.status.passee}} ou {{subst.status.annulee}}.", nl: "[[3]] De lijst {{subst.list}} geeft elke plaatsvervanging, haar periode en haar status: {{subst.status.en_cours}}, {{subst.status.a_venir}}, {{subst.status.passee}} of {{subst.status.annulee}}." },
  ],
  overviewShot: "substitutions-overview",
  procedures: [
    {
      title: { fr: "Désigner un suppléant avant une absence", nl: "Een plaatsvervanger aanduiden vóór een afwezigheid" },
      when: { fr: "Quand vous serez absent (congé, formation, maladie prévue) et que votre courrier ne doit pas attendre votre retour.", nl: "Wanneer u afwezig zult zijn (verlof, opleiding, voorziene ziekte) en uw post niet op uw terugkeer mag wachten." },
      steps: [
        { fr: "Ouvrez {{nav.substitutions}} dans le menu. Dans le cadre {{subst.new}}, choisissez le {{subst.substitute}} : seules les personnes qui ont déjà un rôle dans cette entité sont proposées.", nl: "Open {{nav.substitutions}} in het menu. Kies in het kader {{subst.new}} de {{subst.substitute}}: enkel personen die al een rol in deze entiteit hebben, worden voorgesteld." },
        { fr: "Choisissez le {{subst.start}} puis le {{subst.end}} : du premier au dernier jour d'absence, ces deux jours compris. Une suppléance dure un an au plus.", nl: "Kies de {{subst.start}} en daarna de {{subst.end}}: van de eerste tot de laatste dag van afwezigheid, beide dagen inbegrepen. Een plaatsvervanging duurt hoogstens een jaar." },
        { fr: "Cliquez sur {{subst.create}}.", nl: "Klik op {{subst.create}}." },
      ],
      result: { fr: "La suppléance apparaît dans la liste. Dès le premier jour, votre suppléant lit vos bannettes et agit comme un agent ; l'historique de chaque courrier dit qu'il agit en suppléance et pour qui. Un bandeau lui rappelle qui il remplace.", nl: "De plaatsvervanging verschijnt in de lijst. Vanaf de eerste dag leest uw plaatsvervanger uw bakken en handelt hij als bediende; de geschiedenis van elke brief zegt dat hij in plaatsvervanging handelt en voor wie. Een banner herinnert hem aan wie hij vervangt." },
      errors: [
        { problem: { fr: "Le suppléant que je cherche n'est pas proposé.", nl: "De plaatsvervanger die ik zoek, wordt niet voorgesteld." }, solution: { fr: "Il doit avoir un rôle dans cette entité. Demandez à l'administrateur de lui en donner un : une suppléance n'ouvre pas l'application à quelqu'un qui n'y a pas accès.", nl: "Hij moet een rol in deze entiteit hebben. Vraag de beheerder hem er een te geven: een plaatsvervanging geeft niemand toegang die er geen heeft." } },
        { problem: { fr: "La suppléance est refusée parce qu'elle chevauche une autre.", nl: "De plaatsvervanging wordt geweigerd omdat ze overlapt met een andere." }, solution: { fr: "La même personne vous remplace déjà sur une partie de cette période : changez les dates ou annulez l'autre suppléance.", nl: "Dezelfde persoon vervangt u al in een deel van deze periode: wijzig de data of annuleer de andere plaatsvervanging." } },
      ],
    },
    {
      title: { fr: "Annuler une suppléance ou la consulter", nl: "Een plaatsvervanging annuleren of raadplegen" },
      when: { fr: "Quand vous revenez plus tôt que prévu, ou que vous voulez savoir qui vous remplace.", nl: "Wanneer u eerder terugkeert dan voorzien, of wilt weten wie u vervangt." },
      steps: [
        { fr: "Ouvrez {{nav.substitutions}} et lisez la liste {{subst.list}} : elle montre les suppléances où vous êtes absent et celles où vous remplacez quelqu'un.", nl: "Open {{nav.substitutions}} en lees de lijst {{subst.list}}: ze toont de plaatsvervangingen waarin u afwezig bent en die waarin u iemand vervangt." },
        { fr: "Pour une suppléance en cours ou à venir dont vous êtes l'absent, cliquez sur {{subst.cancel}} puis confirmez.", nl: "Klik voor een lopende of toekomstige plaatsvervanging waarin u de afwezige bent op {{subst.cancel}} en bevestig." },
      ],
      result: { fr: "La suppléance passe à {{subst.status.annulee}} et le suppléant perd aussitôt l'accès aux bannettes de l'absent. Le gestionnaire de l'entité peut annuler celle d'un autre ; le suppléant, lui, ne peut pas annuler la sienne.", nl: "De plaatsvervanging gaat naar {{subst.status.annulee}} en de plaatsvervanger verliest meteen de toegang tot de bakken van de afwezige. De beheerder van de entiteit kan die van een ander annuleren; de plaatsvervanger kan de zijne niet annuleren." },
    },
    {
      title: { fr: "Savoir qui a agi en suppléance sur un courrier", nl: "Weten wie in plaatsvervanging op een brief heeft gehandeld" },
      when: { fr: "Quand vous revenez et que vous voulez savoir ce qui s'est passé sur vos courriers pendant votre absence.", nl: "Wanneer u terugkeert en wilt weten wat er tijdens uw afwezigheid met uw brieven is gebeurd." },
      steps: [
        { fr: "Ouvrez la fiche d'un courrier dont vous êtes l'agent nommé ou dont votre service est le traitant.", nl: "Open de fiche van een brief waarvan u de aangeduide bediende bent of waarvan uw dienst de behandelende dienst is." },
        { fr: "Descendez à l'historique : chaque action faite à votre place porte la mention {{subst.event.for}} votre nom, avec ce qui a été fait.", nl: "Ga naar de geschiedenis: elke handeling die in uw plaats is gedaan, draagt de vermelding {{subst.event.for}} uw naam, met wat er is gedaan." },
      ],
      result: { fr: "Vous voyez qui a pris en charge, commenté, clos ou créé une tâche pendant votre absence.", nl: "U ziet wie tijdens uw afwezigheid in behandeling heeft genomen, commentaar heeft gegeven, heeft afgesloten of een taak heeft aangemaakt." },
    },
  ],
  faq: [
    { q: { fr: "Mon suppléant peut-il nommer un agent ou prolonger une échéance ?", nl: "Kan mijn plaatsvervanger een bediende aanduiden of een vervaldatum verlengen?" }, a: { fr: "Non, même si vous êtes responsable de service : la suppléance donne les droits d'un agent. Ces décisions restent au secrétariat, au gestionnaire et aux responsables de service.", nl: "Nee, ook niet als u dienstverantwoordelijke bent: de plaatsvervanging geeft de rechten van een bediende. Die beslissingen blijven bij het secretariaat, de beheerder en de dienstverantwoordelijken." } },
    { q: { fr: "Mon suppléant lit-il mes courriers restreints ?", nl: "Leest mijn plaatsvervanger mijn beperkte brieven?" }, a: { fr: "Non. Un courrier restreint ou confidentiel n'est lu que des personnes désignées par le secrétariat. Si le suppléant doit le lire, demandez au secrétariat de le désigner aussi.", nl: "Nee. Een beperkte of vertrouwelijke brief wordt enkel gelezen door de personen die het secretariaat heeft aangeduid. Als de plaatsvervanger hem moet lezen, vraag dan het secretariaat hem ook aan te duiden." } },
  ],
  seeAlso: ["bannettes", "dashboard"],
  shots: [
    { id: "substitutions-overview", path: "/suppleances", marks: [{ sel: "h1" }, { sel: ".ant-card" }, { sel: ".ant-card ~ .ant-card" }], caption: { fr: "Absences et suppléances", nl: "Afwezigheden en plaatsvervangingen" } },
  ],
};
export default topic;
