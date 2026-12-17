## Version 0.11.7

Contraste et noms lus des fenêtres et des tiroirs (E124, action 92). Aucune dépendance nouvelle, aucune migration, aucun droit changé.

- **Confirmations** (`frontend/src/pages/GdprPage.tsx`, `frontend/src/components/ConfigTransferCard.tsx`) : « Appliquer la
  conservation » et l'import d'une configuration passent par `Modal.useModal()` au lieu de `Modal.confirm()`, pour être rendues dans
  le thème de l'application. Même texte, même bouton, même appel au serveur après « Appliquer » ou « Importer » ; le serveur recontrôle
  les droits comme avant (`gdpr`, `config-transfer`). Un test refuse toute confirmation « statique » d'Ant Design dans le code.
- **Couleurs** (`frontend/src/App.tsx`, `frontend/src/index.css`) : libellés des fiches et texte des listes vides au gris secondaire du
  thème. Aucun effet sur les données ni sur les droits.
- **Mesure** (`frontend/help-capture/fenetres.mjs`, `contraste.spec.ts`, `recette-v0117.mjs`) : chaque fenêtre est ouverte depuis son
  écran puis abandonnée en quittant l'écran ; aucun de ses boutons n'est cliqué. Sur l'instance, un relevé avant et après (utilisateurs,
  contacts, services, types, circuits, jetons, webhooks, courriers sortants, tickets, courriers) prouve que rien n'est créé, modifié ni
  supprimé ; seul le thème du compte de recette change le temps de la mesure, puis il est remis. La confirmation « Appliquer la
  conservation » n'est ouverte que sur la démonstration, jamais sur une instance. La démonstration (`demo-server.cjs`) gagne un second
  compte fictif (`agent.exemple@exemple.test`, mot de passe généré, jamais affiché), pour que la confirmation « Désactiver » existe.

- **Preuve 0.7.0** « Conservation appliquée sans confirmation » : son motif suit le nouveau code (`modal.confirm`) ; toujours détectée
  (`releve-circuits-stats.test.tsx`). Jeu complet : 284 motifs présents une fois.

### Preuves d'échec de la version 0.11.7 (18/12/2026)

`node docs/essais/preuves-echec.mjs interface 0.11.7` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.7 · Fiches : libellés au gris d’Ant Design en clair (3,4:1) | `src/App.tsx` | Détecté (1 en échec) |
| 0.11.7 · Fiches : libellés à 45 % en sombre (4,4:1) | `src/App.tsx` | Détecté (1 en échec) |
| 0.11.7 · Fiche d’un courrier : listes vides à 1,8:1 | `src/index.css` | Détecté (1 en échec) |
| 0.11.7 · RGPD : confirmation « Appliquer la conservation » hors du thème | `src/pages/GdprPage.tsx` | Détecté (2 en échec) |
| 0.11.7 · Transfert de configuration : confirmation hors du thème | `src/components/ConfigTransferCard.tsx` | Détecté (1 en échec) |

5 contournements détectés sur 5.

## Version 0.11.6

Volume de 100 000 courriers fictifs (E64, CN-005). Aucune dépendance nouvelle, aucune migration, aucun droit changé.

- **Recherche par texte** (`backend/src/services/mails.js`) : le nom de l'expéditeur se cherche dans `contacts` par une sous-requête au
  lieu des colonnes du contact joint. Mêmes courriers trouvés, même condition de lecture (registre, bannette, recherche globale) ; les
  valeurs cherchées restent des paramètres, échappées pour `LIKE`, jamais du texte de la requête.
- **Liste en deux temps** (même fichier) : la page se choisit sur les seuls identifiants, avec les mêmes conditions de droits et de
  filtres, puis ses lignes se lisent par `m.id IN (…)`, avec un « ? » par identifiant venu du premier temps. Aucune ligne hors de la
  page ni hors des droits n'est lue.
- **Script de volume** (`backend/scripts/volume-fictif.js`) : refusé en production (`NODE_ENV` ou `APP_ENVIRONMENT`), hors PostgreSQL,
  pour toute base dont le nom ne finit pas par `_volume` et, pour « remplir », pour une base qui contient déjà du courrier. Il lance
  l'application dans son processus, sur `127.0.0.1` seulement ; les comptes fictifs reçoivent un mot de passe aléatoire, gardé en
  mémoire, jamais affiché ni écrit. Il se lance à la main, jamais par l'application ; dans l'image Docker (`NODE_ENV=production`), il
  refuse de démarrer.
