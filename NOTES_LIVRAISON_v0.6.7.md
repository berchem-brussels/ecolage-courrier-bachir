# Notes de livraison, version 0.6.7 du 15/12/2026

## Périmètre

Version suivante lancée le 15/12/2026 par le conducteur (« je te donne aussi mon go pour que tu puisses avancer »), sur le lot annoncé : la fin de l'étape 15, traitement en lot (CE-154), favoris et filtres enregistrés (CE-155), première version de l'écran RGPD (CG-014, écart E103). Hors lot : application des durées de conservation et export des données d'une personne (étape 20). Migration 020. Aucune dépendance changée : construction **sans** `--no-cache`. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Traitement en lot (CE-154) | Cases à cocher dans le Registre et les Bannettes ; « Attribuer la sélection », « Prendre en charge la sélection », « Clore la sélection », export de la sélection ; 100 courriers au plus ; chaque courrier contrôlé comme sur sa fiche ; bilan avec la raison de chaque refus |
| Favoris (CE-155) | Étoile dans les listes et la fiche ; onglet « Favoris » avec compteur ; recalculé avec les droits du jour |
| Filtres enregistrés (CE-155) | Registre, Bannettes, Courrier sortant : « Enregistrer ce filtre », « Filtres enregistrés », « Supprimer ce filtre » ; propres à chaque personne |
| Écran RGPD (CG-014, E103) | Menu « RGPD » (administrateur, auditeur) : conservation par type (saisie, pas encore appliquée), droits des personnes, registre article 30 FR et NL, AIPD et DPO, tiers destinataires, journal et anonymisations |
| API et MCP | `POST /api/mails/batch` (`batch_mails`, deux temps), filtre `ids` de l'export, `PUT /api/mails/:id/favorite` (`set_mail_favorite`), bannette `favoris`, `/api/saved-filters` (trois outils), `/api/gdpr` (`get_gdpr`, `update_gdpr`, `update_mail_type_retention`) |
| Base | Migration 020 : tables `mail_favorites` et `saved_filters`, colonnes `mail_types.retention_years` et `mail_types.retention_ref` |
| Aide | Fiche « RGPD » ; procédures nouvelles dans Bannettes et Registre ; captures refaites ; `docs/fonctionnel/lot-favoris-rgpd.md` |
| Recette | `recette-v067.mjs` (26 contrôles), joué par `recette-tout.mjs` (onze scripts, une session) |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : oui, mais seulement sur les utilisateurs de l'application et sans donnée de tiers : quels courriers une personne a marqués d'une étoile, et les noms et paramètres de ses filtres de liste. Les durées de conservation et les textes de l'écran RGPD ne sont pas des données personnelles (le contact du DPO doit être une adresse de fonction, l'explication du champ le dit). Nouvelle finalité : non (organiser son travail sur le courrier qu'on traite déjà ; documenter la conformité). Nouveau destinataire : non ; l'écran RGPD liste au contraire les tiers déjà existants. Le traitement en lot n'élargit aucun accès. Durée : les étoiles et filtres restent liés au compte ; leur conservation suivra celle des comptes (étape 20). À mentionner au DPO avec l'action 48 ; l'écran est fait pour être rempli avec lui (action 60).

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, par `courrier-deploy` depuis le PC du conducteur, après son accord pour la session : archive déposée dans `projet demo courrier\v0.6.7` sur le PC, copie sur NIXUS, sauvegarde (obligatoire : migration 020), test et extraction, construction sans `--no-cache`, démarrage (migration 020 appliquée), version. Retour arrière : archive 0.6.6, sans restauration de base (la 0.6.6 ignore les tables et colonnes ajoutées).

Sur le PC, avant la recette : recopier depuis l'archive extraite, dans le dossier de recette, `recette.mjs`, `recette-agent.mjs`, `recette-tout.mjs` et le nouveau `recette-v067.mjs` (dossier `frontend/help-capture/`).

## Liste de contrôle de la recette

1. `/api/version` rend `0.6.7` ; `v0.6.7` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 020_favoris_rgpd appliquée`.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16 et 26 contrôles conformes (324), une seule connexion du compte de recette.
3. À l'écran : cocher deux courriers fictifs du Registre et les attribuer en lot ; poser une étoile et la retrouver dans « Favoris » ; enregistrer un filtre et le rappeler ; ouvrir « RGPD ».
4. Avec l'utilisatrice clé (action 59) et le DPO (action 60).
5. GitHub : CI verte ; CodeQL sans alerte nouvelle attendue.

## Ce que `recette-v067.mjs` laisse sur l'instance

Un contact fictif « Recette … » désactivé et deux courriers fictifs de l'AC, attribués en lot puis annulés avec motif : leurs numéros restent au registre, marqués annulés. Une étoile posée puis retirée, un filtre enregistré puis supprimé. L'écran RGPD est seulement lu. Les écritures restent au journal d'audit.

## Limites connues

Celles de `ETAT.md`, section 5. Durées de conservation saisies mais pas appliquées ; pas d'export des données d'une personne ni d'historique des anonymisations (E103, étape 20). Lot et favoris pour le courrier entrant seulement.
