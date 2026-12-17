# Architecture

Application courrier : gestion du courrier entrant et sortant de deux entités, l'administration communale et le CPAS. Ce document décrit comment elle est construite. Les listes complètes (migrations, tables, routes, outils MCP, paramètres) sont dans `REFERENCE.md`, écrit par le code à chaque version. Le français fait foi ; les versions néerlandaise et anglaise sont des traductions à faire relire.

## Vue d'ensemble

Deux conteneurs Docker Compose, un troisième après la bascule de la base.

| Conteneur | Rôle |
| --- | --- |
| `courrier-web` | nginx : sert l'interface construite, relaie `/api/` vers l'API, termine HTTPS, redirige HTTP vers HTTPS, pose les en-têtes de sécurité |
| `courrier-api` | Node 20 et Express 4, port interne `3001`, jamais publié ; utilisateur `appuser` (`10001`), non root |
| `courrier-db` | PostgreSQL 16, seulement avec le profil `postgres` ; port jamais publié (voir `EXPLOITATION.md`) |

Le nom des conteneurs vient de `APP_NAME` dans `.env`. Rien ne varie dans `docker-compose.yml` : tout ce qui change d'une instance à l'autre vient de `.env` ou des paramètres saisis dans l'administration.

## Données sur le disque

Le volume `db-data` est monté sur `/app/data` dans l'API. Il contient tout ce qui doit être sauvegardé.

| Chemin | Contenu |
| --- | --- |
| `/app/data/app.db` | Base `sql.js`, tant que la bascule vers PostgreSQL n'est pas faite |
| `/app/data/pieces/` | Fichiers du courrier entrant, sous un nom généré par le serveur, rangés par année et par mois |
| `/app/data/pieces/tmp/` | Fichiers en cours de réception, effacés à la fin de l'envoi et, pour un envoi interrompu, après une heure |
| `/app/data/pieces/sortant/` | Documents finals déposés sur un courrier sortant, rangés par année et par mois |
| `/app/data/depot/` | Dépôt des copieurs, un sous-dossier par code d'entité ; remplaçable par `DEPOT_DIR` |

Aucun fichier n'est servi par nginx : une pièce se lit par une route de l'API qui contrôle le droit de la personne. Le volume `ssl-certs` porte le certificat ; le volume `pg-data` porte la base PostgreSQL.

## Couches du serveur

| Couche | Fichiers | Règle |
| --- | --- | --- |
| Amorçage | `backend/src/config.js`, `backend/src/index.js` | En production, un secret absent, trop court ou d'exemple arrête le démarrage |
| Base | `backend/src/database.js`, `backend/src/pg-handle.js` | SQL écrit à la main, paramètres liés, aucun ORM ; migrations numérotées, appliquées au démarrage, jamais modifiées après livraison |
| Droits | `backend/src/auth.js`, `backend/src/rights.js`, `backend/src/services/access.js` | Session par cookie ; rôles par entité ; le droit de lire un courrier se décide à un seul endroit |
| Services | `backend/src/services/` | Une fonction par action, appelée à la fois par la route et par l'outil MCP : mêmes contrôles des deux côtés |
| Routes | `backend/src/routes/`, `backend/src/schemas.js` | Chaque route d'écriture a un schéma ajv qui refuse tout champ inconnu |
| MCP | `backend/src/mcp.js` | Outils décrits en français et en néerlandais ; un outil qui annule passe en deux temps |
| Tâches | `backend/src/jobs.js` | Minuteries dans le processus de l'API ; jamais en test |

Une réponse de succès a la forme `{ data, meta }`, où `meta` porte toujours `envelope: 1` ; une erreur a la forme `{ error: true, code, message }`, le message étant traduit dans la langue de la personne. Aucune erreur ne rend de trace technique.

## Rôles et droits

Un rôle vaut pour une entité. Une personne peut avoir un rôle à l'administration communale et un autre au CPAS ; un rôle dans l'une ne donne rien dans l'autre.

