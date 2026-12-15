# Notifications par courriel (version 0.6.5)

Exigence CE-141 du cahier des charges, écart E92.

## Ce que voit la personne

Dans son menu (en haut à droite, sur son nom), « Notifications par courriel » ouvre une fenêtre à trois choix :

- « Aucun courriel : la cloche seulement » : le choix par défaut de chaque compte ;
- « Immédiatement » : un courriel quelques minutes après la notification ; les notifications arrivées entre deux passages (toutes les deux minutes) sont réunies dans un seul courriel ;
- « Un résumé chaque matin » : un courriel par jour, à partir de 7 h 30 (fuseau de l'instance), avec les notifications non lues de la veille et de la nuit.

Toutes les natures de la cloche sont concernées : courrier attribué à la personne ou à son service, copie, renvoi, commentaire, clôture, réouverture, rappel, échéance, escalade, tâche, tâche terminée, mention, demande d'enregistrement complet d'un pli.

Quand la messagerie de l'application n'est pas réglée (Administration › Paramètres › Messagerie sortante), la fenêtre le dit : le choix est enregistré, mais rien ne part.

## Ce que contient le courriel

Pour chaque notification : le numéro du courrier, son type (sauf pour un pli confidentiel, qui affiche « pli confidentiel »), la nature de la notification et, si l'adresse publique de l'application est réglée (Paramètres › Connexion), un lien vers la fiche. Jamais l'objet, l'expéditeur, une note, un commentaire ni une pièce jointe. Le courriel part à l'adresse de connexion de la personne, dans sa langue.

## Ce qui ne part pas

- une notification déjà lue dans la cloche ;
- une notification d'un courrier que la personne ne voit plus (réattribué à un autre service, devenu restreint, etc.) ;
- une notification créée avant le choix : passer à « Immédiatement » n'envoie pas l'arriéré ;
- une notification trop ancienne : plus de 24 heures en immédiat, plus de 48 heures pour le résumé ; régler la messagerie plus tard n'envoie donc pas de vieux courriels.

Ces notifications sont marquées « ignorées » et ne repassent plus. Un envoi refusé par le serveur de messagerie se retente au passage suivant, dans la limite d'âge.

## Journal

Le changement de choix entre au journal d'audit (`user.notify_email`, ancien et nouveau choix, sans adresse). Chaque passage qui a traité quelque chose y laisse un bilan chiffré (`job.notify_email` : personnes, notifications envoyées, ignorées, en échec), sans adresse ni numéro de courrier.
