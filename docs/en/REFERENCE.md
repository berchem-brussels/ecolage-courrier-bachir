# Generated reference, version 0.11.6

This file is written by `npm run docs:reference` (in `backend/`) from the code. It is not edited by hand: a test compares its content with what the code produces.

## Figures

| | |
| --- | --- |
| API routes (`/api/…`) | 228 |
| OAuth discovery addresses (`/.well-known/…`) | 3 |
| Open routes (no session), in a written list | 11 |
| MCP connector tools | 193 |
| Exposed tools (a two-step tool exposes two) | 218 |
| Business prompts | 5 |
| Migrations | 26 |
| Tables | 66 |

## Migrations

`001_noyau`, `002_entites_registres`, `003_referentiels`, `004_courrier_entrant`, `005_pieces_consultations`, `006_connexion_microsoft`, `007_tickets`, `008_faq_locale`, `009_attribution`, `010_traitement`, `011_confidentialite`, `012_delais`, `013_contact_accuse`, `014_dates_suppleances`, `015_sortant`, `016_demande_enregistrement`, `017_sortant_document`, `018_notif_courriel`, `019_contacts_liens`, `020_favoris_rgpd`, `021_releve_circuits_conservation`, `022_import_webhooks_oauth`, `023_note_conservation_configuration`, `024_transfert_alertes`, `025_menu_parcours`, `026_ordre_registre`

## Tables

Tables present after all migrations, in alphabetical order.

`anonymisation_runs`, `api_token_calls`, `api_tokens`, `app_settings`, `audit_log`, `auth_pending`, `circuit_steps`, `circuits`, `close_reasons`, `config_transfers`, `consultations`, `contacts`, `entities`, `entity_deadline_settings`, `help_faq`, `holiday_years`, `holidays`, `import_runs`, `inbound_emails`, `letter_templates`, `mail_acting`, `mail_app_notes`, `mail_attributions`, `mail_circuit_events`, `mail_circuits`, `mail_college`, `mail_comments`, `mail_confidentiality_changes`, `mail_copies`, `mail_date_changes`, `mail_designees`, `mail_due_changes`, `mail_events`, `mail_favorites`, `mail_links`, `mail_tasks`, `mail_types`, `mails`, `message_templates`, `notifications`, `oauth_clients`, `oauth_codes`, `oauth_tokens`, `org_service_entities`, `org_services`, `outgoing_documents`, `outgoing_events`, `outgoing_mails`, `outgoing_settings`, `pieces`, `proposal_rules`, `register_counters`, `registers`, `reminder_log`, `saved_filters`, `schema_migrations`, `security_alerts`, `sessions`, `substitutions`, `ticket_messages`, `tickets`, `user_roles`, `user_services`, `users`, `webhook_deliveries`, `webhooks`

## API routes

"Open": the route answers without a session; all others require a session, except `/api/mcp` (session or OAuth token) and `/api/integration` (application token).