| Rôle | Portée | Ce qu'il fait |
| --- | --- | --- |
| `admin` | Application | Comptes, entités, registres, services, paramètres, connecteurs. Ne lit pas le contenu du courrier sans rôle de registre |
| `secretariat` | Entité | Enregistre, corrige, attribue, annule ; tient la file des fichiers ; rouvre un courrier clos |
| `gestionnaire` | Entité | Comme le secrétariat, plus les types de courrier, les modèles, les circuits et la FAQ locale |
| `chef_service` | Entité | Lit le courrier de ses services, nomme l'agent, clôt, valide un courrier sortant |
| `agent` | Entité | Lit le courrier de ses services ou qui le nomme, le prend en charge, le commente, le clôt |
| `auditeur` | Entité | Journal des consultations, statistiques, écran RGPD en lecture ; jamais le contenu d'un courrier |

`backend/src/services/access.js` décide qui lit un courrier (`canSeeMail`) et ce qu'il peut y faire (`mailRights`). Le résultat est rendu dans le champ `rights` de la fiche : l'écran ne propose que ce que le serveur acceptera. Le même contrôle sert aux listes, aux compteurs, à la recherche, aux exports, aux notifications et aux outils MCP.

## Domaines fonctionnels

| Domaine | Services | Tables principales |
| --- | --- | --- |
| Référentiels | `entities.js`, `org-services.js`, `mail-types.js`, `contacts.js`, `users.js` | `entities`, `registers`, `org_services`, `mail_types`, `contacts`, `users`, `user_roles`, `user_services` |
| Courrier entrant | `mails.js`, `pieces.js`, `corrections.js`, `transfer.js` | `mails`, `register_counters`, `pieces`, `mail_date_changes` |
| Attribution et traitement | `attribution.js`, `processing.js`, `tasks.js`, `batch.js` | `mail_attributions`, `mail_copies`, `mail_events`, `mail_comments`, `mail_tasks` |
| Confidentialité | `confidentiality.js` | `mail_designees`, `mail_confidentiality_changes` |
| Délais et rappels | `deadlines.js`, `reminders.js`, `notifications.js`, `notify-mail.js` | `holidays`, `entity_deadline_settings`, `mail_due_changes`, `reminder_log`, `notifications` |
| Circuits de visa | `circuits.js` | `circuits`, `circuit_steps`, `mail_circuits`, `mail_circuit_events`, `proposal_rules` |
| Courrier sortant | `outgoing.js`, `outgoing-batch.js`, `letters.js`, `templates.js`, `acks.js`, `mailer.js` | `outgoing_mails`, `outgoing_events`, `outgoing_documents`, `letter_templates`, `message_templates` |
| Relève | `intake.js` | `inbound_emails` |
| Pilotage | `dashboard.js`, `stats.js`, `exports.js`, `favorites.js` | `mail_favorites`, `saved_filters` |
| RGPD | `gdpr.js`, `retention.js`, `consultations.js` | `consultations`, `audit_log`, `anonymisation_runs` |
| Connecteurs | `oauth.js`, `api-tokens.js`, `webhooks.js`, `links.js`, `imports.js`, `config-transfer.js` | `oauth_clients`, `oauth_tokens`, `api_tokens`, `webhooks`, `webhook_deliveries`, `mail_links`, `mail_college`, `import_runs`, `config_transfers` |
| Sécurité | `security-alerts.js` | `security_alerts` |
| Aide et support | `faq.js`, `tickets.js`, `release-notes.js` | `help_faq`, `tickets`, `ticket_messages` |
| Suppléances | `substitutions.js` | `substitutions`, `mail_acting` |

Chaque domaine a sa fiche fonctionnelle dans `docs/fonctionnel/`, en français.

## Numérotation

Chaque entité a un registre d'entrée et un registre de départ, avec un préfixe et un nombre de chiffres. Le numéro s'attribue dans une transaction : création du compteur de l'année si besoin, incrément, lecture, insertion. L'année est celle de la date de réception pour un courrier entrant, celle de la validation pour un courrier sortant. Un numéro annulé reste au registre et n'est jamais réutilisé. Le préfixe se fige au premier numéro attribué.

## Confidentialité

Trois niveaux, choisis à l'enregistrement : normal, restreint (lu du registre et des personnes désignées) et confidentiel (pli remis fermé : lu du registre et de son destinataire, sans objet ni fichier). Le niveau est relu en base à chaque contrôle. Un courrier confidentiel ne livre ni objet, ni note, ni pièce à un assistant IA, même pour une personne qui le lit à l'écran.

## API

