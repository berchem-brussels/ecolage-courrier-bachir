# Notes de livraison, version 0.10.0

Application courrier · version 0.10.0 · livrée le 16/12/2026

Étape 13 du planning (transfert d'un courrier vers le registre de l'autre entité, CE-063) et points 1 à 4 de l'écart E115 (grille de sécurité), lancés par le « go » du conducteur le 16/12/2026 à 10 h 33, après ses décisions du matin : sécurité, oui ; dépendances, oui ; relecture du serveur OAuth et de l'import de la configuration par l'équipe informatique elle-même ; registre du CPAS tenu par Carine Hennion et Lirije Vrella.

## Ce qui est livré

| Sujet | Contenu |
| --- | --- |
| Transfert entre entités (CE-063 ; D-17, D-22 et E10 clos) | Fiche d'un courrier, cadre « Autre entité » : le registre d'origine choisit l'entité et le type de destination (le type de même libellé est proposé) et peut laisser une note. Nouveau numéro au registre de destination, pièces recopiées, arrivée dans « À attribuer », secrétariat et gestionnaire prévenus par la cloche ; l'origine est annulée avec le motif « Transféré » et le lien ; « Prévenir l'expéditeur » prépare le message de transmission. Un pli confidentiel ne se transfère pas ; notes, commentaires et tâches restent à l'origine. Routes `GET` et `POST /api/mails/:id/transfer` ; outils MCP `get_mail_transfer_options` et `transfer_mail` (en deux temps) |
| Alertes de sécurité (E115, point 2) | Paramètres › Sécurité : adresses des alertes, seuil de la rafale de refus de connexion (10 par défaut), hôtes admis pour les webhooks, alerte d'essai, dix dernières alertes. Alerte par courriel sur une rafale de refus, un droit d'administrateur ou un accès de secours donné, un réglage de connexion, de relève ou de sécurité changé, un jeton ou un webhook créé ; jamais de secret dans une alerte. Routes `GET`, `PUT /api/settings/security` et `POST /api/settings/security/test` ; outils MCP correspondants |
| Webhooks (E115, point 1) | `https` vers une adresse publique seulement ; adresses internes IPv4 et IPv6 et `localhost` refusées à la création (`WEBHOOK_INTERNAL`) ; à l'envoi, connexion sur l'adresse résolue et contrôlée ; exception par hôte |
| Tests de sécurité (E115, points 3 et 4) | `backend/tests/idor.test.js` : toutes les routes à identifiant du routeur, appelées par deux personnes sans droit, ne rendent ni ne modifient rien ; `backend/tests/sso.test.js` : `alg: none`, HMAC avec la clé publique, RS512, clé publiée non RSA refusés ; `oidc.js` n'accepte qu'une clé RSA |
| Dépendances (E34, E86 clos ; E118 nouveau) | Serveur : `exceljs` retiré des dépendances de développement, les tests lisent les classeurs par `tests/xlsx-lecteur.js` (somme CRC-32 vérifiée). Interface : `eslint` 10.17.0, `@typescript-eslint/parser` 8.76.0, configuration à plat `eslint.a11y.config.js` ; `eslint-plugin-jsx-a11y` gardé par une surcharge d'appairage (E118). `npm audit` complet à 0 dans les deux dossiers |
| Conservation | L'historique des alertes de sécurité suit la durée du journal (écran RGPD) |
| Aide | Fiche « Registre » : « Transférer un courrier à l'autre entité » ; fiche « Paramètres » : carte Sécurité, deux procédures, une question ; assistant : intention « transfert » ; captures refaites |
| Documentation | `docs/fonctionnel/transfert-securite.md` ; `docs/SECURITE.md` (section 0.10.0, preuves d'échec) ; `SECURITE.md`, `MCP.md`, `ARCHITECTURE.md`, `EXPLOITATION.md`, `RETENTION.md`, `README.md` et `REFERENCE.md` en français, néerlandais et anglais |
| Preuves d'échec | Serveur : 16 contournements sur 16 détectés ; interface : 3 sur 3 ; trois motifs d'anciennes preuves repris sur le code actuel et détectés (E119) |
| Note de version | Entrée 0.10.0 dans `backend/config/notes-version.json`, en français et en néerlandais |
| Recette | `recette.mjs` attend la 0.10.0 ; nouveau `recette-v0100.mjs` ; `recette-tout.mjs` : dix-sept scripts |
| Suivi | `CHANGELOG.md`, `ETAT.md`, `ECARTS-CDC.md`, `DECISIONS.md`, `docs/APRES-DEPLOIEMENT.md`, `MANIFESTE.md` |

## Ce qui n'est pas livré

Points 5 à 8 de E115 (textes piégés du connecteur, restauration jouée, revue du code par l'équipe informatique, HSTS et MFA) ; chiffrement au repos ; bascule PostgreSQL sur NIXUS (accord de Renaud demandé le 16/12/2026) ; reprise de l'historique d'iCourrier ; installation sur le serveur Windows de production (à la fin du développement). Pas de transfert en lot.

## Les trois questions RGPD

1. Données nouvelles : la note de transfert (texte libre facultatif, effacée par l'anonymisation du courrier), l'auteur et la date du transfert ; l'historique des alertes de sécurité, qui nomme le compte qui a agi et le compte visé (adresses professionnelles), effacé avec le journal ; les adresses qui reçoivent les alertes (adresses professionnelles, réglage).
2. Appels sortants nouveaux : courriels d'alerte par la messagerie sortante déjà réglée pour les accusés, vers les adresses choisies par l'administrateur ; les webhooks sont restreints, pas étendus.
3. Registre des traitements : le transfert d'un courrier vers l'autre entité est une communication entre l'Administration communale et le CPAS, à inscrire avec le DPO (action 60) ; les alertes de sécurité relèvent de la sécurité de l'application.

## Migration, dépendances, construction

Migration `024_transfert_alertes` : colonnes de transfert dans `mails`, type de notification `transfere` (table `notifications` reconstruite), table `security_alerts`. Aucune dépendance de production ajoutée ni changée ; verrous changés pour les outils de développement (la construction refait `npm ci`). `frontend/nginx.conf` et `docker-compose.yml` inchangés. Construction sans `--no-cache`.

## Installation

Par `courrier-deploy`, comme `docs/APRES-DEPLOIEMENT.md` section 1.4 : `check 0_10_0`, `backup`, `extract 0_10_0`, `build`, `up`, `ps`, `logs`, `version`, une action à la fois, résultat lu avant la suivante. Résultats attendus : section 2 du même fichier.

Sur le PC, avant la recette : recopier `recette.mjs`, `recette-tout.mjs` et `recette-v0100.mjs` depuis l'archive (dossier `frontend/help-capture/`) dans le dossier de recette, et donner l'adresse HTTP de l'instance dans `RECETTE_HTTP_URL`.

## Liste de contrôle après l'installation

1. `logs` montre `[DB] Migration 024_transfert_alertes`.
2. `recette-tout.mjs` : les seize scripts précédents conformes (495) et `recette-v0100.mjs` conforme, 0 script en échec.
3. Le bas du menu montre `v0.10.0` ; la fenêtre « Nouveautés de l'application » montre la note de la 0.10.0.
4. Paramètres montre la carte « Sécurité » ; la fiche d'un courrier ouvert montre le cadre « Autre entité » au registre.
5. Après l'installation, à faire : régler la messagerie sortante puis les adresses d'alerte (actions 57 et 69).

## Ce qui n'a pas pu être contrôlé dans l'atelier

Docker et le Node de l'image (joués à l'installation sur NIXUS) ; CodeQL (sur GitHub) ; l'envoi réel d'une alerte par un vrai serveur de messagerie (testé contre un faux serveur SMTP) ; la recette avec les utilisatrices clés du CPAS.

## Archive

`courrier-v0_10_0.tar.gz`, un seul dossier `courrier/`. La taille et l'empreinte SHA-256 sont données dans la conversation à la livraison, puis reportées dans `ETAT.md` du projet après l'installation.
