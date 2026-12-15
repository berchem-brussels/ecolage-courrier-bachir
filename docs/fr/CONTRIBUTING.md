# Réutiliser et contribuer

L'application est publiée sous licence EUPL-1.2 (fichier `LICENCE`). Un autre pouvoir local peut l'installer telle quelle, l'adapter et redistribuer ses changements sous la même licence. Ce document dit comment la reprendre et à quelles règles une contribution doit se tenir.

## Réutiliser l'application

Rien dans le code n'est propre à une administration. Ce qui varie d'une instance à l'autre est une donnée ou un paramètre.

| Ce qui varie | Où |
| --- | --- |
| Nom de l'application et de l'administration, couleurs, fuseau horaire | `backend/config/instance.defaut.json`, puis « Paramètres » |
| Entités et registres d'une base neuve | `backend/config/registres.defaut.json`, puis « Entités et registres » |
| Services, types de courrier, contacts d'essai | `backend/instance/atelier.exemple.json` donne la forme d'un jeu de données ; le fichier d'une instance réelle ne se verse jamais au dépôt |
| Adresse, ports, secrets | Fichier `.env` du serveur |

L'installation est décrite dans `INSTALLATION.md`. Le fichier de configuration qu'une instance exporte (« Paramètres », carte « Configuration ») se réimporte dans une autre : c'est le moyen de passer d'une acceptance à une production sans tout ressaisir.

## Poste de développement

1. Node 20 ou plus récent ; npm 10.
2. `cd backend && npm ci && npm run dev` : l'API démarre sur le port `3001`, avec une base `sql.js` locale et des secrets éphémères.
3. `cd frontend && npm ci && npm run dev` : l'interface de développement relaie `/api/` vers l'API.
4. Au premier lancement, l'écran d'installation crée le premier administrateur.

Pour une instance de démonstration aux données fictives, avec un compte prêt : `npm run help:demo` dans `frontend/`.

## Règles d'une contribution

Elles viennent du standard des applications communales et s'appliquent à toute modification, même d'une ligne.

| Sujet | Règle |
| --- | --- |
| Briques | Express 4, React 18, Ant Design 5, TypeScript 5, PostgreSQL 16. Aucune dépendance nouvelle, aucun changement de génération, sans accord écrit du responsable de l'application |
| Données | SQL écrit à la main, paramètres liés, aucun ORM. Tout changement de schéma est une migration numérotée, sans perte de données |
| Routes | Toute route d'écriture a son schéma, son contrôle de rôle, son contrôle de propriété et sa ligne au journal d'audit, sans contenu de courrier |
| API et MCP | Ce que l'écran permet se fait par l'API et par un outil MCP, sous les mêmes droits, par la même fonction de service |
| Langues | Tout texte servi existe en français et en néerlandais |
| Aide | Tout écran a sa fiche d'aide ; tout champ a son explication ; `npm run help:audit` compare chaque fiche à l'écran réel |
| Portabilité | Aucun nom, adresse, domaine, couleur ou seuil propre à une administration dans le code |
| Secrets | Aucun secret, aucune adresse de serveur réel, aucune donnée réelle dans le dépôt, les tests, les captures ou les documents |
| Sécurité | Un contrôle ne se retire jamais pour faire passer un test. Un test de sécurité nouveau vient avec la preuve qu'il échoue sans le contrôle |

## Avant de proposer un changement

| Contrôle | Commande |
| --- | --- |
| Suite du serveur | `npm test` dans `backend/` |
| Suite des écrans | `npm test` dans `frontend/` |
| Construction et accessibilité | `npm run build` et `npm run a11y` dans `frontend/` |
| Dépendances de production | `npm audit --omit=dev` dans les deux dossiers |
| Référence | `npm run docs:reference` dans `backend/`, si une route, un outil, une table ou un paramètre a changé |

Le numéro de version est le même dans `backend/package.json` et `frontend/package.json`, et il change à chaque modification livrée. `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` et `MANIFESTE.md` se mettent à jour avec le code.

## Demande de fusion

1. Une branche par version, nommée `version/vX.Y.Z`.
2. La demande de fusion déclenche les suites sur GitHub Actions (`.github/workflows/ci.yml`) et l'analyse CodeQL.
3. La branche principale est protégée : la fusion attend que le travail `tests` soit vert. Une alerte CodeQL nouvelle se corrige avant la fusion, ou dans une version suivante qui la remplace.
4. Après la fusion : étiquette `vX.Y.Z` et publication avec l'archive, dont l'empreinte SHA-256 est relue.

Les demandes de fusion de Dependabot qui changent une génération ne se fusionnent pas sans accord.

## Signaler un défaut

Un défaut de fonctionnement se signale par un ticket du dépôt, sans donnée réelle ni capture d'un courrier. Un défaut de sécurité ne se décrit pas en public : prévenez d'abord le service informatique qui tient le dépôt.
