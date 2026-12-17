/**
 * Questions générales du mode d'emploi (0.11.0, kit de Renaud) : ce qui ne tient à aucun écran. Les questions propres à un écran sont
 * dans sa fiche ; celles que le registre ajoute sans livraison sont dans la FAQ locale (base de données).
 */
import type { L } from './types';

export const GENERAL_FAQ: { q: L; a: L }[] = [
  {
    q: { fr: 'Un écran manque dans mon menu.', nl: 'Er ontbreekt een scherm in mijn menu.' },
    a: { fr: "Le menu ne montre que les écrans de vos rôles, entité par entité. Tapez le nom de l'écran dans {{menu.find}} : s'il n'est pas proposé, demandez le rôle à l'administrateur de l'application.", nl: 'Het menu toont alleen de schermen van uw rollen, per entiteit. Typ de naam van het scherm in {{menu.find}}: als het niet wordt voorgesteld, vraag de rol aan de beheerder van de toepassing.' },
  },
  {
    q: { fr: 'Comment ranger le menu autrement ?', nl: 'Hoe kan ik het menu anders indelen?' },
    a: { fr: "Au-dessus du menu, choisissez {{menu.view.themes}} ou {{menu.view.journey}}. Les mêmes écrans sont rangés par thème ou dans l'ordre du travail. Le choix est gardé sur votre compte : vous le retrouvez sur un autre poste.", nl: 'Kies boven het menu {{menu.view.themes}} of {{menu.view.journey}}. Dezelfde schermen worden per thema of in de volgorde van het werk ingedeeld. De keuze wordt op uw account bewaard: u vindt ze terug op een andere computer.' },
  },
  {
    q: { fr: "Comment ouvrir l'aide de l'écran où je suis ?", nl: 'Hoe open ik de help van het scherm waar ik ben?' },
    a: { fr: "Cliquez sur {{help.button}} dans l'en-tête : la fiche de l'écran s'ouvre à droite, sans quitter l'écran. {{help.full}} ouvre le mode d'emploi sur cette fiche.", nl: 'Klik op {{help.button}} in de kop: de fiche van het scherm opent rechts, zonder het scherm te verlaten. {{help.full}} opent de handleiding op die fiche.' },
  },
  {
    q: { fr: "Comment passer en néerlandais ou en français ?", nl: 'Hoe schakel ik over naar het Nederlands of het Frans?' },
    a: { fr: "Choisissez FR ou NL dans la liste {{layout.lang}} de l'en-tête. Quand l'écran est trop étroit, le choix est dans votre menu, sous votre nom ou votre avatar. Le choix est gardé sur votre compte.", nl: 'Kies FR of NL in de lijst {{layout.lang}} in de kop. Als het scherm te smal is, staat de keuze in uw menu, onder uw naam of uw avatar. De keuze wordt op uw account bewaard.' },
  },
  {
    q: { fr: 'Que changent « Simple » et « Complet » ?', nl: 'Wat veranderen « Eenvoudig » en « Volledig »?' },
    a: { fr: "Dans l'en-tête (ou, quand l'écran est trop étroit, dans votre menu, sous votre nom ou votre avatar), {{layout.mode.simple}} masque des colonnes du registre et des bannettes, et des champs peu utilisés du formulaire d'enregistrement ; {{layout.mode.complet}} les montre. Le choix est gardé sur votre compte.", nl: 'In de kop (of, als het scherm te smal is, in uw menu, onder uw naam of uw avatar) verbergt {{layout.mode.simple}} kolommen van het register en van de postbakken, en weinig gebruikte velden van het registratieformulier; {{layout.mode.complet}} toont ze. De keuze wordt op uw account bewaard.' },
  },
  {
    q: { fr: 'Comment passer au thème sombre ?', nl: 'Hoe schakel ik over naar het donkere thema?' },
    a: { fr: "Cliquez sur la lune de l'en-tête ; quand l'écran est trop étroit, le choix est dans votre menu, sous votre nom ou votre avatar. Le choix est gardé sur votre compte.", nl: 'Klik op de maan in de kop; als het scherm te smal is, staat de keuze in uw menu, onder uw naam of uw avatar. De keuze wordt op uw account bewaard.' },
  },
  {
    q: { fr: "Quelque chose ne fonctionne pas : à qui m'adresser ?", nl: 'Iets werkt niet: tot wie richt ik mij?' },
    a: { fr: "Cliquez sur {{tickets.report}} dans l'en-tête de l'écran concerné : le ticket emporte l'écran et la version, sans que vous ayez à les décrire. Le contact du support est aussi dans {{help.info}}.", nl: 'Klik op {{tickets.report}} in de kop van het betrokken scherm: het ticket neemt het scherm en de versie mee, zonder dat u ze hoeft te beschrijven. Het contact van de ondersteuning staat ook in {{help.info}}.' },
  },
  {
    q: { fr: "Qu'est-ce qu'un parcours pas à pas ?", nl: 'Wat is een stap-voor-stapparcours?' },
    a: { fr: "Un travail complet, du début à la fin, qui passe par plusieurs écrans : chaque étape renvoie à la procédure de la bonne fiche. Les parcours sont en tête du mode d'emploi, sous {{help.journeys}}.", nl: 'Een volledig werk, van begin tot einde, dat langs meerdere schermen loopt: elke stap verwijst naar de procedure van de juiste fiche. De parcours staan bovenaan de handleiding, onder {{help.journeys}}.' },
  },
];
