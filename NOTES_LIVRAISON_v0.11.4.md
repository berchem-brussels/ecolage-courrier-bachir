# Notes de livraison, version 0.11.4

Application courrier · version 0.11.4 · livrée le 17/12/2026

Mesure de rapidité. Sur NIXUS, depuis la bascule vers PostgreSQL, une lecture répond en 25 ms mais une écriture d'une seule ligne prend de 0,2 à 2 s, et chaque ouverture de fiche écrit au journal des consultations (E128). Avant de choisir un remède, la 0.11.4 mesure : un script de mesure qui ne s'arrête plus en cours de route et qui chiffre une écriture minimale à côté d'une lecture (E129), et une action de plus dans l'outil de déploiement de NIXUS pour mesurer la vitesse d'écriture du disque de la base dans PostgreSQL lui-même. Aucune ligne de l'application ne change, hormis la note de version ; aucune migration.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Script de mesure sans page (E129) | `frontend/help-capture/mesure-perf.mjs` : chaque requête et la connexion passent par le client HTTP de Playwright (`ctx.request`, cookies de la connexion), plus par un `fetch` depuis une page qui pouvait changer d'adresse ; une page ne sert plus qu'à l'écran « Bannettes » complet ; réponse `429` : attente de la fenêtre annoncée, requête rejouée sans compter dans la mesure, reprises comptées dans le rapport |
| Écriture minimale (E128) | Le rapport chiffre côte à côte la version de l'application (sans base), une lecture simple (`GET /api/auth/me`) et une écriture d'une ligne : la préférence de thème du compte, relue puis réenregistrée à l'identique ; fiche de cinq courriers au lieu d'un ; minimum, médiane et maximum |
| Contrôle du script | `backend/tests/depot.test.js` : le script mesure sans page et n'écrit que la connexion et le thème |
| Dépôt public | Le contrôle des valeurs interdites (GITHUB.md, section 6) lit aussi les `.mjs` et `.cjs` (scripts de recette, de démonstration et de preuves) ; aucun ne contenait de valeur interdite |
| Note de version | 0.11.4 : une ligne pour tous (version technique), une d'administration |
| Recette | `recette.mjs` et `recette-v0110.mjs` attendent la 0.11.4 |
| Preuves d'échec | 3 sur 3 (du serveur) ; jeu complet de 267 motifs présents une fois (`docs/SECURITE.md`) |
| Documentation | `docs/SECURITE.md` (section 0.11.4), README (FR, NL, EN), référence régénérée |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E128, E129), `DECISIONS.md` (actions 88 et 89), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

Hors de l'archive (dossier `deploy-v3` de la version sur le PC, jamais versé au dépôt) : `courrier-deploy` version 3, avec l'action `pg-fsync` (`pg_test_fsync` dans le conteneur de la base, sur son volume, 2 s par essai, fichier d'essai effacé même en cas d'arrêt ; lecture des réglages d'écriture en vigueur ; rien n'est écrit dans la base), son installeur inchangé et son script de retrait corrigé (sans `visudo`, absent de NIXUS). Empreintes : programme `courrier-deploy` `94fc827e1f9cc02a26e3cc8b328475b48a2ba992c798c05599356be25eabba9c` (7 639 octets), installeur `4b67a5e4…` (inchangé depuis la version 1), retrait `fdde5f0a…`.

## Ce qui n'est pas livré

- Le remède à la lenteur des écritures sur NIXUS : il se décide avec Renaud d'après la mesure (action 90). Aucun réglage de PostgreSQL ne change.
- La mesure sur 100 000 courriers fictifs et celle de l'ouverture d'une pièce (E64).
- Comme pour la 0.11.3 : autres boutons à icône (E125, action 81), contraste des fenêtres et des tiroirs (E124), relecture du néerlandais (action 79), points 5 à 8 de E115, chiffrement au repos, série 8.4 de `vite`, reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Rien de nouveau : aucune donnée personnelle nouvelle, aucun appel sortant, registre et durées inchangés. La mesure écrit la préférence de thème du compte de recette à sa propre valeur ; la mesure du disque écrit un fichier d'essai sans donnée, effacé à la fin.

## Migration, dépendances, construction

Aucune migration. Aucune dépendance ne change ; verrous inchangés hormis le numéro de version : sans `--no-cache`.

## Installation

1. Sur le PC : recopier depuis l'archive tous les scripts `.mjs` du dossier `frontend/help-capture/` dans le dossier de recette ; mesure avant par `mesure-perf.mjs` (`RECETTE_PERF_LABEL=avant-0114`).
2. `courrier-deploy` version 3 : programme et installeur copiés dans `/tmp` de NIXUS (`scp -O`), empreintes vérifiées ; `sudo sh /tmp/courrier-deploy-install.sh`, mot de passe `administrator` tapé par le conducteur dans la fenêtre ouverte par Claude (règle 26) ; puis `courrier-deploy pg-fsync`.
3. Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 et section 2 : `check 0_11_4`, `backup` (vidage `pg_dump` compris), `extract 0_11_4`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.
4. Recette, puis mesure après (`RECETTE_PERF_LABEL=apres-0114`).

## Liste de contrôle après l'installation

1. `logs` : « [DB] Moteur : PostgreSQL », aucune migration, `API 0.11.4`.
2. `recette-tout.mjs` : dix-huit scripts conformes (623 contrôles attendus), 0 en échec.
3. `mesure-perf.mjs` : rapport complet, sans arrêt ; lecture simple et écriture minimale chiffrées côte à côte.
4. `courrier-deploy pg-fsync` : résultats de `pg_test_fsync`, « Fichier d’essai effacé », réglages lus.
5. Le bas du menu montre `v0.11.4`.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette et les mesures sur NIXUS ; `pg-fsync` dans le vrai conteneur (essayée avec un PostgreSQL 16 local et un `docker` simulé). Sur l'instance de démonstration, avec les limites de NIXUS : 616 contrôles conformes ; en échec, les six contrôles nginx de `recette-v093.mjs`, sans objet sur la démonstration.

## Archive

`courrier-v0_11_4.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