- **Mesure de NIXUS** (`frontend/help-capture/mesure-perf.mjs`) : ajoute la recherche d'un numéro et l'ouverture d'une pièce
  rattachée, deux lectures ; l'ouverture inscrit une consultation au journal, comme dans l'application.

### Preuves d'échec de la version 0.11.6 (17/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.11.6` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.6 · Expéditeur cherché sur le contact joint | `src/services/mails.js` | Détecté (1 en échec) |
| 0.11.6 · Page lue en une seule requête avec OFFSET | `src/services/mails.js` | Détecté (1 en échec) |
| 0.11.6 · Volume versé dans une base qui ne finit pas par _volume | `scripts/volume-fictif.js` | Détecté (2 en échec) |

3 contournements détectés sur 3.

Jeu complet vérifié : 279 motifs, tous présents une seule fois dans le code de la 0.11.6.

## Version 0.11.5

Rapidité des bannettes sur PostgreSQL (action 91) et noms lus par le lecteur d'écran (E125, action 81). Aucune dépendance nouvelle, aucun
droit changé.

- **Bannette sans objet** (`backend/src/services/mails.js`) : une bannette qui ne concerne la personne dans aucune entité répond une
  liste vide sans interroger la base. La condition de droits reste la même (« toujours fausse ») : rien n'est ouvert, seule la requête
  inutile disparaît.
- **Connexion PostgreSQL** (`backend/src/pg-worker.js`) : `join_collapse_limit` à 4. Réglage du planificateur, sans effet sur les
  résultats ni sur les droits.
- **Migration `026_ordre_registre`** : un index `(year, seq, id)` sur `mails`. Aucune donnée copiée ni modifiée.
- **Noms lus** (`frontend/src/kit/icon-names.ts`, posé par `I18nContext`) : la règle ne fait qu'ajouter des attributs `aria-hidden` et
  `aria-label` (et la marque `data-nom-auto`) aux éléments d'Ant Design ; les noms viennent du dictionnaire de l'application ou de la
  bulle de l'élément, jamais d'une saisie.
- **Recette** : `frontend/help-capture/recette-v0115.mjs` lit l'arbre d'accessibilité de chaque écran ; il n'écrit rien sur l'instance.

### Preuves d'échec de la version 0.11.5 (17/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.11.5` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.5 · Bannette sans objet lue quand même | `src/services/mails.js` | Détecté (1 en échec) |
| 0.11.5 · Registre sans index dans son ordre | `src/database.js` | Détecté (1 en échec) |
| 0.11.5 · Jointures réordonnées sans limite (PostgreSQL) | `src/pg-worker.js` | Détecté (1 en échec) |

3 contournements détectés sur 3.

`node docs/essais/preuves-echec.mjs interface 0.11.5` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.5 · Icônes lues par leur nom anglais (règle non posée) | `src/contexts/I18nContext.tsx` | Détecté (3 en échec) |
| 0.11.5 · Icône nommée en français cachée comme une icône décorative | `src/kit/icon-names.ts` | Détecté (3 en échec) |
| 0.11.5 · Bouton de pagination sans nom | `src/kit/icon-names.ts` | Détecté (3 en échec) |
| 0.11.5 · Flèches d’un nombre nommées en anglais | `src/kit/icon-names.ts` | Détecté (3 en échec) |
| 0.11.5 · Registre : case « Select all » en anglais | `src/pages/RegisterPage.tsx` | Détecté (3 en échec) |
| 0.11.5 · Fiche : sélecteur de fichier « segmented control » | `src/components/MailDrawer.tsx` | Détecté (1 en échec) |

6 contournements détectés sur 6.

Jeu complet vérifié : 276 motifs, tous présents une seule fois dans le code de la 0.11.5.

## Version 0.11.4

Mesure de la rapidité et contrôle du dépôt public. Aucun changement du code de l'application, aucune dépendance nouvelle.