| Method | Path | Access |
| --- | --- | --- |
| GET | `/.well-known/oauth-authorization-server` | Open |
| GET | `/.well-known/oauth-protected-resource` | Open |
| GET | `/.well-known/oauth-protected-resource/api/mcp` | Open |
| GET | `/api/api-tokens` | Session |
| POST | `/api/api-tokens` | Session |
| DELETE | `/api/api-tokens/:id` | Session |
| GET | `/api/api-tokens/:id` | Session |
| GET | `/api/auth/callback` | Open |
| GET | `/api/auth/config` | Open |
| POST | `/api/auth/login` | Open |
| POST | `/api/auth/logout` | Session |
| GET | `/api/auth/me` | Session |
| PUT | `/api/auth/password` | Session |
| PUT | `/api/auth/preferences` | Session |
| GET | `/api/auth/release-notes` | Session |
| POST | `/api/auth/release-notes/seen` | Session |
| GET | `/api/auth/sso/start` | Open |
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
| GET | `/api/health` | Open |
| GET | `/api/holidays` | Session |
| POST | `/api/holidays` | Session |
| DELETE | `/api/holidays/:id` | Session |
| GET | `/api/imports` | Session |
| POST | `/api/imports/:resource/analyse` | Session |
| POST | `/api/imports/:resource/run` | Session |
| GET | `/api/imports/:resource/template` | Session |
| POST | `/api/imports/rows` | Session |
| POST | `/api/imports/simulate` | Session |
| POST | `/api/install` | Open |
| GET | `/api/intake` | Session |
| PUT | `/api/intake` | Session |
| POST | `/api/intake/run` | Session |
| POST | `/api/intake/test` | Session |
| GET | `/api/integration/mails/:number` | Application token |
| POST | `/api/integration/mails/:number/comments` | Application token |
| POST | `/api/integration/mails/:number/links` | Application token |
| POST | `/api/integration/mails/:number/treated` | Application token |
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
| POST | `/api/mcp` | Session or OAuth token |
| GET | `/api/message-templates` | Session |
| DELETE | `/api/message-templates/:id` | Session |
| PUT | `/api/message-templates/:id` | Session |
| GET | `/api/notifications` | Session |
| POST | `/api/notifications/read` | Session |
| GET | `/api/oauth/authorize` | Open |
| GET | `/api/oauth/consent` | Session |
| POST | `/api/oauth/consent` | Session |
| GET | `/api/oauth/grants` | Session |
| DELETE | `/api/oauth/grants/:clientId` | Session |
| GET | `/api/oauth/grants/all` | Session |
| DELETE | `/api/oauth/grants/all/:clientId/:userId` | Session |
| POST | `/api/oauth/register` | Open |
| POST | `/api/oauth/token` | Open |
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
| GET | `/api/settings/public` | Open |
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
| GET | `/api/version` | Open |
| GET | `/api/webhooks` | Session |
| POST | `/api/webhooks` | Session |
| DELETE | `/api/webhooks/:id` | Session |
| GET | `/api/webhooks/:id` | Session |
| PUT | `/api/webhooks/:id` | Session |
| POST | `/api/webhooks/:id/test` | Session |

## MCP connector tools

A "two-step" tool is exposed as `prepare_<nom>` then `confirm_<nom>`: the first describes the action and returns a five-minute token, the second executes it.

