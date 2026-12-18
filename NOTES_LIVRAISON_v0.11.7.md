# Notes de livraison, version 0.11.7

Application courrier · version 0.11.7 · livrée le 18/12/2026

Fenêtres et tiroirs (E124, action 92). Jusqu'ici, le contraste AA n'était mesuré que sur les écrans du menu et l'aide, et les noms lus par un lecteur d'écran sur les écrans et la fiche d'un courrier. Les dix-neuf fenêtres et tiroirs ouverts depuis un écran le sont désormais aussi, sur la démonstration et sur l'instance. Trois défauts, présents depuis les premières versions, sont apparus et sont corrigés : libellés des fiches trop pâles, listes vides de la fiche presque illisibles, confirmation de l'écran RGPD rendue hors du thème.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Catalogue des fenêtres | `frontend/help-capture/fenetres.mjs` : fiche d'un courrier et ses fenêtres « Ajouter un lien » et « Transférer à l'autre entité » ; fiches d'un contact, d'un courrier sortant et d'un ticket ; « Nouveau contact », « Nouveau courrier sortant », « Nouvel utilisateur », « Nouveau service », « Nouveau type », « Nouveau circuit », « Nouveau jeton » ; « Signaler », « Raccourcis clavier », « Notifications par courriel », « Changer mon mot de passe » ; confirmations « Désactiver » un compte et « Appliquer la conservation ». Chaque fenêtre est ouverte depuis son écran, puis abandonnée en quittant l'écran ; aucun de ses boutons n'est cliqué |
| Mesure sur la démonstration | `npm run help:contrast`, second test : chaque fenêtre mesurée seule par `axe-core`, puis chacun de ses textes par le calcul WCAG (même hors de la partie visible d'un tiroir qui défile, que `axe-core` ne juge pas) ; fenêtre entière dans la largeur de l'écran ; aucun nom anglais lu ; clair et sombre, 360, 768 et 1280 px. Avant : 15 défauts sur 114 mesures ; après : 0 |
| Libellés des fiches | `frontend/src/App.tsx` : libellés des fiches (Statut, Reçu le, Expéditeur…) au gris des descriptions du thème : 3,4:1 → 5,7:1 en clair, 4,4:1 → 7,6:1 en sombre |
| Listes vides | `frontend/src/index.css` : « Aucune tâche pour ce courrier. », « Aucun commentaire. » au gris secondaire : 1,8:1 → 5,7:1 en clair, 2,3:1 → 7,6:1 en sombre |
| Confirmations | `GdprPage.tsx` et `ConfigTransferCard.tsx` : « Appliquer la conservation » et l'import d'une configuration par `Modal.useModal`, dans le thème de l'application (avant : rouge d'Ant Design à 3,3:1, fenêtre claire en thème sombre) ; même texte, même appel au serveur |
| Recette sur l'instance | Nouveau `frontend/help-capture/recette-v0117.mjs` : en clair et en sombre, contraste de chaque texte et noms lus des fenêtres et des tiroirs du catalogue (sauf « Appliquer la conservation », jamais ouverte sur une instance) ; relevé avant et après (utilisateurs, contacts, services, types, circuits, jetons, webhooks, courriers sortants, tickets, courriers) qui doit être identique ; thème du compte remis. Le contrôle des noms lus de `recette-v0115.mjs` passe dans `noms-lus.mjs`, partagé. `recette-tout.mjs` : vingt scripts |
| Démonstration | `demo-server.cjs` : second compte fictif, pour que la confirmation « Désactiver » existe |
| Contrôles | Nouveau `fenetres.test.tsx` (quatre tests) ; preuves d'échec 5 sur 5 de l'interface ; jeu complet de 284 motifs présents une fois (`docs/SECURITE.md`) |
| Note de version | 0.11.7 : deux lignes pour tous (libellés des fiches, listes vides), une d'administration (confirmations dans le thème, fenêtres contrôlées à chaque version) |
| Documentation | `docs/fr|nl|en/ACCESSIBILITE.md` et `ARCHITECTURE.md` (contrôles et limites), `docs/SECURITE.md` (section 0.11.7), README |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md` (E124 clos), `DECISIONS.md` (décision de la 0.11.7, actions 80 et 92), `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

- Les fenêtres de modification (ouvertes sur une donnée existante : modifier un contact, un service, un type, les rôles d'un compte…) : hors du catalogue, relues par les tests d'écran seulement. Une fenêtre absente du catalogue n'est pas mesurée.
- Un essai avec un vrai lecteur d'écran ou avec des personnes concernées (`docs/fr/ACCESSIBILITE.md`).
- Comme pour la 0.11.6 : remède à la lenteur des écritures sur NIXUS (actions 89 et 90), volume sur la machine cible (action 93), relecture du néerlandais, points 5 à 8 de E115, chiffrement au repos, série 8.4 de `vite` (version 0.11.8 prévue), reprise d'iCourrier, installation de production.

## Les trois questions RGPD

Rien de nouveau : aucune donnée personnelle nouvelle, aucun appel sortant, registre et durées inchangés. La recette n'écrit rien sur l'instance (relevé avant et après) ; elle n'ouvre jamais la confirmation qui applique la conservation.

## Migration, dépendances, construction

Aucune migration. Aucune dépendance ne change ; verrous inchangés hormis le numéro de version : construction sans `--no-cache`.

## Installation

1. L'accord du conducteur pour `courrier-deploy` valait pour le 17/12/2026 : Claude demande « accord pour aujourd'hui ? » avant l'installation.
2. Si ce n'est pas encore fait : `courrier-deploy` version 3 par le conducteur, dans la fenêtre ouverte par Claude (Entrée, puis mot de passe `administrator`, règle 26) ; puis `courrier-deploy pg-fsync` par Claude.
3. Sur le PC : recopier depuis l'archive tous les scripts `.mjs` du dossier `frontend/help-capture/` dans le dossier de recette, dont les nouveaux `fenetres.mjs`, `noms-lus.mjs` et `recette-v0117.mjs`.
4. Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 et section 2 : `check 0_11_7`, `backup` (vidage `pg_dump` compris), `extract 0_11_7`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante.
5. Recette par `recette-tout.mjs`.

## Liste de contrôle après l'installation

1. `logs` : « [DB] Moteur : PostgreSQL », aucune migration, `API 0.11.7`.
2. `recette-tout.mjs` : vingt scripts conformes (environ 708 contrôles attendus), 0 en échec ; dans `recette-v0117.mjs`, le relevé avant et après est identique.
3. Le bas du menu montre `v0.11.7` ; la note 0.11.7 est dans « Nouveautés » ; les libellés de la fiche d'un courrier sont plus foncés.

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image ; CodeQL (sur GitHub) ; la recette sur NIXUS. Sur l'instance de démonstration : `recette-v0117.mjs` conforme (56 contrôles conformes sur 56, relevé avant et après identique) ; avec les limites de NIXUS, `recette-tout.mjs` : 701 contrôles conformes ; en échec, les six contrôles de `recette-v093.mjs` qui demandent nginx et HTTPS, sans objet sur la démonstration.

## Archive

`courrier-v0_11_7.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
