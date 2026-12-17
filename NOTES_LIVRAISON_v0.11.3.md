# Notes de livraison, version 0.11.3

Application courrier · version 0.11.3 · livrée le 17/12/2026

Rapidité sur PostgreSQL. Depuis la bascule de NIXUS vers PostgreSQL (17/12/2026, avec la 0.11.2), la fiche d'un courrier répondait en 0,6 s environ au lieu de 25 ms : chaque requête de l'API relisait jusqu'à douze fois la session, les rôles, les suppléances et les réglages, et chaque lecture fait un aller-retour par le pont PostgreSQL (E128). La 0.11.3 les lit une fois par requête. Elle corrige aussi deux défauts des scripts de recette relevés sur NIXUS (E127, E128). Aucune migration ; aucun écran ne change, hormis la note de version.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Session une fois par requête | `backend/src/auth.js` : un contrôle de session réussi est gardé sur la requête, sous une clé que le client ne peut pas poser ; un refus (`NO_TOKEN`, `BAD_TOKEN`, `CSRF`) arrête la requête comme avant ; une autre requête refait tout |
| Réglages une fois par requête | `backend/src/instance.js` : réglages gardés le temps d'une requête (`AsyncLocalStorage` de Node, sans dépendance nouvelle), rendus en copie ; une requête qui écrit un réglage les relit à chaque appel ; rien n'est gardé hors requête |
| Nombre de requêtes SQL | `backend/tests/requetes.test.js`, sur sql.js et sur PostgreSQL 16.15 : fiche d'un courrier 24 requêtes (secrétariat) et 26 (agent) au lieu de 69 ; bannette 8, compteurs 12, registre de 50 lignes 7, pièces 6 ; plafond par route ; écriture sans jeton anti-CSRF refusée ; réglage écrit relu à jour |
| Fiche du courrier | Repère invisible `data-fiche` (« partielle », puis « complete » quand le serveur a relu la fiche) ; test d'écran |
| Scripts de recette | Fiche attendue au lieu d'une pause fixe (`recette-agent.mjs`, `recette.mjs`, `recette-e55.mjs`, `recette-parcours.mjs`, `recette-v063.mjs`) ; `bareFetch` (`session.mjs`) rejoue une fois, sans cookie, une requête sans session refusée par la limite d'écritures (E127 ; `recette-v080.mjs`, `recette-v090.mjs`), prouvé sur l'instance de démonstration limitée ; `mesure-perf.mjs` versé (E64) ; `recette.mjs` et `recette-v0110.mjs` attendent la 0.11.3 |
| Note de version | 0.11.3 : une ligne pour tous, une d'administration ; ligne d'administration de la 0.11.2 corrigée (`vite` 8.3.8, action 86) |
| Garde de la CI | `backend/tests/depot.test.js` vérifie que `npm test` (donc la CI) joue chaque fichier de tests du serveur |
| Preuves d'échec | 6 sur 6 (5 du serveur, 1 de l'interface) ; jeu complet de 264 motifs présents une fois (`docs/SECURITE.md`) |
| Documentation | `docs/SECURITE.md` (section 0.11.3), README (FR, NL, EN), référence régénérée |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E127, E128), `DECISIONS.md` (actions 84 à 86), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

- La mesure sur 100 000 courriers fictifs et celle de l'ouverture d'une pièce (E64).
- Comme pour la 0.11.2 : autres boutons à icône (E125, action 81), contraste des fenêtres et des tiroirs (E124), relecture du néerlandais (action 79), points 5 à 8 de E115, chiffrement au repos, série 8.4 de `vite`, reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Rien de nouveau : aucune donnée personnelle nouvelle, aucun appel sortant, registre et durées inchangés. Les données gardées le temps d'une requête (compte, rôles, réglages) le sont en mémoire et disparaissent avec la requête.

## Migration, dépendances, construction

Aucune migration. Aucune dépendance ne change ; verrous inchangés hormis le numéro de version : sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 et section 2 : `check 0_11_3`, `backup` (vidage `pg_dump` compris), `extract 0_11_3`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.

Sur le PC, avant la recette : recopier depuis l'archive tous les scripts `.mjs` du dossier `frontend/help-capture/` dans le dossier de recette. Mesure de rapidité avant et après par `mesure-perf.mjs` (`RECETTE_PERF_LABEL`).

## Liste de contrôle après l'installation

1. `logs` : « [DB] Moteur : PostgreSQL », aucune migration, `API 0.11.3`.
2. `recette-tout.mjs` : dix-huit scripts conformes (623 contrôles attendus), 0 en échec.
3. `mesure-perf.mjs` : fiche d'un courrier nettement plus rapide qu'en 0.11.2 (609 ms en médiane).
4. Le bas du menu montre `v0.11.3`.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette et la mesure sur NIXUS. Sur l'instance de démonstration, avec les limites de NIXUS : 616 contrôles conformes ; en échec, les six contrôles nginx de `recette-v093.mjs`, sans objet sur la démonstration.

## Archive

`courrier-v0_11_3.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
