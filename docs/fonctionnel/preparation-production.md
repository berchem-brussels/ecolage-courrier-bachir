# Préparation de la mise en production (version 0.9.0)

Écarts E109, E18, E37, E103 et E62 du cahier des charges (exigences CA-003, CG-010, CG-014, CP-005 ; standard 9.4, 13.1, 13.5 et 17.8). Version lancée le 15/12/2026 par le conducteur (« go » sur le lot annoncé) : elle prépare l'étape 23 côté code, sans brique hors stack. Aucune dépendance ajoutée. Migration 023.

## Adresse annoncée au connecteur d'assistant (E109)

Un assistant qui se relie par OAuth 2.1 lit d'abord `/.well-known/oauth-protected-resource` et `/.well-known/oauth-authorization-server`. Ces adresses, et l'en-tête `WWW-Authenticate` du 401 de `/api/mcp`, reprennent l'adresse publique réglée dans Paramètres › Connexion. Quand elle n'est pas réglée, l'application la déduit de la requête. Jusqu'à la 0.8.0, nginx ne transmettait à l'API que le nom d'hôte (`Host $host`) : une instance servie sur un port non standard annonçait des adresses sans son port.

Depuis la 0.9.0 :

- `frontend/nginx.conf` transmet l'hôte demandé avec son port dans chaque bloc relayé vers l'API : `proxy_set_header X-Forwarded-Host $http_host;` ;
- l'API (`services/oauth.js`, `requestHost`) reprend cet en-tête seulement s'il a la forme stricte d'un hôte, avec ou sans port (nom, adresse IPv4, adresse IPv6 entre crochets ; port de 1 à 65535) ; toute autre valeur est ignorée et l'en-tête `Host` sert ;
- l'adresse publique réglée l'emporte toujours. Elle reste recommandée en production (action 57) : elle ne dépend d'aucun en-tête.

La valeur de l'en-tête vient de la requête : elle ne sert qu'à composer les adresses annoncées à l'appelant lui-même, jamais une redirection ni un courriel.

## Note de version (E18)

À la première connexion qui suit une mise à jour, une fenêtre « Nouveautés de l'application » dit à la personne ce qui change pour elle, en français ou en néerlandais.

- Les notes sont livrées avec le code : `backend/config/notes-version.json`, la plus récente d'abord. Une ligne marquée `admin` n'est montrée qu'aux administrateurs. Un test refuse une version sans note, ou une note qui n'a pas les mêmes lignes dans les deux langues : chaque version écrit la sienne.
- Le serveur garde, par compte, la dernière version dont la note a été lue (`users.last_seen_version`). « J'ai compris » l'inscrit : la fenêtre ne revient pas, sur aucun poste, avant la mise à jour suivante. Fermée par la croix ou par Échap, elle n'est pas inscrite et revient à la connexion suivante.
- Un compte créé reçoit la version du jour : sa première connexion n'affiche pas la note d'une mise à jour qu'il n'a pas connue.
- La fenêtre se relit à tout moment par le menu du compte, « Nouveautés », avec les notes des quatre versions précédentes.
- Elle ne s'ouvre pas d'elle-même par-dessus le changement de mot de passe imposé, ni quand le navigateur est piloté par un outil d'essai (comme la visite guidée).

Routes : `GET /api/auth/release-notes`, `POST /api/auth/release-notes/seen` (session et jeton anti-CSRF) ; `release_note_pending` dans le profil rendu par la connexion et par `/api/auth/me`. Ce sont des routes de session, comme les préférences : elles n'ont pas d'outil MCP. Aucune donnée de courrier.

## Conservation étendue (E37, E103)

La tâche de conservation (chaque nuit, ou « Appliquer maintenant » dans l'écran RGPD) traitait les courriers entrants et les personnes. Elle traite aussi, depuis la 0.9.0, le courrier sortant, le journal et les tickets. Trois **durées générales** en années se règlent dans RGPD › Conservation, sous le tableau des types (administrateur ; lecture pour l'auditeur) ; elles sont vides à l'installation.

| Objet | Règle | Ce qui est retiré | Ce qui reste |
| --- | --- | --- | --- |
| Courrier sortant | Envoyé ou abandonné seulement. Anonymisé quand le courrier entrant auquel il répond l'est (même passage, même sans durée générale), ou quand sa date d'envoi plus la durée générale est passée | Objet, référence, texte, signataire, numéro de suivi, motifs, notes de l'historique ; le document final déposé est effacé du disque | Numéro de départ, dates, service, mode d'envoi, statut |
| Journal | Passé la durée du journal | Lignes du journal d'audit, du journal des consultations et des appels des applications métier | Les lignes plus récentes ; le passage lui-même est inscrit |
| Tickets | Résolu, clos, rejeté ou annulé, depuis plus longtemps que la durée des tickets | Titre, description, attendu, constaté, contexte, capture, texte des messages, motif et résolution | Référence, type, priorité, état, dates, événements |
| Contact « personne » | Tous ses courriers, entrants et sortants, sont anonymisés | Nom, coordonnées, numéro d'entreprise | La ligne, marquée |

Tant qu'une durée générale est vide, rien n'est effacé pour elle : la 0.9.0 n'efface rien de plus à l'installation, sauf les réponses envoyées à un courrier entrant déjà anonymisé. Un brouillon, un courrier en cours de validation et un ticket ouvert ne sont jamais touchés. La simulation (« Simuler ») et l'historique des passages comptent les courriers sortants, les lignes de journal et les tickets. Le journal d'audit note l'ancienne et la nouvelle durée, et les nombres de chaque passage, jamais un contenu.

