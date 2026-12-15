# Notes de livraison, version 0.6.6 du 15/12/2026

## Périmètre

Version suivante lancée le 15/12/2026 par le conducteur (« go »), sur le lot annoncé : les contacts de l'étape 15 (CE-130 à CE-133, écarts E57, E58 et E59). Hors lot : traitement en lot (CE-154), favoris (CE-155), écran RGPD. Migration 019. Aucune dépendance changée : construction **sans** `--no-cache`. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Fiche et historique d'un contact (CE-133, E58) | Bouton « Fiche » sur chaque ligne de l'écran Contacts : coordonnées, organisation reliée, numéro BCE, courriers reçus et envoyés (50 derniers de chaque, avec le total) selon les droits de la personne, personnes reliées d'une organisation |
| Personne reliée à une organisation (CE-130, E57) | Champ « Organisation (dans la liste des contacts) » avec recherche pendant la frappe ; organisation active seulement ; le libellé de la personne reprend l'organisation |
| Fusion des doublons (CE-131, E102) | Depuis la fiche : contact gardé de même nature, motif obligatoire ; courriers entrants, sortants et personnes reliées reportés, toutes entités confondues ; doublon désactivé, renvoi au contact gardé ; journal `contact.merge` sans coordonnées |
| Numéro BCE (CE-132, E59) | Clé modulo 97 contrôlée à l'écran et au serveur ; mise en forme 0123.456.749 ; pas de consultation de la Banque-Carrefour |
| API et MCP | `GET /api/contacts/:id/history` (`get_contact_history`), `POST /api/contacts/:id/merge` (`prepare_merge_contacts`, `confirm_merge_contacts`), filtres `kind` (contacts) et `recipient_contact_id` (courriers sortants) |
| Base | Migration 019 : `contacts.organisation_id`, `contacts.merged_into`, index `idx_contacts_organisation` |
| Aide | Fiche « Contacts » : deux procédures, une étape, une erreur ; captures refaites ; repères de capture corrigés sur les fiches Contacts, Registre, Consultations et Mode d'emploi (ils visaient l'en-tête depuis la 0.6.2) ; `docs/fonctionnel/contacts.md` |
| Recette | `recette-v066.mjs` (16 contrôles), joué par `recette-tout.mjs` (dix scripts, une session) |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : non. Seul s'ajoute le lien entre deux contacts déjà en base (une personne et son organisation, un doublon et le contact gardé). Nouvelle finalité : non (tenir la liste des expéditeurs et destinataires sans doublon, retrouver les courriers d'un correspondant). Nouveau destinataire : non. L'historique n'élargit pas l'accès : il reprend les listes de courriers avec les droits de la personne. La fusion modifie l'expéditeur de courriers d'entités que la personne ne voit pas (E102) sans lui en montrer le contenu ; elle est journalisée. Le numéro BCE est celui d'une entreprise, pas d'une personne physique, sauf pour une entreprise en personne physique : il était déjà collecté. Rien à ajouter au registre des traitements pour ce lot ; à mentionner au DPO avec l'action 48.

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, par `courrier-deploy` depuis le PC du conducteur, après son accord pour la session : copie de l'archive, sauvegarde (obligatoire : migration 019), test et extraction, construction sans `--no-cache`, démarrage (migration 019 appliquée), version. Retour arrière : archive 0.6.5, sans restauration de base (la 0.6.5 ignore les deux colonnes ajoutées ; un contact fusionné y apparaît désactivé, avec son motif).

Sur le PC, avant la recette : recopier depuis l'archive extraite, dans le dossier de recette, `recette.mjs`, `recette-v065.mjs`, `recette-tout.mjs` et le nouveau `recette-v066.mjs` (dossier `frontend/help-capture/`).

## Liste de contrôle de la recette

1. `/api/version` rend `0.6.6` ; `v0.6.6` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 019_contacts_liens appliquée`.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49, 21, 15, 9 et 16 contrôles conformes (298), une seule connexion du compte de recette.
3. À l'écran : Contacts › « Fiche » sur un contact fictif qui a des courriers : les deux tableaux se remplissent ; avec un compte de l'AC seulement, les courriers du CPAS n'y sont pas.
4. Avec l'utilisatrice clé (action 58) : relier une personne fictive à une organisation fictive, fusionner deux doublons fictifs, dire si la fusion doit rester ouverte à tout le registre (E102).
5. GitHub : CI verte ; CodeQL sans alerte nouvelle attendue.

## Ce que `recette-v066.mjs` laisse sur l'instance

Trois contacts fictifs « Recette … » (deux organisations, une personne) : la seconde organisation est fusionnée dans la première, puis les deux contacts restants sont désactivés. Aucun courrier n'est créé ni déplacé. Les créations, la fusion et les désactivations restent au journal d'audit.

## Limites connues

Celles de `ETAT.md`, section 5. La fusion ne se défait pas d'un clic et reporte les courriers de toutes les entités (E102). Pas de proposition automatique des doublons. Numéro BCE contrôlé, non consulté à la Banque-Carrefour. L'historique montre les 50 derniers courriers de chaque sens.