- **Script de mesure** (`frontend/help-capture/mesure-perf.mjs`, E129) : chaque requête passe par le client HTTP de Playwright, avec les cookies de la connexion, et non plus par un `fetch` lancé depuis une page de l'application (une page qui change d'adresse arrêtait la mesure). Le script n'écrit que la connexion et la préférence de thème du compte, relue puis réenregistrée à l'identique, pour chiffrer le coût d'une écriture en base à côté d'une lecture simple (E128). Le compte et le mot de passe restent des variables d'environnement de la fenêtre, jamais écrites. Une réponse 429 attend la fenêtre annoncée par l'instance, puis la requête est rejouée sans compter dans la mesure.
- **Contrôle** : `backend/tests/depot.test.js` vérifie que le script mesure sans page (`ctx.request`, aucun `evaluate`) et que ses seules écritures sont `POST /api/auth/login` et `PUT /api/auth/preferences` avec le thème relu.
- **Dépôt public** (GITHUB.md, section 6) : le contrôle des valeurs interdites lit désormais aussi les fichiers `.mjs` et `.cjs` (scripts de recette, de démonstration et de preuves), qui citent des adresses d'instance et des comptes. Il ne les lisait pas jusqu'ici ; aucun ne contenait de valeur interdite.
- **Hors du dépôt** : l'outil de déploiement de NIXUS (`courrier-deploy`, version 3, dossier de la version sur le PC du conducteur) gagne l'action `pg-fsync`. Elle mesure la vitesse des écritures synchrones du disque de la base dans le conteneur `courrier-db` (`pg_test_fsync`), avec un fichier d'essai effacé à la fin, même en cas d'arrêt, puis lit les réglages d'écriture en vigueur. Elle n'écrit rien dans la base et ne change aucun réglage.

### Preuves d'échec de la version 0.11.4 (17/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.11.4` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.4 · Mesure lancée depuis une page de l’application | `help-capture/mesure-perf.mjs` | Détecté (1 en échec) |
| 0.11.4 · Mesure qui écrit autre chose que le thème | `help-capture/mesure-perf.mjs` | Détecté (1 en échec) |
| 0.11.4 · Scripts .mjs et .cjs hors du contrôle des valeurs interdites | `tests/depot.test.js` | Détecté (1 en échec) |

