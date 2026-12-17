# Courrier

Version 0.11.5 du 17/12/2026. Application web de gestion du courrier entrant et sortant de deux entités, l'administration communale et le CPAS. Elle est construite pour remplacer l'outil du marché utilisé jusqu'ici, et pour être reprise par un autre pouvoir local. Licence EUPL-1.2.

Ce dépôt est un exercice de formation. L'application tourne sur une instance d'acceptance, avec des données fictives : elle n'est pas en production. Ce qui reste à faire avant de l'y mettre est dans `ETAT.md`.

Nederlands: `docs/nl/README.md` · English: `docs/en/README.md`

## Ce que fait l'application

- Courrier entrant : dépôt et relève des fichiers, enregistrement, numérotation par registre et par année, annulation avec motif.
- Deux entités cloisonnées, chacune avec ses registres, ses types de courrier et ses rôles ; un courrier enregistré dans la mauvaise entité se transfère à l'autre.
- Attribution à un service et à un agent, copies, bannettes, prise en charge, commentaires, tâches, clôture et réouverture.
- Trois niveaux de confidentialité, dont le pli remis fermé.
- Délais par type, jours fériés, rappels, escalades, notifications à l'écran et par courriel.
- Circuits de visa, règles de proposition du type et du service.
- Courrier sortant : brouillon, validation, numéro de départ, lettre PDF, envoi, envoi en série, liste de dépôt postal.
- Recherche, filtres enregistrés, favoris, exports, tableau de bord, statistiques.
- Écran RGPD : durées de conservation appliquées, export des données d'une personne, journal des consultations.
- Connexion Microsoft, API documentée, connecteur MCP pour un assistant IA, jetons d'application et webhooks pour les applications métier.
- Interface en français et en néerlandais, menu propre à chaque rôle (par thèmes ou par parcours, avec « Trouver un écran »), mode d'emploi avec parcours pas à pas et aide par écran, signalement d'un défaut depuis chaque écran.

## Structure du dépôt

| Dossier | Contenu |
| --- | --- |
| `backend/` | API : Node 20, Express 4, SQL écrit à la main ; base `sql.js` pour la maquette, PostgreSQL 16 pour des données réelles |
| `frontend/` | Interface : React 18, Ant Design 5, TypeScript, construite par Vite et servie par nginx |
| `docs/` | Documentation technique en trois langues, fiches fonctionnelles, journal de sécurité, journal des déploiements |
| `docker-compose.yml`, `backup.sh`, `verifier-ports.sh` | Déploiement, sauvegarde quotidienne, contrôle des ports avant l'installation |
| `.github/workflows/ci.yml` | Suites rejouées à chaque demande de fusion |

## Documentation

La documentation technique est tenue en français dans `docs/fr/`, en néerlandais dans `docs/nl/` et en anglais dans `docs/en/`. Le français fait foi.

| Document | Contenu |
| --- | --- |
| `ARCHITECTURE.md` | Conteneurs, données, couches du serveur, rôles, domaines fonctionnels |
| `REFERENCE.md` | Migrations, tables, routes, outils MCP et paramètres, écrits par le code |
| `INSTALLATION.md` | Du serveur vide au premier écran |
| `EXPLOITATION.md` | Secrets, mise à jour, sauvegarde, restauration, certificat, base PostgreSQL |
| `MCP.md` | Connecteur pour assistant IA, routes d'intégration, webhooks |
| `SSO.md` | Connexion Microsoft |
| `SECURITE.md` | Méthode et état de la grille de sécurité |
| `RETENTION.md` | Durées de conservation et droits des personnes |
| `ACCESSIBILITE.md` | État et limites |
| `PIEGES.md` | Erreurs rencontrées et parades |
| `CONTRIBUTING.md` | Réutiliser l'application, proposer un changement |

En français seulement : les fiches fonctionnelles de `docs/fonctionnel/`, le journal de sécurité `docs/SECURITE.md`, le journal des déploiements `docs/APRES-DEPLOIEMENT.md`, la bascule vers PostgreSQL `docs/POSTGRESQL.md`, et à la racine `ETAT.md`, `CHANGELOG.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `MANIFESTE.md` et les notes de livraison de chaque version.

## Démarrer en développement

```
cd backend && npm ci && npm run dev
cd frontend && npm ci && npm run dev
```

Au premier lancement, l'écran d'installation crée le premier administrateur. L'administrateur règle les comptes et leurs rôles ; il ne lit pas le contenu du courrier sans rôle de secrétariat ou de gestionnaire.

## Tests

| Commande | Dossier |
| --- | --- |
| `npm test` | `backend/` et `frontend/` |
| `npm run build`, `npm run a11y`, `npm run help:check` | `frontend/` |
| `npm run help:contrast` (instance de démonstration) | `frontend/` |
| `npm audit --omit=dev` | `backend/` et `frontend/` |

Les décomptes de chaque version sont dans `MANIFESTE.md`. La suite du serveur se rejoue sur PostgreSQL 16 avec `DB_ENGINE=postgres`.

## Installation

Voir `INSTALLATION.md`. Les adresses, ports et dossiers cités dans ce dépôt sont des exemples : ceux d'un serveur réel n'y figurent jamais.
