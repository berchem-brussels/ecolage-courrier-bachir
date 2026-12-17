# Gegenereerde referentie, versie 0.11.6

Dit bestand wordt door `npm run docs:reference` (in `backend/`) uit de code geschreven. Het wordt niet met de hand gewijzigd: een test vergelijkt de inhoud met wat de code voortbrengt.

## Cijfers

| | |
| --- | --- |
| Routes van de API (`/api/…`) | 228 |
| OAuth-ontdekkingsadressen (`/.well-known/…`) | 3 |
| Vrije routes (zonder sessie), in een geschreven lijst | 11 |
| Tools van de MCP-connector | 193 |
| Aangeboden tools (een tool in twee stappen biedt er twee aan) | 218 |
| Vakprompts | 5 |
| Migraties | 26 |
| Tabellen | 66 |

## Migraties

`001_noyau`, `002_entites_registres`, `003_referentiels`, `004_courrier_entrant`, `005_pieces_consultations`, `006_connexion_microsoft`, `007_tickets`, `008_faq_locale`, `009_attribution`, `010_traitement`, `011_confidentialite`, `012_delais`, `013_contact_accuse`, `014_dates_suppleances`, `015_sortant`, `016_demande_enregistrement`, `017_sortant_document`, `018_notif_courriel`, `019_contacts_liens`, `020_favoris_rgpd`, `021_releve_circuits_conservation`, `022_import_webhooks_oauth`, `023_note_conservation_configuration`, `024_transfert_alertes`, `025_menu_parcours`, `026_ordre_registre`

## Tabellen

Tabellen die na alle migraties bestaan, in alfabetische volgorde.

`anonymisation_runs`, `api_token_calls`, `api_tokens`, `app_settings`, `audit_log`, `auth_pending`, `circuit_steps`, `circuits`, `close_reasons`, `config_transfers`, `consultations`, `contacts`, `entities`, `entity_deadline_settings`, `help_faq`, `holiday_years`, `holidays`, `import_runs`, `inbound_emails`, `letter_templates`, `mail_acting`, `mail_app_notes`, `mail_attributions`, `mail_circuit_events`, `mail_circuits`, `mail_college`, `mail_comments`, `mail_confidentiality_changes`, `mail_copies`, `mail_date_changes`, `mail_designees`, `mail_due_changes`, `mail_events`, `mail_favorites`, `mail_links`, `mail_tasks`, `mail_types`, `mails`, `message_templates`, `notifications`, `oauth_clients`, `oauth_codes`, `oauth_tokens`, `org_service_entities`, `org_services`, `outgoing_documents`, `outgoing_events`, `outgoing_mails`, `outgoing_settings`, `pieces`, `proposal_rules`, `register_counters`, `registers`, `reminder_log`, `saved_filters`, `schema_migrations`, `security_alerts`, `sessions`, `substitutions`, `ticket_messages`, `tickets`, `user_roles`, `user_services`, `users`, `webhook_deliveries`, `webhooks`

## Routes van de API

"Vrij": de route antwoordt zonder sessie; alle andere vereisen een sessie, behalve `/api/mcp` (sessie of OAuth-token) en `/api/integration` (toepassingstoken).