3 contournements détectés sur 3 (du serveur ; aucun contrôle nouveau dans l'interface).

Jeu complet vérifié : 267 motifs, tous présents une seule fois dans le code de la 0.11.4.

## Version 0.11.3

Rapidité sur PostgreSQL (E128). Une vingtaine de routeurs sont montés sur le même préfixe (`/api/mails` surtout) et chacun pose le contrôle de session : une requête le traversait jusqu'à douze fois et relisait autant de fois la session, les rôles, les suppléances et les réglages. Sur PostgreSQL, chaque lecture fait un aller-retour par le pont : la fiche d'un courrier lançait 69 requêtes SQL et répondait en 0,6 s sur NIXUS.

- **Contrôle de session** (`backend/src/auth.js`) : fait une fois par requête ; un contrôle réussi est gardé sur l'objet de la requête sous une clé `Symbol` que le client ne peut pas poser, ni par un en-tête ni par le corps. Un refus (`NO_TOKEN`, `BAD_TOKEN`, `CSRF`) arrête la requête comme avant ; le jeton anti-CSRF est contrôlé au premier passage, avant tout traitement. Une autre requête refait tout.
- **Réglages de l'instance** (`backend/src/instance.js`) : lus une fois par requête, dans un espace propre à la requête (`AsyncLocalStorage` de Node, sans dépendance nouvelle), rendus en copie. Dès qu'une requête écrit un réglage, elle ne garde plus rien et relit la table à chaque appel : une valeur écrite, ou annulée avec sa transaction, n'est jamais servie depuis la mémoire. Hors requête (tâches planifiées), rien n'est gardé.
- **Contrôle** : `backend/tests/requetes.test.js` compte les requêtes SQL réellement exécutées, sur sql.js et sur PostgreSQL : session, rôles et suppléances lus une fois, réglages au plus une fois, plafond par route (fiche 30 et 33, bannette 10, compteurs 15, registre 9, pièces 8) ; une écriture sans jeton anti-CSRF reste refusée ; un réglage écrit est relu à jour dans la même requête.
- **Garde de la CI** : `npm test` nomme ses fichiers un par un ; `backend/tests/depot.test.js` vérifie que chaque fichier `backend/tests/*.test.js` y figure (un oubli, constaté pour `requetes.test.js` avant la livraison, aurait laissé ces tests hors de la CI).

### Preuves d'échec de la version 0.11.3 (17/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.11.3` et `node docs/essais/preuves-echec.mjs interface 0.11.3` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.3 · Session relue à chaque routeur traversé | `src/auth.js` | Détecté (2 en échec) |
| 0.11.3 · Contrôle de session non gardé sur la requête | `src/auth.js` | Détecté (2 en échec) |
| 0.11.3 · Réglages relus à chaque appel dans une requête | `src/instance.js` | Détecté (1 en échec) |
| 0.11.3 · Fichier de tests absent de npm test (jamais joué en CI) | `package.json` | Détecté (1 en échec) |
| 0.11.3 · Réglage écrit, ancienne valeur servie dans la même requête | `src/services/settings.js` | Détecté (1 en échec) |
| 0.11.3 · Fiche dite complète avant la réponse du serveur | `src/components/MailDrawer.tsx` | Détecté (1 en échec) |

6 contournements détectés sur 6 (5 du serveur, 1 de l'interface).

Jeu complet vérifié : 264 motifs, tous présents une seule fois dans le code de la 0.11.3.

## Version 0.11.2

Version de sécurité. Alerte Dependabot n° 41, critique, ouverte sur la branche principale du dépôt le 17/12/2026 (avis GHSA-p4f5-76q4-ffq7, CVE-2026-140097) : le serveur de développement de `vite`, versions 8.3.0 à 8.3.6, exposé au réseau, permet d'exécuter du code à distance. `vite` 8.3.5 était en place depuis la 0.2.3 ; `npm audit` était à 0 à la livraison de la 0.11.1, l'avis est paru ensuite (E126).

Portée réelle : aucune sur l'instance. L'image de l'interface ne garde que les fichiers construits, servis par nginx ; le serveur de développement ne tourne jamais sur NIXUS. Il ne tourne que sur un poste de développement (`npm run dev`), où il n'est exposé au réseau qu'avec `--host`.

Correction : `vite` 8.3.8 (même série ; corrigé dès la 8.3.7), plage `^8.3.8` dans `frontend/package.json`. La 8.4.4 proposée par la demande de fusion de Dependabot n° 32 n'est pas retenue : elle change d'assembleur et de découpage de l'interface construite (`DECISIONS.md`, 17/12/2026). Audits `npm audit` et `npm audit --omit=dev` à 0 dans les deux dossiers.

Garde : `backend/tests/depot.test.js` refuse, dans les deux verrous et dans les plages des deux `package.json`, toute version d'un paquet touchée par un avis inscrit dans sa liste (pour commencer, `vite` de 8.3.0 à 8.3.6). Le test ne remplace ni `npm audit` ni Dependabot, qui restent la source des avis nouveaux : il empêche de revenir sur un avis déjà traité.

### Preuves d'échec de la version 0.11.2 (17/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.11.2` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.2 · Verrou : vite 8.3.5, touché par l’avis, accepté | `package-lock.json` | Détecté (1 en échec) |
| 0.11.2 · Plage : vite « ^8.3.5 » accepté dans package.json | `package.json` | Détecté (1 en échec) |

2 contournements détectés sur 2.

Jeu complet vérifié : 258 motifs, tous présents une seule fois dans le code de la 0.11.2.

## Version 0.11.1

Correctif de la 0.11.0, installée et recettée sur NIXUS (618 contrôles conformes) mais non publiée : un contrôle de `recette-v0110.mjs` a montré que les menus du kit se lisaient avec le nom anglais de leurs icônes (« check Complet », « inbox Réception du courrier ») : Ant Design donne à chaque icône un rôle `img` et un nom. Sans effet sur la sécurité. Correction : icônes des menus (menu latéral, menu de la personne) et des composants du mode d'emploi cachées aux technologies d'assistance (`aria-hidden`) ; choix actif du menu de la personne dit en texte pour le lecteur d'écran. Les autres boutons à icône de l'application gardent ce défaut, présent depuis la 0.1.0 (E125, accessibilité). Aucune route, aucun schéma, aucune migration nouvelle.

### Preuves d'échec de la version 0.11.1 (16/12/2026)

`node docs/essais/preuves-echec.mjs interface 0.11.1` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.1 · Menu : nom anglais des icônes lu avec chaque entrée | `src/kit/menu.tsx` | Détecté (1 en échec) |
| 0.11.1 · Menu de la personne : coche lue « check » | `src/components/AppLayout.tsx` | Détecté (1 en échec) |
| 0.11.1 · Menu de la personne : choix actif non dit | `src/components/AppLayout.tsx` | Détecté (1 en échec) |
| 0.11.1 · Mode d’emploi : nom de l’icône lu avec les boutons | `src/pages/HelpPage.tsx` | Détecté (1 en échec) |

4 contournements détectés sur 4.

Jeu complet vérifié : 256 motifs, tous présents une seule fois dans le code de la 0.11.1.
