# Sécurité

Comment la sécurité de l'application est contrôlée, et où en lire le résultat. Le journal complet, version par version, avec la preuve de chaque contrôle, est dans `docs/SECURITE.md`, en français. Ce document en donne la méthode et l'état à la dernière relecture complète.

## Méthode

La grille de sécurité du standard compte 53 lignes en onze familles. Chaque ligne nomme une faille à exclure, la règle qui l'exclut et le contrôle qui le prouve.

- Un contrôle est un test automatique chaque fois que c'est possible. Il tourne à chaque `npm test`, sur le poste et sur GitHub Actions.
- Un test de sécurité doit échouer quand on retire le contrôle qu'il couvre. Cette preuve est jouée à la création du test par `docs/essais/preuves-echec.mjs`, qui neutralise le contrôle dans le code réel, lance la suite, puis restaure le fichier.
- Ce qui ne se voit qu'à l'écoute du serveur (en-têtes, fichiers cachés, cookie, redirection) se contrôle sur l'instance installée, par `frontend/help-capture/recette-v093.mjs` et `frontend/help-capture/recette-v0100.mjs`.
- Un contrôle qui n'a pas tourné s'écrit « non joué », jamais « conforme ».
- Trois contrôles ne restent jamais non joués : secrets versés au dépôt, contrôle d'accès côté serveur, accès à l'objet d'autrui.
- GitHub analyse chaque demande de fusion par CodeQL et suit les dépendances par Dependabot. Une alerte CodeQL nouvelle se corrige avant la fusion.

## Où sont les contrôles

| Sujet | Fichier |
| --- | --- |
| Session, CSRF, en-têtes, erreurs, SQL sans interpolation | `backend/tests/securite.test.js` |
| Dépôt public sans secret, sans adresse réelle | `backend/tests/depot.test.js`, `backend/tests/portabilite.test.js` |
| Cloisonnement des entités, droits par rôle | `backend/tests/courrier.test.js`, `backend/tests/attribution.test.js`, `backend/tests/traitement.test.js` |
| Confidentialité, protection de l'assistant | `backend/tests/confidentialite.test.js` |
| Fichiers déposés : type réel, taille, chemin | `backend/tests/pieces.test.js`, `backend/tests/defense-e100.test.js` |
| Connexion Microsoft | `backend/tests/sso.test.js` |
| Parité de l'API et des outils MCP, confirmation en deux temps | `backend/tests/mcp.test.js` |
| Jetons, webhooks, OAuth du connecteur | `backend/tests/connecteurs.test.js` |
| Schémas fermés, exposition des réponses, limite du connecteur, construction des images | `backend/tests/grille.test.js` |
| Routes montées égales à la référence écrite | `backend/tests/documentation.test.js` |
| Accès à l'objet d'autrui, route par route | `backend/tests/idor.test.js` |
| Alertes de sécurité, webhooks limités, transfert entre entités | `backend/tests/transfert-securite.test.js` |

## État à la relecture complète

La grille a été rejouée en entier pour la version 0.9.3. Le détail de chaque ligne est dans `docs/SECURITE.md`.

| Résultat | Lignes |
| --- | --- |
| Conforme | 46, dont 7 avec une réserve |
| Écart consigné | 3 |
| Règle en place, contrôle non joué | 1 |
| Non joué | 1 |
| Sans objet | 2 |

Depuis la version 0.10.0, cinq réserves ou écarts sont levés : SSRF des webhooks, alertes de sécurité, test généré de l'accès à l'objet d'autrui, test de l'algorithme du jeton d'identité, alertes sur des outils de développement (audit complet à 0 dans les deux dossiers). Le décompte devient 48 conformes, dont 4 avec une réserve, et 1 écart consigné (dépendances hors liste).

## Ce qui reste ouvert

Ces points sont réunis dans un écart numéroté (`ECARTS-CDC.md`, E115) et se traitent avant la mise en production. Les quatre premiers sont fermés depuis la version 0.10.0.

1. Fermé en 0.10.0 : un webhook ne part qu'en `https` vers une adresse publique ; l'adresse est contrôlée à la création et à chaque envoi, après résolution du nom. Une exception se règle par hôte, dans Paramètres › Sécurité.
2. Fermé en 0.10.0 : une alerte part par courriel sur une rafale de refus de connexion, un droit d'administrateur donné, un réglage de connexion, de relève ou de sécurité changé, un jeton ou un webhook créé.
3. Fermé en 0.10.0 : `backend/tests/idor.test.js` parcourt toutes les routes à identifiant et vérifie qu'une personne d'une autre entité ne lit ni ne modifie rien.
4. Fermé en 0.10.0 : un jeton d'identité sans signature, signé par HMAC avec la clé publique, ou dont la clé publiée n'est pas RSA, est refusé par un test propre.
5. Aucun assistant IA n'a encore été relié à une instance : le jeu de textes piégés n'a pas été joué.
6. La restauration d'une sauvegarde est écrite, pas encore jouée.
7. La revue du code par le responsable de l'application reste à faire, d'abord pour le serveur OAuth et l'import de la configuration.
8. L'en-tête HSTS attend un certificat reconnu ; la double authentification attend la connexion Microsoft.

## Signaler une faille

Une faille ne se décrit pas dans un ticket public. Prévenez le service informatique qui tient le dépôt ; la correction sort dans une version nouvelle, avec son test et sa preuve d'échec.
