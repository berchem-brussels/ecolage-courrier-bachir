# Grille de sécurité, version 0.9.4 du 16/12/2026

Résultat de la grille de la section 10.2 du standard. **La grille a été rejouée en entier, ligne par ligne, pour la version 0.9.3 : voir la section « Version 0.9.3 » à la fin de ce document, qui fait foi pour l'état présent.** Le tableau ci-dessous garde, version après version, les contrôles propres à chaque fonction livrée. « Automatisé » : test qui tourne à chaque `npm test`. « Non joué » : contrôle qui n'a pas pu tourner dans le bac à sable ; il se joue à la recette sur NIXUS. Décomptes relevés sous Node 22.22.2 dans le bac à sable de Claude ; les images utilisent Node 20.19.5.

## Contrôles

| Famille | Contrôle | Résultat | Preuve |
| --- | --- | --- | --- |
| Secrets | Aucun secret de repli ; démarrage refusé sans secret en production | Conforme | `securite.test.js`, statique |
| Secrets | Archive sans `.env` ni base | Conforme | `tar tzf` avant livraison ; `depot.test.js` |
| Secrets | Dépôt public : aucune adresse, aucun port ni dossier du serveur d'acceptance, aucune clé ou jeton écrit en clair, ni standard, ni cahier des charges, ni fichier d'instance | Conforme | `depot.test.js` ; en échec avant l'assainissement des documents |
| Secrets | Fichier de l'instance (services réels) exclu du dépôt | Conforme | `atelier.test.js` |
| Secrets | Erreur sans trace technique | Conforme | `securite.test.js` |
| Secrets | Aucun compte créé par le code ; premier administrateur par l'écran d'installation | Conforme | `api.test.js` |
| Authentification | Toute route hors liste écrite exige une session (84 routes, dont les 6 de la connexion Microsoft de la 0.2.5, les 11 des tickets de la 0.2.6, les 5 de la FAQ de la 0.2.8 et les 7 de l'attribution, des membres d'un service et des notifications de la 0.3.0 ; liste écrite des routes libres : santé, version, paramètres publics, installation, connexion locale, configuration de connexion, départ et retour Microsoft) | Conforme | `securite.test.js` |
| Authentification | Cookie HttpOnly, SameSite=Strict, Secure ; empreinte seule en base | Conforme | `securite.test.js` |
| Authentification | Jeton inventé, expiré ou fermé refusé ; déconnexion et désactivation ferment la session | Conforme | `securite.test.js`, `api.test.js` |
| Authentification | Connexion Microsoft : code d'autorisation avec PKCE S256, `state` et `nonce` aléatoires, aucun `prompt` ni `max_age` | Conforme | `sso.test.js` ; adresse relevée dans Chromium contre un faux Microsoft |
| Authentification | Jeton d'identité : signature fausse, autre locataire, autre application (audience), expiré ou `nonce` différent refusés, aucune session ouverte | Conforme | `sso.test.js` ; contrôles retirés un à un, voir la section des preuves |
| Authentification | Cookie d'état `SameSite=Lax`, `Path=/api/auth`, effacé au retour ; cookie de session `SameSite=Strict` ; les deux cookies ne s'écrasent pas | Conforme | `sso.test.js` ; Chromium |
| Authentification | `next` : adresse complète, `//`, `\` ou caractères douteux ramenés à `/`, côté serveur et côté interface | Conforme | `sso.test.js`, `connexion.test.tsx` ; défaut du gabarit corrigé (E30) |
| Authentification | État de connexion volé ou inconnu refusé ; compte inconnu, désactivé ou hors domaines refusé ; session coupée à la désactivation | Conforme | `sso.test.js` |
| Authentification | Mot de passe refusé en mode `sso` hors accès de secours ; mode `sso` et changements de comptes refusés s'ils ne laissent aucun administrateur joignable | Conforme | `sso.test.js` |
| Authentification | Secret client chiffré, jamais renvoyé, ni dans les paramètres publics, ni dans le journal, ni dans le test | Conforme | `sso.test.js` |
| Authentification | Aucune redirection automatique après la déconnexion, une erreur ou pour l'accès de secours | Conforme | `connexion.test.tsx` ; Chromium |
| Authentification | 15 essais de connexion par quart d'heure | Conforme (hérité du gabarit) | Code `routes/auth.js` |
| Authentification | Contenu d'une pièce ouvert par le seul cookie (cadre, onglet, image), refusé sans session (standard 8.3) | Conforme | `pieces.test.js` |
| Autorisation | Cloisonnement AC et CPAS sur le courrier | Conforme | `courrier.test.js` |
| Autorisation | Cloisonnement AC et CPAS sur les pièces : liste, lecture, contenu, dépôt, ajout à un courrier, rattachement à l'enregistrement, API et MCP | Conforme | `pieces.test.js` ; le test échoue quand on retire `assertRegister` de la lecture d'une pièce (preuve jouée le 20/10/2026 : 4 tests en échec) |
| Autorisation | Agent, auditeur et administrateur sans rôle de registre : aucun dépôt, aucune lecture de pièce | Conforme | `pieces.test.js` |
| Autorisation | Journal des consultations réservé à l'auditeur de l'entité, sans objet ni nom de fichier | Conforme | `pieces.test.js` |
| Autorisation | Paramètres réservés à l'administrateur | Conforme | `pieces.test.js` |
| Autorisation | Champ inconnu refusé (mass assignment), nom de stockage non modifiable | Conforme | `api.test.js`, `pieces.test.js` |
| Autorisation | Mêmes droits par l'API et par le MCP ; parité des routes et des outils, nouvelles ressources comprises | Conforme | `mcp.test.js`, `pieces.test.js` |
| Autorisation | Tickets : un demandeur ne lit ni ne voit le ticket d'un autre, ni sa capture ; notes internes invisibles du demandeur | Conforme | `tickets.test.js` |
| Autorisation | File métier limitée à l'entité du ticket : le gestionnaire d'une entité ne voit pas les tickets de l'autre ; l'administrateur (file IT) ne lit pas les questions métier ; le gestionnaire ne voit pas la file IT | Conforme | `tickets.test.js` |
| Autorisation | Entité d'un ticket limitée aux entités du demandeur ; choix obligatoire avec deux entités ; transfert vers la file métier refusé sans entité | Conforme | `tickets.test.js` |
| Autorisation | Réglages des tickets réservés à l'administrateur, par l'API et par le MCP ; au moins un rôle par file ; changement journalisé avec l'ancienne et la nouvelle valeur ; absents des paramètres publics | Conforme | `tickets.test.js` |
| Autorisation | Tickets à traiter (MCP) limités aux files de la personne | Conforme | `tickets.test.js` |
| Autorisation | Attribution : seuls le secrétariat et le gestionnaire de l'entité du courrier attribuent ; agent, responsable, auditeur, administrateur et secrétariat de l'autre entité refusés, rien n'est écrit | Conforme | `attribution.test.js` |
| Autorisation | Visibilité par service : un courrier non attribué n'est lu que du registre de l'entité ; attribué, il est lu des membres de son service, des services en copie et de l'agent nommé, de personne d'autre ; l'administrateur et l'auditeur ne le lisent jamais | Conforme | `attribution.test.js` |
| Autorisation | Un agent ou un responsable lit sans rien modifier : correction, annulation, création, ajout de fichier, renommage d'une pièce refusés (403), rien ne change en base | Conforme | `attribution.test.js` |
| Autorisation | Pièces d'un courrier : lisibles (liste, description, contenu) de qui lit le courrier ; la file « À enregistrer » reste au registre ; lectures de l'agent au journal des consultations | Conforme | `attribution.test.js` |
| Autorisation | Un rôle qui n'est plus celui d'un agent retire l'accès, même nommé ou avec un rattachement resté en base | Conforme | `attribution.test.js` |
| Autorisation | Cloisonnement AC et CPAS avec un service commun : le rôle et le rattachement valent pour une entité ; attribution, nomination, renvoi, liste des membres et compteurs de l'autre entité refusés | Conforme | `attribution.test.js` |
| Autorisation | Nomination d'un agent : compte actif, rôle d'agent ou de responsable dans l'entité, rattaché au service traitant ; responsable d'un autre service, agent simple et auditeur refusés | Conforme | `attribution.test.js` |
| Autorisation | Renvoi au secrétariat : membre du service traitant seulement, motif obligatoire, pas de renvoi d'une copie ni d'un courrier annulé ; le courrier devient illisible pour qui le renvoie | Conforme | `attribution.test.js` |
| Validation | Un service n'est jamais traitant et en copie à la fois : réattribuer au service qui était en copie le retire des copies ; une liste de copies qui contient le service traitant est refusée (409) | Conforme (0.3.1) | `attribution.test.js` ; défaut trouvé par `recette-agent.mjs` |
| Autorisation | Bannettes et compteurs : mêmes droits que la fiche, courriers annulés exclus, compteur égal à la liste, entité non permise refusée (403) | Conforme | `attribution.test.js` |
| Autorisation | Notifications : lues et marquées par leur destinataire seulement ; numéro et nature sans objet ni expéditeur ; écartées si le courrier n'est plus lisible | Conforme | `attribution.test.js` |
| Autorisation | Membres d'un service : lus par l'administrateur, le registre d'une entité du service et ses membres ; ni courriel ni donnée de compte | Conforme | `attribution.test.js` |
| Validation | Rattachement aux services : services de l'entité seulement, rôle d'agent ou de responsable seulement, rien d'écrit en cas de refus ; une mise à jour sans `service_ids` garde les services | Conforme | `attribution.test.js` |
| Données | Attribution, nomination et renvoi au journal d'audit sans objet ni expéditeur ; historique de la fiche avec motif et auteur | Conforme | `attribution.test.js` |
| Données | Migration 009 appliquée à une base de la 0.2.9 contenant un courrier : valeurs conservées, contraintes de nature actives | Conforme | `attribution.test.js` |
| Autorisation | Même droits par l'API et par le MCP pour l'attribution, la nomination, le renvoi, les compteurs, les membres et les notifications | Conforme | `attribution.test.js`, `mcp.test.js` (parité) |
| Interface | L'écran ne propose que les actions permises par le serveur (champ `rights`) : lecture seule, formulaire d'attribution, nomination, renvoi, annulation | Conforme | `attribution.test.tsx` |
| Injections | Interpolations SQL des tickets limitées à des constantes du code (colonnes, clause des files, regroupements) | Conforme | `securite.test.js`, statique |
| Validation | Capture d'un ticket : PNG ou JPEG contrôlé sur ses premiers octets, 2 Mo au plus (413 au-delà), refusée sur les écrans qui affichent du courrier (E35, E36) | Conforme | `tickets.test.js` |
| API | Corps de 4 Mo accepté sur `/api/tickets` seulement ; nginx : bloc de 4 Mo pour `POST /api/tickets`, 1 Mo ailleurs | Conforme | `tickets.test.js` (contenu de `nginx.conf`, capture de 2 Mo) |
| Données | Contexte d'un ticket : écran, version, langue, navigateur, date, dernière erreur ; chemin sans paramètre ni numéro de courrier | Conforme | `tickets.test.js`, `tickets.test.tsx` |
| Données | Conservation des tickets et de leurs captures : aucune durée appliquée (E37) | Écart connu | Étape 20 |
| Autorisation | FAQ locale : lecture par toute personne connectée ; ajout, correction et retrait réservés à l'administrateur et aux gestionnaires du registre, par l'API et par le MCP ; secrétariat et agent refusés | Conforme | `faq.test.js` |
| Autorisation | FAQ locale : une question retirée reste invisible de qui ne gère pas la FAQ, visible de qui la gère, jamais supprimée | Conforme | `faq.test.js` |
| Validation | FAQ locale : textes FR et NL obligatoires et bornés, identifiant d'écran limité à des lettres et des tirets (refus d'une injection), aucun champ en trop (auteur imposé par le serveur) | Conforme | `faq.test.js` |
| Données | FAQ locale : auteur enregistré, journal d'audit sans le texte des questions ni des réponses ; FAQ commune aux deux entités, avertissement dans la fenêtre d'ajout (E41) | Conforme, écart connu | `faq.test.js`, `aide.test.tsx` |
| Données | Captures de l'aide : produites sur l'instance de démonstration fictive, jamais sur des données réelles ; aucun nom de service réel dans le dépôt public | Conforme | `help-capture/demo-server.cjs`, `help.test.ts` |
| Injections | Texte des fiches d'aide et explications de champs : rendus par React, aucun `dangerouslySetInnerHTML` ni `innerHTML`, aucune balise HTML dans les textes | Conforme | `help.test.ts` |
| Injections | Aucune interpolation de valeur dans une requête SQL | Conforme | `securite.test.js`, statique |
| Injections | Ni `eval`, ni `Function`, ni `child_process` dans `src/` | Conforme | `securite.test.js`, statique |
| Injections | Chemin : nom de fichier généré par le serveur, chemin vérifié sous le dossier des fichiers, nom d'origine nettoyé | Conforme | `pieces.test.js` (`../../etc/passwd.pdf`) |
| Injections | XSS : aucun `dangerouslySetInnerHTML` ajouté ; nom de fichier affiché par React | Conforme | Revue du code |
| Validation | Schéma ajv sur chaque corps et chaque requête, `additionalProperties: false` | Conforme | 50 schémas |
| Validation | Dépôt : type vérifié sur les premiers octets (PDF, JPEG, PNG), type annoncé et extension ignorés, TIFF et exécutable renommé refusés, fichier vide refusé, un seul fichier par envoi | Conforme | `pieces.test.js` ; le test échoue quand on retire le contrôle du type réel (preuve jouée le 20/10/2026 : 2 tests en échec) |
| Validation | Dépôt : taille plafonnée par le paramètre de l'instance (413), fichier temporaire effacé dans tous les cas de refus | Conforme | `pieces.test.js` |
| Validation | Fichiers temporaires des envois interrompus effacés après une heure | Conforme | `pieces.test.js` |
| Validation | Aucun filtre de type à l'écran : tout fichier déposé part au serveur, qui contrôle le type réel et rend la raison du refus (0.2.1) | Conforme | `pages.test.tsx` par un vrai dépôt ; Chromium sur la pile complète : TIFF refusé avec sa raison |
| API | Limites de débit en lecture et en écriture, `trust proxy` à 1 | Conforme (hérité) | Code `app.js` |
| API | Corps JSON de plus de 256 ko refusé (413) | Conforme | `securite.test.js` |
| API | Numérotation sans doublon : vingt enregistrements simultanés | Conforme | `courrier.test.js` |
| API | Une même pièce rattachée deux fois en même temps : un seul enregistrement aboutit, aucun numéro consommé par l'autre | Conforme | `pieces.test.js` |
| API | CSRF : écriture par cookie sans jeton refusée, dépôt de fichier compris | Conforme | `securite.test.js`, `pieces.test.js` |
| En-têtes | Contenu d'une pièce : `default-src 'none'; frame-ancestors 'self'`, `X-Frame-Options SAMEORIGIN`, `nosniff`, `no-store` | Conforme | `pieces.test.js` ; le test échoue quand on retire `frame-ancestors 'self'` (preuve jouée le 20/10/2026 : 1 test en échec) |
| En-têtes | nginx : la route du contenu ne reçoit ni `X-Frame-Options DENY` ni `frame-ancestors 'none'` ; les autres routes les gardent | Conforme dans le bac à sable | `nginx.conf` livré, chargé par nginx 1.24 devant le vrai serveur ; aucun refus de cadre dans la console de Chromium. À rejouer sur NIXUS (nginx 1.27.5) |
| Dépendances | `npm audit --omit=dev` serveur | 0 vulnérabilité | Sortie du 03/11/2026 après `npm update qs` (6.16.0 vers 6.16.2, alerte parue après le 27/10/2026, E31) ; sortie du 27/10/2026 : après `body-parser` 1.20.9, `fast-uri` 3.1.9 et `multer` 2.5.0. Limite : `npm audit` ne signalait rien sur `multer` 1.4.5-lts.2 alors que Dependabot (GitHub) y relevait 10 alertes hautes ; les alertes de GitHub se lisent à chaque version en plus de `npm audit` |
| Dépendances | `npm audit --omit=dev` interface | 0 vulnérabilité | Sortie du 17/11/2026 (0.3.0) |
| Dépendances | Les suites et l'audit des dépendances de production se rejouent à chaque demande de fusion | Conforme | `.github/workflows/ci.yml`, contrôlé par `depot.test.js` ; premier passage sur GitHub à observer |
| Dépendances | Audit complet de l'interface, outils de développement compris | 0 vulnérabilité (4 en 0.2.2, 10 en 0.2.1) après `vite` 8.3.5, `@vitejs/plugin-react` 6.1.2 et `vitest` 4.1.12 | Sortie du 27/10/2026 ; la section suivante garde l'historique |
| Dépendances | `multer` 2.5.0 (génération 1.x dépréciée par l'éditeur, 10 alertes hautes relevées par Dependabot sur 1.4.5-lts.2) | Conforme ; accord de Renaud du 27/10/2026 | 82 tests serveur sur 82 avec la 2.5.0, écart E20 clos |
| Dépendances | Aucune URL externe dans l'interface construite | Conforme | Recherche dans `dist/` |
| Données | Pièces hors racine web, servies par une route qui contrôle le droit | Conforme | `pieces.test.js` |
| Données | Journal des consultations : fiche et pièce, par l'API et par le MCP | Conforme | `pieces.test.js` |
| Données | Données fictives refusées en production | Conforme | `atelier.test.js` |
| Infrastructure | Conteneur non root en `appuser` (10001) | Conforme | `id -u` = `10001` relevé sur NIXUS le 20/10/2026 (0.2.0) |
| Infrastructure | Sauvegarde quotidienne du dossier de données, fichiers déposés compris | Conforme | `data/pieces/2026/10/b801c9216d262cec1c316f9a098d930b.pdf` relevé dans la sauvegarde de NIXUS le 20/10/2026 |
| Interface | Contrôle visuel en 360, 768 et 1280 px, FR et NL, clair et sombre, sur l'interface construite derrière le `nginx.conf` livré | Conforme | Bac à sable ; rendu des pages PDF dans l'aperçu vérifié sur NIXUS dans Chrome le 20/10/2026 |
| Interface | Toute étiquette `<label for>` vise un champ de saisie (accessibilité, remplissage automatique) | Conforme | `pages.test.tsx` sur tous les écrans, la fiche et deux fenêtres ; le test échoue quand on neutralise la correction (preuve jouée le 20/10/2026 : 4 tests en échec, 12 étiquettes) |

Les trois contrôles qui ne restent jamais « non joués » (secrets commités, contrôle d'accès côté serveur, IDOR) sont conformes.

## Audit complet de l'interface

Mesure du 17/11/2026 avec la 0.3.0 : 3 vulnérabilités modérées, outils de développement seulement, aucune dans l'image servie par nginx : `@typescript-eslint/parser` (dépendance directe), `@typescript-eslint/typescript-estree` et `minimatch` (déni de service par amplification de motifs). Même chaîne `eslint` que l'écart E34 ; correction par `npm audit fix --force` (changement de génération), soumise à Renaud. L'audit des dépendances de production reste à 0.

Mesure du 03/11/2026 avec la 0.2.5 : 12 vulnérabilités modérées, toutes dans la chaîne `eslint` (`minimatch`, `glob`, `rimraf`, `flat-cache` et leurs dépendants : `eslint`, `eslint-plugin-jsx-a11y`, `@typescript-eslint/parser`), outils de développement, aucune dans l'image servie par nginx ; avis parus après le 27/10/2026. La correction demande une montée majeure d'`eslint` : accord de Renaud avant toute montée (écart E34). La CI ne bloque qu'au niveau « haute ».

Mesure du 27/10/2026 avec la 0.2.3 : 0 vulnérabilité. Avec la 0.2.2 : 4 (3 modérées, 1 haute : `vite`, `esbuild`, `vitest`, `@vitest/mocker`), outils de développement seulement. Le tableau ci-dessous est celui du 20/10/2026.

`npm audit` sans `--omit=dev`, le 20/10/2026 : 10 vulnérabilités, toutes dans les outils de construction et de test, aucune dans l'image servie par nginx.

| Paquet | Gravité | Correction | Suite |
| --- | --- | --- | --- |
| `@typescript-eslint/parser`, `typescript-estree`, `braces`, `fast-glob`, `globby`, `micromatch` | Hautes | Version 8 du parseur, changement de génération | Accord de Renaud nécessaire ; écart E19 |
| `vite`, `esbuild` | Haute, modérée | Vite 8, interdit par le standard | Écart E19 |
| `vitest`, `@vitest/mocker` | Modérées | Vitest 4.1.11 dans la même génération | `npm install` s'arrête sur une erreur interne de npm 10 (`Cannot read properties of null (reading 'edgesOut')`), liée à la dépendance paire facultative `canvas` de `jsdom`. Verrou restauré ; écart E19 |

Mises à jour faites dans la même génération, paquet par paquet par `npm update` : `@babel/core` 7.29.0 vers 7.29.7, `nanoid` 3.3.16 vers 3.3.20, `postcss` 8.5.22 vers 8.5.31, `undici` 7.28.0 vers 7.30.1. `package.json` inchangé ; verrou contrôlé par `npm ci`.

## Preuves d'échec des tests de sécurité nouveaux

Chaque contrôle a été retiré du code sur une copie, la suite `pieces.test.js` rejouée, puis le fichier restauré et comparé à l'original.

| Contrôle retiré | Tests en échec |
| --- | --- |
| Contrôle du type réel dans `services/pieces.js` | 2 : type réel ; dépôt par MCP |
| `assertRegister` de la lecture d'une pièce | 4 : cloisonnement ; rejet ; journal des consultations ; MCP |
| En-tête `frame-ancestors 'self'` de la route du contenu | 1 : en-têtes du contenu |
| Aucun (fichiers restaurés) | 0 |

## Preuves d'échec des tests de connexion (0.2.5)

Chaque contrôle a été retiré du code sur une copie, la suite concernée rejouée, puis le fichier restauré (`cmp` identique).

| Contrôle retiré | Résultat |
| --- | --- |
| Vérification de la signature du jeton d'identité | `sso.test.js` : 1 test en échec (jetons refusés) |
| Contrôle de `next` (`safeNext`) | 1 échec |
| Refus du mot de passe en mode `sso` | 1 échec |
| Garde « aucun administrateur joignable » des comptes | 2 échecs |
| Contrôle de l'audience du jeton | 0 échec avec les tests du gabarit : test ajouté (jeton d'une autre application), puis 1 échec |
| `prompt=login` ajouté à l'adresse d'autorisation | 1 échec |
| Interface : contrôle de `next` du gabarit (`startsWith('/')`) | `connexion.test.tsx` : 1 échec |
| Interface : redirection automatique après la déconnexion | 2 échecs |

## Preuves d'échec des tests de tickets (0.2.6)

Chaque contrôle a été retiré du code sur une copie, la suite concernée rejouée, puis le fichier restauré (suites complètes rejouées : serveur 110 sur 110, écrans 78 sur 78).

| Contrôle retiré | Résultat |
| --- | --- |
| Rôle de file limité à l'entité du ticket (`holdsQueue`) | `tickets.test.js` : 3 tests en échec |
| Condition SQL des files sans l'entité (liste, pilotage, MCP) | 2 échecs |
| Refus de la capture sur les écrans de courrier | 1 échec |
| Droit de lecture de la capture | 1 échec |
| Masquage des notes internes au demandeur | 1 échec |
| Refus du transfert sans entité vers la file métier | 1 échec |
| Entité du ticket limitée aux entités du demandeur | 1 échec |
| Réglages réservés à l'administrateur (couche de service, appel MCP) | 1 échec |
| Motif obligatoire aux changements de statut | 2 échecs |
| Interface : capture proposée sur un écran de courrier | `tickets.test.tsx` : 1 échec |
| Interface : choix de l'entité retiré | 2 échecs |

## Preuves d'échec des contrôles de l'aide (0.2.7)

Chaque contrôle a été contourné sur une copie, `help.test.ts` rejoué, puis le fichier restauré (suites complètes rejouées : serveur 110 sur 110, écrans 101 réussis et un test de captures ignoré hors contrôle strict).

| Contournement | Résultat |
| --- | --- |
| Clé de libellé inconnue dans une fiche | 1 test en échec |
| Infobulle retirée d'un champ | 2 échecs |
| Explication de moins de 12 caractères | 2 échecs |
| Route du menu sans fiche | 1 échec |
| Champ de saisie sans autocomplétion | 1 échec |
| Fiche retirée de la liste | 4 échecs |
| Parcours qui renvoie à la fiche d'un autre rôle | 1 échec |
| Abréviation dans une fiche | 1 échec |
| Explication qui commence par « Le champ » | 1 échec |
| Texte néerlandais identique au français | 1 échec |

## Preuves d'échec des contrôles de la 0.2.8

Chaque contrôle a été contourné sur une copie, la suite concernée rejouée, puis le fichier restauré (suites complètes rejouées : serveur 118 sur 118, écrans 114 réussis et un test strict ignoré).

| Contournement | Résultat |
| --- | --- |
| Titre de groupe de boutons redevenu un `<label>` orphelin | `pages.test.tsx` : 5 tests en échec, avec le titre « Arrivé par » cité |
| Repère du texte sans repère sur la capture | `help.test.ts` : 1 échec |
| Capture absente en français | 1 échec |
| Capture jamais utilisée | 2 échecs |
| Titres de procédure sans libellés réels | 1 échec |
| Marge des listes retirée | 1 échec |
| Parcours élargi à chaque changement | `aide.test.tsx` : 2 échecs |
| Appel d'un groupe de boutons sans infobulle | `help.test.ts` : 1 échec |
| nginx avec le dossier en repli | `tickets.test.js` : 1 échec |
| FAQ ouverte à tout lecteur | `faq.test.js` : 5 échecs |
| Gestionnaire du registre refusé | 6 échecs |
| Questions retirées visibles de tous | 1 échec |
| Texte de la question dans le journal | 1 échec |
| Identifiant d'écran sans contrôle | 1 échec |

## Preuves d'échec des contrôles de la 0.2.9

Chaque contrôle a été contourné sur une copie, la suite concernée rejouée, puis le fichier restauré (suites complètes rejouées : serveur 118 sur 118, écrans 117 réussis et un test strict ignoré).

| Contournement | Résultat |
| --- | --- |
| Titre des entités de « Nouveau service » redevenu un `Form.Item` | `pages.test.tsx` : 1 échec, avec « entity_ids -> DIV » (l'erreur de Chrome) |
| Zone de recherche du registre sans nom | `help.test.ts` : 1 échec |
| Champ de motif d'annulation d'un courrier sans nom | 1 échec |
| Capture de « Créer un compte » sur une autre procédure | 1 échec |
| Libellé d'un bouton inexistant cité par une fiche (erreur d'origine de « Entités et registres ») | L'audit `help:audit` l'a signalé avant la correction et réussit après |

## Preuves d'échec des contrôles de la 0.3.0

Chaque contrôle a été contourné sur une copie, la suite concernée rejouée, l'original jamais touché. Trois contournements n'étaient d'abord pas détectés : des tests ont été ajoutés, puis ils le sont (un test sur le rôle d'agent exigé, un sur l'exclusion des courriers annulés des bannettes « Moi », « En copie » et « À attribuer », un sur l'annulation proposée sans droit d'annulation).

Serveur (`attribution.test.js`) : 18 contournements sur 18 détectés (le dix-huitième, ajouté en 0.3.1, est le retrait de la correction de la réattribution au service en copie).

| Contournement | Tests en échec |
| --- | --- |
| Service non contrôlé à la lecture d'un courrier | 5 |
| Lecture des copies ouverte à tous les agents de l'entité | 8 |
| Rôle d'agent non exigé à la lecture | 1 (après ajout du test) |
| Rôle de registre non exigé pour attribuer | 4 |
| Motif non exigé au changement de service | 1 |
| Agent nommé sans contrôle de rattachement | 3 |
| Service d'une autre entité accepté | 15 |
| Renvoi permis à tout lecteur | 5 |
| Changement d'agent permis à un agent simple | 2 |
| Pièce d'un courrier lisible de tout agent de l'entité | 3 |
| Pièce de la file lisible d'un agent | 1 |
| Modification ouverte à qui peut lire | 1 |
| Courrier annulé encore attribuable | 1 |
| Notification d'un courrier invisible encore montrée | 1 |
| Bannette « Mon service » sans filtre d'entité | 1 |
| Services conservés à tort quand le rôle change | 2 |
| Courriers annulés dans les bannettes | 1 (après ajout du test) |
| Réattribution au service en copie sans retrait des copies (0.3.1) | 1 |

Interface (`attribution.test.tsx`) : 8 contournements sur 8 détectés.

| Contournement | Tests en échec |
| --- | --- |
| Fiche modifiable pour tout lecteur | 1 |
| Annulation proposée sans droit d'annulation | 1 (après ajout du test) |
| Motif non exigé au changement de service | 1 |
| Renvoi possible sans motif | 1 |
| Formulaire d'attribution montré à l'agent | 3 |
| Services envoyés pour tous les rôles | 2 |
| Onglet « À attribuer » montré aux agents | 2 |
| Objet du courrier dans une notification | 1 |

## Preuves d'échec des contrôles de la 0.4.0

Chaque contrôle a été contourné sur une copie, la suite concernée rejouée, l'original jamais touché. Un contournement d'interface (motif de réouverture) n'était d'abord pas détecté : un test sur un motif fait d'espaces a été ajouté, puis il l'est. Le contrôle SQL statique du serveur tolère désormais la constante `STATUS_SQL` (écart E53) ; aucune autre interpolation n'est permise.

Serveur (`traitement.test.js`) : 24 contournements sur 24 détectés.

| Contournement | Tests en échec |
| --- | --- |
| Prise en charge ouverte à tout membre du service | 3 |
| Prise en charge d'un courrier non attribué ou déjà pris | 1 |
| Clôture sans contrôle du droit | 1 |
| Clôture depuis un autre état que « en traitement » | 1 |
| Motif de clôture d'une autre entité accepté | 2 |
| Motif de clôture désactivé accepté | 1 |
| Réouverture sans rôle de registre | 2 |
| Réouverture sans motif | 1 |
| Réouverture d'un courrier qui n'est pas clos | 1 |
| Attribution d'un courrier clos | 1 |
| Changement d'agent d'un courrier clos | 1 |
| Renvoi d'un courrier clos | 1 |
| Changement d'agent sans retour à « attribué » | 1 |
| Renvoi sans retour à « enregistré » | 1 |
| Commentaire de service lisible de toute personne qui voit le courrier | 1 |
| Commentaire permis à un service en copie | 1 |
| Texte du commentaire écrit au journal d'audit | 1 |
| Consultations montrées à tout lecteur de l'historique | 1 |
| Filtre de statut sans l'avancement du traitement | 3 |
| Courriers clos encore dans « Mon service » | 1 |
| Motifs de clôture gérés sans droit de gestionnaire | 1 |
| Entité nouvelle sans motifs par défaut | 1 |
| Lecture du courrier d'une autre entité pour le traitement | 3 |
| Commentaire permis sur un courrier annulé | 1 |

Interface (`traitement.test.tsx`) : 15 contournements sur 15 détectés.

| Contournement | Tests en échec |
| --- | --- |
| Prise en charge proposée sans droit | 1 |
| Clôture proposée sans droit | 3 |
| Réouverture proposée sans droit | 1 |
| Formulaire de commentaire sans droit | 1 |
| Portée du commentaire non obligatoire | 1 |
| Motif de clôture non obligatoire | 1 |
| Motif de réouverture non obligatoire | 1 (après ajout du test du motif fait d'espaces) |
| Texte du commentaire envoyé sans nettoyage | 1 |
| Historique montré dans l'ordre inverse | 1 |
| Bouton de modification d'un commentaire | 1 |
| Onglet « Clos » montré au secrétariat | 1 |
| Désactivation d'un motif sans motif exigé | 1 |
| Texte de la cloche absent pour « clos » | 1 |
| Texte néerlandais de la prise en charge manquant | 1 |
| Note de clôture non envoyée | 1 |

## Version 0.5.0 : confidentialité

Serveur (`confidentialite.test.js`, `api.test.js`) : 19 contournements sur 19 détectés, jouée sur le code réel, un contrôle à la fois, le fichier modifié étant restauré après chaque essai.

| Contournement | Tests en échec |
| --- | --- |
| Courrier restreint ou confidentiel lu sans désignation (`canSeeMail`) | 9 |
| Bannettes et compteurs sans la condition de visibilité | 1 (deux contournements : condition retirée, niveau ignoré) |
| Droits de traitement donnés sans désignation | 1 (après ajout du test d'un état forcé en base) |
| Droit de remise annoncé sur tout courrier | 1 (après ajout de l'assertion sur un courrier normal) |
| Personne désignée : n'importe quel compte accepté | 2 |
| Courrier enregistré devenu confidentiel | 1 |
| Remise du pli répétable | 1 |
| Remise enregistrée sur un courrier non confidentiel | 1 |
| Changement de niveau sans effet accepté | 1 |
| Pli confidentiel : objet écrit gardé | 2 |
| Pli confidentiel : dépôt d'un fichier | 1 |
| Pli confidentiel : rattachement d'un fichier de la file, les deux contrôles neutralisés ensemble | 1 |
| Pli confidentiel attribué à un service | 1 |
| Protection de l'assistant retirée (CA-005) | 1 |
| Lecture d'une pièce d'un pli confidentiel par un assistant (garde-fou) | 1 (après ajout du test d'un état forcé en base) |
| Motifs de changement de niveau lisibles de tout lecteur de l'historique | 2 |
| Prise en charge sans contrôle du niveau | 1 (test d'un état forcé en base : il a révélé un écart réel, corrigé avant la livraison) |
| E75 : changer son propre rôle ou désactiver son compte | 1 |

Double contrôle voulu : neutraliser seul le contrôle de `mails.js` sur le rattachement d'un fichier de la file ne casse aucun test, car celui de `pieces.js` retient ; les deux ensemble sont détectés.

Interface (`confidentialite.test.tsx`, `attribution.test.tsx`) : 13 contournements sur 13 détectés ; 1 mutant équivalent (les personnes désignées envoyées pour le niveau « Normal » : le champ est démonté, il n'est jamais envoyé).

| Contournement | Résultat |
| --- | --- |
| Pastille de niveau jamais affichée | Détecté |
| Objet d'un pli confidentiel : texte du serveur affiché | Détecté |
| « Confidentiel » proposé pour un courrier déjà enregistré | Détecté |
| Formulaire de changement de niveau sans droit de registre | Détecté |
| Bouton de remise sans droit de remise | Détecté |
| Motif du changement non obligatoire | Détecté (après ajout du test avec les personnes choisies) |
| « Confidentiel » possible avec un fichier de la file | Détecté |
| Objet demandé pour un pli confidentiel | Détecté |
| Personnes désignées jamais demandées | Détecté |
| Destinataire de la remise absent de l'historique | Détecté (après ajout de l'assertion) |
| Changement de niveau absent de l'historique | Détecté |
| E75 : rôle de sa propre ligne modifiable | Détecté |
| E75 : « Désactiver » proposé sur sa propre ligne | Détecté |

## Version 0.6.0

Banc rejouable : `node docs/essais/preuves-echec.mjs serveur` puis `interface`, depuis la racine du dépôt. Chaque contournement est appliqué au code réel, un à la fois ; la suite qui le couvre est jouée ; le fichier est restauré même en cas d'erreur ; un contournement que la suite ne voit pas est écrit « NON DÉTECTÉ » et appelle un test.

Serveur : 28 contournements sur 28 détectés, dont un seulement après l'ajout d'un test (le filtre des courriers clos et annulés ne joue que pour la vue du registre, que le test n'éprouvait pas).

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Recherche globale sans la condition de lecture | `src/services/mails.js` | Détecté (3 en échec) |
| Export : formules de tableur non neutralisées | `src/services/exports.js` | Détecté (1 en échec) |
| Prolongation d’échéance sans motif | `src/services/deadlines.js` | Détecté (1 en échec) |
| Accusé : objet d’un courrier restreint cité | `src/services/acks.js` | Détecté (1 en échec) |
| Accusé envoyé deux fois | `src/services/acks.js` | Détecté (3 en échec) |
| Mot de passe de messagerie renvoyé | `src/services/mail-settings.js` | Détecté (2 en échec) |
| Modèle : champ inconnu accepté | `src/services/templates.js` | Détecté (5 en échec) |
| Pièce jointe donnée par un chemin de fichier | `src/services/mailer.js` | Détecté (1 en échec) |
| Tableau de bord : un agent compte toute l’entité | `src/services/dashboard.js` | Détecté (2 en échec) |
| Tableau de bord : clos et annulés comptés | `src/services/dashboard.js` | Détecté (1 en échec) après l’ajout d’un test de la vue du registre : trou de couverture réel, corrigé avant la livraison |
| Date de réception corrigée hors de l’année du numéro | `src/services/corrections.js` | Détecté (2 en échec) |
| Date de réception corrigée sans motif | `src/services/corrections.js` | Détecté (1 en échec) |
| Date de réception corrigée par un non-registre | `src/services/corrections.js` | Détecté (2 en échec) |
| Suppléance annulée encore active | `src/services/access.js` | Détecté (1 en échec) |
| Suppléance à venir déjà active | `src/services/access.js` | Détecté (4 en échec) |
| Agent nommé : n’importe quel agent lit | `src/services/access.js` | Détecté (3 en échec) |
| Suppléance réglée pour autrui par un agent | `src/services/substitutions.js` | Détecté (2 en échec) |
| Suppléance annulée par le suppléant | `src/services/substitutions.js` | Détecté (2 en échec) |
| Courrier sortant lisible de tous | `src/services/outgoing.js` | Détecté (5 en échec) |
| Courrier sortant validé par son auteur simple | `src/services/outgoing.js` | Détecté (1 en échec) |
| Circuit de validation contourné | `src/services/outgoing.js` | Détecté (2 en échec) |
| Réponse à un courrier que la personne ne lit pas | `src/services/outgoing.js` | Détecté (1 en échec) |
| Réponse à un pli : objet fixe repris | `src/services/outgoing.js` | Détecté (1 en échec) |
| Recommandé sans numéro de suivi | `src/services/outgoing.js` | Détecté (1 en échec) |
| Pont : réécriture dans les littéraux | `src/pg-translate.js` | Détecté (1 en échec) |
| Pont : booléen passé tel quel | `src/pg-handle.js` | Détecté (1 en échec) |
| Pont : transaction imbriquée validée trop tôt | `src/pg-handle.js` | Détecté (1 en échec) |
| Copie : base cible déjà remplie écrasée | `scripts/sqlite-vers-postgres.js` | Détecté (1 en échec) |

Interface : 9 contournements sur 11 détectés ; les 2 autres sont des mutants équivalents, couverts par une seconde barrière côté serveur.

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Accusé : carte sans droit | `src/components/AckCard.tsx` | Détecté (1 en échec) |
| Accusé : envoi par courriel sans adresse ni messagerie | `src/components/MessageModal.tsx` | Détecté (1 en échec) |
| Messagerie : mot de passe vide envoyé | `src/components/MailSettingsCard.tsx` | Mutant équivalent : une valeur absente n’est pas transmise par JSON et le serveur ignore une chaîne vide (test serveur « vide, il est conservé ») |
| Date de réception : carte sans droit | `src/components/ReceivedDateCard.tsx` | Détecté (1 en échec) |
| Date de réception : autre année proposée | `src/components/ReceivedDateCard.tsx` | Détecté (1 en échec) |
| Suppléances : choix de l’absent pour un agent | `src/pages/SubstitutionsPage.tsx` | Détecté (1 en échec) |
| Tableau de bord : file « À enregistrer » pour un agent | `src/pages/DashboardPage.tsx` | Mutant équivalent : la case n’existe que si le serveur envoie ce compteur, ce qu’il ne fait jamais pour un agent (test serveur « un agent ne voit que son service ») |
| Courrier sortant : motif de renvoi non obligatoire | `src/components/OutgoingDrawer.tsx` | Détecté (2 en échec) |
| Courrier sortant : eBox proposé | `src/components/OutgoingDrawer.tsx` | Détecté (1 en échec) |
| Courrier sortant : recommandé sans suivi | `src/components/OutgoingDrawer.tsx` | Détecté (1 en échec) |
| Réponse : carte sans droit ni réponse | `src/components/ReplyCard.tsx` | Détecté (1 en échec) |

Pont PostgreSQL (E85) : les valeurs passent toujours en paramètres numérotés (une chaîne piégée est stockée telle quelle, jamais exécutée : test) ; aucun littéral n'est réécrit par le traducteur (test et contournement détecté) ; le mot de passe de la base vient de `.env` seulement, n'est écrit dans aucun fichier du dépôt et le port de PostgreSQL n'est jamais publié ; une course entre le signal du fil d'exécution et la livraison de sa réponse a été trouvée par la suite complète (« réponse perdue ») et corrigée par des requêtes numérotées relues jusqu'à leur propre réponse (test de 3 000 requêtes).

Messagerie : le mot de passe SMTP est chiffré en base (`enc:`), jamais renvoyé par l'API ni par un outil MCP, masqué au journal (`***`) ; une pièce jointe n'est jamais un chemin de fichier (contenu en mémoire seulement, test et contournement détecté) ; `nodemailer` 10 (la 8.x porte une alerte haute, E87).

## Version 0.6.1

Limite des connexions (E96) : 15 par quart d'heure et par adresse, inchangée en production. `LOGIN_RATE_MAX` ne la relève que si `APP_ENVIRONMENT=acceptance` ; cinq tests (`limite-connexion.test.js`) : sans réglage 15 ; en acceptance la valeur demandée ; en production le réglage est ignoré ; une valeur vide, non entière, inférieure à 15 ou supérieure à 100 000 est ignorée. Le réglage affaiblit la protection contre les essais de mots de passe en série sur l'instance d'acceptance tant qu'il y figure : à retirer avant toute donnée réelle.

Dépendances : `npm audit --omit=dev` signalait le 08/12/2026 sept alertes côté serveur (deux hautes : `unzipper`, écriture de fichiers hors dossier à la lecture d'une archive ; `glob`), toutes tirées par `exceljs` 4.4.0, sans correctif, et deux alertes hautes côté interface (`react-router` avant 7.18.5, rendu côté serveur). Non exploitables ici (l'application n'ouvre aucune archive et ne fait pas de rendu côté serveur). Corrigé à la racine : `exceljs` sort de l'image de production (écrivain Excel maison, `xlsx-writer.js`, huit tests ; toutes les cellules sont du texte littéral, jamais une formule) ; `react-router-dom` 7.18.7. Audits à 0.

Scripts de recette : une interruption hors d'un contrôle est comptée en échec (un passage interrompu par la limite de connexion s'était dit « conforme ») ; preuve : un mauvais mot de passe donne un code de sortie 1 et « ÉCHEC interruption avant la fin » dans `recette-confidentialite.mjs`, `recette-e55.mjs` et `recette-v060.mjs`.

## Version 0.6.2

Contrôle d'adresse des réglages de messagerie (E98) : l'expression `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` prenait un temps quadratique sur « !@! » suivi de nombreux « !. » (deux alertes CodeQL hautes à la demande de fusion n° 13). Remplacée par un contrôle sans expression ambiguë, en temps linéaire (`isEmail`, 254 caractères au plus). Test `adresse-email.test.js` : adresses valides et invalides, 50 contrôles d'un texte piégé de 100 000 caractères en moins de 200 ms, et le nouveau contrôle au moins dix fois plus rapide que l'ancien sur le même texte. Preuve d'échec : l'ancienne expression remise en place fait échouer deux tests sur trois. Les deux alertes CodeQL sont à revoir fermées après la fusion.

Demande d'enregistrement complet d'un pli (E60, CR-006) : seul le destinataire nommé d'un pli confidentiel **déjà remis** demande ; une seule demande en cours ; refusée sur un courrier annulé ou qui n'est plus confidentiel ; le registre de l'entité est notifié, personne d'autre ; le journal d'audit note la demande sans le texte de la note ; un assistant (MCP) ne lit jamais la note d'un pli confidentiel. Test `demande-enregistrement.test.js` (9 tests), joué sur sql.js et sur PostgreSQL 16.15.

Interface : la liste de l'entité active ne propose que les entités où la personne a un rôle ; le serveur recontrôle l'entité à chaque appel, comme avant. Les raccourcis clavier ne font que cliquer un bouton visible : sans bouton ou sans droit, rien.

Scripts de recette : `recette-tout.mjs` n'ouvre qu'une session du compte de recette et la passe aux six scripts par la variable `RECETTE_SESSION` de leur processus (jamais dans un fichier), puis se déconnecte. Preuve : avec un mauvais mot de passe et la session partagée, `recette-faq.mjs` passe (5 contrôles) ; sans la session, il échoue à la connexion (code 1).

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Adresse : ancienne expression régulière | `services/mail-settings.js` | Détecté (2 en échec) |
| Demande : sans contrôle du destinataire | `services/confidentiality.js` | Détecté |
| Demande : sans exiger la remise | `services/confidentiality.js` | Détecté |
| Demande : plusieurs demandes en cours | `services/confidentiality.js` | Détecté |
| Demande : note lue par l'assistant | `mcp.js` | Détecté |
| Demande : note écrite au journal d'audit | `services/confidentiality.js` | Détecté |
| Demande : droit annoncé à d'autres que le destinataire | `services/access.js` | Détecté |
| Interface : bouton de demande sans le droit | `src/components/ConfidentialityCard.tsx` | Détecté |
| Entité : choix retenu ignoré | `src/components/EntityChoice.tsx` | Détecté |
| Entité : liste affichée avec une seule entité | `src/components/HeaderEntity.tsx` | Détecté |
| Raccourcis : « ? » pris dans un champ | `src/components/Shortcuts.tsx` | Détecté |
| Raccourcis : bouton désactivé visé | `src/components/Shortcuts.tsx` | Mutant équivalent dans les tests : un bouton désactivé ne réagit pas au clic dans le navigateur ; le contrôle reste une seconde barrière |
| Visite : ouverte sous un outil d'essai | `src/components/GuidedTour.tsx` | Détecté |
| Visite : ouverte à chaque fois | `src/components/GuidedTour.tsx` | Détecté |

## Version 0.6.3

Document final d'un courrier sortant (CE-103, E66) : dépôt réservé à l'auteur, au registre de l'entité et au responsable du service, tant que le courrier n'est ni envoyé ni abandonné ; PDF seulement, type vérifié sur les premiers octets (type annoncé et extension ignorés), fichier vide refusé, plafond des pièces ; nom de stockage généré par le serveur (`sortant/AAAA/MM/<32 hexadécimaux>.pdf`), chemin vérifié sous la racine des fichiers (`absolutePath`), fichier temporaire toujours effacé ; le nom d'origine ne sert qu'à l'affichage et n'entre pas au journal d'audit (empreinte et taille seulement). Lecture par une route authentifiée, mêmes droits que la lecture du courrier sortant (un autre service et l'autre entité reçoivent 404), en-têtes `default-src 'none'; frame-ancestors 'self'`, `X-Frame-Options SAMEORIGIN`, `private, no-store`. Un dépôt remplacé reste conservé (aucune suppression). Réception commune avec les pièces (`src/upload.js`, `multer` 2.x, jeton anti-CSRF exigé).

Envoi en série (CE-107) : réservé au registre de l'entité (secrétariat, gestionnaire) ; l'administrateur sans rôle de registre et le registre de l'autre entité reçoivent 403 ; « Envoyés par la poste » vérifie, dans une seule transaction, que chaque courrier est de l'entité et validé, sinon rien ne part ; le journal d'audit note chaque envoi (numéro et mode) et chaque impression (jour et nombre), jamais un objet ni une adresse. Les identifiants de la sélection passent par un motif fermé (`^[0-9]+(,[0-9]+)*$`).

PostgreSQL : `resetIdentities` insère dans une requête un nom de table lu dans le catalogue, contrôlé par `^[a-z_][a-z0-9_]*$` ; le contrôle statique « aucune interpolation de valeur dans une requête SQL » le connaît sous ce seul nom (`table`).

`npm audit --omit=dev` : 0 vulnérabilité dans les deux dossiers. CodeQL peut signaler sur `upload.js` et `outgoing.js` des alertes « Uncontrolled data used in path expression » de la même famille que E25 : les chemins y sont générés par le serveur.

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.6.3` puis `interface 0.6.3` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Document déposé après l'envoi | `services/outgoing.js` | Détecté (1 en échec) |
| Document final autre qu'un PDF | `services/outgoing.js` | Détecté (2 en échec) |
| Deux documents en vigueur | `services/outgoing.js` | Détecté (1 en échec) |
| Courriel sans le document déposé | `services/outgoing.js` | Détecté (1 en échec) |
| Document lu sans le droit de lire le courrier | `services/outgoing.js` | Détecté (2 en échec) |
| Série ouverte à tous | `services/outgoing-batch.js` | Détecté (5 en échec) |
| Série avec les brouillons | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Série avec les documents déposés | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Envoi en série d'un courrier non validé | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Envoi en série d'un courrier de l'autre entité | `services/outgoing-batch.js` | Détecté (1 en échec ; non détecté au premier passage, test renforcé) |
| Pied de page sur une page de plus | `services/letters.js` | Détecté (1 en échec) |
| Compteurs de clés laissés en arrière (PostgreSQL) | `database.js` | Détecté (1 en échec) |
| Interface : impression sans la sélection | `src/pages/OutgoingBatchPage.tsx` | Détecté (1 en échec) |
| Interface : envoi en série ouvert à un agent | `src/pages/OutgoingBatchPage.tsx` | Détecté (1 en échec) |
| Interface : cadre de dépôt sans le droit | `src/components/OutgoingDrawer.tsx` | Détecté (1 en échec) |