| Methode | Pad | Toegang |
| --- | --- | --- |
| GET | `/.well-known/oauth-authorization-server` | Vrij |
| GET | `/.well-known/oauth-protected-resource` | Vrij |
| GET | `/.well-known/oauth-protected-resource/api/mcp` | Vrij |
| GET | `/api/api-tokens` | Sessie |
| POST | `/api/api-tokens` | Sessie |
| DELETE | `/api/api-tokens/:id` | Sessie |
| GET | `/api/api-tokens/:id` | Sessie |
| GET | `/api/auth/callback` | Vrij |
| GET | `/api/auth/config` | Vrij |
| POST | `/api/auth/login` | Vrij |
| POST | `/api/auth/logout` | Sessie |
| GET | `/api/auth/me` | Sessie |
| PUT | `/api/auth/password` | Sessie |
| PUT | `/api/auth/preferences` | Sessie |
| GET | `/api/auth/release-notes` | Sessie |
| POST | `/api/auth/release-notes/seen` | Sessie |
| GET | `/api/auth/sso/start` | Vrij |
| GET | `/api/circuits` | Sessie |
| POST | `/api/circuits` | Sessie |
| DELETE | `/api/circuits/:id` | Sessie |
| GET | `/api/circuits/:id` | Sessie |
| PUT | `/api/circuits/:id` | Sessie |
| GET | `/api/close-reasons` | Sessie |
| POST | `/api/close-reasons` | Sessie |
| DELETE | `/api/close-reasons/:id` | Sessie |
| GET | `/api/close-reasons/:id` | Sessie |
| PUT | `/api/close-reasons/:id` | Sessie |
| GET | `/api/college` | Sessie |
| GET | `/api/college/export` | Sessie |
| GET | `/api/config-transfer` | Sessie |
| GET | `/api/config-transfer/export` | Sessie |
| POST | `/api/config-transfer/import` | Sessie |
| POST | `/api/config-transfer/simulate` | Sessie |
| GET | `/api/consultations` | Sessie |
| GET | `/api/contacts` | Sessie |
| POST | `/api/contacts` | Sessie |
| DELETE | `/api/contacts/:id` | Sessie |
| GET | `/api/contacts/:id` | Sessie |
| PUT | `/api/contacts/:id` | Sessie |
| GET | `/api/contacts/:id/export` | Sessie |
| GET | `/api/contacts/:id/history` | Sessie |
| POST | `/api/contacts/:id/merge` | Sessie |
| GET | `/api/dashboard` | Sessie |
| GET | `/api/deadline-settings/:entity_id` | Sessie |
| PUT | `/api/deadline-settings/:entity_id` | Sessie |
| GET | `/api/entities` | Sessie |
| POST | `/api/entities` | Sessie |
| DELETE | `/api/entities/:id` | Sessie |
| GET | `/api/entities/:id` | Sessie |
| PUT | `/api/entities/:id` | Sessie |
| GET | `/api/faq` | Sessie |
| POST | `/api/faq` | Sessie |
| DELETE | `/api/faq/:id` | Sessie |
| GET | `/api/faq/:id` | Sessie |
| PUT | `/api/faq/:id` | Sessie |
| GET | `/api/gdpr` | Sessie |
| PUT | `/api/gdpr` | Sessie |
| GET | `/api/gdpr/retention-run/preview` | Sessie |
| POST | `/api/gdpr/retention-run/run` | Sessie |
| PUT | `/api/gdpr/retention/:id` | Sessie |
| GET | `/api/health` | Vrij |
| GET | `/api/holidays` | Sessie |
| POST | `/api/holidays` | Sessie |
| DELETE | `/api/holidays/:id` | Sessie |
| GET | `/api/imports` | Sessie |
| POST | `/api/imports/:resource/analyse` | Sessie |
| POST | `/api/imports/:resource/run` | Sessie |
| GET | `/api/imports/:resource/template` | Sessie |
| POST | `/api/imports/rows` | Sessie |
| POST | `/api/imports/simulate` | Sessie |
| POST | `/api/install` | Vrij |
| GET | `/api/intake` | Sessie |
| PUT | `/api/intake` | Sessie |
| POST | `/api/intake/run` | Sessie |
| POST | `/api/intake/test` | Sessie |
| GET | `/api/integration/mails/:number` | Toepassingstoken |
| POST | `/api/integration/mails/:number/comments` | Toepassingstoken |
| POST | `/api/integration/mails/:number/links` | Toepassingstoken |
| POST | `/api/integration/mails/:number/treated` | Toepassingstoken |
| POST | `/api/jobs/reminders` | Sessie |
| GET | `/api/letter-templates` | Sessie |
| PUT | `/api/letter-templates/:entity_id/:lang` | Sessie |
| GET | `/api/mail-types` | Sessie |
| POST | `/api/mail-types` | Sessie |
| DELETE | `/api/mail-types/:id` | Sessie |
| GET | `/api/mail-types/:id` | Sessie |
| PUT | `/api/mail-types/:id` | Sessie |
| GET | `/api/mails` | Sessie |
| POST | `/api/mails` | Sessie |
| DELETE | `/api/mails/:id` | Sessie |
| GET | `/api/mails/:id` | Sessie |
| PUT | `/api/mails/:id` | Sessie |
| GET | `/api/mails/:id/ack.pdf` | Sessie |
| POST | `/api/mails/:id/ack/send` | Sessie |
| PUT | `/api/mails/:id/agent` | Sessie |
| PUT | `/api/mails/:id/attribution` | Sessie |
| POST | `/api/mails/:id/circuit` | Sessie |
| POST | `/api/mails/:id/close` | Sessie |
| PUT | `/api/mails/:id/college` | Sessie |
| GET | `/api/mails/:id/comments` | Sessie |
| POST | `/api/mails/:id/comments` | Sessie |
| PUT | `/api/mails/:id/confidentiality` | Sessie |
| PUT | `/api/mails/:id/due` | Sessie |
| PUT | `/api/mails/:id/favorite` | Sessie |
| POST | `/api/mails/:id/full-request` | Sessie |
| POST | `/api/mails/:id/handover` | Sessie |
| GET | `/api/mails/:id/history` | Sessie |
| GET | `/api/mails/:id/links` | Sessie |
| POST | `/api/mails/:id/links` | Sessie |
| DELETE | `/api/mails/:id/links/:linkId` | Sessie |
| GET | `/api/mails/:id/message` | Sessie |
| GET | `/api/mails/:id/people` | Sessie |
| PUT | `/api/mails/:id/received-date` | Sessie |
| POST | `/api/mails/:id/reopen` | Sessie |
| POST | `/api/mails/:id/return` | Sessie |
| POST | `/api/mails/:id/take` | Sessie |
| GET | `/api/mails/:id/tasks` | Sessie |
| POST | `/api/mails/:id/tasks` | Sessie |
| GET | `/api/mails/:id/transfer` | Sessie |
| POST | `/api/mails/:id/transfer` | Sessie |
| POST | `/api/mails/batch` | Sessie |
| GET | `/api/mails/counts` | Sessie |
| GET | `/api/mails/designable-users` | Sessie |
| GET | `/api/mails/export` | Sessie |
| GET | `/api/mails/proposal` | Sessie |
| POST | `/api/mcp` | Sessie of OAuth-token |
| GET | `/api/message-templates` | Sessie |
| DELETE | `/api/message-templates/:id` | Sessie |
| PUT | `/api/message-templates/:id` | Sessie |
| GET | `/api/notifications` | Sessie |
| POST | `/api/notifications/read` | Sessie |
| GET | `/api/oauth/authorize` | Vrij |
| GET | `/api/oauth/consent` | Sessie |
| POST | `/api/oauth/consent` | Sessie |
| GET | `/api/oauth/grants` | Sessie |
| DELETE | `/api/oauth/grants/:clientId` | Sessie |
| GET | `/api/oauth/grants/all` | Sessie |
| DELETE | `/api/oauth/grants/all/:clientId/:userId` | Sessie |
| POST | `/api/oauth/register` | Vrij |
| POST | `/api/oauth/token` | Vrij |
| GET | `/api/openapi.json` | Sessie |
| GET | `/api/outgoing` | Sessie |
| POST | `/api/outgoing` | Sessie |
| GET | `/api/outgoing-settings/:entity_id` | Sessie |
| PUT | `/api/outgoing-settings/:entity_id` | Sessie |
| GET | `/api/outgoing/:id` | Sessie |
| PUT | `/api/outgoing/:id` | Sessie |
| POST | `/api/outgoing/:id/abandon` | Sessie |
| GET | `/api/outgoing/:id/document` | Sessie |
| POST | `/api/outgoing/:id/document` | Sessie |
| GET | `/api/outgoing/:id/pdf` | Sessie |
| POST | `/api/outgoing/:id/return` | Sessie |
| POST | `/api/outgoing/:id/send` | Sessie |
| POST | `/api/outgoing/:id/submit` | Sessie |
| POST | `/api/outgoing/:id/validate` | Sessie |
| GET | `/api/outgoing/batch` | Sessie |
| GET | `/api/outgoing/batch/deposit-list` | Sessie |
| GET | `/api/outgoing/batch/letters` | Sessie |
| POST | `/api/outgoing/batch/send` | Sessie |
| GET | `/api/pieces` | Sessie |
| POST | `/api/pieces` | Sessie |
| DELETE | `/api/pieces/:id` | Sessie |
| GET | `/api/pieces/:id` | Sessie |
| PUT | `/api/pieces/:id` | Sessie |
| GET | `/api/pieces/:id/contenu` | Sessie |
| GET | `/api/proposal-rules` | Sessie |
| POST | `/api/proposal-rules` | Sessie |
| DELETE | `/api/proposal-rules/:id` | Sessie |
| PUT | `/api/proposal-rules/:id` | Sessie |
| GET | `/api/registers` | Sessie |
| POST | `/api/registers` | Sessie |
| DELETE | `/api/registers/:id` | Sessie |
| GET | `/api/registers/:id` | Sessie |
| PUT | `/api/registers/:id` | Sessie |
| GET | `/api/saved-filters` | Sessie |
| POST | `/api/saved-filters` | Sessie |
| DELETE | `/api/saved-filters/:id` | Sessie |
| GET | `/api/search` | Sessie |
| GET | `/api/services` | Sessie |
| POST | `/api/services` | Sessie |
| DELETE | `/api/services/:id` | Sessie |
| GET | `/api/services/:id` | Sessie |
| PUT | `/api/services/:id` | Sessie |
| GET | `/api/services/:id/members` | Sessie |
| GET | `/api/settings` | Sessie |
| PUT | `/api/settings` | Sessie |
| GET | `/api/settings/auth` | Sessie |
| PUT | `/api/settings/auth` | Sessie |
| POST | `/api/settings/auth/test` | Sessie |
| GET | `/api/settings/mail` | Sessie |
| PUT | `/api/settings/mail` | Sessie |
| POST | `/api/settings/mail/test` | Sessie |
| GET | `/api/settings/public` | Vrij |
| GET | `/api/settings/security` | Sessie |
| PUT | `/api/settings/security` | Sessie |
| POST | `/api/settings/security/test` | Sessie |
| GET | `/api/settings/tickets` | Sessie |
| PUT | `/api/settings/tickets` | Sessie |
| GET | `/api/stats` | Sessie |
| GET | `/api/stats/export` | Sessie |
| GET | `/api/stats/report` | Sessie |
| PUT | `/api/stats/report` | Sessie |
| POST | `/api/stats/report/send` | Sessie |
| GET | `/api/substitutions` | Sessie |
| POST | `/api/substitutions` | Sessie |
| DELETE | `/api/substitutions/:id` | Sessie |
| GET | `/api/substitutions/candidates` | Sessie |
| GET | `/api/tasks` | Sessie |
| DELETE | `/api/tasks/:id` | Sessie |
| PUT | `/api/tasks/:id/done` | Sessie |
| GET | `/api/tickets` | Sessie |
| POST | `/api/tickets` | Sessie |
| GET | `/api/tickets/:id` | Sessie |
| PUT | `/api/tickets/:id` | Sessie |
| POST | `/api/tickets/:id/messages` | Sessie |
| GET | `/api/tickets/:id/screenshot` | Sessie |
| POST | `/api/tickets/:id/status` | Sessie |
| GET | `/api/tickets/stats` | Sessie |
| GET | `/api/tickets/to-handle` | Sessie |
| GET | `/api/users` | Sessie |
| POST | `/api/users` | Sessie |
| DELETE | `/api/users/:id` | Sessie |
| GET | `/api/users/:id` | Sessie |
| PUT | `/api/users/:id` | Sessie |
| GET | `/api/version` | Vrij |
| GET | `/api/webhooks` | Sessie |
| POST | `/api/webhooks` | Sessie |
| DELETE | `/api/webhooks/:id` | Sessie |
| GET | `/api/webhooks/:id` | Sessie |
| PUT | `/api/webhooks/:id` | Sessie |
| POST | `/api/webhooks/:id/test` | Sessie |

