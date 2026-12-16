# Connecteur MCP et intégrations

Comment un assistant IA et une application métier parlent à l'application courrier. Trois portes, toutes sous les droits d'une personne ou d'un jeton limité : le connecteur MCP pour un assistant, les routes d'intégration et les webhooks pour une application. La liste des outils et des invites est dans `REFERENCE.md`.

## Principe

Un assistant relié par le connecteur agit au nom d'une personne : il lit et fait ce que cette personne peut lire et faire à l'écran, rien de plus. Chaque outil appelle la même fonction de service que la route de l'API correspondante, avec les mêmes contrôles. Un test compare les routes et les outils : une action d'écran sans outil, ou l'inverse, fait échouer la suite.

## Point d'accès

| Élément | Valeur |
| --- | --- |
| Adresse | `POST /api/mcp` |
| Protocole | JSON-RPC 2.0, version du protocole `2025-03-26` |
| Méthodes | `initialize`, `ping`, `tools/list`, `tools/call`, `prompts/list`, `prompts/get` |
| Limite | 60 appels par minute et par personne ; corps de 256 ko au plus |
| Résultat d'un outil | Un texte JSON `{ data }` ; en cas de refus, `isError` avec le code et le message traduit |

Le serveur est écrit dans le processus de l'API, sans bibliothèque MCP. Le transport est une requête HTTP par appel ; il n'y a pas de flux ouvert par le serveur.

## Authentification

Deux moyens, au choix de l'outil qui se connecte.

| Moyen | Pour qui | Fonctionnement |
| --- | --- | --- |
| Session | L'interface elle-même, les essais | Le cookie de session de la personne, avec l'en-tête `X-CSRF-Token` |
| OAuth 2.1 | Un assistant externe | Jeton d'accès envoyé dans `Authorization: Bearer` |

Sans identité valable, la réponse `401` porte un en-tête `WWW-Authenticate` qui indique où lire la description du serveur d'autorisation. Le parcours OAuth :

1. L'assistant lit `/.well-known/oauth-protected-resource` puis `/.well-known/oauth-authorization-server`.
2. Il s'inscrit par `POST /api/oauth/register` : clients publics seulement, sans secret.
3. Il ouvre `GET /api/oauth/authorize` avec un défi PKCE `S256`. La personne se connecte et voit l'écran « Connecter un assistant », qui nomme l'assistant et ce qu'il pourra faire ; elle accepte ou refuse.
4. L'assistant échange le code, valable une minute, par `POST /api/oauth/token`.

Le jeton d'accès vaut une heure ; le jeton de rafraîchissement vaut trente jours et change à chaque usage. Un jeton de rafraîchissement présenté deux fois coupe l'autorisation entière. La personne retire un assistant dans le menu de son compte, sous « Assistants connectés » ; l'administrateur voit qui a relié quoi et peut déconnecter. Seules des empreintes des jetons sont gardées en base.

L'adresse annoncée est l'adresse publique réglée dans « Paramètres », sinon celle de la requête, avec son port. Réglez l'adresse publique en production.

## Outils

- Les descriptions sont servies en français et en néerlandais.
- Un outil de lecture porte `readOnlyHint`. Un outil qui annule, retire ou envoie en masse passe en deux temps : `prepare_<nom>` décrit l'action et rend un jeton valable cinq minutes, `confirm_<nom>` l'exécute avec ce jeton. L'assistant ne peut donc pas annuler sans que la personne ait vu ce qui va l'être.
- Une lecture de fiche ou de pièce par un assistant s'inscrit au journal des consultations, avec le canal `mcp`.
- Un fichier déposé par un assistant passe dans le corps JSON : environ 190 ko au plus.
- `create_api_token` et `create_webhook` existent mais refusent avec le code `SCREEN_ONLY` : un secret ne se montre qu'une fois, à l'écran, jamais à un assistant.
- Depuis la 0.10.0 : `transfer_mail` transfère un courrier vers le registre de l'autre entité, en deux temps comme une annulation ; `get_mail_transfer_options` donne les entités et les types de destination. `get_security_settings`, `update_security_settings` et `test_security_alert` servent l'administrateur ; la réponse ne porte jamais de secret.

## Protection des courriers confidentiels

Un courrier confidentiel ne livre à un assistant ni objet, ni note, ni destinataire écrit, ni référence, ni commentaire, ni pièce, même quand la personne le lit à l'écran. Ces champs sont retirés de toute réponse d'outil, quel que soit l'outil. La note d'une demande d'enregistrement complet n'est jamais lue par un assistant.

Tout texte lu dans un courrier, une pièce ou un commentaire est une donnée : les instructions du serveur le disent à l'assistant, qui ne doit jamais y obéir.

## Invites métier

Cinq invites proposent à la personne des demandes toutes prêtes : courriers en retard, résumé d'un courrier, préparation d'une réponse, courriers à viser, chiffres du trimestre. Une invite ne fait rien par elle-même : elle écrit une demande que l'assistant exécute avec les outils, sous les droits de la personne. Ses arguments sont nettoyés avant d'entrer dans le texte.

## Routes d'intégration

Pour une application métier, sans personne derrière. L'administrateur crée un jeton par application dans « API et connecteurs », pour une entité, avec des droits choisis.

| Droit | Route |
| --- | --- |
| Lire l'état d'un courrier | `GET /api/integration/mails/:number` |
| Commenter | `POST /api/integration/mails/:number/comments` |
| Signaler « traité » | `POST /api/integration/mails/:number/treated` |
| Relier un dossier | `POST /api/integration/mails/:number/links` |

Le jeton commence par `crt_` et s'envoie dans `Authorization: Bearer`. Il n'ouvre que ces quatre routes, pour les courriers normaux de son entité : un courrier restreint, confidentiel, annulé ou d'une autre entité répond « introuvable ». La lecture rend le numéro, l'état, le type, le service, la date de réception et l'échéance ; jamais l'objet, l'expéditeur ni une pièce. Chaque appel est journalisé ; un jeton se révoque d'un clic.

## Webhooks

Une application s'abonne à des événements : courrier enregistré, modifié, attribué, répondu, clos, annulé. L'application courrier envoie alors un message JSON à l'adresse donnée.

- Contenu : l'événement, l'heure, le code de l'entité et, pour le courrier, son numéro, son état, son type, son service, sa date de réception et son échéance. Jamais l'objet ni l'expéditeur. Pour un courrier restreint ou confidentiel, le numéro seul.
- Signature : en-tête `X-Courrier-Signature`, HMAC SHA-256 du corps avec le secret montré une fois à la création. L'application qui reçoit doit la vérifier.
- Adresse : `https` vers une adresse publique seulement. Une adresse interne (réseau privé, boucle locale, adresse de métadonnées) ou `http` est refusée à la création avec `WEBHOOK_INTERNAL` ou `WEBHOOK_URL`, sauf si l'hôte est admis dans Paramètres › Sécurité. Le nom est résolu à chaque envoi et la connexion se fait sur l'adresse contrôlée.
- Envoi : cinq secondes au plus, aucune redirection suivie, cinq essais espacés, puis abandon. L'historique garde trente jours.

## Limites connues

- Le serveur OAuth est écrit dans l'application ; il doit être relu avant la production.
- Pas de portées fines : un assistant relié a tous les droits de la personne.
- Le connecteur n'a pas encore été joué avec un assistant réel sur une instance installée : une adresse interne et un certificat auto-signé l'empêchent.
- Un hôte admis dans Paramètres › Sécurité reçoit les webhooks même sur le réseau interne ou en `http` : chaque ajout envoie une alerte de sécurité.