| Tool | Matching route | Kind |
| --- | --- | --- |
| `list_mails` | `GET /api/mails` | Read |
| `get_mail` | `GET /api/mails/:id` | Read |
| `create_mail` | `POST /api/mails` | Write |
| `update_mail` | `PUT /api/mails/:id` | Write |
| `cancel_mail` | `DELETE /api/mails/:id` | Two-step |
| `get_mail_counts` | `GET /api/mails/counts` | Read |
| `attribute_mail` | `PUT /api/mails/:id/attribution` | Write |
| `set_mail_agent` | `PUT /api/mails/:id/agent` | Write |
| `return_mail` | `POST /api/mails/:id/return` | Write |
| `take_mail` | `POST /api/mails/:id/take` | Write |
| `close_mail` | `POST /api/mails/:id/close` | Write |
| `reopen_mail` | `POST /api/mails/:id/reopen` | Write |
| `set_mail_confidentiality` | `PUT /api/mails/:id/confidentiality` | Write |
| `handover_mail` | `POST /api/mails/:id/handover` | Write |
| `request_full_registration` | `POST /api/mails/:id/full-request` | Write |
| `list_designable_users` | `GET /api/mails/designable-users` | Read |
| `search_mails` | `GET /api/search` | Read |
| `export_mails` | `GET /api/mails/export` | Read |
| `correct_received_date` | `PUT /api/mails/:id/received-date` | Write |
| `list_outgoing` | `GET /api/outgoing` | Read |
| `create_outgoing` | `POST /api/outgoing` | Write |
| `get_outgoing` | `GET /api/outgoing/:id` | Read |
| `update_outgoing` | `PUT /api/outgoing/:id` | Write |
| `submit_outgoing` | `POST /api/outgoing/:id/submit` | Write |
| `validate_outgoing` | `POST /api/outgoing/:id/validate` | Write |
| `return_outgoing` | `POST /api/outgoing/:id/return` | Write |
| `abandon_outgoing` | `POST /api/outgoing/:id/abandon` | Write |
| `send_outgoing` | `POST /api/outgoing/:id/send` | Write |
| `get_outgoing_pdf` | `GET /api/outgoing/:id/pdf` | Read |
| `deposit_outgoing_document` | `POST /api/outgoing/:id/document` | Write |
| `read_outgoing_document` | `GET /api/outgoing/:id/document` | Read |
| `get_outgoing_batch` | `GET /api/outgoing/batch` | Read |
| `get_outgoing_batch_letters` | `GET /api/outgoing/batch/letters` | Read |
| `get_outgoing_deposit_list` | `GET /api/outgoing/batch/deposit-list` | Read |
| `send_outgoing_batch` | `POST /api/outgoing/batch/send` | Write |
| `list_letter_templates` | `GET /api/letter-templates` | Read |
| `update_letter_template` | `PUT /api/letter-templates/:entity_id/:lang` | Write |
| `get_outgoing_settings` | `GET /api/outgoing-settings/:entity_id` | Read |
| `update_outgoing_settings` | `PUT /api/outgoing-settings/:entity_id` | Write |
| `list_substitutions` | `GET /api/substitutions` | Read |
| `list_substitute_candidates` | `GET /api/substitutions/candidates` | Read |
| `create_substitution` | `POST /api/substitutions` | Write |
| `cancel_substitution` | `DELETE /api/substitutions/:id` | Write |
| `get_dashboard` | `GET /api/dashboard` | Read |
| `list_message_templates` | `GET /api/message-templates` | Read |
| `update_message_template` | `PUT /api/message-templates/:id` | Write |
| `reset_message_template` | `DELETE /api/message-templates/:id` | Write |
| `preview_mail_message` | `GET /api/mails/:id/message` | Read |
| `get_mail_ack_pdf` | `GET /api/mails/:id/ack.pdf` | Read |
| `send_mail_ack` | `POST /api/mails/:id/ack/send` | Write |
| `get_mail_settings` | `GET /api/settings/mail` | Read |
| `update_mail_settings` | `PUT /api/settings/mail` | Write |
| `test_mail_settings` | `POST /api/settings/mail/test` | Write |
| `get_security_settings` | `GET /api/settings/security` | Read |
| `update_security_settings` | `PUT /api/settings/security` | Write |
| `test_security_alert` | `POST /api/settings/security/test` | Write |
| `get_mail_transfer_options` | `GET /api/mails/:id/transfer` | Read |
| `transfer_mail` | `POST /api/mails/:id/transfer` | Two-step |
| `list_mail_tasks` | `GET /api/mails/:id/tasks` | Read |
| `create_mail_task` | `POST /api/mails/:id/tasks` | Write |
| `list_mail_people` | `GET /api/mails/:id/people` | Read |
| `list_my_tasks` | `GET /api/tasks` | Read |
| `complete_task` | `PUT /api/tasks/:id/done` | Write |
| `cancel_task` | `DELETE /api/tasks/:id` | Write |
| `list_holidays` | `GET /api/holidays` | Read |
| `create_holiday` | `POST /api/holidays` | Write |
| `delete_holiday` | `DELETE /api/holidays/:id` | Write |
| `get_deadline_settings` | `GET /api/deadline-settings/:entity_id` | Read |
| `update_deadline_settings` | `PUT /api/deadline-settings/:entity_id` | Write |
| `run_reminders` | `POST /api/jobs/reminders` | Write |
| `extend_mail_due` | `PUT /api/mails/:id/due` | Write |
| `list_mail_comments` | `GET /api/mails/:id/comments` | Read |
| `add_mail_comment` | `POST /api/mails/:id/comments` | Write |
| `get_mail_history` | `GET /api/mails/:id/history` | Read |
| `list_service_members` | `GET /api/services/:id/members` | Read |
| `list_notifications` | `GET /api/notifications` | Read |
| `mark_notifications_read` | `POST /api/notifications/read` | Write |
| `list_contacts` | `GET /api/contacts` | Read |
| `get_contact` | `GET /api/contacts/:id` | Read |
| `create_contact` | `POST /api/contacts` | Write |
| `update_contact` | `PUT /api/contacts/:id` | Write |
| `cancel_contact` | `DELETE /api/contacts/:id` | Two-step |
| `get_contact_history` | `GET /api/contacts/:id/history` | Read |
| `merge_contacts` | `POST /api/contacts/:id/merge` | Two-step |
| `batch_mails` | `POST /api/mails/batch` | Two-step |
| `set_mail_favorite` | `PUT /api/mails/:id/favorite` | Write |
| `list_saved_filters` | `GET /api/saved-filters` | Read |
| `create_saved_filter` | `POST /api/saved-filters` | Write |
| `delete_saved_filter` | `DELETE /api/saved-filters/:id` | Two-step |
| `get_gdpr` | `GET /api/gdpr` | Read |
| `update_gdpr` | `PUT /api/gdpr` | Write |
| `update_mail_type_retention` | `PUT /api/gdpr/retention/:id` | Write |
| `get_intake_settings` | `GET /api/intake` | Read |
| `update_intake_settings` | `PUT /api/intake` | Write |
| `test_intake` | `POST /api/intake/test` | Write |
| `run_intake` | `POST /api/intake/run` | Two-step |
| `list_circuits` | `GET /api/circuits` | Read |
| `get_circuit` | `GET /api/circuits/:id` | Read |
| `create_circuit` | `POST /api/circuits` | Write |
| `update_circuit` | `PUT /api/circuits/:id` | Write |
| `cancel_circuit` | `DELETE /api/circuits/:id` | Two-step |
| `act_mail_circuit` | `POST /api/mails/:id/circuit` | Write |
| `list_proposal_rules` | `GET /api/proposal-rules` | Read |
| `create_proposal_rule` | `POST /api/proposal-rules` | Write |
| `update_proposal_rule` | `PUT /api/proposal-rules/:id` | Write |
| `delete_proposal_rule` | `DELETE /api/proposal-rules/:id` | Two-step |
| `propose_type_service` | `GET /api/mails/proposal` | Read |
| `get_stats` | `GET /api/stats` | Read |
| `export_stats` | `GET /api/stats/export` | Read |
| `get_stats_report` | `GET /api/stats/report` | Read |
| `update_stats_report` | `PUT /api/stats/report` | Write |
| `send_stats_report` | `POST /api/stats/report/send` | Two-step |
| `preview_retention` | `GET /api/gdpr/retention-run/preview` | Read |
| `run_retention` | `POST /api/gdpr/retention-run/run` | Two-step |
| `list_configuration_transfers` | `GET /api/config-transfer` | Read |
| `export_configuration` | `GET /api/config-transfer/export` | Read |
| `simulate_configuration_import` | `POST /api/config-transfer/simulate` | Read |
| `import_configuration` | `POST /api/config-transfer/import` | Two-step |
| `list_import_runs` | `GET /api/imports` | Read |
| `simulate_import` | `POST /api/imports/simulate` | Read |
| `run_import` | `POST /api/imports/rows` | Two-step |
| `list_webhooks` | `GET /api/webhooks` | Read |
| `get_webhook` | `GET /api/webhooks/:id` | Read |
| `create_webhook` | `POST /api/webhooks` | Write |
| `update_webhook` | `PUT /api/webhooks/:id` | Write |
| `cancel_webhook` | `DELETE /api/webhooks/:id` | Two-step |
| `test_webhook` | `POST /api/webhooks/:id/test` | Write |
| `list_api_tokens` | `GET /api/api-tokens` | Read |
| `get_api_token` | `GET /api/api-tokens/:id` | Read |
| `create_api_token` | `POST /api/api-tokens` | Write |
| `revoke_api_token` | `DELETE /api/api-tokens/:id` | Two-step |
| `get_mail_links` | `GET /api/mails/:id/links` | Read |
| `add_mail_link` | `POST /api/mails/:id/links` | Write |
| `remove_mail_link` | `DELETE /api/mails/:id/links/:linkId` | Two-step |
| `set_mail_college` | `PUT /api/mails/:id/college` | Write |
| `list_college` | `GET /api/college` | Read |
| `export_college` | `GET /api/college/export` | Read |
| `export_contact_data` | `GET /api/contacts/:id/export` | Read |
| `list_mail_types` | `GET /api/mail-types` | Read |
| `get_mail_type` | `GET /api/mail-types/:id` | Read |
| `create_mail_type` | `POST /api/mail-types` | Write |
| `update_mail_type` | `PUT /api/mail-types/:id` | Write |
| `cancel_mail_type` | `DELETE /api/mail-types/:id` | Two-step |
| `list_close_reasons` | `GET /api/close-reasons` | Read |
| `get_close_reason` | `GET /api/close-reasons/:id` | Read |
| `create_close_reason` | `POST /api/close-reasons` | Write |
| `update_close_reason` | `PUT /api/close-reasons/:id` | Write |
| `cancel_close_reason` | `DELETE /api/close-reasons/:id` | Two-step |
| `list_services` | `GET /api/services` | Read |
| `get_service` | `GET /api/services/:id` | Read |
| `create_service` | `POST /api/services` | Write |
| `update_service` | `PUT /api/services/:id` | Write |
| `cancel_service` | `DELETE /api/services/:id` | Two-step |
| `list_entities` | `GET /api/entities` | Read |
| `get_entity` | `GET /api/entities/:id` | Read |
| `create_entity` | `POST /api/entities` | Write |
| `update_entity` | `PUT /api/entities/:id` | Write |
| `cancel_entity` | `DELETE /api/entities/:id` | Two-step |
| `list_registers` | `GET /api/registers` | Read |
| `get_register` | `GET /api/registers/:id` | Read |
| `create_register` | `POST /api/registers` | Write |
| `update_register` | `PUT /api/registers/:id` | Write |
| `cancel_register` | `DELETE /api/registers/:id` | Two-step |
| `list_pieces` | `GET /api/pieces` | Read |
| `get_piece` | `GET /api/pieces/:id` | Read |
| `read_piece_content` | `GET /api/pieces/:id/contenu` | Read |
| `create_piece` | `POST /api/pieces` | Write |
| `update_piece` | `PUT /api/pieces/:id` | Write |
| `reject_piece` | `DELETE /api/pieces/:id` | Two-step |
| `list_consultations` | `GET /api/consultations` | Read |
| `get_settings` | `GET /api/settings` | Read |
| `update_settings` | `PUT /api/settings` | Write |
| `list_tickets_to_handle` | `GET /api/tickets/to-handle` | Read |
| `list_tickets` | `GET /api/tickets` | Read |
| `ticket_stats` | `GET /api/tickets/stats` | Read |
| `get_ticket` | `GET /api/tickets/:id` | Read |
| `get_ticket_screenshot` | `GET /api/tickets/:id/screenshot` | Read |
| `create_ticket` | `POST /api/tickets` | Write |
| `update_ticket` | `PUT /api/tickets/:id` | Write |
| `change_ticket_status` | `POST /api/tickets/:id/status` | Two-step |
| `add_ticket_message` | `POST /api/tickets/:id/messages` | Write |
| `list_faq` | `GET /api/faq` | Read |
| `get_faq` | `GET /api/faq/:id` | Read |
| `create_faq` | `POST /api/faq` | Write |
| `update_faq` | `PUT /api/faq/:id` | Write |
| `deactivate_faq` | `DELETE /api/faq/:id` | Two-step |
| `get_ticket_settings` | `GET /api/settings/tickets` | Read |
| `update_ticket_settings` | `PUT /api/settings/tickets` | Write |
| `list_users` | `GET /api/users` | Read |
| `get_user` | `GET /api/users/:id` | Read |
| `create_user` | `POST /api/users` | Write |
| `update_user` | `PUT /api/users/:id` | Write |
| `deactivate_user` | `DELETE /api/users/:id` | Two-step |