## Tools van de MCP-connector

Een tool "in twee stappen" wordt aangeboden als `prepare_<nom>` en daarna `confirm_<nom>`: de eerste beschrijft de actie en geeft een token van vijf minuten, de tweede voert ze uit.

| Tool | Overeenkomstige route | Aard | Aangeboden beschrijving |
| --- | --- | --- | --- |
| `list_mails` | `GET /api/mails` | Lezen | Lijst: inkomende brieven zichtbaar voor de aangemelde persoon (paginering limit, offset). |
| `get_mail` | `GET /api/mails/:id` | Lezen | Leest een inkomende brief (nummer toegekend door de server bij aanmaak) op basis van zijn id. |
| `create_mail` | `POST /api/mails` | Schrijven | Maakt een inkomende brief (nummer toegekend door de server bij aanmaak) aan namens de aangemelde persoon. |
| `update_mail` | `PUT /api/mails/:id` | Schrijven | Wijzigt een inkomende brief (nummer toegekend door de server bij aanmaak). |
| `cancel_mail` | `DELETE /api/mails/:id` | In twee stappen | Annuleert of deactiveert een inkomende brief (nummer toegekend door de server bij aanmaak) met een reden; niets wordt verwijderd. |
| `get_mail_counts` | `GET /api/mails/counts` | Lezen | Tellers van de bakjes van de aangemelde persoon: te registreren, toe te wijzen, mijn dienst, ik, in kopie (entity_id optioneel). |
| `attribute_mail` | `PUT /api/mails/:id/attribution` | Schrijven | Wijst een brief toe (secretariaat of beheerder van de entiteit): behandelende dienst, optioneel aangeduide bediende, optionele diensten in kopie; reden verplicht als de behandelende dienst wijzigt. |
| `set_mail_agent` | `PUT /api/mails/:id/agent` | Schrijven | Duidt een bediende aan of wijzigt die binnen de behandelende dienst (verantwoordelijke van die dienst, secretariaat); agent_id null trekt de aanduiding in. |
| `return_mail` | `POST /api/mails/:id/return` | Schrijven | Stuurt een brief die niet voor de dienst bestemd is terug naar het secretariaat (lid van de behandelende dienst), met een reden; het secretariaat wijst hem opnieuw toe. |
| `take_mail` | `POST /api/mails/:id/take` | Schrijven | Neemt een toegewezen brief in behandeling (enkel de aangeduide bediende): de brief gaat « in behandeling » en de naam van de bediende verschijnt op het dossier. |
| `close_mail` | `POST /api/mails/:id/close` | Schrijven | Sluit een brief in behandeling af (aangeduide bediende of verantwoordelijke van de dienst) met een reden uit de lijst van de entiteit (close_reason_id) en een optionele nota. |
| `reopen_mail` | `POST /api/mails/:id/reopen` | Schrijven | Heropent een afgesloten brief (secretariaat of beheerder van de entiteit) met een reden; de brief gaat terug « in behandeling ». |
| `set_mail_confidentiality` | `PUT /api/mails/:id/confidentiality` | Schrijven | Wijzigt het vertrouwelijkheidsniveau van een geregistreerde brief (secretariaat of beheerder van de entiteit): normaal, beperkt (designee_ids: minstens één persoon); een brief wordt achteraf niet vertrouwelijk; reden verplicht. |
| `handover_mail` | `POST /api/mails/:id/handover` | Schrijven | Registreert de overhandiging van een gesloten vertrouwelijke omslag aan de genoemde bestemmeling (secretariaat of beheerder): wie overhandigt, wie ontvangt, datum en uur. |
| `request_full_registration` | `POST /api/mails/:id/full-request` | Schrijven | Vraagt het register om een reeds overhandigde vertrouwelijke omslag volledig te registreren (enkel de genoemde bestemmeling, na opening), met een facultatieve nota. |
| `list_designable_users` | `GET /api/mails/designable-users` | Lezen | Lijst van de bedienden en dienstverantwoordelijken die het register in een entiteit kan aanduiden (voornaam, naam, rol). |
| `search_mails` | `GET /api/search` | Lezen | Globaal zoeken: nummer, onderwerp, afzender, referentie of opmerking, in alle brieven die de persoon mag lezen, alle entiteiten samen. |
| `export_mails` | `GET /api/mails/export` | Lezen | Exporteert een lijst brieven met haar filters als CSV (tot 500 rijen): dezelfde rechten als de lijst; een vertrouwelijke omslag heeft geen onderwerp. |
| `correct_received_date` | `PUT /api/mails/:id/received-date` | Schrijven | Corrigeert de ontvangstdatum van een brief met een reden (register van de entiteit); nooit in de toekomst, nooit buiten het jaar van het nummer; de vervaldatum wordt herberekend als ze niet verlengd is. De registratiedatum verandert nooit. |
| `list_outgoing` | `GET /api/outgoing` | Lezen | Lijst van de uitgaande brieven die de persoon mag lezen (register van de entiteit: alle; anderen: de eigen en die van hun diensten), met status en vertreknummer. |
| `create_outgoing` | `POST /api/outgoing` | Schrijven | Maakt een ontwerp van een uitgaande brief: vanuit niets (entity_id, recipient_contact_id, subject) of als gekoppeld antwoord (in_reply_to: bestemmeling, taal, kenmerk en onderwerp overgenomen). Geen nummer vóór de validatie. |
| `get_outgoing` | `GET /api/outgoing/:id` | Lezen | Leest een uitgaande brief: tekst, status, geschiedenis, rechten van de persoon. |
| `update_outgoing` | `PUT /api/outgoing/:id` | Schrijven | Wijzigt een ontwerp (auteur of register): bestemmeling, taal, onderwerp, kenmerk, tekst, handtekening, dienst. Een gevalideerde of verzonden brief wordt niet meer gewijzigd. |
| `submit_outgoing` | `POST /api/outgoing/:id/submit` | Schrijven | Dient een ontwerp in: met een validatiecircuit gaat het naar validatie; zonder circuit wordt het meteen gevalideerd en krijgt het zijn vertreknummer. |
| `validate_outgoing` | `POST /api/outgoing/:id/validate` | Schrijven | Valideert een brief in validatie (dienstverantwoordelijke of register): het vertreknummer wordt toegekend. |
| `return_outgoing` | `POST /api/outgoing/:id/return` | Schrijven | Stuurt een brief in validatie terug naar ontwerp, met een verplichte reden (dienstverantwoordelijke of register). |
| `abandon_outgoing` | `POST /api/outgoing/:id/abandon` | Schrijven | Laat een ontwerp vallen (zonder nummer), met een verplichte reden (auteur of register). |
| `send_outgoing` | `POST /api/outgoing/:id/send` | Schrijven | Verstuurt een gevalideerde brief: modus courriel (PDF-brief als bijlage), poste, recommande (tracking_number verplicht) of main. Het gekoppelde antwoord zet de inkomende brief op « beantwoord ». |
| `get_outgoing_pdf` | `GET /api/outgoing/:id/pdf` | Lezen | Geeft de brief van een uitgaande brief als PDF (base64); een ontwerp draagt de vermelding Ontwerp. |
| `deposit_outgoing_document` | `POST /api/outgoing/:id/document` | Schrijven | Zet het definitieve document van een uitgaande brief (PDF in base64, bijvoorbeeld ondertekend) zolang hij niet verzonden of opgegeven is; een nieuwe neerlegging vervangt de vorige, die bewaard blijft. Bij verzending per e-mail vertrekt dit document. |
| `read_outgoing_document` | `GET /api/outgoing/:id/document` | Lezen | Leest het definitieve document van een uitgaande brief (PDF in base64), enkel op uitdrukkelijke vraag van de persoon. |
| `get_outgoing_batch` | `GET /api/outgoing/batch` | Lezen | Reeks van de dag van een entiteit (datum JJJJ-MM-DD, standaard vandaag): gevalideerde brieven om af te drukken en te posten (has_document: definitief document af te drukken vanuit de fiche) en brieven die die dag gepost zijn. Register van de entiteit. |
| `get_outgoing_batch_letters` | `GET /api/outgoing/batch/letters` | Lezen | Geeft in één PDF (base64) de brieven van de reeks van de dag die de toepassing maakt (ids « 4,7 » voor een selectie). Register van de entiteit. |
| `get_outgoing_deposit_list` | `GET /api/outgoing/batch/deposit-list` | Lezen | Geeft de lijst van postafgifte van een dag als PDF (base64): brieven die die dag per post of aangetekend verzonden zijn (lang fr of nl). Register van de entiteit. |
| `send_outgoing_batch` | `POST /api/outgoing/batch/send` | Schrijven | Noteert gevalideerde brieven van een entiteit (ids) in één keer als verzonden per post; alles of niets. Aangetekend verloopt één per één met send_outgoing. Register van de entiteit. |
| `list_letter_templates` | `GET /api/letter-templates` | Lezen | Leest de briefmodellen van een entiteit (hoofding, voettekst, slotformule, handtekening) in het Frans en het Nederlands. |
| `update_letter_template` | `PUT /api/letter-templates/:entity_id/:lang` | Schrijven | Wijzigt het briefmodel van een entiteit in een taal (beheerder van het register). |
| `get_outgoing_settings` | `GET /api/outgoing-settings/:entity_id` | Lezen | Leest de instelling van de uitgaande post van een entiteit: is validatie door de dienstverantwoordelijke vereist? |
| `update_outgoing_settings` | `PUT /api/outgoing-settings/:entity_id` | Schrijven | Vereist al dan niet de validatie van uitgaande brieven door de dienstverantwoordelijke (beheerder van het register); standaard geen. |
| `list_substitutions` | `GET /api/substitutions` | Lezen | Lijst van mijn plaatsvervangingen (als afwezige of als plaatsvervanger); met scope entity, alle van een entiteit (beheerder). |
| `list_substitute_candidates` | `GET /api/substitutions/candidates` | Lezen | Lijst van de personen aan wie een plaatsvervanging kan worden toevertrouwd in een entiteit: elke actieve persoon met een rol (voornaam en naam). |
| `create_substitution` | `POST /api/substitutions` | Schrijven | Maakt een plaatsvervanging aan: de plaatsvervanger leest de bakken van de afwezige en handelt als bediende tijdens de periode (niet als dienstverantwoordelijke, niet voor beperkte of vertrouwelijke brieven). Zonder absent_id: de aangemelde persoon is afwezig; met absent_id: beheerder. |
| `cancel_substitution` | `DELETE /api/substitutions/:id` | Schrijven | Annuleert een toekomstige of lopende plaatsvervanging (de afwezige, de beheerder van de entiteit of de beheerder). |
| `get_dashboard` | `GET /api/dashboard` | Lezen | Dashboard van de persoon voor een entiteit: te behandelen brieven, te laat, vervaldatums van de week, laatste brieven, mijn taken; het secretariaat ziet ook de wachtrij « te registreren » en de brieven zonder dienst. |
| `list_message_templates` | `GET /api/message-templates` | Lezen | Lijst van de berichtmodellen van een entiteit (ontvangstbevestiging, doorsturen, overdracht, bijkomende stukken) in het Frans en het Nederlands, met de toegestane velden. |
| `update_message_template` | `PUT /api/message-templates/:id` | Schrijven | Wijzigt het onderwerp en de tekst van een berichtmodel (beheerder van het register); een onbekend veld {{…}} voor dit model wordt geweigerd. |
| `reset_message_template` | `DELETE /api/message-templates/:id` | Schrijven | Herstelt de standaardtekst van een berichtmodel (beheerder van het register). |
| `preview_mail_message` | `GET /api/mails/:id/message` | Lezen | Bereidt de tekst van een bericht voor een brief voor (code accuse, transfert, transmission of pieces; lang fr of nl) zonder te verzenden: onderwerp, tekst, adres, status van de bevestiging. Register van de entiteit. |
| `get_mail_ack_pdf` | `GET /api/mails/:id/ack.pdf` | Lezen | Geeft de ontvangstbevestiging als PDF (base64) voor verzending per post. Register van de entiteit. |
| `send_mail_ack` | `POST /api/mails/:id/ack/send` | Schrijven | Verstuurt de ontvangstbevestiging per e-mail (channel email, als de afzender een adres heeft en de mail is ingesteld) of noteert dat hij is gepost (channel poste). Eén keer per brief. Register van de entiteit. |
| `get_mail_settings` | `GET /api/settings/mail` | Lezen | Beheerder: leest de instellingen van de uitgaande mail (server, poort, beveiliging, account, afzenderadres); het wachtwoord wordt nooit teruggegeven. |
| `update_mail_settings` | `PUT /api/settings/mail` | Schrijven | Beheerder: wijzigt de instellingen van de uitgaande mail; een leeg wachtwoord blijft behouden. |
| `test_mail_settings` | `POST /api/settings/mail/test` | Schrijven | Beheerder: verstuurt een testbericht (naar het opgegeven adres, anders het eigen) om de uitgaande mail te controleren. |
| `get_security_settings` | `GET /api/settings/security` | Lezen | Beheerder: leest de beveiligingsinstellingen (adressen die de waarschuwingen ontvangen, drempel van geweigerde aanmeldingen, toegelaten hosts voor webhooks) en de tien laatste waarschuwingen. |
| `update_security_settings` | `PUT /api/settings/security` | Schrijven | Beheerder: wijzigt de adressen die de beveiligingswaarschuwingen ontvangen (gescheiden door komma’s), de drempel van geweigerde aanmeldingen in 15 minuten (3 tot 1000) en de toegelaten hosts voor webhooks. |
| `test_security_alert` | `POST /api/settings/security/test` | Schrijven | Beheerder: verstuurt een testwaarschuwing naar de ingestelde adressen, via de uitgaande mail. |
| `get_mail_transfer_options` | `GET /api/mails/:id/transfer` | Lezen | Register van de entiteit: entiteiten waarnaar een brief kan worden overgedragen, met hun actieve brieftypes (alleen de benamingen) en het voorgestelde type. |
| `transfer_mail` | `POST /api/mails/:id/transfer` | In twee stappen | Draagt een brief die aan de verkeerde entiteit gericht is over aan het register van de andere entiteit: er wordt een nummer gegeven in het bestemmingsregister, het oorspronkelijke nummer wordt geannuleerd met de reden « overgedragen », de koppeling tussen beide blijft bewaard en de stukken worden gekopieerd. |
| `list_mail_tasks` | `GET /api/mails/:id/tasks` | Lezen | Lijst van de taken gekoppeld aan een brief die de persoon mag lezen (auteur, bestemmeling, opdracht, vervaldatum, status, vertraging). |
| `create_mail_task` | `POST /api/mails/:id/tasks` | Schrijven | Maakt een taak gekoppeld aan een brief (register, lid van de behandelende dienst of aangeduide bediende) voor een persoon die deze brief leest; niet voor een vertrouwelijke omslag of een geannuleerde brief. |
| `list_mail_people` | `GET /api/mails/:id/people` | Lezen | Lijst van de personen die een brief lezen: wie een taak krijgt, wie vermeld kan worden in een opmerking (scope service: de behandelende dienst en het register). |
| `list_my_tasks` | `GET /api/tasks` | Lezen | Lijst van mijn taken (standaard open) of, met scope created, die ik zelf heb gemaakt; enkel brieven die ik nog lees. |
| `complete_task` | `PUT /api/tasks/:id/done` | Schrijven | Markeert een taak als afgewerkt (haar bestemmeling, haar auteur of het register); de auteur wordt verwittigd. |
| `cancel_task` | `DELETE /api/tasks/:id` | Schrijven | Annuleert een open taak (haar auteur of het register). |
| `list_holidays` | `GET /api/holidays` | Lezen | Lijst van de feestdagen en sluitingsdagen van een entiteit voor een jaar (Belgische wettelijke kalender voorgesteld, aanpasbaar door de beheerder). |
| `create_holiday` | `POST /api/holidays` | Schrijven | Voegt een feestdag of sluitingsdag toe aan een entiteit (beheerder van het register); hij valt weg uit de termijnen in werkdagen. |
| `delete_holiday` | `DELETE /api/holidays/:id` | Schrijven | Verwijdert een feestdag of sluitingsdag van een entiteit (beheerder van het register). |
| `get_deadline_settings` | `GET /api/deadline-settings/:entity_id` | Lezen | Leest de termijninstellingen van een entiteit: dagen herinnering voor de vervaldatum, escalatie naar de verantwoordelijke, escalatie naar het secretariaat, verschuiving van vervaldatums. |
| `update_deadline_settings` | `PUT /api/deadline-settings/:entity_id` | Schrijven | Wijzigt de termijninstellingen van een entiteit (beheerder van het register): reminder_days, escalation_days, escalation2_days (0: uitgeschakeld), rollover. |
| `run_reminders` | `POST /api/jobs/reminders` | Schrijven | Beheerder: start nu de doorloop van herinneringen en escalaties van vervaldatums (hij gebeurt elke dag); geeft het aantal verzonden meldingen per soort. |
| `extend_mail_due` | `PUT /api/mails/:id/due` | Schrijven | Verlengt de vervaldatum van een brief met een reden (register of verantwoordelijke van de behandelende dienst); de oorspronkelijke datum blijft zichtbaar; nooit terug in de tijd. |
| `list_mail_comments` | `GET /api/mails/:id/comments` | Lezen | Lijst van de opmerkingen bij een brief die de persoon mag lezen (zichtbaar voor de behandelende dienst of de hele entiteit). |
| `add_mail_comment` | `POST /api/mails/:id/comments` | Schrijven | Voegt een opmerking toe aan een brief, zichtbaar voor de behandelende dienst (scope service) of de hele entiteit (scope entity); ze kan niet worden gewijzigd. |
| `get_mail_history` | `GET /api/mails/:id/history` | Lezen | Volledige geschiedenis van een brief, van recent naar oud: registratie, toewijzingen, inbehandelingname, leesbare opmerkingen, afsluitingen, heropeningen (en raadplegingen voor het register). |
| `list_service_members` | `GET /api/services/:id/members` | Lezen | Lijst van de bedienden en verantwoordelijken van een dienst (om een bediende aan te duiden): voornaam, naam, rol. |
| `list_notifications` | `GET /api/notifications` | Lezen | Lijst van de meldingen van de aangemelde persoon (brief toegewezen, in kopie, teruggestuurd); unread=true voor de ongelezen. |
| `mark_notifications_read` | `POST /api/notifications/read` | Schrijven | Markeert opgegeven meldingen (ids) als gelezen, of al de eigen als ids ontbreekt. |
| `list_contacts` | `GET /api/contacts` | Lezen | Lijst: contacten zichtbaar voor de aangemelde persoon (paginering limit, offset). |
| `get_contact` | `GET /api/contacts/:id` | Lezen | Leest een contact (afzender of bestemmeling) op basis van zijn id. |
| `create_contact` | `POST /api/contacts` | Schrijven | Maakt een contact (afzender of bestemmeling) aan namens de aangemelde persoon. |
| `update_contact` | `PUT /api/contacts/:id` | Schrijven | Wijzigt een contact (afzender of bestemmeling). |
| `cancel_contact` | `DELETE /api/contacts/:id` | In twee stappen | Annuleert of deactiveert een contact (afzender of bestemmeling) met een reden; niets wordt verwijderd. |
| `get_contact_history` | `GET /api/contacts/:id/history` | Lezen | Geschiedenis van een contact: de inkomende en uitgaande brieven die de aangemelde persoon ziet, en voor een organisatie de personen die eraan gekoppeld zijn. |
| `merge_contacts` | `POST /api/contacts/:id/merge` | In twee stappen | Voegt een dubbel contact (id) samen met het behouden contact (into_id), met een reden: brieven en gekoppelde personen overgezet, dubbel gedeactiveerd. |
| `batch_mails` | `POST /api/mails/batch` | In twee stappen | Verwerkt meerdere brieven tegelijk (1 tot 100 identificaties): toewijzen aan een dienst (service_id, reden als de dienst wijzigt), in behandeling nemen, of afsluiten (close_reason_id, optionele nota). Elke brief wordt gecontroleerd met de rechten van de persoon; het overzicht zegt wat gedaan is en waarom een brief geweigerd wordt. |
| `set_mail_favorite` | `PUT /api/mails/:id/favorite` | Schrijven | Plaatst (favorite: true) of verwijdert (false) de ster van de persoon op een brief die ze leest; de favorieten worden opgelijst met list_mails en box « favoris ». |
| `list_saved_filters` | `GET /api/saved-filters` | Lezen | Lijst de bewaarde filters van de persoon op (register, postbakken, uitgaande post): naam en adresparameters van de lijst. |
| `create_saved_filter` | `POST /api/saved-filters` | Schrijven | Bewaart een filter van de persoon: scherm (registre, bannettes, sortant), naam, adresparameters van de lijst (bijvoorbeeld statut=clos&du=2026-01-01). |
| `delete_saved_filter` | `DELETE /api/saved-filters/:id` | In twee stappen | Verwijdert een bewaarde filter van de persoon. |
| `get_gdpr` | `GET /api/gdpr` | Lezen | Leest het AVG-scherm (beheerder of auditor): register artikel 30 en rechten van de personen in FR en NL, stand van de GEB, contact van de DPO, bewaartermijnen per brieftype, derde ontvangers. |
| `update_gdpr` | `PUT /api/gdpr` | Schrijven | Wijzigt het AVG-scherm (beheerder): register artikel 30 en rechten van de personen in FR en NL, contact van de DPO, stand en referentie van de GEB; algemene bewaartermijnen in jaren van de uitgaande post, het logboek en de tickets (null: er wordt niets gewist). |
| `update_mail_type_retention` | `PUT /api/gdpr/retention/:id` | Schrijven | Stelt de bewaartermijn (in jaren, leeg indien niet vastgelegd) en haar referentie in voor een brieftype (beheerder); toegepast door de bewaartaak in stap 20. |
| `get_intake_settings` | `GET /api/intake` | Lezen | Leest de instelling van de ophaling (beheerder): aan of uit, Entra-tenant en -toepassing, gedeelde postvakken en hun entiteit, map van de kopieerapparaten, termijnen voor dubbels en opruiming, stand van de wachtrij; nooit het geheim. |
| `update_intake_settings` | `PUT /api/intake` | Schrijven | Wijzigt de instelling van de ophaling (beheerder): postvakken (adres, entiteit, aard post, doorsturen of kopieerapparaat, opbergmap), Entra-gegevens, geheim (nooit teruggelezen), map van de kopieerapparaten, termijnen. |
| `test_intake` | `POST /api/intake/test` | Schrijven | Test de verbinding met Microsoft Graph en leest het aantal ongelezen e-mails van elk ingesteld postvak (beheerder); haalt niets op. |
| `run_intake` | `POST /api/intake/run` | In twee stappen | Haalt nu de gedeelde postvakken en de map van de kopieerapparaten op, berg de verwerkte e-mails op en ruimt de verlopen wachtrij op (beheerder). |
| `list_circuits` | `GET /api/circuits` | Lezen | Lijst de visumcircuits op (beheerder van de types of beheerder): entiteit, beoogd type of dienst, stappen en aantal lopende brieven. |
| `get_circuit` | `GET /api/circuits/:id` | Lezen | Leest een visumcircuit en zijn stappen. |
| `create_circuit` | `POST /api/circuits` | Schrijven | Maakt een visumcircuit voor een brieftype, een dienst of beide: stappen visum, kennisname of goedkeuring, toevertrouwd aan een persoon (actor user), het register of het diensthoofd. |
| `update_circuit` | `PUT /api/circuits/:id` | Schrijven | Wijzigt een circuit; zijn stappen veranderen niet zolang een brief het doorloopt. |
| `cancel_circuit` | `DELETE /api/circuits/:id` | In twee stappen | Deactiveert een circuit met reden; de lopende brieven gaan tot het einde. |
| `act_mail_circuit` | `POST /api/mails/:id/circuit` | Schrijven | Lopende circuitstap op een brief, door de actor: vise, vise_remarque (opmerking verplicht) of reoriente (opmerking verplicht, circuit onderbroken, register verwittigd). |
| `list_proposal_rules` | `GET /api/proposal-rules` | Lezen | Lijst de voorstelregels voor type en dienst op (afzender, woord in het onderwerp, postvak), in hun volgorde. |
| `create_proposal_rule` | `POST /api/proposal-rules` | Schrijven | Maakt een voorstelregel: match_kind sender (sender_contact_id), subject of mailbox (match_value), met het voorgestelde type of de dienst; geen AI. |
| `update_proposal_rule` | `PUT /api/proposal-rules/:id` | Schrijven | Wijzigt een voorstelregel (volgorde, overeenkomst, doel, actief). |
| `delete_proposal_rule` | `DELETE /api/proposal-rules/:id` | In twee stappen | Verwijdert een voorstelregel. |
| `propose_type_service` | `GET /api/mails/proposal` | Lezen | Stelt type en dienst voor van een te registreren brief volgens de regels (afzender, onderwerp, postvak); de persoon bevestigt of wijzigt. |
| `get_stats` | `GET /api/stats` | Lezen | Statistieken van een entiteit over een periode, per dienst, type, kanaal, taal of maand: ontvangen, verzonden, afgesloten, gemiddelde termijn, aandeel binnen de termijn, achterstanden; enkel cijfers. |
| `export_stats` | `GET /api/stats/export` | Lezen | Exporteert de statistieken als Excel-bestand (inhoud in base64). |
| `get_stats_report` | `GET /api/stats/report` | Lezen | Leest de instelling van het driemaandelijkse rapport per e-mail (beheerder). |
| `update_stats_report` | `PUT /api/stats/report` | Schrijven | Zet het driemaandelijkse rapport per e-mail aan de diensthoofden en het register aan of uit (beheerder). |
| `send_stats_report` | `POST /api/stats/report/send` | In twee stappen | Verstuurt nu het rapport van het afgelopen kwartaal (beheerder; mail ingesteld). |
| `preview_retention` | `GET /api/gdpr/retention-run/preview` | Lezen | Simuleert de bewaring (beheerder): aantal verlopen brieven per type, uitgaande brieven, tickets en contacten om te anonimiseren, logboekregels om te wissen; wijzigt niets. |
| `run_retention` | `POST /api/gdpr/retention-run/run` | In twee stappen | Past nu de bewaring toe (beheerder): anonimiseert de verlopen inkomende en uitgaande brieven en de verlopen afgehandelde tickets, wist hun bestanden en de verlopen logboekregels, anonimiseert de contacten zonder levende brief; schrijft de doorgang in. Onomkeerbaar. |
| `list_configuration_transfers` | `GET /api/config-transfer` | Lezen | Lijst de 50 laatste exports en imports van de configuratie op (beheerder): datum, auteur, vingerafdruk van het bestand, aantallen per sectie. |
| `export_configuration` | `GET /api/config-transfer/export` | Lezen | Exporteert de configuratie van de instantie (beheerder): entiteiten, registers, diensten, types, afsluitredenen, feestdagen, herinneringen, sjablonen, circuits, regels, lokale FAQ, algemene instellingen. Nooit een geheim, een account, een contact of een brief. |
| `simulate_configuration_import` | `POST /api/config-transfer/simulate` | Lezen | Simuleert de import van een configuratiebestand zonder iets te schrijven (beheerder): per sectie wat aangemaakt, bijgewerkt, ongewijzigd of genegeerd zou worden, met de reden van elke weigering. |
| `import_configuration` | `POST /api/config-transfer/import` | In twee stappen | Importeert een configuratiebestand (beheerder): voegt toe en werkt bij, verwijdert of deactiveert niets; alles of niets. De eerste stap simuleert en toont het overzicht. |
| `list_import_runs` | `GET /api/imports` | Lezen | Lijst de 50 laatste imports van diensten of medewerkers op (beheerder): aantal aangemaakte, bijgewerkte, ongewijzigde en genegeerde rijen. |
| `simulate_import` | `POST /api/imports/simulate` | Lezen | Simuleert een import van diensten (name_fr, name_nl, parent, entities) of medewerkers (email, first_name, last_name, lang, entity, role, services) zonder iets te schrijven; geeft de voorziene actie per rij en de reden van elke weigering (beheerder). |
| `run_import` | `POST /api/imports/rows` | In twee stappen | Importeert diensten of medewerkers (beheerder): maakt aan en werkt bij, verwijdert nooit iets; herhaalbaar zonder dubbels. Eerst simuleren. |
| `list_webhooks` | `GET /api/webhooks` | Lezen | Lijst de uitgaande webhooks op (beheerder): adres, gebeurtenissen, entiteit, laatste resultaat. Nooit het geheim. |
| `get_webhook` | `GET /api/webhooks/:id` | Lezen | Leest een webhook en de geschiedenis van zijn 50 laatste verzendingen (gebeurtenis, stand, HTTP-code). |
| `create_webhook` | `POST /api/webhooks` | Schrijven | Aanmaken van een webhook: te doen in het scherm « API en connectoren ». Het ondertekeningsgeheim wordt slechts één keer getoond, aan een persoon, nooit aan een assistent; deze tool weigert altijd. |
| `update_webhook` | `PUT /api/webhooks/:id` | Schrijven | Wijzigt de naam, het adres, de gebeurtenissen of de activering van een webhook (beheerder). |
| `cancel_webhook` | `DELETE /api/webhooks/:id` | In twee stappen | Verwijdert een webhook (beheerder): er vertrekt niets meer; de geschiedenis blijft. |
| `test_webhook` | `POST /api/webhooks/:id/test` | Schrijven | Stuurt een testgebeurtenis « ping » naar een webhook en geeft de verkregen HTTP-code (beheerder). |
| `list_api_tokens` | `GET /api/api-tokens` | Lezen | Lijst de tokens van de externe toepassingen op (beheerder): naam, entiteit, rechten, laatste gebruik, intrekking. Nooit het token. |
| `get_api_token` | `GET /api/api-tokens/:id` | Lezen | Leest een toepassingstoken en zijn logboek (200 laatste oproepen: actie, code, nummer van de brief). |
| `create_api_token` | `POST /api/api-tokens` | Schrijven | Aanmaken van een toepassingstoken: te doen in het scherm « API en connectoren ». Het token wordt slechts één keer getoond, aan een persoon, nooit aan een assistent; deze tool weigert altijd. |
| `revoke_api_token` | `DELETE /api/api-tokens/:id` | In twee stappen | Trekt het token van een externe toepassing in (beheerder): zijn oproepen worden meteen geweigerd. Onomkeerbaar. |
| `get_mail_links` | `GET /api/mails/:id/links` | Lezen | Leest de links van een brief (andere brief, dossier BOS, STEGA, SAGA, Bevolking, Financiën), de nota’s van de vaktoepassingen en, voor het register, de inschrijving op de lijst van het College of het Vast Bureau. |
| `add_mail_link` | `POST /api/mails/:id/links` | Schrijven | Koppelt een brief aan een andere brief van dezelfde entiteit (kind « courrier », reference = zijn nummer) of aan een dossier van een vaktoepassing (reference, label, facultatieve url). Register, behandelende dienst of benoemde bediende. |
| `remove_mail_link` | `DELETE /api/mails/:id/links/:linkId` | In twee stappen | Verwijdert een link van een brief (de link blijft in het logboek). |
| `set_mail_college` | `PUT /api/mails/:id/college` | Schrijven | Zet een brief op de lijst van het College of het Vast Bureau, of werkt de stand (a_soumettre, soumis, retire), de zittingsdatum, de nota en de referentie van het BOS-punt bij. Register van de entiteit; nooit een vertrouwelijke zending. |
| `list_college` | `GET /api/college` | Lezen | Lijst de brieven op die aan het College of het Vast Bureau van een entiteit voorgelegd moeten worden (register), per zittingsdatum. |
| `export_college` | `GET /api/college/export` | Lezen | Exporteert de lijst van het College of het Vast Bureau in Excel (base64); in het logboek. |
| `export_contact_data` | `GET /api/contacts/:id/export` | Lezen | Exporteert de gegevens van een contact (recht op inzage): zijn fiche en de zichtbare in- en uitgaande brieven, in Excel (base64); in het logboek. |
| `list_mail_types` | `GET /api/mail-types` | Lezen | Lijst: brieftypes zichtbaar voor de aangemelde persoon (paginering limit, offset). |
| `get_mail_type` | `GET /api/mail-types/:id` | Lezen | Leest een brieftype op basis van zijn id. |
| `create_mail_type` | `POST /api/mail-types` | Schrijven | Maakt een brieftype aan namens de aangemelde persoon. |
| `update_mail_type` | `PUT /api/mail-types/:id` | Schrijven | Wijzigt een brieftype. |
| `cancel_mail_type` | `DELETE /api/mail-types/:id` | In twee stappen | Annuleert of deactiveert een brieftype met een reden; niets wordt verwijderd. |
| `list_close_reasons` | `GET /api/close-reasons` | Lezen | Lijst: sluitingsredenen zichtbaar voor de aangemelde persoon (paginering limit, offset). |
| `get_close_reason` | `GET /api/close-reasons/:id` | Lezen | Leest een sluitingsreden op basis van zijn id. |
| `create_close_reason` | `POST /api/close-reasons` | Schrijven | Maakt een sluitingsreden aan namens de aangemelde persoon. |
| `update_close_reason` | `PUT /api/close-reasons/:id` | Schrijven | Wijzigt een sluitingsreden. |
| `cancel_close_reason` | `DELETE /api/close-reasons/:id` | In twee stappen | Annuleert of deactiveert een sluitingsreden met een reden; niets wordt verwijderd. |
| `list_services` | `GET /api/services` | Lezen | Lijst: bestemmingsdiensten zichtbaar voor de aangemelde persoon (paginering limit, offset). |
| `get_service` | `GET /api/services/:id` | Lezen | Leest een bestemmingsdienst op basis van zijn id. |
| `create_service` | `POST /api/services` | Schrijven | Maakt een bestemmingsdienst aan namens de aangemelde persoon. |
| `update_service` | `PUT /api/services/:id` | Schrijven | Wijzigt een bestemmingsdienst. |
| `cancel_service` | `DELETE /api/services/:id` | In twee stappen | Annuleert of deactiveert een bestemmingsdienst met een reden; niets wordt verwijderd. |
| `list_entities` | `GET /api/entities` | Lezen | Lijst: entiteiten zichtbaar voor de aangemelde persoon (paginering limit, offset). |
| `get_entity` | `GET /api/entities/:id` | Lezen | Leest een entiteit (bestuur, OCMW) op basis van zijn id. |
| `create_entity` | `POST /api/entities` | Schrijven | Maakt een entiteit (bestuur, OCMW) aan namens de aangemelde persoon. |
| `update_entity` | `PUT /api/entities/:id` | Schrijven | Wijzigt een entiteit (bestuur, OCMW). |
| `cancel_entity` | `DELETE /api/entities/:id` | In twee stappen | Annuleert of deactiveert een entiteit (bestuur, OCMW); niets wordt verwijderd. |
| `list_registers` | `GET /api/registers` | Lezen | Lijst: registers zichtbaar voor de aangemelde persoon (paginering limit, offset). |
| `get_register` | `GET /api/registers/:id` | Lezen | Leest een register (prefix, aantal cijfers) op basis van zijn id. |
| `create_register` | `POST /api/registers` | Schrijven | Maakt een register (prefix, aantal cijfers) aan namens de aangemelde persoon. |
| `update_register` | `PUT /api/registers/:id` | Schrijven | Wijzigt een register (prefix, aantal cijfers). |
| `cancel_register` | `DELETE /api/registers/:id` | In twee stappen | Annuleert of deactiveert een register (prefix, aantal cijfers); niets wordt verwijderd. |
| `list_pieces` | `GET /api/pieces` | Lezen | Lijst van de wachtrij « Te registreren » van een entiteit (standaard status a_enregistrer, of rejetee) of van de stukken van een brief (mail_id). |
| `get_piece` | `GET /api/pieces/:id` | Lezen | Leest de beschrijving van een stuk (naam, gecontroleerd type, grootte, vingerafdruk), zonder de inhoud. |
| `read_piece_content` | `GET /api/pieces/:id/contenu` | Lezen | Leest de inhoud van een stuk in base64, enkel op uitdrukkelijke vraag van de persoon; de lezing wordt in het raadplegingslogboek ingeschreven. |
| `create_piece` | `POST /api/pieces` | Schrijven | Zet een PDF-, JPEG- of PNG-bestand (base64) in de wachtrij van een entiteit (entity_id) of voegt het toe aan een geregistreerde brief (mail_id). |
| `update_piece` | `PUT /api/pieces/:id` | Schrijven | Wijzigt de getoonde naam of de volgorde van een stuk; het bestand verandert niet. |
| `reject_piece` | `DELETE /api/pieces/:id` | In twee stappen | Weigert met een reden een stuk uit de wachtrij « Te registreren »; niets wordt verwijderd. |
| `list_consultations` | `GET /api/consultations` | Lezen | Lijst van het raadplegingslogboek (auditor van de entiteit): wie welke fiche of welk stuk geopend heeft, en wanneer. |
| `get_settings` | `GET /api/settings` | Lezen | Leest de wijzigbare parameters van de instantie (beheerder). |
| `update_settings` | `PUT /api/settings` | Schrijven | Wijzigt de parameters van de instantie: maximale grootte van een bestand, maximale grootte van een lezing door een assistent (beheerder). |
| `list_tickets_to_handle` | `GET /api/tickets/to-handle` | Lezen | Lijst van de open tickets van deze toepassing die de aangemelde persoon kan behandelen, met hun context (scherm, versie, laatste fout). |
| `list_tickets` | `GET /api/tickets` | Lezen | Lijst van de zichtbare tickets (filters status, type, queue, open_only, mine, q). |
| `ticket_stats` | `GET /api/tickets/stats` | Lezen | Stuurcijfers van de tickets (behandelaars). |
| `get_ticket` | `GET /api/tickets/:id` | Lezen | Leest een ticket en zijn berichtenreeks. |
| `get_ticket_screenshot` | `GET /api/tickets/:id/screenshot` | Lezen | Geeft de schermafbeelding van het ticket terug (data-URL). |
| `create_ticket` | `POST /api/tickets` | Schrijven | Maakt een ticket aan namens de aangemelde persoon. |
| `update_ticket` | `PUT /api/tickets/:id` | Schrijven | Wijzigt een ticket (inhoud door de aanvrager zolang nieuw, behandeling door de behandelaar). |
| `change_ticket_status` | `POST /api/tickets/:id/status` | In twee stappen | Wijzigt de status van een ticket volgens de toegestane overgangen, met reden indien vereist. |
| `add_ticket_message` | `POST /api/tickets/:id/messages` | Schrijven | Voegt een bericht of interne nota toe aan een ticket. |
| `list_faq` | `GET /api/faq` | Lezen | Lijst van de vragen van de lokale FAQ. |
| `get_faq` | `GET /api/faq/:id` | Lezen | Leest een vraag van de lokale FAQ. |
| `create_faq` | `POST /api/faq` | Schrijven | Voegt een vraag toe aan de lokale FAQ (beheerder of registerbeheerder). |
| `update_faq` | `PUT /api/faq/:id` | Schrijven | Wijzigt een vraag van de lokale FAQ (beheerder of registerbeheerder). |
| `deactivate_faq` | `DELETE /api/faq/:id` | In twee stappen | Trekt een vraag van de lokale FAQ in (deactivering). |
| `get_ticket_settings` | `GET /api/settings/tickets` | Lezen | Leest de instellingen van de tickets: ITIL-termijnen per prioriteit, heropeningstermijn, rollen van elke wachtrij (beheerder). |
| `update_ticket_settings` | `PUT /api/settings/tickets` | Schrijven | Wijzigt de instellingen van de tickets (beheerder); de wijziging wordt gelogd. |
| `list_users` | `GET /api/users` | Lezen | Lijst van de accounts (beheerder). |
| `get_user` | `GET /api/users/:id` | Lezen | Leest een account (het eigen, of elk account voor de beheerder). |
| `create_user` | `POST /api/users` | Schrijven | Maakt een account aan: gegenereerd wachtwoord (één keer getoond) of ingegeven, verplichte wijziging optioneel (beheerder). |
| `update_user` | `PUT /api/users/:id` | Schrijven | Wijzigt een account (beheerder). |
| `deactivate_user` | `DELETE /api/users/:id` | In twee stappen | Deactiveert een account en sluit zijn sessies (beheerder). |

