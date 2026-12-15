import type { HelpTopic } from '../types';

const topic: HelpTopic = {
  id: "college", path: "/college", group: "main", titleKey: "nav.college", roles: ["secretariat", "gestionnaire"],
  purpose: { fr: "Cet écran tient la liste des courriers à soumettre au Collège (administration communale) ou au Bureau permanent (CPAS). Le secrétariat y inscrit un courrier depuis sa fiche, fixe la date de séance, note la référence du point créé dans BOS, puis imprime ou exporte la liste pour la séance.", nl: "Dit scherm houdt de lijst bij van de brieven die aan het College (gemeentebestuur) of het Vast Bureau (OCMW) voorgelegd moeten worden. Het secretariaat schrijft er een brief in vanaf zijn fiche, legt de zittingsdatum vast, noteert de referentie van het punt in BOS en drukt de lijst af of exporteert ze voor de zitting." },
  layout: [
    { fr: "[[1]] Les filtres : le {{college.entity}}, l'{{college.status}} et la date de séance.", nl: "[[1]] De filters: het {{college.entity}}, de {{college.status}} en de zittingsdatum." },
    { fr: "[[2]] La liste, triée par séance ; {{college.print}} et {{college.export}} sont en haut à droite.", nl: "[[2]] De lijst, gesorteerd per zitting; {{college.print}} en {{college.export}} staan rechtsboven." },
  ],
  overviewShot: "college-overview",
  procedures: [
    {
      title: { fr: "Inscrire un courrier à la liste", nl: "Een brief op de lijst zetten" },
      when: { fr: "Quand un courrier doit être soumis au Collège ou au Bureau permanent.", nl: "Wanneer een brief aan het College of het Vast Bureau voorgelegd moet worden." },
      steps: [
        { fr: "Ouvrez la fiche du courrier depuis le registre ou les bannettes.", nl: "Open de fiche van de brief vanuit het register of de bakjes." },
        { fr: "Dans le cadre {{link.card}}, cliquez sur {{college.add}}.", nl: "Klik in het kader {{link.card}} op {{college.add}}." },
        { fr: "Choisissez l'{{college.status}}, la date de séance, le {{college.bos_ref}} si le point existe déjà dans BOS, et une {{college.note}} si besoin, puis {{common.save}}.", nl: "Kies de {{college.status}}, de zittingsdatum, het {{college.bos_ref}} als het punt al in BOS bestaat, en indien nodig een {{college.note}}, en dan {{common.save}}." },
      ],
      result: { fr: "Le courrier paraît dans la liste de la séance. Un pli confidentiel ne s'inscrit pas.", nl: "De brief verschijnt in de lijst van de zitting. Een vertrouwelijke zending wordt niet ingeschreven." },
    },
    {
      title: { fr: "Préparer la liste d'une séance", nl: "De lijst van een zitting voorbereiden" },
      when: { fr: "Avant chaque séance.", nl: "Voor elke zitting." },
      steps: [
        { fr: "Ouvrez {{nav.college}} et choisissez la date de séance.", nl: "Open {{nav.college}} en kies de zittingsdatum." },
        { fr: "Cliquez sur {{college.print}} pour le papier, ou sur {{college.export}} pour un fichier Excel.", nl: "Klik op {{college.print}} voor papier, of op {{college.export}} voor een Excel-bestand." },
        { fr: "Après la séance, passez chaque courrier à {{college.status.soumis}} depuis sa fiche.", nl: "Zet na de zitting elke brief vanaf zijn fiche op {{college.status.soumis}}." },
      ],
      result: { fr: "La liste porte le numéro, l'expéditeur, l'objet, le type, le service, le point BOS et la note de chaque courrier.", nl: "De lijst bevat het nummer, de afzender, het onderwerp, het type, de dienst, het BOS-punt en de nota van elke brief." },
    },
  ],
  faq: [
    { q: { fr: "Le point est-il créé dans BOS automatiquement ?", nl: "Wordt het punt automatisch in BOS aangemaakt?" }, a: { fr: "Non. Le point se crée dans BOS ; vous recopiez sa référence dans le courrier. Le lien automatique attend l'accord des responsables de BOS.", nl: "Neen. Het punt wordt in BOS aangemaakt; u neemt de referentie over in de brief. De automatische koppeling wacht op het akkoord van de verantwoordelijken van BOS." } },
  ],
  seeAlso: ["register", "bannettes"],
  shots: [
    { id: "college-overview", path: "/college", marks: [{ sel: ".ant-card .ant-space" }, { sel: ".ant-table" }], caption: { fr: "Liste du Collège et du Bureau permanent", nl: "Lijst van het College en het Vast Bureau" } },
  ],
};
export default topic;
