# Notes de livraison, version 0.6.5 du 15/12/2026

## Périmètre

Version suivante lancée le 15/12/2026 par le conducteur (« si c'est fait avance »), sur le lot annoncé : les notifications par courriel (CE-141, écart E92). Migration 018. Aucune dépendance changée : construction **sans** `--no-cache`. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Notifications par courriel (CE-141, E92, E101) | Menu de la personne › « Notifications par courriel » : aucune (défaut), immédiatement (toutes les deux minutes, notifications réunies en un courriel) ou un résumé chaque matin (à partir de 7 h 30). Toutes les natures de la cloche. Le courriel ne porte que le numéro, le type (masqué pour un pli confidentiel), la nature et un lien vers la fiche : jamais l'objet ni l'expéditeur. Ne part pas : notification déjà lue, courrier devenu invisible, notification antérieure au choix ou de plus de 24 h (48 h pour le résumé). Rien ne part sans messagerie réglée ; la fenêtre le dit |
| Base | Migration 018 : `users.notify_email`, `users.notify_email_since`, `notifications.emailed_at`, `notifications.email_state` |
| Aide | Procédure « Recevoir les notifications par courriel » (fiche « Bannettes »), explication du champ, `docs/fonctionnel/notifications-courriel.md` |
| Recette | `recette-v065.mjs` (9 contrôles), joué par `recette-tout.mjs` (neuf scripts, une session) |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : oui, une seule, le choix de notification de chaque personne (et sa date). L'adresse de connexion, déjà en base, sert désormais aussi d'adresse de destination des courriels. Nouvelle finalité : non (prévenir la personne d'une notification qu'elle voit déjà dans la cloche). Nouveau destinataire : le serveur de messagerie réglé par le service informatique reçoit l'adresse de la personne et le numéro des courriers notifiés, jamais leur objet ni leur expéditeur ; la fonction est éteinte par défaut (« aucune ») et sur NIXUS tant que la messagerie n'est pas réglée. Le journal d'audit garde le choix (sans adresse) et des bilans chiffrés. À reporter au registre des traitements avec le DPO (avec l'action 48).

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, par `courrier-deploy` depuis le PC du conducteur, après son accord pour la session : copie de l'archive, sauvegarde (obligatoire : migration 018), test et extraction, construction sans `--no-cache`, démarrage (migration 018 appliquée), version. Retour arrière : archive 0.6.4, sans restauration de base (la 0.6.4 ignore les quatre colonnes ajoutées).

Sur le PC, avant la recette : recopier depuis l'archive extraite, dans le dossier de recette, `recette.mjs`, `recette-v064.mjs`, `recette-tout.mjs` et le nouveau `recette-v065.mjs` (dossier `frontend/help-capture/`).

## Liste de contrôle de la recette

1. `/api/version` rend `0.6.5` ; `v0.6.5` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 018_notif_courriel appliquée`.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49, 21, 15 et 9 contrôles conformes (282), une seule connexion du compte de recette.
3. À l'écran : menu de la personne › « Notifications par courriel » ; l'avertissement « messagerie pas encore réglée » tant qu'elle ne l'est pas.
4. Après le réglage de la messagerie (action 57) : choisir « Immédiatement », se faire attribuer un courrier fictif par un autre compte, recevoir le courriel dans les deux à trois minutes ; vérifier qu'il ne contient ni l'objet ni l'expéditeur.
5. GitHub : CI verte ; CodeQL sans alerte nouvelle attendue.

## Ce que `recette-v065.mjs` laisse sur l'instance

Le choix de notification du compte de recette est changé puis remis à sa valeur de départ : deux lignes au journal d'audit. Aucun courriel ne part.

## Limites connues

Celles de `ETAT.md`, section 5. Sur NIXUS, la messagerie sortante n'est pas réglée : la fonction y reste silencieuse jusqu'à l'action 57. Résumé à heure fixe (7 h 30) ; envoi par SMTP seulement, la variante Microsoft Graph attend l'inscription Entra ID (E90, E101). Notifications Teams (CE-142) hors lot.
