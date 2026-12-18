# Référence générée, version 0.11.7

Ce fichier est écrit par `npm run docs:reference` (dans `backend/`) à partir du code. Il ne se modifie pas à la main : un test compare son contenu à ce que le code produit.

## Chiffres

| | |
| --- | --- |
| Routes de l'API (`/api/…`) | 228 |
| Adresses de découverte OAuth (`/.well-known/…`) | 3 |
| Routes libres (sans session), en liste écrite | 11 |
| Outils du connecteur MCP | 193 |
| Outils exposés (un outil en deux temps en expose deux) | 218 |
| Invites métier | 5 |
| Migrations | 26 |
| Tables | 66 |

## Migrations

`001_noyau`, `002_entites_registres`, `003_referentiels`, `004_courrier_entrant`, `005_pieces_consultations`, `006_connexion_microsoft`, `007_tickets`, `008_faq_locale`, `009_attribution`, `010_traitement`, `011_confidentialite`, `012_delais`, `013_contact_accuse`, `014_dates_suppleances`, `015_sortant`, `016_demande_enregistrement`, `017_sortant_document`, `018_notif_courriel`, `019_contacts_liens`, `020_favoris_rgpd`, `021_releve_circuits_conservation`, `022_import_webhooks_oauth`, `023_note_conservation_configuration`, `024_transfert_alertes`, `025_menu_parcours`, `026_ordre_registre`

## Tables

Tables présentes après toutes les migrations, par ordre alphabétique.

`anonymisation_runs`, `api_token_calls`, `api_tokens`, `app_settings`, `audit_log`, `auth_pending`, `circuit_steps`, `circuits`, `close_reasons`, `config_transfers`, `consultations`, `contacts`, `entities`, `entity_deadline_settings`, `help_faq`, `holiday_years`, `holidays`, `import_runs`, `inbound_emails`, `letter_templates`, `mail_acting`, `mail_app_notes`, `mail_attributions`, `mail_circuit_events`, `mail_circuits`, `mail_college`, `mail_comments`, `mail_confidentiality_changes`, `mail_copies`, `mail_date_changes`, `mail_designees`, `mail_due_changes`, `mail_events`, `mail_favorites`, `mail_links`, `mail_tasks`, `mail_types`, `mails`, `message_templates`, `notifications`, `oauth_clients`, `oauth_codes`, `oauth_tokens`, `org_service_entities`, `org_services`, `outgoing_documents`, `outgoing_events`, `outgoing_mails`, `outgoing_settings`, `pieces`, `proposal_rules`, `register_counters`, `registers`, `reminder_log`, `saved_filters`, `schema_migrations`, `security_alerts`, `sessions`, `substitutions`, `ticket_messages`, `tickets`, `user_roles`, `user_services`, `users`, `webhook_deliveries`, `webhooks`

## Routes de l'API

