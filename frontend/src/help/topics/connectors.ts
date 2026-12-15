import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "connectors", path: "/admin/connecteurs", group: "admin", titleKey: "nav.connectors", roles: ["admin"],
  purpose: { fr: "Cet écran relie l'application aux autres outils : applications métier (jeton d'application, webhooks) et assistants IA (connecteur MCP). L'administrateur y trouve les adresses à communiquer, crée et révoque les jetons, abonne une application aux événements du courrier et voit quels assistants sont reliés à quels comptes. Aucun secret n'y est réaffiché et aucun contenu de courrier n'y paraît.", nl: "Dit scherm verbindt de toepassing met de andere tools: vaktoepassingen (toepassingstoken, webhooks) en AI-assistenten (MCP-connector). De beheerder vindt er de adressen om door te geven, maakt tokens aan en trekt ze in, abonneert een toepassing op de gebeurtenissen van de post en ziet welke assistenten aan welke accounts gekoppeld zijn. Geen enkel geheim wordt opnieuw getoond en er verschijnt geen inhoud van de post." },
  layout: [
    { fr: "[[1]] Les onglets {{conn.tab.points}}, {{conn.tab.tokens}}, {{conn.tab.hooks}} et {{conn.tab.grants}} partagent l'écran.", nl: "[[1]] De tabbladen {{conn.tab.points}}, {{conn.tab.tokens}}, {{conn.tab.hooks}} en {{conn.tab.grants}} verdelen het scherm." },
    { fr: "[[2]] {{conn.tab.points}} donne l'{{conn.points.api}}, le {{conn.points.openapi}} et le {{conn.points.mcp}} ; chaque adresse se copie d'un clic.", nl: "[[2]] {{conn.tab.points}} geeft het {{conn.points.api}}, het {{conn.points.openapi}} en de {{conn.points.mcp}}; elk adres kopieert u met één klik." },
  ],
  overviewShot: "connectors-overview",
  procedures: [
    {
      title: { fr: "Donner un jeton à une application métier", nl: "Een token geven aan een vaktoepassing" },
      when: { fr: "Quand une application métier doit lire l'état d'un courrier, y ajouter un commentaire, le signaler traité ou y relier un dossier.", nl: "Wanneer een vaktoepassing de stand van een brief moet lezen, er een opmerking aan toevoegen, hem als behandeld melden of er een dossier aan koppelen." },
      steps: [
        { fr: "Onglet {{conn.tab.tokens}}, cliquez sur {{conn.token.new}}.", nl: "Tabblad {{conn.tab.tokens}}, klik op {{conn.token.new}}." },
        { fr: "Remplissez le {{conn.token.name}}, choisissez l'{{conn.entity}} et cochez les {{conn.token.scopes}} strictement nécessaires.", nl: "Vul de {{conn.token.name}} in, kies de {{conn.entity}} en vink de strikt noodzakelijke {{conn.token.scopes}} aan." },
        { fr: "Cliquez sur {{common.create}} : le jeton s'affiche une seule fois. Copiez-le et remettez-le au responsable de l'application par un canal sûr, puis cliquez sur {{conn.shown.close}}.", nl: "Klik op {{common.create}}: het token wordt één keer getoond. Kopieer het en bezorg het langs een veilig kanaal aan de verantwoordelijke van de toepassing, klik dan op {{conn.shown.close}}." },
      ],
      result: { fr: "L'application appelle les routes d'intégration avec ce jeton. Elle n'atteint que les courriers normaux de son entité et ne lit jamais l'objet, l'expéditeur ni les pièces. Chaque appel est dans le {{conn.token.journal}} du jeton.", nl: "De toepassing roept de integratieroutes op met dit token. Ze bereikt enkel de gewone brieven van haar entiteit en leest nooit het onderwerp, de afzender of de stukken. Elke oproep staat in het {{conn.token.journal}} van het token." },
      errors: [
        { problem: { fr: "Le jeton a été perdu ou copié au mauvais endroit.", nl: "Het token is verloren of op de verkeerde plaats gekopieerd." }, solution: { fr: "Cliquez sur {{conn.token.revoke}} sur sa ligne, puis créez-en un nouveau : un jeton ne se réaffiche jamais.", nl: "Klik op {{conn.token.revoke}} op zijn rij en maak dan een nieuw aan: een token wordt nooit opnieuw getoond." } },
      ],
    },
    {
      title: { fr: "Abonner une application aux événements du courrier (webhook)", nl: "Een toepassing abonneren op de gebeurtenissen van de post (webhook)" },
      when: { fr: "Quand une application métier doit être prévenue dès qu'un courrier est enregistré, attribué, clos ou annulé.", nl: "Wanneer een vaktoepassing verwittigd moet worden zodra een brief geregistreerd, toegewezen, afgesloten of geannuleerd wordt." },
      steps: [
        { fr: "Onglet {{conn.tab.hooks}}, cliquez sur {{conn.hook.new}}.", nl: "Tabblad {{conn.tab.hooks}}, klik op {{conn.hook.new}}." },
        { fr: "Remplissez le {{conn.hook.name}} et l'{{conn.hook.url}}, choisissez l'{{conn.entity}} et cochez les {{conn.hook.events}}.", nl: "Vul de {{conn.hook.name}} en het {{conn.hook.url}} in, kies de {{conn.entity}} en vink de {{conn.hook.events}} aan." },
        { fr: "Cliquez sur {{common.create}} : le secret de signature s'affiche une seule fois ; copiez-le pour le responsable de l'application.", nl: "Klik op {{common.create}}: het ondertekeningsgeheim wordt één keer getoond; kopieer het voor de verantwoordelijke van de toepassing." },
        { fr: "Sur la ligne du webhook, cliquez sur {{conn.hook.test}} : l'application doit répondre.", nl: "Klik op de rij van de webhook op {{conn.hook.test}}: de toepassing moet antwoorden." },
      ],
      result: { fr: "À chaque événement, l'application reçoit un message signé avec le numéro, l'état, le type et le service du courrier, sans objet ni expéditeur. Un envoi refusé est repris quatre fois ; {{conn.hook.history}} montre chaque envoi.", nl: "Bij elke gebeurtenis krijgt de toepassing een ondertekend bericht met het nummer, de stand, het type en de dienst van de brief, zonder onderwerp of afzender. Een geweigerde verzending wordt vier keer herhaald; {{conn.hook.history}} toont elke verzending." },
    },
    {
      title: { fr: "Voir et déconnecter les assistants IA reliés", nl: "De gekoppelde AI-assistenten bekijken en loskoppelen" },
      when: { fr: "Pour savoir qui utilise un assistant avec l'application, ou quand une personne quitte un service.", nl: "Om te weten wie een assistent met de toepassing gebruikt, of wanneer een persoon een dienst verlaat." },
      steps: [
        { fr: "Onglet {{conn.tab.grants}} : chaque ligne donne la personne, l'assistant et son dernier usage.", nl: "Tabblad {{conn.tab.grants}}: elke rij geeft de persoon, de assistent en het laatste gebruik." },
        { fr: "Cliquez sur {{grant.revoke}} sur la ligne à couper.", nl: "Klik op {{grant.revoke}} op de rij die u wilt verbreken." },
      ],
      result: { fr: "L'assistant est refusé aussitôt. La personne peut le relier à nouveau depuis son assistant.", nl: "De assistent wordt meteen geweigerd. De persoon kan hem opnieuw koppelen vanuit zijn assistent." },
    },
  ],
  faq: [
    { q: { fr: "Un assistant IA voit-il plus que la personne ?", nl: "Ziet een AI-assistent meer dan de persoon?" }, a: { fr: "Non. Il agit avec les droits de la personne qui l'a relié, sur le connecteur seulement, et chaque action est notée au journal à son nom. Un pli confidentiel ne lui livre jamais son contenu.", nl: "Neen. Hij handelt met de rechten van de persoon die hem gekoppeld heeft, enkel op de connector, en elke handeling wordt op zijn naam in het logboek genoteerd. Een vertrouwelijke zending geeft hem nooit haar inhoud." } },
    { q: { fr: "Pourquoi un jeton ou un secret ne se réaffiche-t-il pas ?", nl: "Waarom wordt een token of een geheim niet opnieuw getoond?" }, a: { fr: "L'application n'en garde qu'une empreinte ou une copie chiffrée : personne, pas même l'administrateur, ne peut le relire. En cas de perte, on le révoque et on en crée un autre.", nl: "De toepassing bewaart er enkel een afdruk of een versleutelde kopie van: niemand, zelfs de beheerder niet, kan het opnieuw lezen. Bij verlies trekt men het in en maakt men een ander aan." } },
  ],
  seeAlso: ["settings", "users", "gdpr"],
  shots: [
    { id: "connectors-overview", path: "/admin/connecteurs", marks: [{ sel: ".ant-tabs-nav" }, { sel: ".ant-descriptions" }], caption: { fr: "API et connecteurs", nl: "API en connectoren" } },
  ],
};
export default topic;
