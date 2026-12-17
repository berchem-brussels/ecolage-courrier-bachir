import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "search", path: "/recherche", group: "main", titleKey: "search.title", roles: ["agent", "chef_service", "secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran donne les résultats de la recherche du haut de la page. La recherche porte sur le numéro, l'objet, l'expéditeur, la référence de l'expéditeur et les commentaires, dans tous les courriers que vous avez le droit de lire, toutes entités confondues. Un courrier restreint ou confidentiel n'apparaît que pour les personnes qui peuvent le lire.", nl: "Dit scherm toont de resultaten van het zoekveld bovenaan de pagina. Er wordt gezocht in het nummer, het onderwerp, de afzender, de referentie van de afzender en de opmerkingen, in alle brieven die u mag lezen, alle entiteiten samen. Een beperkte of vertrouwelijke brief verschijnt enkel voor de personen die hem mogen lezen." },
  where: { fr: "Champ {{search.global}} de l'en-tête, en haut de chaque écran : tapez un mot puis Entrée. L'écran n'est pas dans le menu.", nl: "Veld {{search.global}} in de kop, bovenaan elk scherm: typ een woord en druk op Enter. Het scherm staat niet in het menu." },
  layout: [
    { fr: "[[1]] Le titre {{search.title}} rappelle les mots cherchés. Chaque ligne du tableau donne le {{mail.number}}, l'{{search.entity}}, la date, l'expéditeur, l'objet et le statut.", nl: "[[1]] De titel {{search.title}} herinnert aan de gezochte woorden. Elke rij van de tabel geeft het {{mail.number}}, de {{search.entity}}, de datum, de afzender, het onderwerp en de status." },
    { fr: "[[2]] Un clic sur une ligne ouvre la fiche du courrier, avec vos droits habituels : lecture, ou traitement si le courrier est à votre service.", nl: "[[2]] Een klik op een rij opent de fiche van de brief, met uw gebruikelijke rechten: lezen, of behandelen als de brief bij uw dienst ligt." },
  ],
  overviewShot: "search-overview",
  procedures: [
    {
      title: { fr: "Retrouver un courrier par un mot", nl: "Een brief terugvinden met een woord" },
      when: { fr: "Quand vous connaissez le numéro, un mot de l'objet, le nom de l'expéditeur ou un mot d'un commentaire.", nl: "Wanneer u het nummer, een woord uit het onderwerp, de naam van de afzender of een woord uit een opmerking kent." },
      steps: [
        { fr: "Tapez les mots cherchés dans le champ de recherche en haut de la page, puis validez avec la touche Entrée.", nl: "Typ de gezochte woorden in het zoekveld bovenaan de pagina en bevestig met de Enter-toets." },
        { fr: "Lisez la liste des résultats : les courriers annulés sont barrés.", nl: "Lees de lijst met resultaten: geannuleerde brieven zijn doorgehaald." },
        { fr: "Cliquez sur la ligne voulue pour ouvrir la fiche.", nl: "Klik op de gewenste rij om de fiche te openen." },
      ],
      result: { fr: "Vous voyez la fiche du courrier, ou le message disant qu'aucun courrier lisible ne correspond.", nl: "U ziet de fiche van de brief, of de melding dat geen enkele leesbare brief overeenkomt." },
      errors: [
        { problem: { fr: "Je ne trouve pas un courrier que je connais.", nl: "Ik vind een brief niet die ik ken." }, solution: { fr: "Vous ne pouvez peut-être pas le lire : un courrier d'un autre service, restreint ou confidentiel reste invisible. Demandez au secrétariat.", nl: "U mag hem misschien niet lezen: een brief van een andere dienst, beperkt of vertrouwelijk, blijft onzichtbaar. Vraag het aan het secretariaat." } },
      ],
    },
    {
      title: { fr: "Ouvrir la fiche d'un résultat", nl: "De fiche van een resultaat openen" },
      when: { fr: "Quand vous avez trouvé le courrier dans la liste et que vous voulez le lire ou le traiter.", nl: "Wanneer u de brief in de lijst hebt gevonden en hem wilt lezen of behandelen." },
      steps: [
        { fr: "Repérez la ligne dont le {{mail.number}} correspond à votre courrier.", nl: "Zoek de rij waarvan het {{mail.number}} overeenkomt met uw brief." },
        { fr: "Cliquez sur la ligne : la fiche s'ouvre à droite de l'écran.", nl: "Klik op de rij: de fiche opent rechts op het scherm." },
        { fr: "Fermez la fiche avec la croix en haut pour revenir aux résultats.", nl: "Sluit de fiche met het kruisje bovenaan om naar de resultaten terug te keren." },
      ],
      result: { fr: "Vous lisez la fiche du courrier, avec les droits que votre rôle vous donne.", nl: "U leest de fiche van de brief, met de rechten die uw rol u geeft." },
    },
  ],
  faq: [
    { q: { fr: "La recherche lit-elle les fichiers scannés ?", nl: "Doorzoekt het zoekveld de gescande bestanden?" }, a: { fr: "Non. Elle porte sur les informations saisies à l'enregistrement et sur les commentaires, pas sur le contenu des fichiers.", nl: "Nee. Ze zoekt in de gegevens die bij de registratie zijn ingevoerd en in de opmerkingen, niet in de inhoud van de bestanden." } },
  ],
  seeAlso: ["register", "bannettes"],
  shots: [
    { id: "search-overview", path: "/recherche?q=AC-", marks: [{ sel: "h1" }, { sel: ".ant-table" }], caption: { fr: "Résultats de la recherche", nl: "Zoekresultaten" } },
  ],
};
export default topic;