## Vakprompts

| Prompt | Titel | Argumenten |
| --- | --- | --- |
| `courriers_en_retard` | Mijn brieven met achterstand | Geen |
| `resumer_courrier` | Een brief samenvatten | `numero` (verplicht) |
| `preparer_reponse` | Een antwoord voorbereiden | `numero` (verplicht), `langue` (facultatief) |
| `courriers_a_viser` | Brieven die op mijn visum wachten | Geen |
| `chiffres_du_trimestre` | Cijfers van het kwartaal | `entite` (verplicht) |

## Parameters

Parameters die in de databank staan (`app_settings`), met hun standaardwaarde. Een geheim wordt versleuteld en nooit teruggegeven.

| Sleutel | Standaard | Geheim |
| --- | --- | --- |
| `auth.client_id` | leeg | Nee |
| `auth.client_secret` | leeg | Ja |
| `auth.domains` | leeg | Nee |
| `auth.mode` | `local` | Nee |
| `auth.public_url` | leeg | Nee |
| `auth.tenant` | leeg | Nee |
| `gdpr.aipd_ref` | leeg | Nee |
| `gdpr.aipd_status` | `a_faire` | Nee |
| `gdpr.dpo_contact` | leeg | Nee |
| `gdpr.register_fr` | leeg | Nee |
| `gdpr.register_nl` | leeg | Nee |
| `gdpr.rights_fr` | leeg | Nee |
| `gdpr.rights_nl` | leeg | Nee |
| `intake.client_id` | leeg | Nee |
| `intake.client_secret` | leeg | Ja |
| `intake.dedup_days` | `30` | Nee |
| `intake.depot_enabled` | `0` | Nee |
| `intake.enabled` | `0` | Nee |
| `intake.last_purge` | leeg | Nee |
| `intake.mailboxes` | `[]` | Nee |
| `intake.purge_days` | `31` | Nee |
| `intake.tenant_id` | leeg | Nee |
| `mail.from_address` | leeg | Nee |
| `mail.from_name` | leeg | Nee |
| `mail.smtp_host` | leeg | Nee |
| `mail.smtp_password` | leeg | Ja |
| `mail.smtp_port` | `587` | Nee |
| `mail.smtp_secure` | `starttls` | Nee |
| `mail.smtp_user` | leeg | Nee |
| `mail.transport` | `aucun` | Nee |
| `retention.journal_years` | leeg | Nee |
| `retention.last_run` | leeg | Nee |
| `retention.outgoing_years` | leeg | Nee |
| `retention.tickets_years` | leeg | Nee |
| `security.alert_emails` | leeg | Nee |
| `security.login_fail_threshold` | `10` | Nee |
| `stats.last_quarter` | leeg | Nee |
| `stats.quarterly_report` | `0` | Nee |
| `tickets.business_roles` | `gestionnaire` | Nee |
| `tickets.it_roles` | `admin` | Nee |
| `tickets.reopen_days` | `14` | Nee |
| `tickets.sla_json` | `{"P1":[1,8],"P2":[4,24],"P3":[8,72],"P4":[24,240]}` | Nee |
| `webhooks.allowed_hosts` | leeg | Nee |

## Standaardwaarden van de instantie

Waarden van `backend/config/instance.defaut.json`, die door de parameters in de databank worden vervangen.

| Sleutel | Standaard |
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

## Variabelen van het bestand .env

Namen gelezen in `.env.example`. De waarden worden op de server gezet, nooit in de repository.

`APP_NAME`, `HTTPS_PORT`, `HTTP_PORT`, `PUBLIC_HOST`, `APP_ENVIRONMENT`, `JWT_SECRET`, `CONFIG_ENC_KEY`, `DB_ENGINE`, `COMPOSE_PROFILES`, `PG_PASSWORD`, `LOGIN_RATE_MAX`