Limites : la FAQ locale n'est pas concernée (elle ne porte pas de donnée de personne) ; les durées générales valent pour toute l'instance, pas par entité ; l'auteur d'un ticket reste lié à son compte ; pas d'option « suppression » à la place de l'anonymisation, pas de rôle DPO distinct (E103, à décider avec Renaud).

## Export et import de la configuration (CP-005, E62)

Administration › Paramètres, carte « Configuration », administrateur seulement.

**Export.** « Exporter la configuration » télécharge un fichier JSON `courrier-configuration-AAAA-MM-JJ.json`. Il porte : entités, registres, services (parent, entités), types de courrier (délais, accusé, conservation), motifs de clôture, jours fériés et fermetures, réglages des rappels, modèles de message et de lettre, validation du courrier sortant, circuits de visa actifs, règles de proposition sur l'objet ou la boîte, FAQ locale, et dix-neuf paramètres généraux (taille des fichiers, tickets, textes RGPD, durées générales de conservation, durées de doublon et de purge de la relève, rapport trimestriel). Tout y est désigné par un nom (code d'entité, nom français d'un service, libellé d'un type), jamais par un identifiant de base.

Ce qui n'y entre jamais : aucun secret (mot de passe de messagerie, secrets Entra ID, secrets de webhook, jetons), aucun réglage propre à une instance (connexion, messagerie, boîtes relevées, adresse publique), aucun compte, aucun contact, aucun courrier, aucune pièce, aucun compteur de numérotation. Les règles de proposition sur un expéditeur désignent un contact : elles ne voyagent pas (leur nombre est dit dans `omitted`). Seule donnée de personne : l'adresse de travail de l'agent nommé à une étape d'un circuit.

**Import.** « Choisir un fichier à importer », puis « Simuler l'import » : rien n'est écrit ; le tableau montre par section ce qui serait créé, mis à jour, inchangé ou ignoré, avec la raison de chaque ligne ignorée. « Importer » ne s'allume qu'après la simulation ; le serveur exige le jeton de la simulation du même fichier, par la même personne, depuis moins de quinze minutes, et ce jeton ne sert qu'une fois.

- L'import ajoute et met à jour. Il ne supprime, ne désactive ni ne réactive jamais rien ; les entités d'un service s'ajoutent, aucune n'est retirée.
- Il se fait en une seule transaction : tout ou rien. La simulation joue exactement le même code puis annule la transaction : son bilan est celui que l'import donnera sur la même base.
- Refus nommés, qui n'empêchent pas le reste : entité inconnue ; préfixe déjà pris ; registre qui a déjà attribué des numéros (sa numérotation ne change plus) ; service sans entité ; parent introuvable ou en boucle ; modèle vide ou champ entre accolades inconnu ; circuit sans cible, à type ou service introuvable, à agent nommé introuvable, annulé sur l'instance, en cours sur des courriers, ou en doublon de cible ; règle sans cible ou à boîte mal formée ; paramètre hors liste ou valeur refusée.
- Un fichier d'un autre format, ou qui porte un champ inconnu, est refusé en entier (400). Taille : 2 Mo au plus (serveur et nginx).
- Journal : `config.export` et `config.import` avec l'empreinte SHA-256 du fichier et des nombres par section, jamais le contenu. La carte montre les dix derniers transferts.

Routes : `GET /api/config-transfer`, `GET /api/config-transfer/export`, `POST /api/config-transfer/simulate`, `POST /api/config-transfer/import`. Outils MCP : `list_configuration_transfers`, `export_configuration`, `simulate_configuration_import`, `import_configuration` (en deux temps : `prepare_` simule et montre le bilan, `confirm_` importe). Le jeton de simulation de l'écran n'est jamais rendu à un assistant.

Usage prévu à la mise en production : exporter depuis l'acceptance, créer les comptes sur la production (écran Utilisateurs ou Import), régler à la main la connexion, la messagerie et la relève, importer le fichier, relire le bilan.

## Tests

`backend/tests/preparation-production.test.js` (18 tests depuis la 0.9.1, sur sql.js et sur PostgreSQL 16) ; `frontend/src/test/preparation-production.test.tsx` (5 tests, avec axe) et `note-version.test.tsx` (4 tests, avec axe) ; `frontend/help-capture/recette-v090.mjs` (47 contrôles) dans `recette-tout.mjs`. Preuves d'échec : `docs/SECURITE.md`, section « Version 0.9.0 ».

## Version 0.9.1 : comparaison des textes à l'import (E113)

À l'import, un texte en place et le texte du fichier sont comparés rognés tous les deux, fins de ligne Windows ramenées à `\n` : entités (noms), jours fériés (libellé), modèles de message (objet, texte), étapes de circuit (libellé), FAQ locale (question en néerlandais, réponses). Un texte qui ne diffère que par des espaces en début ou en fin est « inchangé » et n'est pas réécrit ; le fichier exporté rejoué sur la même instance ne change donc rien, même si un texte y a été enregistré avec des espaces de bord. En 0.9.0, seul le texte du fichier était rogné : constat de la recette sur l'instance d'acceptance. `frontend/help-capture/recette-v091.mjs` (11 contrôles).