## Business prompts

| Prompt | Title | Arguments |
| --- | --- | --- |
| `courriers_en_retard` | Mes courriers en retard | None |
| `resumer_courrier` | Résumer un courrier | `numero` (required) |
| `preparer_reponse` | Préparer une réponse | `numero` (required), `langue` (optional) |
| `courriers_a_viser` | Courriers qui attendent mon visa | None |
| `chiffres_du_trimestre` | Chiffres du trimestre | `entite` (required) |

## Parameters

Parameters kept in the database (`app_settings`), with their default. A secret is encrypted and never returned.

| Key | Default | Secret |
| --- | --- | --- |
| `auth.client_id` | empty | No |
| `auth.client_secret` | empty | Yes |
| `auth.domains` | empty | No |
| `auth.mode` | `local` | No |
| `auth.public_url` | empty | No |
| `auth.tenant` | empty | No |
| `gdpr.aipd_ref` | empty | No |
| `gdpr.aipd_status` | `a_faire` | No |
| `gdpr.dpo_contact` | empty | No |
| `gdpr.register_fr` | empty | No |
| `gdpr.register_nl` | empty | No |
| `gdpr.rights_fr` | empty | No |
| `gdpr.rights_nl` | empty | No |
| `intake.client_id` | empty | No |
| `intake.client_secret` | empty | Yes |
| `intake.dedup_days` | `30` | No |
| `intake.depot_enabled` | `0` | No |
| `intake.enabled` | `0` | No |
| `intake.last_purge` | empty | No |
| `intake.mailboxes` | `[]` | No |
| `intake.purge_days` | `31` | No |
| `intake.tenant_id` | empty | No |
| `mail.from_address` | empty | No |
| `mail.from_name` | empty | No |
| `mail.smtp_host` | empty | No |
| `mail.smtp_password` | empty | Yes |
| `mail.smtp_port` | `587` | No |
| `mail.smtp_secure` | `starttls` | No |
| `mail.smtp_user` | empty | No |
| `mail.transport` | `aucun` | No |
| `retention.journal_years` | empty | No |
| `retention.last_run` | empty | No |
| `retention.outgoing_years` | empty | No |
| `retention.tickets_years` | empty | No |
| `security.alert_emails` | empty | No |
| `security.login_fail_threshold` | `10` | No |
| `stats.last_quarter` | empty | No |
| `stats.quarterly_report` | `0` | No |
| `tickets.business_roles` | `gestionnaire` | No |
| `tickets.it_roles` | `admin` | No |
| `tickets.reopen_days` | `14` | No |
| `tickets.sla_json` | `{"P1":[1,8],"P2":[4,24],"P3":[8,72],"P4":[24,240]}` | No |
| `webhooks.allowed_hosts` | empty | No |

## Instance defaults

Values of `backend/config/instance.defaut.json`, which the parameters in the database replace.

| Key | Default |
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

## Variables of the .env file

Names read from `.env.example`. Values are set on the server, never in the repository.

`APP_NAME`, `HTTPS_PORT`, `HTTP_PORT`, `PUBLIC_HOST`, `APP_ENVIRONMENT`, `JWT_SECRET`, `CONFIG_ENC_KEY`, `DB_ENGINE`, `COMPOSE_PROFILES`, `PG_PASSWORD`, `LOGIN_RATE_MAX`
