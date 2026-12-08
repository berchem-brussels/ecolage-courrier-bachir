# Notes de livraison, version 0.6.1 du 08/12/2026

## Périmètre

Petite version née de la recette de la 0.6.0 sur l'instance d'acceptance (08/12/2026). Elle reprend tout le contenu de la 0.6.0, installée le 25/11/2026 et **non publiée** : la demande de fusion de la 0.6.1 porte donc aussi tout ce que décrit `NOTES_LIVRAISON_v0.6.0.md`, qui reste dans l'archive. Aucune migration. Dépendances changées (`exceljs` sort de l'image, `react-router-dom` 7.18.7) : construction **avec `--no-cache`**. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Limite de connexion (E96) | `LOGIN_RATE_MAX` dans `.env` relève la limite de 15 connexions par quart d'heure et par adresse, **seulement si `APP_ENVIRONMENT=acceptance`**. En production le réglage est ignoré : la limite reste 15. Une valeur vide, non entière, inférieure à 15 ou supérieure à 100 000 est ignorée |
| `docker-compose.yml`, `.env.example` | Le réglage est passé au conteneur de l'API et décrit |
| `recette.mjs` | Contrôle 11 : ouvre le premier courrier non confidentiel (un pli ne s'attribue pas) ; version attendue 0.6.1 |
| `recette-confidentialite.mjs`, `recette-e55.mjs`, `recette-v060.mjs` | Une interruption hors d'un contrôle (connexion refusée, limite atteinte) est comptée en échec et affichée avec sa cause ; auparavant le script pouvait se dire « conforme » sans avoir rien contrôlé |
| `recette-v060.mjs` | Accepte toute version 0.6.x |
| Audits de dépendances | Revenus à 0 dans les deux dossiers (7 alertes serveur par `exceljs`, 2 alertes interface par `react-router`, apparues depuis le 25/11/2026) |
| Export Excel | Écrit par `backend/src/xlsx-writer.js`, sans dépendance ; même contenu qu'avant (en-têtes en gras, première ligne figée, filtre, largeurs, cellules en texte) ; `exceljs` devient une dépendance de test (E86 clos) |
| `react-router-dom` | 7.18.7 |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : non. Nouvelle finalité : non. Nouveau destinataire : non. Sécurité : la protection contre les essais de mots de passe en série est affaiblie **sur l'instance d'acceptance seulement, tant que le réglage y figure** ; elle ne contient que des données fictives. Le réglage doit être retiré de `.env` avant toute donnée réelle (action 49).

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2 : sauvegarde, extraction après test de l'archive, ajout de la ligne `LOGIN_RATE_MAX=1000` à `.env`, construction avec `--no-cache`, démarrage. Retour arrière : archive 0.6.0, sans restauration de base. Retour à la limite du standard, sans nouvelle version : retirer la ligne de `.env` et relancer `docker compose up -d`.

## Liste de contrôle de la recette

1. `/api/version` rend `0.6.1` ; `v0.6.1` au bas du menu ; deux conteneurs `Up (healthy)`.
2. Les six scripts de recette à la suite, sans attente entre eux : 41, 5, 36, 69, 37 et 49 contrôles conformes ; les comptes `recette-…@exemple.test` sont désactivés.
3. Registre › Exporter › Excel : le fichier s'ouvre dans Microsoft Excel sans message de réparation (non vérifiable dans l'atelier, qui n'a pas Excel).
4. La limite existe toujours : seize mauvais mots de passe de suite ne déclenchent plus « Trop de tentatives » sur cette instance tant que le réglage vaut 1000 ; sans le réglage, le seizième est refusé.

## Limites connues

Celles de la 0.6.0 (`ETAT.md`, section 5). Les scripts de recette se connectent encore une quinzaine de fois à eux six : ils réutiliseront une session par compte à la version suivante, ce qui rendra le réglage inutile.
