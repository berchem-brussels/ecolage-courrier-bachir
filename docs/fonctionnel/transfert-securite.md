# Transfert entre entités et alertes de sécurité (version 0.10.0)

Étape 13 du planning (exigence CE-063, décisions D-17 et D-22, écart E10) et points 1 à 4 de l'écart E115 (standard 10.2, grille de sécurité). Version lancée le 16/12/2026 par le conducteur (« go » sur le lot annoncé). Aucune dépendance ajoutée ; `exceljs` quitte les dépendances de développement du serveur et `eslint` passe à la génération 10 (outils de développement seulement). Migration 024.

## Transfert d'un courrier vers l'autre entité (CE-063)

Un courrier enregistré dans le registre d'une entité alors qu'il est adressé à l'autre (une demande d'aide sociale arrivée à l'Administration communale au lieu du CPAS, par exemple) se transfère depuis sa fiche, cadre « Autre entité ». Les personnes qui tiennent le registre du CPAS sont Carine Hennion et Lirije Vrella (décision du conducteur du 16/12/2026, qui ferme D-17, D-22 et E10).

Qui peut transférer : le secrétariat ou le gestionnaire du registre d'origine, tant que le courrier n'est ni clos, ni annulé, ni confidentiel. Un courrier confidentiel ne se transfère pas : il est rendu au secrétariat, qui le réenregistre (règle CR-005 de la confidentialité). Le serveur recontrôle tout (`services/transfer.js`) ; l'écran lit le droit `rights.transfer`.

Ce que fait le transfert, en une transaction :

- le courrier reçoit un numéro dans le registre d'entrée de l'entité de destination, de l'année de sa date de réception, sans trou ;
- la destination reçoit l'objet, l'expéditeur (le contact gardé s'il a été fusionné), le destinataire, la langue, l'urgence, la référence de l'expéditeur, la date du document, le canal, le numéro de suivi, la date de réception et une copie de chaque pièce (nouveau fichier, même empreinte) ;
- le type est choisi parmi les types actifs de l'entité de destination ; celui de même libellé français est proposé. Il fixe l'échéance et l'accusé de réception de la destination ;
- le niveau « restreint » est gardé, sans personne désignée (les personnes de l'autre entité ne sont pas les mêmes) ; le niveau normal reste normal ;
- les notes, les commentaires, les tâches et l'historique interne de l'origine ne passent pas : seule la note de transfert, facultative, est visible des deux côtés ;
- l'origine passe au statut « annulé », avec le motif « Transféré / Overgedragen : <nouveau numéro> » et le lien vers la copie ; son circuit de visa en cours est interrompu ;
- la copie arrive non attribuée dans « À attribuer » de l'entité de destination ; son secrétariat et son gestionnaire reçoivent la notification « Courrier reçu par transfert d'une autre entité » ;
- le journal d'audit inscrit `mail.transfer` sur l'origine et `mail.register` sur la copie ; les webhooks reçoivent « courrier annulé » et « courrier enregistré ».

Après le transfert, le registre d'origine peut prévenir l'expéditeur par le message « Transmission à une autre administration » : le bouton « Prévenir l'expéditeur » l'ouvre avec le nom de l'entité de destination déjà rempli. Rien n'est envoyé sans clic.

Le cloisonnement reste entier : le registre d'origine ne lit pas la copie (sauf s'il tient aussi le registre de destination), le registre de destination ne lit pas l'origine.

Routes : `GET /api/mails/:id/transfer` (entités et types de destination), `POST /api/mails/:id/transfer` (corps : `entity_id`, `type_id`, `note` facultative). Outils MCP : `get_mail_transfer_options` et `transfer_mail`, en deux temps (`prepare_transfer_mail`, `confirm_transfer_mail`), comme une annulation.

## Alertes de sécurité (E115, point 2)

Paramètres › Sécurité (administrateur) règle les adresses qui reçoivent les alertes (dix au plus) et le seuil de la rafale de refus (10 par défaut, de 3 à 1000). Une alerte part par la messagerie sortante, en français et en néerlandais, sur :

| Événement | Contenu de l'alerte |
| --- | --- |
| Rafale de refus de connexion : au moins le seuil en 15 minutes, tous comptes confondus | Le nombre de refus ; jamais les adresses essayées. Une alerte par heure au plus |
| Droit d'administrateur donné à la création ou à la modification d'un compte, ou accès de secours ajouté | Le compte visé, le droit donné et le compte qui a agi |
| Réglage de connexion Microsoft, de relève ou de sécurité changé | Le réglage changé et le compte qui a agi ; jamais une valeur |
| Jeton d'application créé | Son numéro et le compte qui a agi ; jamais le jeton |
| Webhook créé ou redirigé vers une autre adresse | Son numéro et le compte qui a agi ; jamais l'adresse ni le secret |

Quand quelqu'un retire ou change les adresses, les anciennes reçoivent l'alerte de ce changement. Sans adresse ou sans messagerie réglée, rien ne part : l'alerte est inscrite avec la raison. La carte montre les dix dernières alertes. Le bouton « Envoyer une alerte d'essai » vérifie la chaîne. L'historique suit la durée du journal (écran RGPD).

Ces réglages ne sont pas dans le fichier d'export de la configuration : comme la messagerie et la connexion, ils se règlent à la main sur chaque instance.

## Webhooks limités au https vers une adresse publique (E115, point 1)

Un webhook ne part plus qu'en `https` vers une adresse publique. Sont refusées à la création (`WEBHOOK_URL` pour `http`, `WEBHOOK_INTERNAL` pour une adresse interne) : boucle locale, réseaux privés, adresses de liaison locale et de métadonnées, plages réservées, en IPv4 comme en IPv6 (y compris une IPv6 qui enveloppe une IPv4), et les noms `localhost`. À chaque envoi, le nom est résolu et la connexion se fait sur l'adresse contrôlée : un nom public qui se résoudrait plus tard vers le réseau interne est refusé (« adresse interne refusée »). Une application métier interne s'admet par son nom d'hôte dans Paramètres › Sécurité ; l'ajout envoie une alerte.

## Tests et recette

- `backend/tests/transfert-securite.test.js` : transfert (droits, refus, numérotation, pièces, notifications, journal, MCP), webhooks, résolution gardée, alertes.
- `backend/tests/idor.test.js` (E115, point 3) : des objets fictifs de l'AC portent une marque unique ; toutes les routes à identifiant du routeur sont appelées par deux personnes qui n'y ont pas droit, en lecture et en écriture ; aucune réponse ne contient la marque et la base ne change pas.
- `backend/tests/sso.test.js` (E115, point 4) : jeton sans signature, HMAC signé avec la clé publique, RS512, clé inconnue, clé publiée non RSA, mauvaise signature : refusés.
- `frontend/src/test/transfert-securite.test.tsx` : cadre « Autre entité » et carte « Sécurité », avec axe.
- `frontend/help-capture/recette-v0100.mjs` : sur l'instance installée, transfert d'un courrier fictif de l'AC vers le CPAS, lu par un compte de test du secrétariat du CPAS, puis annulé ; alerte « jeton » ; webhooks internes refusés. Le compte de test est désactivé à la fin.