« Libre » : la route répond sans session ; toutes les autres exigent une session, sauf `/api/mcp` (session ou jeton OAuth) et `/api/integration` (jeton d'application).

| Méthode | Chemin | Accès |
| --- | --- | --- |
| GET | `/.well-known/oauth-authorization-server` | Libre |
| GET | `/.well-known/oauth-protected-resource` | Libre |
| GET | `/.well-known/oauth-protected-resource/api/mcp` | Libre |
| GET | `/api/api-tokens` | Session |
| POST | `/api/api-tokens` | Session |
| DELETE | `/api/api-tokens/:id` | Session |
| GET | `/api/api-tokens/:id` | Session |
| GET | `/api/auth/callback` | Libre |
| GET | `/api/auth/config` | Libre |
| POST | `/api/auth/login` | Libre |
| POST | `/api/auth/logout` | Session |
| GET | `/api/auth/me` | Session |
| PUT | `/api/auth/password` | Session |
| PUT | `/api/auth/preferences` | Session |
| GET | `/api/auth/release-notes` | Session |
| POST | `/api/auth/release-notes/seen` | Session |
| GET | `/api/auth/sso/start` | Libre |
| GET | `/api/circuits` | Session |
| POST | `/api/circuits` | Session |
| DELETE | `/api/circuits/:id` | Session |
| GET | `/api/circuits/:id` | Session |
| PUT | `/api/circuits/:id` | Session |
| GET | `/api/close-reasons` | Session |
| POST | `/api/close-reasons` | Session |
| DELETE | `/api/close-reasons/:id` | Session |
| GET | `/api/close-reasons/:id` | Session |
| PUT | `/api/close-reasons/:id` | Session |
| GET | `/api/college` | Session |
| GET | `/api/college/export` | Session |
| GET | `/api/config-transfer` | Session |
| GET | `/api/config-transfer/export` | Session |
| POST | `/api/config-transfer/import` | Session |
| POST | `/api/config-transfer/simulate` | Session |
| GET | `/api/consultations` | Session |
| GET | `/api/contacts` | Session |
| POST | `/api/contacts` | Session |
| DELETE | `/api/contacts/:id` | Session |
| GET | `/api/contacts/:id` | Session |
| PUT | `/api/contacts/:id` | Session |
| GET | `/api/contacts/:id/export` | Session |
| GET | `/api/contacts/:id/history` | Session |
| POST | `/api/contacts/:id/merge` | Session |
| GET | `/api/dashboard` | Session |
| GET | `/api/deadline-settings/:entity_id` | Session |
| PUT | `/api/deadline-settings/:entity_id` | Session |
| GET | `/api/entities` | Session |
| POST | `/api/entities` | Session |
| DELETE | `/api/entities/:id` | Session |
| GET | `/api/entities/:id` | Session |
| PUT | `/api/entities/:id` | Session |
| GET | `/api/faq` | Session |
| POST | `/api/faq` | Session |
| DELETE | `/api/faq/:id` | Session |
| GET | `/api/faq/:id` | Session |
| PUT | `/api/faq/:id` | Session |
| GET | `/api/gdpr` | Session |
| PUT | `/api/gdpr` | Session |
| GET | `/api/gdpr/retention-run/preview` | Session |
| POST | `/api/gdpr/retention-run/run` | Session |
| PUT | `/api/gdpr/retention/:id` | Session |
| GET | `/api/health` | Libre |
| GET | `/api/holidays` | Session |
| POST | `/api/holidays` | Session |
| DELETE | `/api/holidays/:id` | Session |
| GET | `/api/imports` | Session |
| POST | `/api/imports/:resource/analyse` | Session |
| POST | `/api/imports/:resource/run` | Session |
| GET | `/api/imports/:resource/template` | Session |
| POST | `/api/imports/rows` | Session |
| POST | `/api/imports/simulate` | Session |
| POST | `/api/install` | Libre |
| GET | `/api/intake` | Session |
| PUT | `/api/intake` | Session |
| POST | `/api/intake/run` | Session |
| POST | `/api/intake/test` | Session |
| GET | `/api/integration/mails/:number` | Jeton d'application |
| POST | `/api/integration/mails/:number/comments` | Jeton d'application |
| POST | `/api/integration/mails/:number/links` | Jeton d'application |
| POST | `/api/integration/mails/:number/treated` | Jeton d'application |
| POST | `/api/jobs/reminders` | Session |
| GET | `/api/letter-templates` | Session |
| PUT | `/api/letter-templates/:entity_id/:lang` | Session |
| GET | `/api/mail-types` | Session |
| POST | `/api/mail-types` | Session |
| DELETE | `/api/mail-types/:id` | Session |
| GET | `/api/mail-types/:id` | Session |
| PUT | `/api/mail-types/:id` | Session |
| GET | `/api/mails` | Session |
| POST | `/api/mails` | Session |
| DELETE | `/api/mails/:id` | Session |
| GET | `/api/mails/:id` | Session |
| PUT | `/api/mails/:id` | Session |
| GET | `/api/mails/:id/ack.pdf` | Session |
| POST | `/api/mails/:id/ack/send` | Session |
| PUT | `/api/mails/:id/agent` | Session |
| PUT | `/api/mails/:id/attribution` | Session |
| POST | `/api/mails/:id/circuit` | Session |
| POST | `/api/mails/:id/close` | Session |
| PUT | `/api/mails/:id/college` | Session |
| GET | `/api/mails/:id/comments` | Session |
| POST | `/api/mails/:id/comments` | Session |
| PUT | `/api/mails/:id/confidentiality` | Session |
| PUT | `/api/mails/:id/due` | Session |
| PUT | `/api/mails/:id/favorite` | Session |
| POST | `/api/mails/:id/full-request` | Session |
| POST | `/api/mails/:id/handover` | Session |
| GET | `/api/mails/:id/history` | Session |
| GET | `/api/mails/:id/links` | Session |
| POST | `/api/mails/:id/links` | Session |
| DELETE | `/api/mails/:id/links/:linkId` | Session |
| GET | `/api/mails/:id/message` | Session |
| GET | `/api/mails/:id/people` | Session |
| PUT | `/api/mails/:id/received-date` | Session |
| POST | `/api/mails/:id/reopen` | Session |
| POST | `/api/mails/:id/return` | Session |
| POST | `/api/mails/:id/take` | Session |
| GET | `/api/mails/:id/tasks` | Session |
| POST | `/api/mails/:id/tasks` | Session |
| GET | `/api/mails/:id/transfer` | Session |
| POST | `/api/mails/:id/transfer` | Session |
| POST | `/api/mails/batch` | Session |
| GET | `/api/mails/counts` | Session |
| GET | `/api/mails/designable-users` | Session |
| GET | `/api/mails/export` | Session |
| GET | `/api/mails/proposal` | Session |
| POST | `/api/mcp` | Session ou jeton OAuth |
| GET | `/api/message-templates` | Session |
| DELETE | `/api/message-templates/:id` | Session |
| PUT | `/api/message-templates/:id` | Session |
| GET | `/api/notifications` | Session |
| POST | `/api/notifications/read` | Session |
| GET | `/api/oauth/authorize` | Libre |
| GET | `/api/oauth/consent` | Session |
| POST | `/api/oauth/consent` | Session |
| GET | `/api/oauth/grants` | Session |
| DELETE | `/api/oauth/grants/:clientId` | Session |
| GET | `/api/oauth/grants/all` | Session |
| DELETE | `/api/oauth/grants/all/:clientId/:userId` | Session |
| POST | `/api/oauth/register` | Libre |
| POST | `/api/oauth/token` | Libre |
| GET | `/api/openapi.json` | Session |
| GET | `/api/outgoing` | Session |
| POST | `/api/outgoing` | Session |
| GET | `/api/outgoing-settings/:entity_id` | Session |
| PUT | `/api/outgoing-settings/:entity_id` | Session |
| GET | `/api/outgoing/:id` | Session |
| PUT | `/api/outgoing/:id` | Session |
| POST | `/api/outgoing/:id/abandon` | Session |
| GET | `/api/outgoing/:id/document` | Session |
| POST | `/api/outgoing/:id/document` | Session |
| GET | `/api/outgoing/:id/pdf` | Session |
| POST | `/api/outgoing/:id/return` | Session |
| POST | `/api/outgoing/:id/send` | Session |
| POST | `/api/outgoing/:id/submit` | Session |
| POST | `/api/outgoing/:id/validate` | Session |
| GET | `/api/outgoing/batch` | Session |
| GET | `/api/outgoing/batch/deposit-list` | Session |
| GET | `/api/outgoing/batch/letters` | Session |
| POST | `/api/outgoing/batch/send` | Session |
| GET | `/api/pieces` | Session |
| POST | `/api/pieces` | Session |
| DELETE | `/api/pieces/:id` | Session |
| GET | `/api/pieces/:id` | Session |
| PUT | `/api/pieces/:id` | Session |
| GET | `/api/pieces/:id/contenu` | Session |
| GET | `/api/proposal-rules` | Session |
| POST | `/api/proposal-rules` | Session |
| DELETE | `/api/proposal-rules/:id` | Session |
| PUT | `/api/proposal-rules/:id` | Session |
| GET | `/api/registers` | Session |
| POST | `/api/registers` | Session |
| DELETE | `/api/registers/:id` | Session |
| GET | `/api/registers/:id` | Session |
| PUT | `/api/registers/:id` | Session |
| GET | `/api/saved-filters` | Session |
| POST | `/api/saved-filters` | Session |
| DELETE | `/api/saved-filters/:id` | Session |
| GET | `/api/search` | Session |
| GET | `/api/services` | Session |
| POST | `/api/services` | Session |
| DELETE | `/api/services/:id` | Session |
| GET | `/api/services/:id` | Session |
| PUT | `/api/services/:id` | Session |
| GET | `/api/services/:id/members` | Session |
| GET | `/api/settings` | Session |
| PUT | `/api/settings` | Session |
| GET | `/api/settings/auth` | Session |
| PUT | `/api/settings/auth` | Session |
| POST | `/api/settings/auth/test` | Session |
| GET | `/api/settings/mail` | Session |
| PUT | `/api/settings/mail` | Session |
| POST | `/api/settings/mail/test` | Session |
| GET | `/api/settings/public` | Libre |
| GET | `/api/settings/security` | Session |
| PUT | `/api/settings/security` | Session |
| POST | `/api/settings/security/test` | Session |
| GET | `/api/settings/tickets` | Session |
| PUT | `/api/settings/tickets` | Session |
| GET | `/api/stats` | Session |
| GET | `/api/stats/export` | Session |
| GET | `/api/stats/report` | Session |
| PUT | `/api/stats/report` | Session |
| POST | `/api/stats/report/send` | Session |
| GET | `/api/substitutions` | Session |
| POST | `/api/substitutions` | Session |
| DELETE | `/api/substitutions/:id` | Session |
| GET | `/api/substitutions/candidates` | Session |
| GET | `/api/tasks` | Session |
| DELETE | `/api/tasks/:id` | Session |
| PUT | `/api/tasks/:id/done` | Session |
| GET | `/api/tickets` | Session |
| POST | `/api/tickets` | Session |
| GET | `/api/tickets/:id` | Session |
| PUT | `/api/tickets/:id` | Session |
| POST | `/api/tickets/:id/messages` | Session |
| GET | `/api/tickets/:id/screenshot` | Session |
| POST | `/api/tickets/:id/status` | Session |
| GET | `/api/tickets/stats` | Session |
| GET | `/api/tickets/to-handle` | Session |
| GET | `/api/users` | Session |
| POST | `/api/users` | Session |
| DELETE | `/api/users/:id` | Session |
| GET | `/api/users/:id` | Session |
| PUT | `/api/users/:id` | Session |
| GET | `/api/version` | Libre |
| GET | `/api/webhooks` | Session |
| POST | `/api/webhooks` | Session |
| DELETE | `/api/webhooks/:id` | Session |
| GET | `/api/webhooks/:id` | Session |
| PUT | `/api/webhooks/:id` | Session |
| POST | `/api/webhooks/:id/test` | Session |

## Outils du connecteur MCP

Un outil « en deux temps » s'expose sous `prepare_<nom>` puis `confirm_<nom>` : le premier décrit l'action et rend un jeton de cinq minutes, le second l'exécute.

| Outil | Route correspondante | Nature | Description servie |
| --- | --- | --- | --- |
| `list_mails` | `GET /api/mails` | Lecture | Liste : courriers entrants visibles par la personne connectée (pagination limit, offset). |
| `get_mail` | `GET /api/mails/:id` | Lecture | Lit un courrier entrant (numéro attribué par le serveur à la création) par son identifiant. |
| `create_mail` | `POST /api/mails` | Écriture | Crée un courrier entrant (numéro attribué par le serveur à la création) au nom de la personne connectée. |
| `update_mail` | `PUT /api/mails/:id` | Écriture | Modifie un courrier entrant (numéro attribué par le serveur à la création). |
| `cancel_mail` | `DELETE /api/mails/:id` | En deux temps | Annule ou désactive un courrier entrant (numéro attribué par le serveur à la création) avec un motif ; rien n'est supprimé. |
| `get_mail_counts` | `GET /api/mails/counts` | Lecture | Compteurs des onglets de bannettes de la personne connectée : à enregistrer, à attribuer, mon service, moi, en copie (entity_id facultatif). |
| `attribute_mail` | `PUT /api/mails/:id/attribution` | Écriture | Attribue un courrier (secrétariat ou gestionnaire de l’entité) : service traitant, agent nommé facultatif, services en copie facultatifs ; motif obligatoire si le service traitant change. |
| `set_mail_agent` | `PUT /api/mails/:id/agent` | Écriture | Nomme ou change l’agent d’un courrier dans son service traitant (responsable de ce service, secrétariat) ; agent_id nul retire la nomination. |
| `return_mail` | `POST /api/mails/:id/return` | Écriture | Renvoie au secrétariat un courrier qui n’est pas celui du service (membre du service traitant), avec un motif ; le secrétariat le réattribue. |
| `take_mail` | `POST /api/mails/:id/take` | Écriture | Prend en charge un courrier attribué (agent nommé seulement) : le courrier passe « en traitement » et le nom de l’agent apparaît sur la fiche. |
| `close_mail` | `POST /api/mails/:id/close` | Écriture | Clôt un courrier en traitement (agent nommé ou responsable du service) avec un motif de la liste de l’entité (close_reason_id) et une note facultative. |
| `reopen_mail` | `POST /api/mails/:id/reopen` | Écriture | Rouvre un courrier clos (secrétariat ou gestionnaire de l’entité) avec un motif ; le courrier revient « en traitement ». |
| `set_mail_confidentiality` | `PUT /api/mails/:id/confidentiality` | Écriture | Change le niveau de confidentialité d’un courrier enregistré (secrétariat ou gestionnaire de l’entité) : normal, restreint (designee_ids : au moins une personne) ; un courrier ne devient pas confidentiel après coup ; motif obligatoire. |
| `handover_mail` | `POST /api/mails/:id/handover` | Écriture | Enregistre la remise d’un pli confidentiel fermé à son destinataire nommé (secrétariat ou gestionnaire) : qui remet, qui reçoit, date et heure. |
| `request_full_registration` | `POST /api/mails/:id/full-request` | Écriture | Demande au registre l’enregistrement complet d’un pli confidentiel déjà remis (destinataire nommé seulement, après ouverture), avec une note facultative. |
| `list_designable_users` | `GET /api/mails/designable-users` | Lecture | Liste les agents et responsables de service que le registre peut désigner dans une entité (prénom, nom, rôle). |
| `search_mails` | `GET /api/search` | Lecture | Recherche globale : numéro, objet, expéditeur, référence ou commentaire, dans tous les courriers que la personne peut lire, toutes entités confondues. |
| `export_mails` | `GET /api/mails/export` | Lecture | Exporte une liste de courriers avec ses filtres en CSV (jusqu’à 500 lignes) : mêmes droits que la liste ; un pli confidentiel n’a pas d’objet. |
| `correct_received_date` | `PUT /api/mails/:id/received-date` | Écriture | Corrige la date de réception d’un courrier avec un motif (registre de l’entité) ; jamais dans le futur, jamais hors de l’année du numéro ; l’échéance se recalcule si elle n’a pas été prolongée. La date d’enregistrement ne change jamais. |
| `list_outgoing` | `GET /api/outgoing` | Lecture | Liste les courriers sortants que la personne peut lire (registre de l’entité : tous ; autres : les siens et ceux de ses services), avec statut et numéro de départ. |
| `create_outgoing` | `POST /api/outgoing` | Écriture | Crée un brouillon de courrier sortant : à partir de rien (entity_id, recipient_contact_id, subject) ou en réponse liée (in_reply_to : destinataire, langue, référence et objet repris). Pas de numéro avant la validation. |
| `get_outgoing` | `GET /api/outgoing/:id` | Lecture | Lit un courrier sortant : texte, statut, historique, droits de la personne. |
| `update_outgoing` | `PUT /api/outgoing/:id` | Écriture | Modifie un brouillon (auteur ou registre) : destinataire, langue, objet, référence, texte, signature, service. Un courrier validé ou envoyé ne se modifie plus. |
| `submit_outgoing` | `POST /api/outgoing/:id/submit` | Écriture | Soumet un brouillon : avec un circuit de validation, il passe en validation ; sans circuit, il est validé tout de suite et reçoit son numéro de départ. |
| `validate_outgoing` | `POST /api/outgoing/:id/validate` | Écriture | Valide un courrier en validation (responsable du service ou registre) : le numéro de départ est attribué. |
| `return_outgoing` | `POST /api/outgoing/:id/return` | Écriture | Renvoie en brouillon un courrier en validation, avec un motif obligatoire (responsable du service ou registre). |
| `abandon_outgoing` | `POST /api/outgoing/:id/abandon` | Écriture | Abandonne un brouillon (sans numéro), avec un motif obligatoire (auteur ou registre). |
| `send_outgoing` | `POST /api/outgoing/:id/send` | Écriture | Envoie un courrier validé : mode courriel (lettre PDF en pièce jointe), poste, recommande (tracking_number obligatoire) ou main. La réponse liée fait passer le courrier d’entrée à « répondu ». |
| `get_outgoing_pdf` | `GET /api/outgoing/:id/pdf` | Lecture | Rend la lettre d’un courrier sortant en PDF (base64) ; un brouillon porte la mention Brouillon. |
| `deposit_outgoing_document` | `POST /api/outgoing/:id/document` | Écriture | Dépose le document final d’un courrier sortant (PDF en base64, signé par exemple) tant qu’il n’est ni envoyé ni abandonné ; un nouveau dépôt remplace le précédent, conservé. Envoyé par courriel, c’est ce document qui part. |
| `read_outgoing_document` | `GET /api/outgoing/:id/document` | Lecture | Lit le document final déposé sur un courrier sortant (PDF en base64), seulement à la demande explicite de la personne. |
| `get_outgoing_batch` | `GET /api/outgoing/batch` | Lecture | Série du jour d’une entité (date AAAA-MM-JJ, aujourd’hui par défaut) : courriers validés à imprimer et poster (has_document : document final à imprimer depuis la fiche), et courriers postés ce jour-là. Registre de l’entité. |
| `get_outgoing_batch_letters` | `GET /api/outgoing/batch/letters` | Lecture | Rend en un seul PDF (base64) les lettres de la série du jour produites par l’application (ids « 4,7 » pour une sélection). Registre de l’entité. |
| `get_outgoing_deposit_list` | `GET /api/outgoing/batch/deposit-list` | Lecture | Rend la liste de dépôt postal d’un jour en PDF (base64) : courriers envoyés ce jour-là par la poste ou en recommandé (lang fr ou nl). Registre de l’entité. |
| `send_outgoing_batch` | `POST /api/outgoing/batch/send` | Écriture | Note comme envoyés par la poste, en une fois, des courriers validés d’une entité (ids) ; tout ou rien. Le recommandé s’envoie un par un avec send_outgoing. Registre de l’entité. |
| `list_letter_templates` | `GET /api/letter-templates` | Lecture | Lit les modèles de lettre d’une entité (en-tête, pied, formule finale, signature) en français et en néerlandais. |
| `update_letter_template` | `PUT /api/letter-templates/:entity_id/:lang` | Écriture | Modifie le modèle de lettre d’une entité dans une langue (gestionnaire du registre). |
| `get_outgoing_settings` | `GET /api/outgoing-settings/:entity_id` | Lecture | Lit le réglage du courrier sortant d’une entité : la validation par le responsable du service est-elle exigée ? |
| `update_outgoing_settings` | `PUT /api/outgoing-settings/:entity_id` | Écriture | Exige ou non la validation des courriers sortants par le responsable du service (gestionnaire du registre) ; par défaut, aucune. |
| `list_substitutions` | `GET /api/substitutions` | Lecture | Liste mes suppléances (comme absent ou comme suppléant) ; avec scope entity, toutes celles d’une entité (gestionnaire ou administrateur). |
| `list_substitute_candidates` | `GET /api/substitutions/candidates` | Lecture | Liste les personnes à qui confier une suppléance dans une entité : toute personne active qui y a un rôle (prénom et nom). |
| `create_substitution` | `POST /api/substitutions` | Écriture | Crée une suppléance : le suppléant lit les bannettes de la personne absente et agit comme un agent pendant la période (pas comme responsable de service, pas sur les courriers restreints ou confidentiels). Sans absent_id : la personne connectée est l’absente ; avec absent_id : gestionnaire ou administrateur. |
| `cancel_substitution` | `DELETE /api/substitutions/:id` | Écriture | Annule une suppléance à venir ou en cours (la personne absente, le gestionnaire de l’entité ou l’administrateur). |
| `get_dashboard` | `GET /api/dashboard` | Lecture | Tableau de bord de la personne pour une entité : courriers à traiter, en retard, échéances de la semaine, derniers courriers, mes tâches ; le secrétariat voit aussi la file « à enregistrer » et les courriers sans service. |
| `list_message_templates` | `GET /api/message-templates` | Lecture | Liste les modèles de message d’une entité (accusé de réception, transfert, transmission, pièces complémentaires) en français et en néerlandais, avec les champs permis. |
| `update_message_template` | `PUT /api/message-templates/:id` | Écriture | Modifie le sujet et le texte d’un modèle de message (gestionnaire du registre) ; un champ {{…}} inconnu pour ce modèle est refusé. |
| `reset_message_template` | `DELETE /api/message-templates/:id` | Écriture | Rétablit le texte de départ d’un modèle de message (gestionnaire du registre). |
| `preview_mail_message` | `GET /api/mails/:id/message` | Lecture | Prépare le texte d’un message pour un courrier (code accuse, transfert, transmission ou pieces ; lang fr ou nl) sans l’envoyer : sujet, texte, adresse, état de l’accusé. Registre de l’entité. |
| `get_mail_ack_pdf` | `GET /api/mails/:id/ack.pdf` | Lecture | Rend la lettre d’accusé de réception en PDF (base64) pour un envoi postal. Registre de l’entité. |
| `send_mail_ack` | `POST /api/mails/:id/ack/send` | Écriture | Envoie l’accusé de réception par courriel (channel email, si l’expéditeur a une adresse et que la messagerie est réglée) ou note qu’il a été posté (channel poste). Une seule fois par courrier. Registre de l’entité. |
| `get_mail_settings` | `GET /api/settings/mail` | Lecture | Administrateur : lit les réglages de la messagerie sortante (serveur, port, sécurité, compte, adresse d’expédition) ; le mot de passe n’est jamais rendu. |
| `update_mail_settings` | `PUT /api/settings/mail` | Écriture | Administrateur : modifie les réglages de la messagerie sortante ; un mot de passe vide est conservé. |
| `test_mail_settings` | `POST /api/settings/mail/test` | Écriture | Administrateur : envoie un message d’essai (à l’adresse donnée, sinon à la sienne) pour vérifier la messagerie sortante. |
| `get_security_settings` | `GET /api/settings/security` | Lecture | Administrateur : lit les réglages de sécurité (adresses qui reçoivent les alertes, seuil de refus de connexion, hôtes admis pour les webhooks) et les dix dernières alertes. |
| `update_security_settings` | `PUT /api/settings/security` | Écriture | Administrateur : modifie les adresses qui reçoivent les alertes de sécurité (séparées par des virgules), le seuil de refus de connexion en 15 minutes (3 à 1000) et les hôtes admis pour les webhooks. |
| `test_security_alert` | `POST /api/settings/security/test` | Écriture | Administrateur : envoie une alerte d’essai aux adresses réglées, par la messagerie sortante. |
| `get_mail_transfer_options` | `GET /api/mails/:id/transfer` | Lecture | Registre de l’entité : entités vers lesquelles un courrier peut être transféré, avec leurs types de courrier actifs (libellés seulement) et le type proposé. |
| `transfer_mail` | `POST /api/mails/:id/transfer` | En deux temps | Transfère un courrier adressé à la mauvaise entité au registre de l’autre entité : un numéro est donné dans le registre de destination, le numéro d’origine est annulé avec le motif « transféré », le lien entre les deux est gardé et les pièces sont recopiées. |
| `list_mail_tasks` | `GET /api/mails/:id/tasks` | Lecture | Liste les tâches liées à un courrier que la personne peut lire (auteur, destinataire, consigne, échéance, statut, retard). |
| `create_mail_task` | `POST /api/mails/:id/tasks` | Écriture | Crée une tâche liée à un courrier (registre, membre du service traitant ou agent nommé) pour une personne qui lit ce courrier ; pas pour un pli confidentiel ni un courrier annulé. |
| `list_mail_people` | `GET /api/mails/:id/people` | Lecture | Liste les personnes qui lisent un courrier : à qui confier une tâche, qui mentionner dans un commentaire (scope service : le service traitant et le registre). |
| `list_my_tasks` | `GET /api/tasks` | Lecture | Liste mes tâches (par défaut ouvertes) ou, avec scope created, celles que j’ai créées ; courriers que je lis encore seulement. |
| `complete_task` | `PUT /api/tasks/:id/done` | Écriture | Marque une tâche comme faite (son destinataire, son auteur ou le registre) ; l’auteur en est averti. |
| `cancel_task` | `DELETE /api/tasks/:id` | Écriture | Annule une tâche ouverte (son auteur ou le registre). |
| `list_holidays` | `GET /api/holidays` | Lecture | Liste les jours fériés et de fermeture d’une entité pour une année (calendrier légal belge proposé, modifiable par le gestionnaire). |
| `create_holiday` | `POST /api/holidays` | Écriture | Ajoute un jour férié ou de fermeture à une entité (gestionnaire du registre) ; il s’exclut des délais en jours ouvrables. |
| `delete_holiday` | `DELETE /api/holidays/:id` | Écriture | Retire un jour férié ou de fermeture d’une entité (gestionnaire du registre). |
| `get_deadline_settings` | `GET /api/deadline-settings/:entity_id` | Lecture | Lit les réglages de délais d’une entité : jours de rappel avant l’échéance, escalade au responsable, escalade au secrétariat, report des échéances. |
| `update_deadline_settings` | `PUT /api/deadline-settings/:entity_id` | Écriture | Modifie les réglages de délais d’une entité (gestionnaire du registre) : reminder_days, escalation_days, escalation2_days (0 : désactivée), rollover. |
| `run_reminders` | `POST /api/jobs/reminders` | Écriture | Administrateur : lance maintenant le passage des rappels et escalades d’échéance (il a lieu chaque jour) ; rend le nombre de notifications envoyées par nature. |
| `extend_mail_due` | `PUT /api/mails/:id/due` | Écriture | Prolonge l’échéance d’un courrier avec un motif (registre ou responsable du service traitant) ; la date d’origine reste visible ; jamais en arrière. |
| `list_mail_comments` | `GET /api/mails/:id/comments` | Lecture | Liste les commentaires d’un courrier que la personne peut lire (visibles du service traitant ou de toute l’entité). |
| `add_mail_comment` | `POST /api/mails/:id/comments` | Écriture | Ajoute un commentaire à un courrier, visible du service traitant (scope service) ou de toute l’entité (scope entity) ; il ne se modifie pas. |
| `get_mail_history` | `GET /api/mails/:id/history` | Lecture | Historique complet d’un courrier, du plus récent au plus ancien : enregistrement, attributions, prise en charge, commentaires lisibles, clôtures, réouvertures (et consultations pour le registre). |
| `list_service_members` | `GET /api/services/:id/members` | Lecture | Liste les agents et responsables d’un service (pour nommer un agent) : prénom, nom, rôle. |
| `list_notifications` | `GET /api/notifications` | Lecture | Liste les notifications de la personne connectée (courrier attribué, en copie, renvoyé) ; unread=true pour les non lues. |
| `mark_notifications_read` | `POST /api/notifications/read` | Écriture | Marque comme lues des notifications données (ids), ou toutes les siennes si ids est absent. |
| `list_contacts` | `GET /api/contacts` | Lecture | Liste : contacts visibles par la personne connectée (pagination limit, offset). |
| `get_contact` | `GET /api/contacts/:id` | Lecture | Lit un contact (expéditeur ou destinataire) par son identifiant. |
| `create_contact` | `POST /api/contacts` | Écriture | Crée un contact (expéditeur ou destinataire) au nom de la personne connectée. |
| `update_contact` | `PUT /api/contacts/:id` | Écriture | Modifie un contact (expéditeur ou destinataire). |
| `cancel_contact` | `DELETE /api/contacts/:id` | En deux temps | Annule ou désactive un contact (expéditeur ou destinataire) avec un motif ; rien n'est supprimé. |
| `get_contact_history` | `GET /api/contacts/:id/history` | Lecture | Historique d’un contact : ses courriers entrants et sortants que la personne connectée voit, et, pour une organisation, les personnes qui lui sont reliées. |
| `merge_contacts` | `POST /api/contacts/:id/merge` | En deux temps | Fusionne un contact en doublon (id) dans le contact gardé (into_id), avec un motif : courriers et personnes reliées reportés, doublon désactivé. |
| `batch_mails` | `POST /api/mails/batch` | En deux temps | Traite plusieurs courriers à la fois (1 à 100 identifiants) : attribuer à un service (service_id, motif si le service change), prendre en charge, ou clore (close_reason_id, note facultative). Chaque courrier est contrôlé avec les droits de la personne ; le bilan dit ce qui est fait et pourquoi un courrier est refusé. |
| `set_mail_favorite` | `PUT /api/mails/:id/favorite` | Écriture | Pose (favorite: true) ou retire (false) l’étoile de la personne sur un courrier qu’elle lit ; les favoris se listent avec list_mails et box « favoris ». |
| `list_saved_filters` | `GET /api/saved-filters` | Lecture | Liste les filtres enregistrés de la personne (registre, bannettes, courrier sortant) : nom et paramètres d’adresse de la liste. |
| `create_saved_filter` | `POST /api/saved-filters` | Écriture | Enregistre un filtre de la personne : écran (registre, bannettes, sortant), nom, paramètres d’adresse de la liste (par exemple statut=clos&du=2026-01-01). |
| `delete_saved_filter` | `DELETE /api/saved-filters/:id` | En deux temps | Supprime un filtre enregistré de la personne. |
| `get_gdpr` | `GET /api/gdpr` | Lecture | Lit l’écran RGPD (administrateur ou auditeur) : registre article 30 et droits des personnes en FR et en NL, état de l’AIPD, contact du DPO, durées de conservation par type de courrier, tiers destinataires. |
| `update_gdpr` | `PUT /api/gdpr` | Écriture | Modifie l’écran RGPD (administrateur) : registre article 30 et droits des personnes en FR et en NL, contact du DPO, état et référence de l’AIPD ; durées générales de conservation en années du courrier sortant, du journal et des tickets (null : rien n’est effacé). |
| `update_mail_type_retention` | `PUT /api/gdpr/retention/:id` | Écriture | Règle la durée de conservation (en années, vide si non fixée) et sa référence pour un type de courrier (administrateur) ; appliquée par la tâche de conservation à l’étape 20. |
| `get_intake_settings` | `GET /api/intake` | Lecture | Lit le réglage de la relève (administrateur) : allumée ou non, locataire et application Entra, boîtes partagées et leur entité, dossier des copieurs, durées de doublon et de purge, état de la file ; jamais le secret. |
| `update_intake_settings` | `PUT /api/intake` | Écriture | Modifie le réglage de la relève (administrateur) : boîtes (adresse, entité, nature courrier, transfert ou copieur, dossier de rangement), identifiants Entra, secret (jamais relu), dossier des copieurs, durées. |
| `test_intake` | `POST /api/intake/test` | Écriture | Essaie la connexion à Microsoft Graph et lit le nombre de courriels non lus de chaque boîte réglée (administrateur) ; ne relève rien. |
| `run_intake` | `POST /api/intake/run` | En deux temps | Relève maintenant les boîtes partagées et le dossier des copieurs, range les courriels traités et purge la file échue (administrateur). |
| `list_circuits` | `GET /api/circuits` | Lecture | Liste les circuits de visa (gestionnaire ou administrateur) : entité, type ou service visé, étapes et nombre de courriers en cours. |
| `get_circuit` | `GET /api/circuits/:id` | Lecture | Lit un circuit de visa et ses étapes. |
| `create_circuit` | `POST /api/circuits` | Écriture | Crée un circuit de visa pour un type de courrier, un service ou les deux : étapes visa, prise de connaissance ou validation, confiées à une personne (actor user), au registre ou au responsable du service. |
| `update_circuit` | `PUT /api/circuits/:id` | Écriture | Modifie un circuit ; ses étapes ne changent pas tant qu’un courrier le parcourt. |
| `cancel_circuit` | `DELETE /api/circuits/:id` | En deux temps | Désactive un circuit avec motif ; les courriers en cours vont à leur terme. |
| `act_mail_circuit` | `POST /api/mails/:id/circuit` | Écriture | Étape de circuit en cours sur un courrier, par son acteur : vise, vise_remarque (remarque obligatoire) ou reoriente (remarque obligatoire, circuit interrompu, registre prévenu). |
| `list_proposal_rules` | `GET /api/proposal-rules` | Lecture | Liste les règles de proposition du type et du service (expéditeur, mot de l’objet, boîte de réception), dans leur ordre. |
| `create_proposal_rule` | `POST /api/proposal-rules` | Écriture | Crée une règle de proposition : match_kind sender (sender_contact_id), subject ou mailbox (match_value), avec le type ou le service proposé ; aucune IA. |
| `update_proposal_rule` | `PUT /api/proposal-rules/:id` | Écriture | Modifie une règle de proposition (ordre, correspondance, cible, active). |
| `delete_proposal_rule` | `DELETE /api/proposal-rules/:id` | En deux temps | Supprime une règle de proposition. |
| `propose_type_service` | `GET /api/mails/proposal` | Lecture | Propose le type et le service d’un courrier à enregistrer d’après les règles (expéditeur, objet, boîte) ; la personne confirme ou change. |
| `get_stats` | `GET /api/stats` | Lecture | Statistiques d’une entité sur une période, par service, type, canal, langue ou mois : reçus, envoyés, clôturés, délai moyen, part dans le délai, retards ; des nombres seulement. |
| `export_stats` | `GET /api/stats/export` | Lecture | Exporte les statistiques en fichier Excel (contenu en base64). |
| `get_stats_report` | `GET /api/stats/report` | Lecture | Lit le réglage du rapport trimestriel par courriel (administrateur). |
| `update_stats_report` | `PUT /api/stats/report` | Écriture | Allume ou éteint le rapport trimestriel par courriel aux responsables de service et au registre (administrateur). |
| `send_stats_report` | `POST /api/stats/report/send` | En deux temps | Envoie maintenant le rapport du trimestre écoulé (administrateur ; messagerie réglée). |
| `preview_retention` | `GET /api/gdpr/retention-run/preview` | Lecture | Simule la conservation (administrateur) : nombre de courriers échus par type, de courriers sortants, de tickets et de contacts à anonymiser, de lignes de journal à effacer ; ne change rien. |
| `run_retention` | `POST /api/gdpr/retention-run/run` | En deux temps | Applique maintenant la conservation (administrateur) : anonymise les courriers entrants et sortants échus et les tickets terminés échus, efface leurs fichiers et les lignes de journal échues, anonymise les contacts sans courrier vivant ; inscrit le passage. Irréversible. |
| `list_configuration_transfers` | `GET /api/config-transfer` | Lecture | Liste les 50 derniers exports et imports de la configuration (administrateur) : date, auteur, empreinte du fichier, nombres par section. |
| `export_configuration` | `GET /api/config-transfer/export` | Lecture | Exporte la configuration de l’instance (administrateur) : entités, registres, services, types, motifs de clôture, jours fériés, rappels, modèles, circuits, règles, FAQ locale, paramètres généraux. Jamais un secret, un compte, un contact ni un courrier. |
| `simulate_configuration_import` | `POST /api/config-transfer/simulate` | Lecture | Simule l’import d’un fichier de configuration sans rien écrire (administrateur) : par section, ce qui serait créé, mis à jour, inchangé ou ignoré, avec la raison de chaque refus. |
| `import_configuration` | `POST /api/config-transfer/import` | En deux temps | Importe un fichier de configuration (administrateur) : ajoute et met à jour, ne supprime ni ne désactive rien ; tout ou rien. La première étape simule et montre le bilan. |
| `list_import_runs` | `GET /api/imports` | Lecture | Liste les 50 derniers imports de services ou d’agents (administrateur) : nombres de lignes créées, mises à jour, inchangées, ignorées. |
| `simulate_import` | `POST /api/imports/simulate` | Lecture | Simule un import de services (name_fr, name_nl, parent, entities) ou d’agents (email, first_name, last_name, lang, entity, role, services) sans rien écrire ; rend l’action prévue par ligne et la raison de chaque refus (administrateur). |
| `run_import` | `POST /api/imports/rows` | En deux temps | Importe des services ou des agents (administrateur) : crée et met à jour, ne retire jamais rien ; rejouable sans doublon. Simuler d’abord. |
| `list_webhooks` | `GET /api/webhooks` | Lecture | Liste les webhooks sortants (administrateur) : adresse, événements, entité, dernier résultat. Jamais le secret. |
| `get_webhook` | `GET /api/webhooks/:id` | Lecture | Lit un webhook et l’historique de ses 50 derniers envois (événement, état, code HTTP). |
| `create_webhook` | `POST /api/webhooks` | Écriture | Création d’un webhook : à faire à l’écran « API et connecteurs ». Le secret de signature n’est montré qu’une fois, à une personne, jamais à un assistant ; cet outil refuse toujours. |
| `update_webhook` | `PUT /api/webhooks/:id` | Écriture | Modifie le nom, l’adresse, les événements ou l’activation d’un webhook (administrateur). |
| `cancel_webhook` | `DELETE /api/webhooks/:id` | En deux temps | Retire un webhook (administrateur) : plus rien ne part ; l’historique reste. |
| `test_webhook` | `POST /api/webhooks/:id/test` | Écriture | Envoie un événement d’essai « ping » à un webhook et rend le code HTTP obtenu (administrateur). |
| `list_api_tokens` | `GET /api/api-tokens` | Lecture | Liste les jetons des applications tierces (administrateur) : nom, entité, droits, dernier usage, révocation. Jamais le jeton. |
| `get_api_token` | `GET /api/api-tokens/:id` | Lecture | Lit un jeton d’application et son journal (200 derniers appels : action, code, numéro du courrier). |
| `create_api_token` | `POST /api/api-tokens` | Écriture | Création d’un jeton d’application : à faire à l’écran « API et connecteurs ». Le jeton n’est montré qu’une fois, à une personne, jamais à un assistant ; cet outil refuse toujours. |
| `revoke_api_token` | `DELETE /api/api-tokens/:id` | En deux temps | Révoque le jeton d’une application tierce (administrateur) : ses appels sont refusés aussitôt. Irréversible. |
| `get_mail_links` | `GET /api/mails/:id/links` | Lecture | Lit les liens d’un courrier (autre courrier, dossier BOS, STEGA, SAGA, Population, Finances), les notes laissées par les applications métier et, pour le registre, son inscription à la liste du Collège ou du Bureau permanent. |
| `add_mail_link` | `POST /api/mails/:id/links` | Écriture | Relie un courrier à un autre courrier de la même entité (kind « courrier », reference = son numéro) ou à un dossier d’une application métier (reference, label, url facultative). Registre, service traitant ou agent nommé. |
| `remove_mail_link` | `DELETE /api/mails/:id/links/:linkId` | En deux temps | Retire un lien d’un courrier (le lien reste au journal). |
| `set_mail_college` | `PUT /api/mails/:id/college` | Écriture | Inscrit un courrier à la liste du Collège ou du Bureau permanent, ou met à jour son état (a_soumettre, soumis, retire), la date de séance, la note et la référence du point BOS. Registre de l’entité ; jamais un pli confidentiel. |
| `list_college` | `GET /api/college` | Lecture | Liste les courriers à soumettre au Collège ou au Bureau permanent d’une entité (registre), par date de séance. |
| `export_college` | `GET /api/college/export` | Lecture | Exporte la liste du Collège ou du Bureau permanent en Excel (base64) ; inscrit au journal. |
| `export_contact_data` | `GET /api/contacts/:id/export` | Lecture | Exporte les données d’un contact (droit d’accès) : sa fiche et les courriers entrants et sortants visibles, en Excel (base64) ; inscrit au journal. |
| `list_mail_types` | `GET /api/mail-types` | Lecture | Liste : types de courrier visibles par la personne connectée (pagination limit, offset). |
| `get_mail_type` | `GET /api/mail-types/:id` | Lecture | Lit un type de courrier par son identifiant. |
| `create_mail_type` | `POST /api/mail-types` | Écriture | Crée un type de courrier au nom de la personne connectée. |
| `update_mail_type` | `PUT /api/mail-types/:id` | Écriture | Modifie un type de courrier. |
| `cancel_mail_type` | `DELETE /api/mail-types/:id` | En deux temps | Annule ou désactive un type de courrier avec un motif ; rien n'est supprimé. |
| `list_close_reasons` | `GET /api/close-reasons` | Lecture | Liste : motifs de clôture visibles par la personne connectée (pagination limit, offset). |
| `get_close_reason` | `GET /api/close-reasons/:id` | Lecture | Lit un motif de clôture par son identifiant. |
| `create_close_reason` | `POST /api/close-reasons` | Écriture | Crée un motif de clôture au nom de la personne connectée. |
| `update_close_reason` | `PUT /api/close-reasons/:id` | Écriture | Modifie un motif de clôture. |
| `cancel_close_reason` | `DELETE /api/close-reasons/:id` | En deux temps | Annule ou désactive un motif de clôture avec un motif ; rien n'est supprimé. |
| `list_services` | `GET /api/services` | Lecture | Liste : services destinataires visibles par la personne connectée (pagination limit, offset). |
| `get_service` | `GET /api/services/:id` | Lecture | Lit un service destinataire par son identifiant. |
| `create_service` | `POST /api/services` | Écriture | Crée un service destinataire au nom de la personne connectée. |
| `update_service` | `PUT /api/services/:id` | Écriture | Modifie un service destinataire. |
| `cancel_service` | `DELETE /api/services/:id` | En deux temps | Annule ou désactive un service destinataire avec un motif ; rien n'est supprimé. |
| `list_entities` | `GET /api/entities` | Lecture | Liste : entités visibles par la personne connectée (pagination limit, offset). |
| `get_entity` | `GET /api/entities/:id` | Lecture | Lit une entité (administration, CPAS) par son identifiant. |
| `create_entity` | `POST /api/entities` | Écriture | Crée une entité (administration, CPAS) au nom de la personne connectée. |
| `update_entity` | `PUT /api/entities/:id` | Écriture | Modifie une entité (administration, CPAS). |
| `cancel_entity` | `DELETE /api/entities/:id` | En deux temps | Annule ou désactive une entité (administration, CPAS) ; rien n'est supprimé. |
| `list_registers` | `GET /api/registers` | Lecture | Liste : registres visibles par la personne connectée (pagination limit, offset). |
| `get_register` | `GET /api/registers/:id` | Lecture | Lit un registre (préfixe, nombre de chiffres) par son identifiant. |
| `create_register` | `POST /api/registers` | Écriture | Crée un registre (préfixe, nombre de chiffres) au nom de la personne connectée. |
| `update_register` | `PUT /api/registers/:id` | Écriture | Modifie un registre (préfixe, nombre de chiffres). |
| `cancel_register` | `DELETE /api/registers/:id` | En deux temps | Annule ou désactive un registre (préfixe, nombre de chiffres) ; rien n'est supprimé. |
| `list_pieces` | `GET /api/pieces` | Lecture | Liste la file « À enregistrer » d’une entité (statut a_enregistrer par défaut, ou rejetee) ou les pièces d’un courrier (mail_id). |
| `get_piece` | `GET /api/pieces/:id` | Lecture | Lit la description d’une pièce (nom, type vérifié, taille, empreinte), sans son contenu. |
| `read_piece_content` | `GET /api/pieces/:id/contenu` | Lecture | Lit le contenu d’une pièce en base64, seulement à la demande explicite de la personne ; la lecture est inscrite au journal des consultations. |
| `create_piece` | `POST /api/pieces` | Écriture | Dépose un fichier PDF, JPEG ou PNG (base64) dans la file d’une entité (entity_id) ou l’ajoute à un courrier enregistré (mail_id). |
| `update_piece` | `PUT /api/pieces/:id` | Écriture | Modifie le nom affiché ou l’ordre d’une pièce ; le fichier ne change pas. |
| `reject_piece` | `DELETE /api/pieces/:id` | En deux temps | Rejette avec un motif une pièce de la file « À enregistrer » ; rien n’est supprimé. |
| `list_consultations` | `GET /api/consultations` | Lecture | Liste le journal des consultations (auditeur de l’entité) : qui a ouvert quelle fiche ou quelle pièce, et quand. |
| `get_settings` | `GET /api/settings` | Lecture | Lit les paramètres modifiables de l’instance (administrateur). |
| `update_settings` | `PUT /api/settings` | Écriture | Modifie les paramètres de l’instance : taille maximale d’un fichier, taille maximale d’une lecture par un assistant (administrateur). |
| `list_tickets_to_handle` | `GET /api/tickets/to-handle` | Lecture | Liste les tickets ouverts de cette application que la personne connectée peut traiter, avec leur contexte (écran, version, dernière erreur). |
| `list_tickets` | `GET /api/tickets` | Lecture | Liste les tickets visibles : les siens et ceux des files que la personne traite, dans son entité pour la file métier (filtres status, type, queue, open_only, mine, q). |
| `ticket_stats` | `GET /api/tickets/stats` | Lecture | Compteurs de pilotage des tickets (traitants). |
| `get_ticket` | `GET /api/tickets/:id` | Lecture | Lit un ticket et son fil d'échanges. |
| `get_ticket_screenshot` | `GET /api/tickets/:id/screenshot` | Lecture | Rend la capture jointe au ticket (data URL). |
| `create_ticket` | `POST /api/tickets` | Écriture | Crée un ticket au nom de la personne connectée. |
| `update_ticket` | `PUT /api/tickets/:id` | Écriture | Modifie un ticket (contenu par le demandeur tant que nouveau, traitement par le traitant). |
| `change_ticket_status` | `POST /api/tickets/:id/status` | En deux temps | Change le statut d’un ticket selon les transitions permises, avec motif si requis. |
| `add_ticket_message` | `POST /api/tickets/:id/messages` | Écriture | Ajoute un message ou une note interne au fil d'un ticket. |
| `list_faq` | `GET /api/faq` | Lecture | Liste les questions de la FAQ locale. |
| `get_faq` | `GET /api/faq/:id` | Lecture | Lit une question de la FAQ locale. |
| `create_faq` | `POST /api/faq` | Écriture | Ajoute une question à la FAQ locale (administrateur ou gestionnaire du registre). |
| `update_faq` | `PUT /api/faq/:id` | Écriture | Modifie une question de la FAQ locale (administrateur ou gestionnaire du registre). |
| `deactivate_faq` | `DELETE /api/faq/:id` | En deux temps | Retire une question de la FAQ locale (désactivation). |
| `get_ticket_settings` | `GET /api/settings/tickets` | Lecture | Lit les réglages des tickets : délais ITIL par priorité, délai de réouverture, rôles de chaque file (administrateur). |
| `update_ticket_settings` | `PUT /api/settings/tickets` | Écriture | Modifie les réglages des tickets (administrateur) ; le changement s’inscrit au journal. |
| `list_users` | `GET /api/users` | Lecture | Liste les comptes (administrateur). |
| `get_user` | `GET /api/users/:id` | Lecture | Lit un compte (le sien, ou tout compte pour l'administrateur). |
| `create_user` | `POST /api/users` | Écriture | Crée un compte : mot de passe généré (rendu une fois) ou encodé, changement imposé en option (administrateur). |
| `update_user` | `PUT /api/users/:id` | Écriture | Modifie un compte (administrateur). |
| `deactivate_user` | `DELETE /api/users/:id` | En deux temps | Désactive un compte et ferme ses sessions (administrateur). |

## Invites métier

| Invite | Titre | Arguments |
| --- | --- | --- |
| `courriers_en_retard` | Mes courriers en retard | Aucun |
| `resumer_courrier` | Résumer un courrier | `numero` (obligatoire) |
| `preparer_reponse` | Préparer une réponse | `numero` (obligatoire), `langue` (facultatif) |
| `courriers_a_viser` | Courriers qui attendent mon visa | Aucun |
| `chiffres_du_trimestre` | Chiffres du trimestre | `entite` (obligatoire) |

## Paramètres

Paramètres gardés en base (`app_settings`), avec leur défaut. Un secret est chiffré et n'est jamais renvoyé.

| Clé | Défaut | Secret |
| --- | --- | --- |
| `auth.client_id` | vide | Non |
| `auth.client_secret` | vide | Oui |
| `auth.domains` | vide | Non |
| `auth.mode` | `local` | Non |
| `auth.public_url` | vide | Non |
| `auth.tenant` | vide | Non |
| `gdpr.aipd_ref` | vide | Non |
| `gdpr.aipd_status` | `a_faire` | Non |
| `gdpr.dpo_contact` | vide | Non |
| `gdpr.register_fr` | vide | Non |
| `gdpr.register_nl` | vide | Non |
| `gdpr.rights_fr` | vide | Non |
| `gdpr.rights_nl` | vide | Non |
| `intake.client_id` | vide | Non |
| `intake.client_secret` | vide | Oui |
| `intake.dedup_days` | `30` | Non |
| `intake.depot_enabled` | `0` | Non |
| `intake.enabled` | `0` | Non |
| `intake.last_purge` | vide | Non |
| `intake.mailboxes` | `[]` | Non |
| `intake.purge_days` | `31` | Non |
| `intake.tenant_id` | vide | Non |
| `mail.from_address` | vide | Non |
| `mail.from_name` | vide | Non |
| `mail.smtp_host` | vide | Non |
| `mail.smtp_password` | vide | Oui |
| `mail.smtp_port` | `587` | Non |
| `mail.smtp_secure` | `starttls` | Non |
| `mail.smtp_user` | vide | Non |
| `mail.transport` | `aucun` | Non |
| `retention.journal_years` | vide | Non |
| `retention.last_run` | vide | Non |
| `retention.outgoing_years` | vide | Non |
| `retention.tickets_years` | vide | Non |
| `security.alert_emails` | vide | Non |
| `security.login_fail_threshold` | `10` | Non |
| `stats.last_quarter` | vide | Non |
| `stats.quarterly_report` | `0` | Non |
| `tickets.business_roles` | `gestionnaire` | Non |
| `tickets.it_roles` | `admin` | Non |
| `tickets.reopen_days` | `14` | Non |
| `tickets.sla_json` | `{"P1":[1,8],"P2":[4,24],"P3":[8,72],"P4":[24,240]}` | Non |
| `webhooks.allowed_hosts` | vide | Non |

## Défauts de l'instance

Valeurs de `backend/config/instance.defaut.json`, que les paramètres en base remplacent.

| Clé | Défaut |
| --- | --- |
| `app.name_fr` | `Courrier` |
| `app.name_nl` | `Briefwisseling` |
| `app.organisation_fr` | `Pouvoir local` |
| `app.organisation_nl` | `Lokaal bestuur` |
| `app.default_lang` | `fr` |
| `app.support_contact` | `Service IT` |
| `app.timezone` | `Europe/Brussels` |
| `theme.primary` | `#006265` |
| `theme.menu_bg` | `#005254` |
| `theme.primary_text_dark` | `#5fb8ad` |
| `theme.selection` | `#ADD4CC` |
| `theme.selection_dark` | `#285450` |
| `theme.login_gradient_end` | `#1e4a1c` |
| `pieces.max_mb` | `50` |
| `pieces.mcp_read_max_mb` | `5` |

## Variables du fichier .env

Noms lus dans `.env.example`. Les valeurs se posent sur le serveur, jamais dans le dépôt.

`APP_NAME`, `HTTPS_PORT`, `HTTP_PORT`, `PUBLIC_HOST`, `APP_ENVIRONMENT`, `JWT_SECRET`, `CONFIG_ENC_KEY`, `DB_ENGINE`, `COMPOSE_PROFILES`, `PG_PASSWORD`, `LOGIN_RATE_MAX`