- Session par cookie `app_session` : `HttpOnly`, `SameSite=Strict`, `Secure` en HTTPS, huit heures ; seule une empreinte est gardée en base.
- Toute écriture par cookie exige l'en-tête `X-CSRF-Token`.
- Limites par minute et par adresse : 3 000 lectures, 120 écritures ; 15 connexions par quart d'heure.
- Corps JSON de 256 ko au plus ; limites propres pour les fichiers, les captures de ticket et le fichier de configuration, les mêmes dans `frontend/nginx.conf`.
- Le contrat OpenAPI est généré depuis les routes et leurs schémas : `GET /api/openapi.json`.
- Les routes qui répondent sans session sont dans une liste écrite ; un test refuse toute route libre qui n'y figure pas.

## Connecteur MCP et intégrations

`POST /api/mcp` reçoit du JSON-RPC, avec la session de la personne ou un jeton OAuth 2.1 : l'assistant a les droits de la personne, jamais plus. Les applications métier disposent de routes d'intégration à jeton et de webhooks signés. Le détail est dans `MCP.md`.

## Tâches planifiées

| Tâche | Rythme | Effet |
| --- | --- | --- |
| Rappels et escalades | Une fois par jour | Notifications avant et après l'échéance |
| Conservation | Une fois par jour | Anonymisation des données échues (voir `RETENTION.md`) |
| Rapport trimestriel | Au premier passage du trimestre | Courriel aux gestionnaires, s'il est allumé |
| Notifications par courriel | Toutes les deux minutes ; résumé chaque matin | Selon le choix de chaque personne |
| Relève | Toutes les cinq minutes | Boîtes partagées et dépôt des copieurs, si la relève est allumée |
| Webhooks | Chaque minute | Envois dus et reprises ; historique de trente jours |

Une tâche en échec écrit une ligne `[JOB]` au journal du conteneur et n'arrête pas l'API.

## Interface

React 18, Ant Design 5, TypeScript, construite par Vite. Un écran par fichier dans `frontend/src/pages/`. `frontend/src/api.ts` est le seul point d'accès à l'API. Tous les textes sont dans `frontend/src/i18n.ts`, en français et en néerlandais ; un test refuse une clé présente dans une seule langue. L'aide de chaque écran est une fiche de `frontend/src/help/topics/` ; ses captures sont produites par un script sur une instance de démonstration aux données fictives.

Menu, style et aide suivent depuis la 0.11.0 le kit de Renaud. Le menu est défini une seule fois, dans `frontend/src/kit/menu.tsx` : pour chaque écran, les rôles qui l'ouvrent, son groupe « Par thèmes », son groupe « Par parcours » et les mots de la recherche « Trouver un écran ». `frontend/src/kit/SideMenu.tsx` l'affiche avec un seul groupe ouvert ; la vue choisie est gardée sur le compte (`ui_menu_view`, migration `025_menu_parcours`). Le style commun est dans `frontend/src/kit/kit.css`, sur les variables de couleur de `frontend/src/index.css`. Le centre d'aide reprend le rangement du menu ; ses parcours pas à pas sont dans `frontend/src/help/journeys.ts` et ses questions générales dans `frontend/src/help/faq.ts`. Chaque personne n'y voit que les fiches et les parcours de ses rôles.

## Paramétrage

Aucune valeur propre à une administration n'est écrite dans le code : nom, couleurs, registres, services et types sont des données ou des paramètres. `backend/config/instance.defaut.json` et `backend/config/registres.defaut.json` donnent les défauts d'une base neuve. Un test de portabilité refuse une adresse, un nom ou un dossier réel dans le dépôt.

## Tests

| Suite | Commande | Ce qu'elle prouve |
| --- | --- | --- |
| Serveur | `npm test` dans `backend/` | Droits, cloisonnement, validation, migrations, sécurité ; rejouable sur PostgreSQL avec `DB_ENGINE=postgres` |
| Écrans | `npm test` dans `frontend/` | Rendu, parité des langues, accessibilité par `axe-core` |
| Aide | `npm run help:check` et `npm run help:audit` dans `frontend/` | Chaque fiche décrit l'écran tel qu'il est |
| Contraste | `npm run help:contrast` dans `frontend/` | Contraste AA de chaque écran du menu et de l'aide, puis (0.11.7) des fenêtres et des tiroirs ouverts depuis un écran, en clair et en sombre, à 360, 768 et 1280 px, mesuré dans Chrome |
| Recette | `frontend/help-capture/recette-tout.mjs` | Parcours joués sur une instance installée, depuis un poste qui l'atteint |
