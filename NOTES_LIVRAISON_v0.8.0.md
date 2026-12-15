# Notes de livraison, version 0.8.0 du 15/12/2026

## Périmètre

Version lancée le 15/12/2026 par le conducteur (« Go » sur le lot annoncé). Trois étapes du planning dans une seule version : import Excel ou CSV des services et des agents en attendant SAGA (étape 18), webhooks, jetons d'application, liens vers les applications métier et liste du Collège et du Bureau permanent (étape 19), connecteur MCP complet avec OAuth 2.1 et invites métier (étape 21). Écarts E106, E107 et E108 (nouveaux), E7 (réduit), E61 (clos).

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Import (CI-020) | Administration › « Import » : fichier Excel ou CSV, correspondance des colonnes proposée, simulation obligatoire, rapport ligne par ligne ; services et agents ; ajoute et met à jour, ne retire rien ; modèle Excel ; historique |
| Liens (CI-024) | Cadre « Liens et applications » sur la fiche : autre courrier, dossier BOS, STEGA, SAGA, Population, Finances ou autre ; commentaires et « traité » des applications métier |
| Collège et Bureau permanent (CE-066) | Inscription depuis la fiche par le registre ; écran « Collège et Bureau » par entité, filtres, impression, export Excel ; jamais un pli confidentiel |
| Jetons d'application (CA-008) | Administration › « API et connecteurs » : jeton par application et par entité, quatre droits, valeur montrée une fois, journal des appels, révocation ; routes `/api/integration/…` sans contenu de courrier |
| Webhooks (CI-024) | Abonnement d'une application aux événements du courrier, message signé sans contenu, cinq essais, historique, bouton « Essayer » |
| MCP complet (CA-003) | OAuth 2.1 (découverte, inscription, consentement « Connecter un assistant », PKCE, rotation) ; « Assistants connectés » ; cinq invites métier ; 22 outils nouveaux |
| Aide | Fiches « Collège et Bureau », « Import », « API et connecteurs » (27 fiches) ; procédures nouvelles dans Registre et Aide ; captures refaites |
| Recette | `recette-v080.mjs` (47 contrôles) dans `recette-tout.mjs` ; `recette.mjs` adapté (27 fiches, version 0.8.0) |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : oui, limitées. L'import écrit des comptes d'agents (adresse, prénom, nom, langue, rôle, services), données déjà tenues par l'application ; le fichier n'est pas gardé et le journal ne garde que des nombres. La liste du Collège garde une note de séance saisie par le secrétariat, anonymisée avec le courrier. Nouveaux destinataires possibles, tous éteints tant que l'administrateur ne les règle pas : une application métier abonnée à un webhook ou munie d'un jeton reçoit le numéro, l'état, le type, le service et les dates d'un courrier, jamais l'objet, l'expéditeur ni une pièce, et le numéro seul pour un courrier restreint ou confidentiel ; un assistant IA relié par une personne reçoit ce que cette personne peut lire, avec ses droits, comme par le connecteur déjà livré : le choix de l'assistant et de son hébergeur relève de l'AIPD et de l'avis du DPO, qui ne sont pas du ressort de Claude. Durées : historique des webhooks 30 jours ; codes d'autorisation 60 secondes ; jetons d'accès 1 heure, de rafraîchissement 30 jours ; clients jamais utilisés 30 jours. Droits des personnes : inchangés. À inscrire au registre article 30 avant tout usage réel : les applications métier destinataires et les assistants autorisés.

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, par `courrier-deploy` depuis le PC du conducteur : archive déposée dans `projet demo courrier\v0.8.0`, copie sur NIXUS, sauvegarde (obligatoire : migration 022), test et extraction, construction sans `--no-cache`, démarrage (migration 022 appliquée), version. Retour arrière : archive 0.7.1, sans restauration de base.

Sur le PC, avant la recette : recopier depuis l'archive, dans le dossier de recette, `recette.mjs`, `recette-tout.mjs` et le nouveau `recette-v080.mjs` (dossier `frontend/help-capture/`).

Ne régler sur NIXUS ni webhook, ni jeton d'application, ni assistant réel : données fictives, et le serveur OAuth attend la relecture de Renaud (E106).

## Liste de contrôle de la recette

1. `/api/version` rend `0.8.0` ; `v0.8.0` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 022_import_webhooks_oauth appliquée`.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26, 27 et 47 contrôles conformes (398), une seule connexion du compte de recette.
3. À l'écran : menus « Collège et Bureau », « Import », « API et connecteurs » ; cadre « Liens et applications » sur une fiche ; « Assistants connectés » dans le menu du compte.
4. GitHub : CI verte ; CodeQL sans alerte nouvelle attendue.

## Ce que `recette-v080.mjs` laisse sur l'instance

Un contact fictif « Recette … » désactivé ; un courrier fictif de l'AC avec un lien fictif et un commentaire d'application, retiré de la liste du Collège puis annulé avec motif (son numéro reste au registre, marqué annulé) ; un jeton d'application révoqué ; un webhook supprimé (un envoi d'essai en échec dans son historique) ; un client OAuth fictif sans aucune autorisation, effacé de lui-même après 30 jours. L'import est seulement simulé : aucun service ni agent n'est créé. Les écritures restent au journal d'audit.

## Contrôles non faits

Docker et le Node de l'image (joués à l'installation sur NIXUS) ; CodeQL (sur GitHub) ; aucun vrai assistant IA n'a été relié au connecteur (NIXUS n'est pas joignable de l'extérieur) : le parcours OAuth est prouvé par les tests du serveur de bout en bout et, à l'écran, jusqu'au consentement ; aucune application métier réelle n'a reçu de webhook (faux récepteur dans les tests).

## Limites connues

Celles de `ETAT.md`, section 5. SAGA non lue, liens vers les applications métier par référence, pas d'envoi vers BOS (E108) ; serveur OAuth écrit dans l'application, à faire relire (E106) ; création d'un jeton ou d'un webhook à l'écran seulement, points OAuth hors enveloppe (E107).
