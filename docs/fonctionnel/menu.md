# Menu et présentation

Version 0.11.0. Ce document décrit ce que voit et fait chaque personne ; le détail technique est dans `docs/fr/ARCHITECTURE.md`. Le menu et le style suivent le kit de Renaud (menu repris de Stega, style de la maquette SAGA).

## Ce que chacun voit

Le menu ne montre que les écrans des rôles de la personne. Rien ne change dans les droits : le serveur recontrôle chaque demande, comme avant.

| Rôle | Groupes du menu (vue « Par thèmes ») |
| --- | --- |
| Agent, responsable de service | Mon travail, Envoi du courrier, Aide |
| Secrétariat | Mon travail, Réception du courrier, Envoi du courrier, Suivi et contrôle, Aide |
| Gestionnaire du registre | les mêmes, et Administration (types de courrier, circuits de visa) |
| Auditeur | Mon travail (Accueil), Suivi et contrôle (statistiques, consultations, RGPD), Aide |
| Administrateur | les écrans de ses rôles d'entité, Suivi et contrôle (statistiques, RGPD) et Administration au complet |

Un groupe qui n'aurait aucun écran pour la personne n'est pas affiché.

## Les groupes

- La barre latérale est claire. Chaque groupe a une icône et s'ouvre d'un clic sur son titre. Un seul groupe est ouvert à la fois : ouvrir un groupe ferme le précédent.
- À l'arrivée sur un écran, son groupe s'ouvre et l'écran est marqué par un fond teinté et un trait vertical de la couleur de l'institution.
- La barre se replie avec le bouton en haut à gauche de l'en-tête : il ne reste que les icônes des groupes, et les écrans d'un groupe s'affichent au survol. Dépliée de nouveau, la barre rouvre le groupe de l'écran affiché.
- Sur un téléphone, le même bouton ouvre le menu complet dans un tiroir.

## « Trouver un écran »

En haut du menu, le champ « Trouver un écran » cherche un écran par son nom ou par un mot voisin : « scan » propose « À enregistrer », « absence » propose « Suppléances », « poste » propose « Envoi en série ». Les accents et les majuscules ne comptent pas. La liste des écrans trouvés, avec le groupe de chacun, remplace le menu ; un clic ou la touche Entrée ouvre l'écran, Échap vide le champ. Seuls les écrans des rôles de la personne sont proposés.

## « Par thèmes » ou « Par parcours »

Sous le champ de recherche, deux boutons rangent les mêmes écrans de deux façons :
- « Par thèmes » : Mon travail, Réception du courrier, Envoi du courrier, Suivi et contrôle, Administration, Aide ;
- « Par parcours », dans l'ordre du travail : Recevoir (À enregistrer, Enregistrer un courrier), Répartir (Registre des entrées, Bannettes), Traiter (Mes tâches, Suppléances, Collège et Bureau, Contacts), Répondre (Courrier sortant, Envoi en série), Suivre (Tableau de bord, Accueil, Statistiques, Consultations, RGPD), Paramétrer (les écrans d'administration), Aide.

Le choix est gardé sur le compte : la personne le retrouve après une déconnexion et sur un autre poste. Le rangement par parcours a été validé par le conducteur du projet le 16/12/2026 (`DECISIONS.md`).

## Le style

- En-têtes de tableau sur fond gris clair, en gras ; onglet actif en gras ; sélecteurs à boutons remplis de la couleur de l'institution ; cadres des cartes plus nets.
- Les couleurs passent par les variables du thème : le thème sombre garde les mêmes repères (fond teinté de l'écran choisi, trait vertical), avec un contraste AA mesuré en clair et en sombre.
- La couleur de l'institution réglée dans les paramètres colore le trait, le fond de l'élément choisi et les boutons remplis.
