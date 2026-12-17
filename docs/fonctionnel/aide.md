# Aide

Version 0.11.0 (première version : 0.2.8). Ce document décrit ce que voit et fait chaque personne ; le détail technique est dans `docs/fr/ARCHITECTURE.md`. La présentation suit le kit de Renaud (menu, style et aide repris de SAGA et de Stega).

## L'aide de l'écran

Le bouton « Aide » se trouve dans l'en-tête de chaque écran qui a une fiche. Il ouvre, à droite, la fiche de l'écran en cours sans le quitter :
- à quoi sert l'écran ;
- « Où le trouver » : le groupe du menu et le nom de l'écran, dans la vue « Par thèmes » et dans la vue « Par parcours », par exemple « Menu Réception du courrier, Registre des entrées (vue Par parcours : Répartir). » ; un écran hors du menu (les résultats de la recherche) dit d'où on l'ouvre ;
- une capture de l'écran avec ses zones numérotées ;
- les procédures. Chacune donne le moment où l'utiliser (« Quand »), les étapes numérotées, le résultat attendu, et un encadré « En cas de problème » avec, pour chaque difficulté, ce qu'il faut faire. Une procédure réservée à un rôle le dit ;
- les questions fréquentes de l'écran, puis les renvois « Voir aussi » vers d'autres fiches, qui s'ouvrent dans le même panneau.

Un nom de bouton ou de menu cité dans l'aide est le nom réel affiché à l'écran, dans la langue de la personne, entre guillemets et en gras. Le lien « Mode d'emploi complet » mène à la même fiche dans le centre d'aide.

## L'explication d'un champ

Chaque champ à encoder a une icône « ? » : en la survolant ou en la touchant, on lit ce qu'il faut encoder et d'où vient la valeur, par exemple « le numéro imprimé sur l'avis de réception du recommandé ».

## Le centre d'aide

Menu Aide › « Mode d'emploi et FAQ ». Chaque personne n'y voit que les fiches et les parcours de ses rôles ; l'administrateur les voit tous.

- À gauche : le champ « Rechercher dans l'aide », le bouton « Imprimer le mode d'emploi », le bouton « Ajouter une question » (administrateur et gestionnaire du registre), puis la liste :
  - « Parcours pas à pas » : un travail complet d'un bout à l'autre, par exemple « Enregistrer et répartir le courrier du jour » ou « Traiter un courrier reçu ». Chaque étape renvoie à la procédure de la bonne fiche, qui s'ouvre dépliée ;
  - les fiches des écrans, rangées dans les groupes du menu (Mon travail, Réception du courrier, Envoi du courrier, Suivi et contrôle, Administration, Aide) ;
  - « Questions générales » : le menu, l'aide de l'écran, la langue, « Simple » et « Complet », le thème sombre, à qui s'adresser, et les questions générales ajoutées par l'équipe ;
  - « Informations » : les nouveautés des dernières versions et le contact du support.
- À droite : le contenu choisi. À l'ouverture, le premier parcours de la personne. Une adresse `/help?topic=…` (ou `/help#help-…`, celle des versions précédentes) ouvre directement une fiche permise.
- La recherche ne tient compte ni des accents ni des majuscules. Elle liste les fiches, les procédures et les questions qui contiennent le mot ; un clic ouvre la fiche, procédure trouvée dépliée.
- « Imprimer le mode d'emploi » ouvre un nouvel onglet avec les parcours, puis chaque fiche sur sa page, procédures dépliées, puis les questions générales et le contact ; la fenêtre d'impression du navigateur s'ouvre d'elle-même (imprimante ou enregistrement en PDF).
- Le contact est celui du support, réglé dans les paramètres de l'application.

## Les repères et les captures

Chaque fiche montre une capture de l'écran avec des repères numérotés : le numéro dans le texte des zones est celui du cadre orange sur la capture. Les captures sont produites par un script sur des données fictives, en français et en néerlandais ; elles se refont à chaque version qui change un écran (`npm run help:capture`, voir `docs/fr/ARCHITECTURE.md`).

## La FAQ locale

Sous les questions du mode d'emploi, l'application montre les questions ajoutées par l'équipe : dans le panneau de l'écran concerné et dans le centre d'aide (« Questions générales » pour celles qui ne concernent aucun écran).
- L'administrateur et les gestionnaires du registre ajoutent une question avec « Ajouter une question » (centre d'aide), la corrigent avec « Modifier » et la retirent avec « Retirer ». Une question retirée n'est pas supprimée : elle reste visible de ceux qui gèrent la FAQ, avec la mention « Retirée ».
- La question et la réponse s'écrivent en français et en néerlandais, sans nom, adresse ni donnée de courrier : toutes les personnes connectées, des deux entités, les lisent.
- Depuis un ticket résolu, « Proposer pour la FAQ » ouvre la même fenêtre, avec le titre du ticket et sa résolution déjà écrits en français ; il reste à écrire le néerlandais et à relire le texte pour en retirer toute donnée personnelle.

## L'assistant (version 0.6.4)

Le bouton rond en bas à droite de chaque écran ouvre l'« Assistant ». On y tape une question courte, en français ou en néerlandais, avec ou sans accents : « déposer un scan », « liste de dépôt postal », « ik ben afwezig ». L'assistant répond par une phrase qui dit où et comment faire, et propose « Ouvrir l'écran » quand un écran convient.

- Il couvre les écrans livrés jusqu'à la 0.6.4 : enregistrement et file « À enregistrer », registre et recherche, annulation, attribution et bannettes, prise en charge et clôture, échéances et rappels, tâches, suppléances, tableau de bord, confidentialité et demande d'enregistrement complet, accusé de réception, courrier sortant, document final, envoi et envoi en série, contacts, journal des consultations, tickets, raccourcis et visite guidée, entité active, mot de passe, mode d'emploi.
- Le bouton « Ouvrir l'écran » n'apparaît que si le rôle de la personne ouvre cet écran. Sinon, la réponse est donnée avec la phrase « Cet écran n'est pas ouvert à votre rôle » : un agent qui demande « déposer un scan » apprend que c'est le travail du secrétariat, sans lien vers un écran qu'il ne peut pas ouvrir.
- L'assistant fonctionne dans le navigateur, sans intelligence artificielle ni appel au serveur : la question n'est ni envoyée, ni gardée, ni inscrite dans un journal. Elle disparaît à la fermeture de la fenêtre.
- Une question qu'il ne reconnaît pas renvoie au mode d'emploi et au support.