15 contournements détectés sur 15. Test d'écran instable : avec une attente des assertions de 20 ms et le processeur chargé, des tests de `sortant.test.tsx` échouent ; avec 5 secondes, la suite passe.

## Version 0.6.4

Défense en profondeur après les alertes CodeQL de la demande de fusion n° 17 (E100) ; la même règle s'applique aux pièces (E25).

Fichier temporaire : `pieces.tmpFile(chemin)` ne rend un chemin que pour un fichier au nom généré par le serveur (`up-` ou `mcp-` suivi de 24 caractères hexadécimaux), posé directement dans le dossier temporaire ; le chemin rendu est reconstruit à partir du dossier et du seul nom. Tout autre chemin (autre dossier, sous-dossier, `..`, autre nom, autre type qu'un texte) vaut « fichier absent » (400 `FILE_MISSING`) : le fichier visé n'est ni lu, ni déplacé, ni effacé. Le contrôle s'applique au dépôt d'une pièce (`storeFromTemp`), au dépôt du document final d'un courrier sortant (`depositDocument`) et à l'effacement du fichier reçu par `upload.js`. Avant, l'effacement de fin de requête aurait visé n'importe quel chemin passé au service : aucun appelant ne le permettait (le chemin vient de `multer` ou de l'outil MCP, au nom généré), mais rien ne l'empêchait dans le service.

Envoi en série : le service contrôle lui-même le type de ses paramètres, en plus du schéma de la route et de l'outil MCP. L'entité doit être un entier positif (`Number(['1'])` valait 1 et passait le contrôle de rôle), la date un texte `AAAA-MM-JJ`, les `ids` de l'impression un texte `4,7,9`, la langue `fr` ou `nl`, les `ids` de « Envoyés par la poste » une liste de 1 à 200 entiers positifs ; sinon 400 `VALIDATION`. `letters.dmy` ne formate qu'un texte.

Assistant (chatbot, E70) : il tourne dans le navigateur, sans appel au serveur ni modèle de langage ; la question n'est ni envoyée ni gardée (le script de recette compte les appels pendant les questions : 0). Il ne propose le bouton « Ouvrir l'écran » que si le rôle de la personne ouvre cet écran ; c'est un confort d'affichage, le serveur recontrôle chaque appel.

`npm audit --omit=dev` : 0 vulnérabilité dans les deux dossiers. Les alertes CodeQL sont à relire sur la demande de fusion de la 0.6.4 : celles qui restent sur les chemins temporaires seront des faux positifs à fermer avec Renaud (E25, E100).

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.6.4` puis `interface 0.6.4` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Pièce : chemin temporaire non contrôlé | `services/pieces.js` | Détecté (1 en échec) |
| Document final : chemin temporaire non contrôlé | `services/outgoing.js` | Détecté (1 en échec) |
| Chemin temporaire : sous-dossier accepté | `services/pieces.js` | Détecté (1 en échec) |
| Chemin temporaire : nom libre accepté | `services/pieces.js` | Détecté (1 en échec) |
| Série : entité en liste acceptée | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Série : date en liste acceptée | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Série : ids en liste acceptés | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Série : langue en liste acceptée | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Envoi en série : ids d'un autre type | `services/outgoing-batch.js` | Détecté (1 en échec) |
| Chatbot : lien proposé sans contrôle du rôle | `src/components/Chatbot.tsx` | Détecté (2 en échec) |
| Chatbot : écrans du registre ouverts à l'agent | `src/components/Chatbot.tsx` | Détecté (1 en échec) |
| Chatbot : phrase « pas ouvert à votre rôle » absente | `src/components/Chatbot.tsx` | Détecté (1 en échec) |
| Chatbot : clé reconnue au milieu d'un mot | `src/components/Chatbot.tsx` | Détecté (1 en échec ; non détecté au premier passage, test ajouté : « remplir » ne doit pas répondre « pli ») |
| Chatbot : accents gardés | `src/components/Chatbot.tsx` | Détecté (9 en échec) |
| Chatbot : clés qui se recouvrent toutes comptées | `src/components/Chatbot.tsx` | Détecté (3 en échec) |

15 contournements détectés sur 15.

## Version 0.6.5

Notifications par courriel (CE-141, E92), `services/notify-mail.js`.

- Contenu minimal : numéro, type (masqué pour un pli confidentiel), nature, lien ; jamais l'objet, l'expéditeur, une note ni une pièce jointe. Le texte est construit par le code, sans modèle modifiable ; aucun champ libre du courrier n'est lu par la requête qui prépare l'envoi.
- Droits relus à l'envoi : la visibilité du courrier est recalculée pour chaque destinataire (`canSeeMail`, rôles et suppléances du jour par `rolesOf`, le même calcul que pour une requête) ; un courrier devenu invisible ne part pas (CR-008).
- Pas d'arriéré : seules les notifications créées après le choix partent, et pas au-delà de 24 h (immédiat) ou 48 h (résumé).
- Rien ne part sans messagerie réglée ; un refus du serveur ne marque rien et se retente. Un seul passage à la fois.
- Journal : choix de la personne (ancien et nouveau) et bilans chiffrés, sans adresse ni numéro.
- `rolesOf` est extrait de `authMiddleware`, sans changement de comportement (toutes les suites de droits passent).

`npm audit --omit=dev` : 0 vulnérabilité dans les deux dossiers. Aucune dépendance ajoutée (`nodemailer` déjà présent).

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.6.5` puis `interface 0.6.5` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Courriel : notification déjà lue envoyée | `services/notify-mail.js` | Détecté (4 en échec) |
| Courriel : courrier devenu invisible envoyé | `services/notify-mail.js` | Détecté (1 en échec) |
| Courriel : notification trop ancienne envoyée | `services/notify-mail.js` | Détecté (1 en échec) |
| Courriel : notifications antérieures au choix envoyées | `services/notify-mail.js` | Détecté (1 en échec) |
| Courriel : type d'un pli confidentiel montré | `services/notify-mail.js` | Détecté (1 en échec) |
| Courriel : passage sans messagerie réglée | `services/notify-mail.js` | Détecté (1 en échec) |
| Courriel : envoi refusé marqué envoyé | `services/notify-mail.js` | Détecté (2 en échec) |
| Courriel : résumé avant 7 h 30 | `services/notify-mail.js` | Détecté (1 en échec) |
| Courriel : résumé deux fois le même jour | `services/notify-mail.js` | Détecté (1 en échec) |
| Préférence : date du choix non notée | `routes/auth.js` | Détecté (6 en échec) |
| Avertissement « messagerie non réglée » absent | `src/components/NotifyEmailModal.tsx` | Détecté (1 en échec) |

11 contournements détectés sur 11.

## Version 0.6.6

Contacts (CE-130 à CE-133), `services/contacts.js`, `routes/contacts-extra.js`, `components/ContactDrawer.tsx`.

- Droits : fiche, historique et fusion réservés au registre (secrétariat ou gestionnaire) d'au moins une entité (`assertContacts`), comme la gestion des contacts ; l'agent et l'administrateur sans rôle de registre reçoivent 403.
- Historique : il passe par les listes existantes des courriers entrants et sortants avec les droits de la personne (entités, services, confidentialité) ; un registre de l'AC ne voit pas les courriers du CPAS du même contact (test `contacts-liens.test.js`).
- Fusion : deux contacts actifs de même nature, motif obligatoire, une transaction ; elle reporte aussi les courriers des entités que la personne ne voit pas, sans les lui montrer (E102). Journal `contact.merge` : identifiants et nombres reportés, sans coordonnées. Outil MCP en deux temps (préparer, confirmer avec jeton).
- Entrées : `organisation_id` et `into_id` entiers validés par ajv, puis contrôlés en base (nature, actif, pas soi-même) ; numéro BCE normalisé et contrôlé au serveur, l'écran n'étant qu'une aide. Requêtes paramétrées seulement.
- Données personnelles : rien de nouveau n'est collecté ; seul le lien entre deux contacts s'ajoute.

`npm audit --omit=dev` : 0 vulnérabilité dans les deux dossiers. Aucune dépendance ajoutée.

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.6.6` puis `interface 0.6.6` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| BCE : clé de contrôle ignorée | `services/contacts.js` | Détecté (1 en échec) |
| BCE : premier chiffre libre | `services/contacts.js` | Détecté (1 en échec) |
| BCE : numéro faux enregistré | `services/contacts.js` | Détecté (1 en échec) |
| Lien : organisation reliée à une organisation | `services/contacts.js` | Détecté (1 en échec) |
| Lien : vers une personne ou un contact inactif | `services/contacts.js` | Détecté (1 en échec) |
| Historique : sans contrôle du rôle | `services/contacts.js` | Détecté (1 en échec) |
| Historique : courriers hors des droits montrés | `services/contacts.js` | Détecté (1 en échec) |
| Fusion : natures différentes acceptées | `services/contacts.js` | Détecté (1 en échec) |
| Fusion : contact inactif accepté | `services/contacts.js` | Détecté (1 en échec) |
| Fusion : courriers sortants non reportés | `services/contacts.js` | Détecté (1 en échec) |
| Fusion : personnes reliées non reportées | `services/contacts.js` | Détecté (1 en échec) |
| Fusion : doublon sans renvoi au contact gardé | `services/contacts.js` | Détecté (2 en échec) |
| Fusion : pas de trace au journal | `services/contacts.js` | Détecté (1 en échec) |
| BCE : clé de contrôle ignorée à l’écran | `src/components/ContactForm.tsx` | Détecté (1 en échec) |
| Fiche : motif de fusion non envoyé | `src/components/ContactDrawer.tsx` | Détecté (1 en échec) |
| Fiche : fusion proposée sur un contact déjà fusionné | `src/components/ContactDrawer.tsx` | Détecté (1 en échec) |
| Fiche : courriers envoyés non montrés | `src/components/ContactDrawer.tsx` | Détecté (1 en échec) |

17 contournements détectés sur 17.

## Version 0.6.7

Traitement en lot (CE-154), favoris et filtres enregistrés (CE-155), écran RGPD (CG-014) : `services/batch.js`, `services/favorites.js`, `services/gdpr.js`, `routes/lot-favoris-rgpd.js`.

- Lot : aucun droit propre ; chaque courrier passe par `attribution.attribute`, `processing.take` ou `processing.close`, avec leurs contrôles, leur historique et leur journal. 100 identifiants au plus (ajv). Un refus n'arrête pas le lot. Le numéro d'un courrier refusé n'est rendu que si la personne le lit (`canSeeMail`), sinon `null` : pas de fuite d'existence. Journal `mail.batch` chiffré, sans objet. Outil MCP en deux temps.
- Export d'une sélection : le filtre `ids` (motif strict, 200 au plus) s'ajoute aux conditions de droits de la liste ; il restreint, n'élargit jamais. Un courrier d'une autre entité cité dans `ids` n'apparaît pas.
- Favoris : étoile seulement sur un courrier lisible ; la bannette `favoris` recalcule la portée du jour (registre : entité ; agent : services, agent nommé, désignations) avec la visibilité de la confidentialité ; une étoile ne donne aucun droit. Journal `mail.favorite` et `mail.unfavorite`.
- Filtres enregistrés : propres à la personne (un filtre d'autrui répond 404) ; paramètres d'adresse seulement, relus par la liste avec ses contrôles ; 30 par écran ; requêtes paramétrées.
- Écran RGPD : lecture par l'administrateur et l'auditeur, écriture par l'administrateur ; aucun contenu de courrier ; le journal `gdpr.update` note les champs changés, jamais les textes ; `gdpr.retention` note l'ancienne et la nouvelle durée.

`npm audit --omit=dev` : 0 vulnérabilité dans les deux dossiers. Aucune dépendance ajoutée.

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.6.7` puis `interface 0.6.7` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Lot : numéro d’un courrier invisible révélé | `services/batch.js` | Détecté (1 en échec) |
| Lot : un refus arrête le lot | `services/batch.js` | Détecté (3 en échec) |
| Lot : attribution sans service acceptée | `services/batch.js` | Détecté (1 en échec) |
| Export : sélection ignorée | `services/mails.js` | Détecté (1 en échec) |
| Favori : étoile sur un courrier non lisible | `services/favorites.js` | Détecté (1 en échec) |
| Favoris : courrier hors portée de l’agent montré | `services/attribution.js` | Détecté (1 en échec) |
| Filtre : suppression du filtre d’une autre personne | `services/favorites.js` | Détecté (1 en échec) |
| RGPD : lecture ouverte au registre | `services/gdpr.js` | Détecté (2 en échec) |
| RGPD : textes modifiables par l’auditeur | `services/gdpr.js` | Détecté (1 en échec) |
| RGPD : durée modifiable par l’auditeur | `services/gdpr.js` | Détecté (1 en échec) |
| Lot : motif d’attribution non envoyé | `src/components/BatchBar.tsx` | Détecté (1 en échec) |
| Étoile : le clic ouvre aussi la fiche | `src/components/FavoriteStar.tsx` | Détecté (1 en échec) |
| Filtre : enregistré avec la page | `src/components/SavedFilters.tsx` | Détecté (1 en échec) |
| RGPD : écran modifiable par l’auditeur | `src/pages/GdprPage.tsx` | Détecté (1 en échec) |

14 contournements détectés sur 14.

## Version 0.7.0

Relève (`services/intake.js`), circuits et règles (`services/circuits.js`), statistiques (`services/stats.js`), conservation (`services/retention.js`), export d'un contact (`services/contacts.js`), routes `routes/releve-circuits-stats.js`.

- Relève : réglage et lecture par l'administrateur seul ; le secret client est chiffré en base (`enc:`), jamais rendu par l'API ni par MCP, jamais écrit au journal (le journal note les noms des champs changés). Graph est appelé seulement si la relève est réglée et allumée ; adresses de boîte contrôlées ; pièces jointes contrôlées comme un dépôt (type réel, taille) ; rien n'est enregistré sans une personne du registre. Le dossier de dépôt ne lit que les fichiers ordinaires posés directement dans le sous-dossier de chaque code de registre (ni sous-dossier ni lien symbolique). Purge : fichier supprimé, trace sans contenu gardée.
- Circuits : paramétrage par l'administrateur ou un gestionnaire des types de l'entité ; acteur personne obligatoirement titulaire d'un rôle dans l'entité ; seul l'acteur de l'étape en cours (ou son suppléant) vise ; il lit le courrier pendant son étape seulement, jamais un pli confidentiel (qui n'entre pas dans un circuit) ; remarque obligatoire pour viser avec remarque et pour réorienter. Règles : proposition réservée au registre de l'entité, aucune IA.
- Statistiques : registre, auditeur ou administrateur de l'entité ; nombres seulement, aucun objet ni expéditeur ; rapport trimestriel éteint par défaut.
- Conservation : application manuelle par l'administrateur avec confirmation, simulation sans écriture ; numéro et dates gardés ; fichiers supprimés du disque ; une personne n'est anonymisée que si tous ses courriers le sont et qu'elle n'a reçu aucun courrier sortant. Export d'un contact : rôle de registre (`assertContacts`), courriers listés avec les droits de la personne qui exporte, journal `contact.export` avec les nombres.

`npm audit --omit=dev` : 0 vulnérabilité dans les deux dossiers. Aucune dépendance ajoutée.

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.7.0` puis `interface 0.7.0` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Circuit : n’importe qui vise | `src/services/circuits.js` | Détecté (2 en échec) |
| Circuit : acteur d’une autre étape lit le courrier | `src/services/access.js` | Détecté (1 en échec) |
| Circuit : remarque facultative pour réorienter | `src/services/circuits.js` | Détecté (1 en échec) |
| Circuit : pli confidentiel mis en circuit | `src/services/circuits.js` | Détecté (1 en échec) |
| Circuit : acteur sans rôle dans le registre | `src/services/circuits.js` | Détecté (1 en échec) |
| Proposition lisible hors registre | `src/services/circuits.js` | Détecté (1 en échec) |
| Relève : secret rendu par l’API | `src/services/intake.js` | Détecté (1 en échec) |
| Relève : agent qui transfère pris pour l’expéditeur | `src/services/intake.js` | Détecté (1 en échec) |
| Purge : fichier gardé sur le disque | `src/services/intake.js` | Détecté (1 en échec) |
| Conservation : durée ignorée | `src/services/retention.js` | Détecté (2 en échec) |
| Conservation : contact anonymisé malgré des courriers vivants | `src/services/retention.js` | Détecté (1 en échec) |
| Statistiques lisibles par un agent | `src/services/stats.js` | Détecté (1 en échec) |
| Export d’un contact par un agent | `src/services/contacts.js` | Détecté (1 en échec) |
| Circuit : remarque vide acceptée à l’écran | `src/components/CircuitCard.tsx` | Détecté (1 en échec) |
| Enregistrement : service proposé non attribué | `src/components/RegistrationForm.tsx` | Détecté (1 en échec) |
| Enregistrement : règle ignorée | `src/components/RegistrationForm.tsx` | Détecté (1 en échec) |
| Relève : secret vide envoyé | `src/components/IntakeSettingsCard.tsx` | Détecté (1 en échec) |
| Conservation appliquée sans confirmation | `src/pages/GdprPage.tsx` | Détecté (1 en échec) |

18 contournements détectés sur 18.

## Version 0.7.1

Correctif de la 0.7.0 avant publication : trois alertes CodeQL « élevées » de la demande de fusion n° 22 sur `services/intake.js` : contrôle de l'adresse d'une boîte relevée par une expression régulière à retours arrière coûteux (`js/polynomial-redos`, une adresse piégée de 20 000 caractères pouvait bloquer le serveur) remplacé par une fonction sans expression régulière ; texte d'un courriel HTML nettoyé par expressions régulières (`js/incomplete-multi-character-sanitization`, deux alertes) remplacé par une lecture caractère par caractère, entités décodées en un seul passage. Le texte ne sert qu'au PDF (jamais réaffiché en HTML) ; la relève est éteinte sur NIXUS : aucune exposition. Un test ajouté (serveur 427 sur sql.js et PostgreSQL). Alertes CodeQL `js/polynomial-redos` (1) et `js/incomplete-multi-character-sanitization` (2), demande de fusion n° 22.

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.7.1` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Relève : adresse de boîte non contrôlée | `services/intake.js` | Détecté (3 en échec) |
| Relève : balise script gardée dans le texte | `services/intake.js` | Détecté (1 en échec) |

2 contournements détectés sur 2.

## Version 0.8.0

Import (`services/imports.js`, `table-reader.js`), webhooks (`services/webhooks.js`), jetons d'application (`services/api-tokens.js`), liens et liste du Collège (`services/links.js`), OAuth 2.1 du connecteur MCP (`services/oauth.js`, `auth.js`), routes `routes/connecteurs.js`.

- Import : administrateur seul, à l'écran comme par MCP ; fichier lu en mémoire, 2 Mo et 5 000 lignes au plus, classeur décompressé avec plafond (pas de « bombe »), aucune formule exécutée, aucun fichier écrit sur le disque ; simulation sans écriture ; l'import ne retire aucun droit, ne désactive personne et ne touche jamais le compte de la personne qui importe ; mot de passe d'un compte créé : aléatoire, jamais rendu ; le journal garde des nombres, pas les lignes.
- Jetons d'application : créés et révoqués par l'administrateur ; valeur montrée une fois, empreinte HMAC seule en base ; un jeton vaut pour une entité et pour les droits cochés ; il n'ouvre que `/api/integration/…` (401 partout ailleurs), pour les courriers normaux non annulés de son entité (404 sinon, sans distinguer « inexistant » de « interdit ») ; réponse sans objet, expéditeur ni pièce ; 60 appels par minute ; chaque appel journalisé.
- Webhooks : réglés par l'administrateur ; adresse `http(s)` sans identifiants ; secret chiffré en base, montré une fois ; corps signé (HMAC SHA-256) ; aucun contenu de courrier, numéro seul pour un courrier restreint ou confidentiel ; 5 secondes, aucune redirection suivie, cinq essais ; la réponse du récepteur n'est ni gardée ni affichée. Une adresse interne est acceptée (applications métier du réseau communal) : c'est un choix, limité par le fait que seul l'administrateur règle un webhook et que la réponse n'est jamais rendue.
- Liens : droits du commentaire ; un lien vers un autre courrier exige de pouvoir le lire et n'est montré qu'à qui lit les deux ; adresse d'un dossier métier limitée à `http(s)` (pas de `javascript:`), ouverte avec `rel="noopener noreferrer"`. Liste du Collège : registre de l'entité, cloisonnée par entité, jamais un pli confidentiel (refus à l'inscription et filtre à la lecture) ; le journal ne garde pas la note.
- OAuth 2.1 : clients publics, adresse de retour exacte (https, boucle locale ou schéma d'application ; jamais `http` hors du poste ni `javascript:`) ; PKCE S256 obligatoire ; code à usage unique de 60 secondes, rejeu qui révoque ; jeton d'accès d'une heure, rafraîchissement de 30 jours avec rotation, rejeu qui révoque tout ; empreintes seules en base ; compte désactivé : jeton refusé aussitôt ; le jeton d'accès n'ouvre que `/api/mcp`, avec les droits de la personne ; le consentement passe par une session et son jeton CSRF ; la demande voyage dans le chemin de l'écran de consentement, sans secret ; inscription de clients limitée en débit, clients jamais utilisés effacés après 30 jours ; chacun révoque ses assistants, l'administrateur tous. Serveur écrit dans l'application : relecture demandée à Renaud (E106).
- MCP : `create_api_token` et `create_webhook` refusent (409 `SCREEN_ONLY`) : un secret n'est jamais rendu à un assistant ; arguments des invites nettoyés (une ligne, sans ponctuation de commande).
- Écran : le jeton ou le secret créé est retiré de la page à la fermeture de sa fenêtre.

`npm audit --omit=dev` : 0 vulnérabilité dans les deux dossiers. Aucune dépendance ajoutée.

Preuves d'échec, banc `node docs/essais/preuves-echec.mjs serveur 0.8.0` puis `interface 0.8.0` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| Import ouvert à tous | `src/services/imports.js` | Détecté (1 en échec), après ajout du test |
| Import : son propre compte modifié | `src/services/imports.js` | Détecté (1 en échec) |
| Webhooks lisibles par tous | `src/services/webhooks.js` | Détecté (1 en échec) |
| Webhook : courrier restreint envoyé en entier | `src/services/webhooks.js` | Détecté (1 en échec) |
| Webhook : redirection suivie | `src/services/webhooks.js` | Détecté (1 en échec) |
| Webhook : signature sans le secret | `src/services/webhooks.js` | Détecté (1 en échec) |
| Jeton d’application créé par un non-administrateur | `src/services/api-tokens.js` | Détecté (1 en échec) |
| Jeton : portée non contrôlée | `src/services/api-tokens.js` | Détecté (1 en échec) |
| Jeton : courrier restreint atteint | `src/services/api-tokens.js` | Détecté (1 en échec) |
| Jeton révoqué encore accepté | `src/services/api-tokens.js` | Détecté (1 en échec) |
| Lien vers un courrier que la personne ne lit pas | `src/services/links.js` | Détecté (1 en échec) |
| Liens lus sans le droit de lire le courrier | `src/services/links.js` | Détecté (1 en échec) |
| Collège : inscription hors registre | `src/services/links.js` | Détecté (1 en échec) |
| Collège : pli confidentiel dans la liste | `src/services/links.js` | Détecté (1 en échec), après ajout du test |
| OAuth : vérifieur PKCE ignoré | `src/services/oauth.js` | Détecté (1 en échec) |
| OAuth : code d’autorisation rejoué | `src/services/oauth.js` | Détecté (1 en échec) |
| OAuth : jeton de rafraîchissement rejoué | `src/services/oauth.js` | Détecté (1 en échec) |
| OAuth : accès révoqué encore accepté | `src/services/oauth.js` | Détecté (1 en échec) |
| OAuth : adresse de retour http hors du poste | `src/services/oauth.js` | Détecté (1 en échec) |
| OAuth : autorisations de tous lisibles par un agent | `src/services/oauth.js` | Détecté (1 en échec) |
| MCP : jeton d’application créé par un assistant | `src/mcp.js` | Détecté (1 en échec) |
| Import sans simulation préalable | `src/pages/ImportPage.tsx` | Détecté (1 en échec) |
| Jeton gardé à l’écran après fermeture | `src/pages/ConnectorsPage.tsx` | Détecté (1 en échec) |
| Consentement : demande illisible acceptée | `src/pages/OAuthConsentPage.tsx` | Détecté (1 en échec) |
| Liens : cadre vide montré sans droit | `src/components/LinksCard.tsx` | Détecté (1 en échec) |
| Lien vers un courrier : adresse demandée et envoyée | `src/components/LinksCard.tsx` | Détecté (1 en échec) |

26 contournements détectés sur 26. Deux contournements du serveur (« Import ouvert à tous », « Collège : pli confidentiel dans la liste ») n'étaient d'abord pas détectés : un test a été ajouté pour chacun dans `connecteurs.test.js`, puis le banc rejoué.

## Version 0.9.0

Préparation de la mise en production : adresse annoncée au connecteur MCP (E109), note de version (E18), conservation étendue au courrier sortant, au journal et aux tickets (E37, E103), export et import de la configuration (CP-005, E62). Détail fonctionnel dans `docs/fonctionnel/preparation-production.md`.

Adresse annoncée (E109) : l'en-tête `X-Forwarded-Host`, posé par nginx avec l'hôte demandé et son port, vient de la requête. Il n'est repris que s'il a la forme stricte d'un hôte avec ou sans port ; il ne sert qu'à composer les adresses de découverte rendues à l'appelant lui-même et l'en-tête `WWW-Authenticate`, jamais une redirection ni un courriel ; l'adresse publique réglée l'emporte toujours. Une valeur qui porte un guillemet, une espace, un chemin, un compte ou un port hors bornes est ignorée (test).

Note de version (E18) : textes livrés avec le code, rendus par React sans HTML interprété ; « lue » est une écriture de session (jeton anti-CSRF exigé) qui ne touche que le compte de la personne ; les lignes d'administration ne sont pas rendues aux autres rôles ; aucune donnée de courrier.

Conservation étendue (E37, E103) : réglée par l'administrateur seul (un refus n'écrit rien : test ajouté après une preuve d'échec non détectée), bornée de 1 à 100 ans ; durée vide, rien n'est touché ; un brouillon, un courrier en validation et un ticket ouvert ne sont jamais anonymisés ; le document final d'un courrier sortant anonymisé est effacé du disque et n'est plus servi (404) ; le journal ne garde que des nombres. L'effacement du journal est irréversible : il n'a lieu que si l'administrateur fixe une durée.

Configuration (CP-005) : export et import réservés à l'administrateur (service, routes et outils MCP) ; liste fermée des paramètres qui voyagent, sans aucun secret ni réglage de connexion, de messagerie ou de relève (un test compare la liste à celle des secrets et cherche les valeurs secrètes dans le fichier) ; aucun compte, contact, courrier ni identifiant de base ; schéma strict du fichier (champ inconnu refusé, mêmes bornes que les colonnes) ; requêtes à paramètres seulement, aucune requête composée ; import en une transaction, précédé d'une simulation obligatoire liée au fichier (empreinte), à la personne et au quart d'heure, à usage unique ; l'import ne supprime, ne désactive ni ne réactive rien et ne change jamais la numérotation d'un registre qui a servi ; un assistant importe en deux temps et ne reçoit jamais le jeton de l'écran ; le journal garde l'empreinte et des nombres, jamais le contenu. Le fichier exporté contient l'adresse de travail des agents nommés dans les circuits : il se garde comme un document interne.

### Preuves d'échec de la version 0.9.0 (15/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.9.0`, puis `interface 0.9.0` : chaque contrôle est neutralisé sur le code réel, la suite qui le couvre est jouée, le fichier est restauré.

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| E109 : hôte transmis par le proxy ignoré (défaut de la 0.8.0) | `src/services/oauth.js` | Détecté (1 en échec) |
| E109 : X-Forwarded-Host repris sans contrôle de forme | `src/services/oauth.js` | Détecté (1 en échec) |
| E109 : nginx ne transmet plus l’hôte au connecteur | `nginx.conf` | Détecté (1 en échec) |
| Note de version : lignes d’administration montrées à tous | `src/services/release-notes.js` | Détecté (1 en échec) |
| Note de version : « lue » inscrite pour tous les comptes | `src/services/release-notes.js` | Détecté (1 en échec) |
| Note de version : montrée à un compte neuf | `src/services/users.js` | Détecté (1 en échec) |
| Note de version : « lue » sans jeton anti-CSRF | `src/routes/auth.js` | Détecté (1 en échec) |
| Conservation : brouillon de courrier sortant anonymisé | `src/services/retention.js` | Détecté (2 en échec) |
| Conservation : la réponse ne suit pas son courrier | `src/services/retention.js` | Détecté (1 en échec) |
| Conservation : document final gardé sur le disque | `src/services/retention.js` | Détecté (1 en échec) |
| Conservation : courrier sortant anonymisé sans durée réglée | `src/services/retention.js` | Détecté (1 en échec) |
| Conservation : ticket ouvert anonymisé | `src/services/retention.js` | Détecté (2 en échec) |
| Conservation : messages du ticket gardés | `src/services/retention.js` | Détecté (1 en échec) |
| Conservation : journal effacé sans durée réglée | `src/services/retention.js` | Détecté (1 en échec) |
| Conservation : contact anonymisé malgré un courrier sortant vivant | `src/services/retention.js` | Détecté (2 en échec) |
| Conservation : durées générales réglées par un non-administrateur | `src/services/gdpr.js` | Détecté (2 en échec) |
| Configuration : export ouvert à tous | `src/services/config-transfer.js` | Détecté (5 en échec) |
| Configuration : un secret parmi les paramètres qui voyagent | `src/services/config-transfer.js` | Détecté (2 en échec) |
| Configuration : règle sur un expéditeur exportée | `src/services/config-transfer.js` | Détecté (4 en échec) |
| Configuration : la simulation écrit | `src/services/config-transfer.js` | Détecté (2 en échec) |
| Configuration : import sans simulation | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : jeton de simulation valable pour un autre fichier | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : jeton de simulation valable pour une autre personne | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : jeton de simulation réutilisable | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : import par un non-administrateur | `src/services/config-transfer.js` | Détecté (3 en échec) |
| Configuration : registre renuméroté après ses premiers numéros | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : boucle entre un service et son parent | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : agent nommé inconnu accepté dans un circuit | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : deux circuits actifs sur la même cible | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : champ inconnu accepté dans un modèle | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : paramètre hors liste importé | `src/services/config-transfer.js` | Détecté (1 en échec) |
| Configuration : une ligne refusée par la base laisse le reste écrit | `src/services/config-transfer.js` | Détecté (3 en échec) |
| Configuration : import par un assistant en un seul appel | `src/mcp.js` | Détecté (1 en échec) |
| Configuration : jeton de l’écran rendu à un assistant | `src/mcp.js` | Détecté (1 en échec) |
| Import de la configuration sans simulation préalable | `src/components/ConfigTransferCard.tsx` | Détecté (1 en échec) |
| Fichier de configuration qui n’est pas un objet accepté | `src/components/ConfigTransferCard.tsx` | Détecté (1 en échec) |
| Raison d’un refus non affichée | `src/components/ConfigTransferCard.tsx` | Détecté (1 en échec) |
| Import envoyé sans le jeton de la simulation | `src/components/ConfigTransferCard.tsx` | Détecté (1 en échec) |
| Durées générales modifiables par l’auditeur | `src/pages/GdprPage.tsx` | Détecté (1 en échec) |
| Durée vide envoyée comme zéro | `src/pages/GdprPage.tsx` | Détecté (1 en échec) |
| Note de version ouverte sous un outil d’essai | `src/components/ReleaseNotes.tsx` | Détecté (1 en échec) |
| Note de version par-dessus le changement de mot de passe imposé | `src/components/ReleaseNotes.tsx` | Détecté (1 en échec) |
| Note de version inscrite comme lue par la croix | `src/components/ReleaseNotes.tsx` | Détecté (1 en échec) |
| « J’ai compris » n’inscrit rien | `src/components/ReleaseNotes.tsx` | Détecté (1 en échec) |

44 contournements détectés sur 44 (34 du serveur, 10 de l'interface). Un contournement du serveur (« durées générales réglées par un non-administrateur ») n'était d'abord pas détecté : la réponse était bien 403, mais l'écriture avait eu lieu avant le refus de la lecture ; un contrôle a été ajouté au test (« le refus n'a rien écrit »), puis le banc rejoué.

## Version 0.9.1

Correctif de la 0.9.0 (E113), sans surface nouvelle : aucune route, aucun outil, aucun droit ne change. À l'import d'une configuration, la comparaison entre le texte en place et le texte du fichier se fait sur les deux textes rognés, fins de ligne Windows ramenées à `\n` (`sameText`, `services/config-transfer.js`) ; ce que l'import écrit quand un texte change vraiment est inchangé. L'import reste réservé à l'administrateur, en deux temps, en une transaction.

### Preuve d'échec de la version 0.9.1 (15/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.9.1` : le contrôle est neutralisé sur le code réel, la suite qui le couvre est jouée, le fichier est restauré.

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.9.1 · Configuration : texte en place comparé sans être rogné (défaut de la 0.9.0) | `src/services/config-transfer.js` | Détecté (2 en échec) |

1 contournement détecté sur 1.

## Version 0.9.2

Version technique (E114), sans surface nouvelle : aucune ligne de l'application ne change, seuls les tests d'écran. Dans ces tests, les messages, notifications et confirmations statiques d'Ant Design sont rendus sans animation et fermés à la fin de chaque fichier (`frontend/src/test/fin-de-fichier.tsx`, appelé par `frontend/src/test/setup.ts`) : un rendu de React ne peut plus s'exécuter après le retrait de l'environnement jsdom, ce qui faisait échouer de temps en temps le travail `tests` alors que tous les tests réussissaient. La course elle-même ne se rejoue pas à la demande ; les preuves portent sur le mécanisme.

### Preuves d'échec de la version 0.9.2 (15/12/2026)

`node docs/essais/preuves-echec.mjs interface 0.9.2` : le contrôle est neutralisé sur le code réel, la suite qui le couvre est jouée, le fichier est restauré.

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.9.2 · Fin de fichier : un message resté ouvert n'est plus fermé | `src/test/fin-de-fichier.tsx` | Détecté (2 en échec) |
| 0.9.2 · Fin de fichier : racines statiques avec animation, jamais terminée sous jsdom | `src/test/fin-de-fichier.tsx` | Détecté (3 en échec) |
| 0.9.2 · Fin de fichier : `setup.ts` n'appelle plus la fermeture | `src/test/setup.ts` | Détecté (1 en échec) |

3 contournements détectés sur 3.

## Version 0.9.3 : grille entière rejouée

Les 53 lignes de la grille de la section 10.2 du standard ont été rejouées une à une, le 15/12/2026 au soir et le 16/12/2026, sur le code de la 0.9.3. Pour chaque ligne : le résultat, et la preuve qui a réellement tourné. « Suite » : test automatique de `backend/tests/` ou de `frontend/src/test/`, rejoué à chaque version et par GitHub Actions. « Instance » : contrôle joué par `frontend/help-capture/recette-v093.mjs` sur l'instance d'acceptance, derrière son vrai nginx (39 contrôles conformes le 15/12/2026 sur la 0.9.2, dont le `nginx.conf` est celui de la 0.9.3 ; rejoué à la recette de la 0.9.3). « À la main » : commande lancée dans l'atelier, résultat lu.

| # | Famille | Faille à exclure | Résultat | Preuve rejouée |
| --- | --- | --- | --- | --- |
| 1 | Secrets | Secret en dur, `.env` commité | Conforme | Suite : `securite.test.js` (motifs, aucun secret de repli), `depot.test.js` ; archive relue par `tar tzf` : ni `.env`, ni base |
| 2 | Secrets | `.env`, `.git`, sauvegarde servis par le web | Conforme | Instance : `/.env`, `/.git/config`, `/.htpasswd` répondent 404 ; `/backup.zip`, `/package.json`, `/docker-compose.yml`, `/app.db` rendent la page de l'application, jamais un fichier |
| 3 | Secrets | Traces affichées | Conforme | Suite : `securite.test.js` ; instance : cinq erreurs provoquées, aucune pile, aucun chemin, aucun SQL |
| 4 | Secrets | Identifiants par défaut | Conforme | Suite : `api.test.js` (base neuve sans compte) ; à la main : démarrage refusé, code 1, avec un secret d'exemple, un secret absent, un environnement absent et le mode test en production |
| 5 | Secrets | CORS `*` | Conforme | Instance : une origine inconnue ne reçoit aucun `Access-Control-Allow-Origin`, la demande préalable non plus ; l'application ne pose aucun en-tête CORS |
| 6 | Secrets | Cookies mal posés, HTTPS non forcé | Conforme | Suite : `securite.test.js` ; instance : cookie `HttpOnly`, `Secure`, `SameSite=Strict`, invisible du code de la page ; HTTP redirigé en 301 |
| 7 | Secrets | En-têtes absents | Conforme, HSTS en attente | Instance : politique de contenu sans `'unsafe-inline'` sur les scripts, cadre refusé, type imposé, référent limité, sur `/` et sur `/api/version` ; HSTS reste en commentaire tant que le certificat est auto-signé (`docs/fr/EXPLOITATION.md`) |
| 8 | Authentification | Route sans authentification | Conforme | Suite : `securite.test.js` (toute route hors liste écrite répond 401), `mcp.test.js` ; instance : cinq routes et le connecteur fermés sans session ; les routes libres sont dans `docs/fr/REFERENCE.md` |
| 9 | Authentification | Mot de passe faible ou mal haché | Conforme | Suite : `grille.test.js` (nouveau) : bcrypt à dix tours partout, ni md5 ni sha1 |
| 10 | Authentification | Pas de limite, pas de MFA | Conforme pour la limite ; MFA non jouée | Suite : `limite-connexion.test.js` (seizième essai 429) ; la MFA vient d'Entra ID, dont la recette réelle attend l'inscription d'application (E5) |
| 11 | Authentification | Jeton mal vérifié | Conforme, test à compléter | Suite : `sso.test.js` (signature fausse, autre locataire, autre audience, expiré, `nonce` différent : refusés) ; `oidc.js` refuse tout algorithme autre que RS256, sans test propre à `alg: none` (E115). La session est un jeton opaque, pas un JWT |
| 12 | Authentification | Session non invalidée | Conforme | Suite : `securite.test.js`, `api.test.js`, `sso.test.js` (déconnexion et désactivation ferment la session) |
| 13 | Authentification | Réinitialisation devinable | Sans objet | Aucune réinitialisation par jeton : l'administrateur donne un mot de passe provisoire, à changer à la première connexion |
| 14 | Autorisation | IDOR | Conforme par domaine, test générique à écrire | Suite : `courrier`, `pieces`, `attribution`, `traitement`, `confidentialite`, `tickets`, `sortant`, `taches`, `suppleances`, `contacts-liens`, `lot-favoris-rgpd`, `releve-circuits-stats`, `connecteurs` (une personne d'une autre entité ou d'un autre service est refusée) ; pas de test généré route par route (E115) |
| 15 | Autorisation | Contrôle côté client seulement | Conforme | Suite : les mêmes fichiers rejouent chaque écriture avec le rôle le plus bas (403) ; l'écran lit le champ `rights` rendu par le serveur |
| 16 | Autorisation | Rôle modifiable dans la requête | Conforme | Suite : `api.test.js` ; instance : un corps portant `user_role` et `is_admin_local` est refusé (400) et le compte ne change pas |
| 17 | Autorisation | Mass assignment | Conforme | Suite : `grille.test.js` (nouveau) : les 99 écritures à corps JSON ont un schéma fermé ; les 27 écritures sans corps et les 7 objets imbriqués ouverts sont dans une liste écrite, avec leur raison |
| 18 | Autorisation | Clé de service côté client | Conforme | À la main : recherche de motifs de clés dans `frontend/dist`, aucun résultat |
| 19 | Injections | SQL | Conforme | Suite : `securite.test.js` (aucune interpolation de valeur), `listes.test.js` (filtres et tris) ; instance : un tri piégé répond 400 |
| 20 | Injections | Commandes système | Conforme | Suite : `securite.test.js` (aucun `child_process` dans `src/`) |
| 21 | Injections | XSS | Conforme | Suite : `help.test.ts` (aucun `dangerouslySetInnerHTML`) ; les courriels partent en texte seul ; à la main : aucun attribut d'événement en ligne dans la page construite |
| 22 | Injections | Chemin de fichier | Conforme | Suite : `pieces.test.js`, `defense-e100.test.js` |
| 23 | Injections | SSRF | Écart (E115) | Un webhook accepte `http` et une adresse interne : sur un réseau où les applications métier sont internes, c'est voulu, mais le standard demande un refus par défaut avec une exception en paramètre. Réservé à l'administrateur, 5 secondes, aucune redirection suivie, réponse non gardée (`connecteurs.test.js`) |
| 24 | Injections | Gabarit | Conforme | Suite : `accuses.test.js` (variable inconnue refusée et nommée, aucune évaluation) |
| 25 | Validation | Aucune validation serveur | Conforme | Suite : `grille.test.js` (nouveau) : schéma de corps sur toute écriture, schéma de paramètres sur les 109 routes à identifiant |
| 26 | Validation | Dépôt sans contrôle | Conforme | Suite : `pieces.test.js`, `sortant-serie.test.js`, `tickets.test.js`, `connecteurs.test.js` (type réel, taille, accès sans session) |
| 27 | Validation | Désérialisation | Conforme | Suite : `securite.test.js` (ni `eval`, ni `Function`) |
| 28 | API | Pas de limite de débit | Conforme | À la main, hors mode test : la 121e écriture et la 3 001e lecture d'une minute répondent 429 `TOO_MANY` |
| 29 | API | Routes de test laissées | Conforme | Suite : `documentation.test.js` (nouveau) : les routes montées sont exactement celles de `docs/fr/REFERENCE.md` ; `securite.test.js` (mode test refusé en production) |
| 30 | API | Exposition excessive | Conforme | Suite : `grille.test.js` (nouveau) : toutes les lectures sans identifiant, pour trois rôles, sans empreinte, secret ni jeton ; instance : six réponses relues |
| 31 | API | Logique contournable | Conforme | Suite : `traitement.test.js`, `sortant.test.js`, `releve-circuits-stats.test.js` (transitions interdites refusées) |
| 32 | API | Courses | Conforme | Suite : `courrier.test.js` (vingt enregistrements simultanés), `pieces.test.js` |
| 33 | API | CSRF | Conforme | Suite : `securite.test.js`, `pieces.test.js` ; instance : écriture sans jeton 403 |
| 34 | Dépendances | CVE connues | Conforme en production ; écart connu en développement | `npm audit --omit=dev` : 0 dans les deux dossiers. Alertes Dependabot du dépôt le 15/12/2026 : 5 ouvertes, toutes sur des outils de développement : 1 haute (`unzipper`, chaîne `exceljs`, tests du serveur seulement, E86) et 4 modérées (`glob`, `minimatch`, chaîne `eslint`, E34). Aucune alerte CodeQL ouverte |
| 35 | Dépendances | Paquet hors liste | Écart connu | Dépendances hors de la section 4 du standard ou d'une autre génération, toutes consignées : E16, E27, E87 |
| 36 | Dépendances | Pas de verrou | Conforme | Suite : `grille.test.js` (nouveau) : `npm ci` seulement dans les deux Dockerfile, images à version fixée |
| 37 | Dépendances | CDN | Conforme | À la main : aucune adresse extérieure chargée par la page ni par les styles construits ; police embarquée |
| 38 | Données | Base exposée | Conforme ; port de PostgreSQL sans objet | Suite : `grille.test.js` (aucun port publié pour l'API ni pour la base) ; PostgreSQL ne tourne pas encore sur l'instance |
| 39 | Données | Stockage public | Conforme | Suite : `pieces.test.js` ; instance : contenu d'une pièce refusé sans session |
| 40 | Données | Journaux bavards | Conforme | À la main : aucun appel au journal n'écrit un corps, un jeton ou un mot de passe ; sur l'instance le 15/12/2026, après une recette de 456 contrôles : ni mot de passe du compte de recette, ni cookie, ni jeton dans le journal du conteneur |
| 41 | Données | Sauvegardes absentes ou publiques | Conforme pour la sauvegarde ; restauration non jouée | 53 sauvegardes conservées le 15/12/2026, hors racine web, rotation de trente jours ; la restauration est écrite (`docs/fr/EXPLOITATION.md`) mais jamais jouée (E115, étape 8) |
| 42 | Infrastructure | Conteneur root, image vieille | Conforme | Suite : `grille.test.js` (`USER appuser`, 10001, images fixées) ; images reconstruites à chaque installation ; dernière mesure `id -u` sur l'instance : 10001, le 27/10/2026 |
| 43 | Infrastructure | Serveur de développement exposé | Conforme | Suite : `grille.test.js` (l'image de l'interface ne lance que nginx) |
| 44 | Infrastructure | Ports inutiles | Conforme | Suite : `grille.test.js` (seule l'interface publie des ports) |
| 45 | Infrastructure | Aucune alerte | Écart (E115) | Connexions réussies et refusées, créations de compte, écritures et réglages de connexion sont au journal d'audit ; aucune alerte par courriel ni par webhook sur une rafale de refus, la création d'un administrateur ou le changement d'un réglage de sécurité |
| 46 | LLM et MCP | Injection indirecte | Règle en place ; jeu de textes piégés non joué | Les instructions du serveur disent que tout contenu lu est une donnée ; toute annulation passe en deux temps (`mcp.test.js`). Aucun assistant n'a encore été relié à une instance : le jeu de textes piégés n'a pas été joué (E115) |
| 47 | LLM et MCP | Outils trop puissants | Conforme | Suite : `mcp.test.js` (parité des routes et des outils, confirmation en deux appels) ; aucun outil n'exécute de SQL libre |
| 48 | LLM et MCP | Fuite des instructions | Conforme | Revue du 15/12/2026 : les instructions ne portent ni secret ni donnée d'une personne |
| 49 | LLM et MCP | Épuisement de budget | Conforme | Suite : `grille.test.js` (nouveau) : 60 appels par minute et par personne, le suivant répond 429, une autre personne n'est pas bloquée |
| 50 | LLM et MCP | Données sensibles à un modèle externe | Sans objet | L'application n'appelle aucun modèle : l'assistant de l'écran reconnaît des mots clés, sans appel au serveur (`chatbot.test.tsx`) |
| 51 | Facteurs humains | Code jamais relu | Non joué | La revue par le responsable de l'application reste à obtenir, en particulier pour le serveur OAuth (E106) et l'import de la configuration (E110) |
| 52 | Facteurs humains | « Ça marche » pris pour « c'est sûr » | Conforme | Ce document, rempli ligne par ligne |
| 53 | Facteurs humains | Correctif sans revue | Conforme | Un correctif est une version : nouveau numéro, toutes les suites, installation et recette (0.9.1, 0.9.2) |

Bilan des 53 lignes : 46 conformes, dont 7 avec une réserve dite dans le tableau (HSTS, MFA, test `alg`, test générique IDOR, alertes sur des outils de développement, port de PostgreSQL, restauration) ; 3 écarts (SSRF, alertes, dépendances hors liste) ; 1 ligne où la règle est en place mais le contrôle n'a pas été joué (textes piégés) ; 1 ligne non jouée (revue) ; 2 sans objet. Les trois contrôles qui ne restent jamais « non joués » (secrets commités, contrôle d'accès côté serveur, IDOR) ont tous tourné et sont conformes.

Ce que la relecture a ajouté à la suite automatique : `backend/tests/grille.test.js` (5 tests) et `backend/tests/documentation.test.js` (5 tests), et le script `frontend/help-capture/recette-v093.mjs` (39 contrôles sur l'instance). Ce qu'elle laisse ouvert est réuni dans l'écart E115, à traiter avant la mise en production.

### Preuves d'échec de la version 0.9.3 (16/12/2026)

Chaque contrôle ajouté par la 0.9.3 a été neutralisé dans le code réel, un à la fois, par `node docs/essais/preuves-echec.mjs serveur 0.9.3` ; la suite qui le couvre a été rejouée, puis le fichier restauré.

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.9.3 · Grille : l’empreinte du mot de passe rendue par la liste des comptes | `src/services/users.js` | Détecté (1 en échec) |
| 0.9.3 · Grille : limite du connecteur MCP retirée | `src/app.js` | Détecté (1 en échec) |
| 0.9.3 · Grille : limite du connecteur MCP commune à tous au lieu d’être par personne | `src/app.js` | Détecté (1 en échec) |
| 0.9.3 · Grille : mot de passe haché à quatre tours | `src/services/users.js` | Détecté (1 en échec) |
| 0.9.3 · Grille : une écriture sans schéma de corps (paramètres de l’instance) | `src/routes/settings.js` | Détecté (1 en échec) |
| 0.9.3 · Grille : npm install dans le Dockerfile du serveur | `Dockerfile` | Détecté (1 en échec) |
| 0.9.3 · Grille : port de l’API publié | `docker-compose.yml` | Détecté (1 en échec) |
| 0.9.3 · Documentation : une route montée sans régénérer la référence | `src/app.js` | Détecté (1 en échec) |
| 0.9.3 · Documentation : un paramètre ajouté sans régénérer la référence | `src/settings.js` | Détecté (1 en échec) |
| 0.9.3 · Documentation : une section perdue dans la traduction néerlandaise | `docs/nl/EXPLOITATION.md` | Détecté (1 en échec) |
| 0.9.3 · Documentation : un terme de code changé dans la traduction anglaise | `docs/en/MCP.md` | Détecté (1 en échec) |

11 contournements détectés sur 11.

## Version 0.9.4

Correctif de la 0.9.3, qui n'est pas publiée. Aucune ligne de l'application ne change : la grille rejouée pour la 0.9.3 vaut pour la 0.9.4.

Demande de fusion n° 28 (0.9.3) : trois alertes CodeQL hautes `js/incomplete-sanitization` (n° 31 à 33). Dans `backend/scripts/doc-reference.js`, une cellule de tableau échappait la barre verticale sans échapper la barre oblique inverse : une valeur terminée par une barre oblique inverse aurait pu défaire l'échappement de la barre suivante et casser le tableau de la référence. Dans `backend/tests/documentation.test.js`, une expression régulière était construite à partir du numéro de version en n'échappant que les points. Les deux fichiers sont des outils de documentation, leurs valeurs viennent du code du dépôt et rien n'en est servi par l'application : rien d'exploitable. Selon la règle du conducteur, la demande de fusion n'a pas été fusionnée (E117). Corrections : la barre oblique inverse est échappée avant la barre verticale ; le test ne construit plus d'expression régulière, il cherche le numéro de version comme un mot entier.

### Preuve d'échec de la version 0.9.4 (16/12/2026)

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.9.4 · Référence : barre oblique inverse non échappée dans une cellule de tableau | `scripts/doc-reference.js` | Détecté (1 en échec) |

1 contournement détecté sur 1.

## Version 0.10.0 : points 1 à 4 de l'écart E115

Décision du conducteur du 16/12/2026 : les quatre points sont corrigés dans cette version ; la relecture du serveur OAuth et de l'import de la configuration (point 7) est faite par l'équipe informatique elle-même, qui a les accès. Lignes de la grille qui changent depuis la relecture de la 0.9.3 :

| # | Famille | Faille à exclure | Résultat | Preuve rejouée |
| --- | --- | --- | --- | --- |
| 11 | Authentification | Jeton mal vérifié | Conforme | Suite : `sso.test.js` : en-têtes `alg: none` et `None`, HMAC SHA-256 calculé avec la clé publique publiée, RS512, clé inconnue, clé publiée de type EC, mauvaise signature : refusés ; par le retour de Microsoft, un jeton HS256 n'ouvre aucune session. `oidc.js` n'accepte qu'une clé RSA, quel que soit l'en-tête |
| 14 | Autorisation | IDOR | Conforme | Suite : `idor.test.js` (nouveau) : des objets fictifs de l'AC portent une marque ; toutes les routes à identifiant du routeur (34 lectures, plus de 40 écritures) sont appelées par une personne du CPAS et par un agent d'un autre service ; aucune réponse ne contient la marque, aucune écriture ne réussit, la base ne change pas |
| 23 | Injections | SSRF | Conforme | Suite : `connecteurs.test.js`, `transfert-securite.test.js` : `http`, boucle locale, réseaux privés, liaison locale, métadonnées, IPv6 privée et IPv6 qui enveloppe une IPv4, adresse en nombre entier, `localhost` : refusés à la création ; à l'envoi, la résolution du nom est contrôlée et la connexion se fait sur l'adresse contrôlée (un nom qui se résout vers le réseau interne est refusé) ; exception par hôte dans Paramètres › Sécurité. Instance : `recette-v0100.mjs` |
| 34 | Dépendances | CVE connues | Conforme | `npm audit` complet : 0 dans les deux dossiers. `exceljs` retiré des dépendances de développement du serveur (les tests lisent les classeurs par un lecteur maison qui vérifie la somme CRC-32 de chaque entrée) ; `eslint` 10.17.0 et `@typescript-eslint/parser` 8.76.0 dans l'interface |
| 45 | Infrastructure | Aucune alerte | Conforme | Suite : `transfert-securite.test.js` : rafale de refus (une alerte au seuil, une par heure au plus), administrateur créé ou nommé, accès de secours donné, réglages de connexion, de relève et de sécurité, jeton, webhook créé ou redirigé ; aucune alerte ne contient de secret ; les anciennes adresses sont prévenues quand on les retire. Instance : `recette-v0100.mjs` (alerte « jeton ») |

Bilan des 53 lignes après la 0.10.0 : 48 conformes, dont 4 avec une réserve (HSTS, MFA, port de PostgreSQL, restauration) ; 1 écart (dépendances hors liste, E16, E27, E87) ; 1 ligne où la règle est en place mais le contrôle n'a pas été joué (textes piégés) ; 1 ligne non jouée (revue du code, à faire par l'équipe informatique) ; 2 sans objet.

Choix de Claude, consignés dans `DECISIONS.md` : refus par défaut de toute adresse interne et de `http`, exception par nom d'hôte et non par plage ; contrôle à la création et à chaque envoi, sur l'adresse résolue (protection contre un nom qui change de résolution) ; alertes par courriel seulement (un webhook d'alerte serait lui-même une adresse à protéger) ; une rafale compte tous les comptes ensemble et ne nomme aucune adresse essayée ; test IDOR généré à partir du routeur réel, pour qu'une route ajoutée plus tard soit couverte sans écrire de test.

Relecture du jeu de preuves d'échec : trois motifs ne se trouvaient plus dans le code (contournements « 0.6.6 · Fiche : fusion proposée… », « 0.7.0 · Conservation : contact anonymisé malgré des courriers vivants », changés par une version précédente sans que leur motif suive, et « 0.8.0 · Webhook : redirection suivie », dont l'envoi par `fetch` est remplacé). Un jeu complet les aurait marqués « MOTIF INTROUVABLE » ; les jeux par version ne les rejouaient plus. Les trois motifs sont repris sur le code actuel et rejoués : détectés.

### Preuves d'échec de la version 0.10.0 (16/12/2026)

Serveur : `node docs/essais/preuves-echec.mjs serveur 0.10.0`.

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.10.0 · Webhook : http accepté sans hôte admis | `src/services/webhooks.js` | Détecté (3 en échec) |
| 0.10.0 · Webhook : adresse interne acceptée à la création | `src/services/webhooks.js` | Détecté (2 en échec) |
| 0.10.0 · Webhook : adresse IPv6 privée (fc00::/7) acceptée | `src/services/webhooks.js` | Détecté (1 en échec) |
| 0.10.0 · Webhook : adresse résolue interne non refusée à l’envoi | `src/services/webhooks.js` | Détecté (1 en échec) |
| 0.10.0 · Alerte : rafale de refus de connexion jamais signalée | `src/services/security-alerts.js` | Détecté (1 en échec) |
| 0.10.0 · Alerte : une alerte par refus au lieu d’une par heure | `src/services/security-alerts.js` | Détecté (1 en échec) |
| 0.10.0 · Alerte : droit d’administrateur donné sans alerte | `src/services/security-alerts.js` | Détecté (1 en échec) |
| 0.10.0 · Alerte : anciennes adresses non prévenues quand on les retire | `src/services/security-alerts.js` | Détecté (1 en échec) |
| 0.10.0 · IDOR : liens d’un courrier lus sans droit sur le courrier | `src/services/links.js` | Détecté (1 en échec) |
| 0.10.0 · IDOR : courrier sortant lu par une autre entité | `src/services/outgoing.js` | Détecté (1 en échec) |
| 0.10.0 · Jeton d’identité : algorithme autre que RS256 accepté | `src/oidc.js` | Détecté (1 en échec) |
| 0.10.0 · Jeton d’identité : clé publiée non RSA acceptée | `src/oidc.js` | Détecté (1 en échec) |
| 0.10.0 · Transfert : par un compte qui ne tient pas le registre d’origine | `src/services/transfer.js` | Détecté (1 en échec) |
| 0.10.0 · Transfert : courrier confidentiel transféré | `src/services/transfer.js` | Détecté (1 en échec) |
| 0.10.0 · Transfert : l’origine reste ouverte | `src/services/transfer.js` | Détecté (1 en échec) |
| 0.10.0 · Transfert : type d’une autre entité accepté | `src/services/transfer.js` | Détecté (1 en échec) |

16 contournements détectés sur 16.

Interface : `node docs/essais/preuves-echec.mjs interface 0.10.0`.

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.10.0 · Transfert : cadre affiché sans droit ni lien | `src/components/TransferCard.tsx` | Détecté (1 en échec) |
| 0.10.0 · Transfert : type proposé ignoré | `src/components/TransferCard.tsx` | Détecté (1 en échec) |
| 0.10.0 · Sécurité : seuil de refus non envoyé | `src/components/SecuritySettingsCard.tsx` | Détecté (1 en échec) |

3 contournements détectés sur 3.

Motifs repris sur le code actuel (contournements de versions précédentes), rejoués un par un :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.6.6 · Fiche : fusion proposée sur un contact déjà fusionné | `src/components/ContactDrawer.tsx` | Détecté (1 en échec) |
| 0.7.0 · Conservation : contact anonymisé malgré des courriers vivants | `src/services/retention.js` | Détecté (1 en échec) |
| 0.8.0 · Webhook : redirection prise pour une réception | `src/services/webhooks.js` | Détecté (1 en échec) |

Deux premiers motifs essayés n'ont pas été vus et ont été remplacés, sans retoucher aucun résultat : la conversion d'une IPv6 qui enveloppe une IPv4 est une seconde garde que la liste de blocage de Node assure déjà, et la lecture d'une tâche est refusée deux fois (droit sur le courrier, puis droit sur la tâche) ; leur retrait seul ne change rien de visible.

## Version 0.10.1

Correctif de la 0.10.0, qui a été installée sur l'instance d'acceptance mais n'est pas publiée. Aucune ligne de l'application ne change : la section 0.10.0 vaut pour la 0.10.1. À la recette de la 0.10.0 (`recette-tout.mjs`, 510 contrôles conformes, deux scripts en échec, E120), deux scripts de recette étaient en défaut, pas l'application :

- `recette-v0100.mjs`, lancé après seize scripts dans la même minute, a rencontré la limite d'écritures de l'instance (120 par minute et par adresse, ligne 28 de la grille) : ses écritures suivantes ont reçu `429 TOO_MANY`, et le transfert n'a pas pu être joué. La limite a fait son travail. Le script attend désormais la fin de la fenêtre et rejoue l'appel une fois ; un 429 n'est jamais compté comme un résultat. Rejoué sur l'instance de démonstration avec la limite active et 130 écritures lancées en même temps : 46 contrôles conformes, une reprise après 56 secondes.
- `recette-v091.mjs` cherchait encore la note de la 0.9.0 parmi celles que montre l'écran « Nouveautés » ; l'écran en garde cinq (la version en service et les quatre précédentes) et la 0.9.0 en est sortie avec la note de la 0.10.0, comme prévu. Le contrôle vérifie maintenant la note en service et le nombre de notes gardées.

Pas de preuve d'échec propre : ce sont des scripts joués sur l'instance, la correction se prouve par la recette de la 0.10.1.

## Version 0.10.2

Correctif de la 0.10.1, installée et recettée sur l'instance d'acceptance (541 contrôles conformes) mais non publiée : sa demande de fusion (n° 30) a reçu une alerte CodeQL haute, `js/double-escaping` (n° 34), et, selon la règle du conducteur, n'a pas été fusionnée. L'alerte vise `backend/tests/xlsx-lecteur.js`, le lecteur de classeur des tests écrit en 0.10.0 pour remplacer `exceljs` : le nom de la feuille était décodé par une chaîne de remplacements commençant par `&amp;`, si bien qu'un nom écrit `&amp;lt;` par l'application aurait été relu `<` au lieu de `&lt;`. Ce fichier ne sert qu'aux tests et n'est pas dans l'image ; rien d'exploitable dans l'application. Correction : décodage en un seul passage, et un test de plus (`xlsx-writer.test.js`) avec un nom de feuille qui contient `&`, `<`, `>`, `&lt;` et des guillemets. Aucune ligne de l'application ne change : la section 0.10.0 vaut pour la 0.10.2.

### Preuve d'échec de la version 0.10.2 (16/12/2026)

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.10.2 · Lecteur de classeur : nom de feuille décodé en chaîne (double décodage) | `tests/xlsx-lecteur.js` | Détecté (1 en échec) |

1 contournement détecté sur 1.
