# Notes de livraison, version 0.9.0 du 15/12/2026

## Périmètre

Version lancée le 15/12/2026 par le conducteur (« go » sur le lot annoncé au démarrage de la conversation). Elle prépare la mise en production (étape 23) côté code, sans brique hors stack : adresse annoncée au connecteur MCP avec son port (E109), note de version à la première connexion après une mise à jour (E18), conservation étendue au courrier sortant, au journal et aux tickets (E37, E103), export et import de la configuration en un fichier (CP-005, E62). Écarts E18, E37, E62 et E109 clos ; E103 réduit ; E110, E111 et E112 nouveaux.

Hors lot : ouverture du registre du CPAS (étape 13), bascule PostgreSQL sur NIXUS (étape 8), reprise d'iCourrier (étape 22), reste de l'étape 23 (chiffrement au repos, documentation NL et EN complète, grille de sécurité entière, hébergeur, accord de Renaud), rôle DPO et option de suppression, conservation de la FAQ, montées majeures d'`eslint` et d'`exceljs`.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Connecteur MCP (E109) | Sans adresse publique réglée, les adresses `/.well-known/oauth-…` et l'en-tête `WWW-Authenticate` gardent le port de l'instance : nginx transmet l'hôte demandé (`X-Forwarded-Host $http_host`), l'API le contrôle puis le reprend ; l'adresse publique réglée l'emporte toujours |
| Note de version (E18) | Fenêtre « Nouveautés de l'application » à la première connexion qui suit une mise à jour, FR et NL ; « J'ai compris » l'inscrit dans le compte, la croix la remet à la connexion suivante ; « Nouveautés » dans le menu du compte ; lignes réservées aux administrateurs ; notes dans `backend/config/notes-version.json` |
| Conservation (E37, E103) | RGPD › Conservation : « Durées générales » pour le courrier sortant, le journal et les tickets terminés, vides à l'installation ; la tâche anonymise les courriers sortants et les tickets échus, efface les lignes de journal échues ; simulation, passage et historique comptent ces trois familles |
| Configuration (CP-005, E62) | Paramètres › carte « Configuration » : export en un fichier JSON sans secret, import avec simulation obligatoire, en une transaction, qui ajoute et met à jour sans rien supprimer ; historique des transferts ; quatre routes et quatre outils MCP |
| Dépendances | Aucune dépendance ajoutée ; `cross-spawn` 7.1.2 dans le verrou de l'interface (outil de développement, E112) |
| Aide | Fiches « Paramètres », « RGPD » et « Aide » complétées (27 fiches) ; captures refaites |
| Recette | `recette-v090.mjs` (47 contrôles) dans `recette-tout.mjs` (quatorze scripts) ; `recette.mjs` attend la 0.9.0 |

Détail fonctionnel : `docs/fonctionnel/preparation-production.md`. Sécurité et preuves d'échec : `docs/SECURITE.md`, section « Version 0.9.0 ».

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : une seule colonne, `users.last_seen_version` (la dernière version dont la personne a lu la note), sans intérêt hors de l'application. La table `config_transfers` garde qui a exporté ou importé, quand, l'empreinte du fichier et des nombres. Le fichier de configuration exporté contient l'adresse de travail des agents nommés à une étape d'un circuit, et aucune autre donnée de personne : il se garde comme un document interne. Aucun nouveau destinataire de données.

La conservation étendue réduit les données gardées, mais seulement quand l'administrateur fixe une durée : tant que les trois durées générales sont vides, rien de plus n'est effacé, sauf les réponses envoyées à un courrier entrant déjà anonymisé (elles portent les mêmes données). L'effacement du journal est irréversible. Les durées se fixent avec le DPO (actions 60 et 66) ; l'analyse d'impact et l'avis du DPO ne relèvent pas de Claude.

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, par `courrier-deploy` depuis le PC du conducteur : archive déposée dans `projet demo courrier\v0.9.0`, copie sur NIXUS, sauvegarde (obligatoire : migration 023), test et extraction, construction sans `--no-cache`, démarrage (migration 023 appliquée), version. Retour arrière : archive 0.8.0, sans restauration de base (la 0.8.0 ignore les colonnes et la table ajoutées).

Sur le PC, avant la recette : recopier depuis l'archive, dans le dossier de recette, `recette.mjs`, `recette-tout.mjs` et le nouveau `recette-v090.mjs` (dossier `frontend/help-capture/`).

Ne régler aucune durée générale sur NIXUS avant l'accord du DPO : données fictives, mais l'effacement du journal ne se défait pas.

## Liste de contrôle de la recette

1. `/api/version` rend `0.9.0` ; `v0.9.0` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 023_note_conservation_configuration appliquée`.
2. `/.well-known/oauth-protected-resource` annonce l'adresse de l'instance avec son port (E109), sans adresse publique réglée.
3. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27, 47 et 47 contrôles conformes (445), une seule connexion du compte de recette.
4. À l'écran : fenêtre « Nouveautés de l'application » à la première connexion de chaque compte existant ; « Nouveautés » dans le menu du compte ; carte « Configuration » au bas de Paramètres ; « Durées générales » dans RGPD › Conservation.
5. GitHub : CI verte ; CodeQL sans alerte nouvelle attendue.

## Ce que `recette-v090.mjs` laisse sur l'instance

Une ligne d'historique pour l'export de la configuration et une pour l'import du même fichier, qui ne change rien ; les écritures correspondantes au journal d'audit (empreinte et nombres). La durée générale des tickets est posée à 100 ans le temps d'un contrôle, puis remise à sa valeur de départ. La conservation n'est jamais lancée. La note de version n'est pas inscrite comme lue : le compte de recette la verra à sa prochaine connexion à l'écran. Le fichier exporté n'est ni affiché ni écrit sur le poste.

## Contrôles non faits

Docker et le Node de l'image (joués à l'installation sur NIXUS) ; CodeQL (sur GitHub) ; le comportement réel de nginx pour l'en-tête `X-Forwarded-Host` (prouvé dans l'atelier par la lecture de `nginx.conf` et par les tests de l'API ; constaté sur NIXUS par le contrôle 1 de `recette-v090.mjs`) ; l'import d'un fichier venu d'une autre instance (prouvé par les tests du serveur sur une base modifiée ; sur NIXUS, la recette réimporte le fichier de l'instance elle-même) ; l'ouverture de la fenêtre des nouveautés d'elle-même dans un vrai navigateur non piloté (prouvée par les tests d'écran ; à constater à la première connexion du conducteur) ; aucune durée générale n'a été appliquée à des données réelles.

## Limites connues

Celles de `ETAT.md`, section 5. Le fichier de configuration ne porte ni comptes, ni contacts, ni règles sur un expéditeur, ni réglages de connexion, de messagerie et de relève ; l'import écrit par ses propres requêtes (E110). Les durées générales valent pour toute l'instance ; le journal échu est effacé, pas anonymisé ; la FAQ n'est pas concernée (E111). Audit complet des dépendances : 8 alertes modérées dans les outils de développement de l'interface, 7 dans la chaîne de test du serveur, 0 en production (E34, E86, E112).
