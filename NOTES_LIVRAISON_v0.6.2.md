# Notes de livraison, version 0.6.2 du 08/12/2026

## Périmètre

Version de la prochaine étape annoncée le 08/12/2026 (« go » du conducteur). Migration 016. Aucune dépendance changée : construction **sans** `--no-cache`. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Sécurité (E98) | Le contrôle d'adresse des réglages de messagerie n'emploie plus d'expression régulière ambiguë (deux alertes CodeQL hautes) ; temps linéaire, test de durée |
| Entité active (CE-002, E3) | Liste « Entité active » dans l'en-tête pour qui a un rôle dans deux entités ; le choix vaut pour tous les écrans ; les boutons d'entité des écrans disparaissent |
| Pli confidentiel (CR-006, E60) | Le destinataire nommé d'un pli remis demande son enregistrement complet (note facultative) ; le registre est notifié et y répond en changeant le niveau ; route `POST /api/mails/:id/full-request`, outil MCP `request_full_registration` ; migration 016 |
| Raccourcis clavier (CE-151) | Ctrl + Entrée, Alt + Page suivante et précédente, Alt + A, Alt + P ; « ? » pour la liste |
| Visite guidée (CE-157) | À la première ouverture de huit écrans principaux ; relançable par le menu de la personne ; retenue dans le navigateur (E99) |
| Scripts de recette | `recette-tout.mjs` : les six scripts avec une seule session du compte de recette ; 13 connexions au total, sous la limite de 15 |
| Aide | Neuf fiches adaptées à l'en-tête ; quatre procédures nouvelles ; captures régénérées |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : oui, une seule, la note facultative de la demande d'enregistrement complet (texte libre écrit par le destinataire, lu par le registre de l'entité seulement ; l'écran invite à n'y mettre aucune donnée sensible). Nouvelle finalité : non (enregistrement du courrier). Nouveau destinataire : non (le registre de l'entité lisait déjà le pli). La note n'entre pas au journal d'audit et n'est jamais lue par un assistant. L'entité active et la visite « déjà vue » sont retenues dans le navigateur (préférences d'affichage, aucune donnée de courrier). À reporter au registre des traitements avec le DPO (action 48).

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2 : copie de l'archive, sauvegarde, test et extraction, construction sans `--no-cache`, démarrage (migration 016 appliquée), version. Retour arrière : archive 0.6.1, sans restauration de base (la migration 016 n'ajoute que des colonnes et une nature de notification permise).

## Liste de contrôle de la recette

1. `/api/version` rend `0.6.2` ; `v0.6.2` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 016_demande_enregistrement appliquée`.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37 et 49 contrôles conformes, une seule connexion du compte de recette.
3. À l'écran, avec un compte qui a deux entités : liste « Entité active » ; le registre suit le choix ; la visite guidée s'ouvre à la première ouverture du registre et se ferme par Échap ; « ? » ouvre la liste des raccourcis.
4. Pli confidentiel fictif remis à un compte d'essai : bouton « Demander l'enregistrement complet », notification au registre, demande visible sur la fiche, réponse par le changement de niveau.
5. GitHub : après la fusion, les deux alertes CodeQL de E98 sont fermées.

## Limites connues

Celles de `ETAT.md`, section 5. Les raccourcis n'existent que sur l'enregistrement, la file et la fiche. La visite et l'entité active tiennent dans le navigateur (E99). La visite ne s'ouvre pas sous un outil d'essai : les scripts de recette ne la voient pas ; elle se contrôle à l'écran.
