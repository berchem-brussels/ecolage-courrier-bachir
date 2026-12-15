# Traitement en lot, favoris, filtres enregistrés et écran RGPD (version 0.6.7)

Exigences CE-154, CE-155 et CG-014 du cahier des charges ; écart E103 (ouvert, étape 20).

## Traitement en lot (CE-154)

Dans le **Registre des entrées** et les **Bannettes**, une case à cocher précède chaque ligne. Dès qu'une ligne est cochée, une barre apparaît au-dessus de la liste avec le nombre de courriers sélectionnés et les actions permises :

| Écran | Actions |
| --- | --- |
| Registre des entrées | « Attribuer la sélection », export Excel ou CSV de la sélection |
| Bannettes du secrétariat (« À attribuer », « Favoris ») | « Attribuer la sélection », export |
| Bannettes de l'agent (« Mon service », « Moi », « En copie », « Favoris ») | « Prendre en charge la sélection », « Clore la sélection », export |
| Bannette « Clos » | export |

- **Attribuer** : service traitant de la même entité ; un motif est obligatoire pour chaque courrier qui a déjà un service traitant (il est noté dans son historique).
- **Prendre en charge** : comme le bouton de la fiche, pour l'agent nommé ou un membre du service traitant.
- **Clore** : motif de la liste de l'entité, note facultative ; pour l'agent nommé ou le responsable du service.
- **Exporter** : le fichier ne contient que les courriers cochés, avec les droits de la liste.

Au plus 100 courriers par lot. Chaque courrier est traité exactement comme s'il l'était depuis sa fiche : mêmes droits, même historique, même journal, mêmes notifications. Un courrier refusé n'empêche pas les autres. Le **bilan** donne le nombre de courriers traités et, pour chaque refus, le numéro et la raison (« il a déjà un service : écrivez un motif », « son statut ne permet pas cette action », etc.). Le numéro d'un courrier que la personne ne voit pas est remplacé par « Courrier non visible ».

## Favoris (CE-155)

Une **étoile** au début de chaque ligne du Registre et des Bannettes, et à côté du numéro dans la fiche, ajoute le courrier aux favoris de la personne ; un second clic le retire. L'onglet **« Favoris »** des Bannettes, avec son compteur, les liste.

L'étoile est propre à la personne : personne d'autre ne la voit, et elle ne donne aucun droit. L'onglet recalcule chaque fois ce que la personne peut lire aujourd'hui : un courrier réattribué à un autre service quitte les favoris de l'agent (l'étoile reste en base et revient si le courrier revient dans sa portée). Un courrier annulé n'y figure pas.

## Filtres enregistrés (CE-155)

Sur le **Registre**, les **Bannettes** et le **Courrier sortant** : après avoir réglé la liste (onglet, recherche, filtres, tri), « Enregistrer ce filtre » lui donne un nom. La liste « Filtres enregistrés » la rappelle d'un clic ; « Supprimer ce filtre » efface le filtre choisi sans toucher à la liste. Un filtre garde les paramètres d'adresse de la liste, sans le numéro de page ni la fiche ouverte. 30 filtres au plus par écran et par personne, noms uniques.

## Écran RGPD (CG-014, standard 9.4), première version

Menu **« RGPD »**, pour l'administrateur (qui modifie) et l'auditeur d'une entité (qui lit). Aucun contenu de courrier.

| Onglet | Contenu |
| --- | --- |
| Conservation | Une ligne par type de courrier (entité, libellé) : durée en années et référence (tableau de tri). Un bandeau dit que ces durées ne sont **pas encore appliquées**. |
| Droits des personnes | Marche à suivre pour l'accès (Contacts › Fiche), la rectification et l'effacement ; procédure interne en FR et en NL. |
| Registre article 30 | Fiche du registre des traitements, en FR et en NL, rédigée avec le DPO. |
| AIPD et DPO | État de l'analyse d'impact (à faire, en cours, validée), référence du document, contact du DPO. |
| Tiers destinataires | Liste tenue avec le code : serveur de messagerie, Microsoft Entra ID, assistant connecté par MCP ; « Active » selon les réglages de l'instance. |
| Journal et anonymisations | Renvoi au journal des consultations ; historique des anonymisations vide tant que la tâche de conservation n'est pas livrée. |

Le journal d'audit note quels champs ont changé (`gdpr.update`) et l'ancienne et la nouvelle durée d'un type (`gdpr.retention`), jamais les textes.

À l'étape 20 (E103) : tâche quotidienne qui applique les durées (CG-010), export des données d'une personne (CG-011), historique des anonymisations ; un rôle DPO distinct est à décider.

## API et MCP

| Route | Outil MCP | Effet |
| --- | --- | --- |
| `POST /api/mails/batch` (`action`, `ids`, `service_id`, `reason`, `close_reason_id`, `note`) | `prepare_batch_mails` puis `confirm_batch_mails` | Lot : bilan `{ total, done, failed, results }` |
| `GET /api/mails/export?ids=1,2,3` | `export_mails` | Export de la sélection |
| `PUT /api/mails/:id/favorite` (`favorite`) | `set_mail_favorite` | Étoile |
| `GET /api/mails?box=favoris` | `list_mails` | Favoris lisibles aujourd'hui |
| `GET`, `POST /api/saved-filters`, `DELETE /api/saved-filters/:id` | `list_saved_filters`, `create_saved_filter`, `prepare_delete_saved_filter` puis `confirm_delete_saved_filter` | Filtres enregistrés |
| `GET`, `PUT /api/gdpr` | `get_gdpr`, `update_gdpr` | Écran RGPD |
| `PUT /api/gdpr/retention/:id` | `update_mail_type_retention` | Durée et référence d'un type |

Erreurs : `BATCH_PARAMS` (400), `FILTERS_MAX`, `FILTER_NAME_TAKEN` (409), `FORBIDDEN` (403), `NOT_FOUND` (404), `VALIDATION` (400).
