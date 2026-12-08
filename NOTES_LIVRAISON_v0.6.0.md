# Notes de livraison, version 0.6.0 du 25/11/2026

## Périmètre

Version unique décidée par le conducteur le 24/11/2026 (E94) : elle regroupe des parties des étapes 5 bis, 6, 9, 10, 11, 15, 16 et 17 du planning et prépare l'étape 8 (PostgreSQL). Elle reprend tout le contenu de la 0.5.0 (installée, recettée et publiée le 24/11/2026). Migrations 012 à 015. Dépendances ajoutées : `exceljs` 4.4.0 (surcharge `uuid` 11.1.1, E86), `nodemailer` 10.6.1 (E87), `pdfkit` 0.18.0, `pg` 8.23.1 ; **construction avec `--no-cache`**. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple ; les vraies valeurs sont dans les fichiers du projet et dans la conversation.

**Le moteur de base ne change pas à l'installation.** PostgreSQL 16 est livré prêt mais dormant (service `db` dans le profil `postgres` de `docker-compose`) ; la bascule demande l'accord écrit de Renaud (E85, action 45) et suit `docs/POSTGRESQL.md`.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Listes et recherche | Filtres de toutes les listes (période, type, service, expéditeur, urgence, retard, confidentialité, échéance), tri par colonne, gardés dans l'adresse ; recherche globale dans l'en-tête (`/recherche`) |
| Exports et impression | Export CSV (« ; », formules neutralisées) et Excel, liste imprimable ; seulement les courriers que la personne lit ; un pli confidentiel n'y montre que son objet fixe |
| Délais | Délai par type (jours ouvrables ou calendrier), jours fériés belges et locaux, échéance gardée sur le courrier, prolongation avec motif, « En retard » |
| Rappels et escalades | Une exécution par jour ; rappel, escalade au responsable puis au secrétariat ; dans la cloche (E92) |
| Tâches et mentions | Tâches liées à un courrier, « Mes tâches », mention dans un commentaire avec notification |
| Accusé de réception | Texte du modèle de l'entité dans la langue de l'expéditeur ; courriel (SMTP réglé dans Paramètres) ou lettre PDF postée ; une fois par courrier (E90) |
| Messages préparés | Transfert, transmission à une autre administration, pièces complémentaires : à copier ou ouvrir dans sa messagerie |
| Modèles | Modèles de message et modèle de lettre par entité et par langue (Types de courrier) ; contact de chaque service et de chaque entité |
| Tableau de bord | Par rôle, par entité ; la page d'arrivée reste « Bannettes » (E91) |
| Date de réception | Corrigée par le registre avec motif, dans l'année du numéro (E93) |
| Suppléances | Période, lecture des bannettes de l'absent, droits d'agent, historique « en suppléance de », bandeau (E88) |
| Courrier sortant | Brouillon, réponse liée préremplie, validation (circuit simple réglable, E89), numéro de départ à la validation, renvoi et abandon avec motif, envoi (courriel avec la lettre jointe, poste, recommandé avec suivi, main propre), lettre PDF, courrier d'entrée « répondu » |
| PostgreSQL | Pont prouvé par 347 tests sur PostgreSQL 16.15, outil de copie de `app.db`, service dormant, `pg_dump` dans `backup.sh`, route de santé qui interroge la base |
| Corrections | Écran du pli confidentiel (E82 à E84) |
| Aide | Cinq fiches nouvelles (Recherche, Mes tâches, Tableau de bord, Suppléances, Courrier sortant : 20 fiches), procédures nouvelles, toutes les captures régénérées (25 en français, 25 en néerlandais) |
| API et MCP | 142 routes ; 136 outils MCP exposés (125 déclarés) ; test de parité réussi |

## Migrations

Elles s'appliquent seules au démarrage, dans l'ordre : `012_delais` (délais des types, échéances, jours fériés, réglages, rappels, tâches, modèles de message, natures de notification), `013_contact_accuse` (contact des services et des entités), `014_dates_suppleances` (corrections de date, suppléances, actions en suppléance), `015_sortant` (courrier sortant, historique, modèles de lettre, réglage du circuit, « répondu »). Aucune donnée existante n'est modifiée ; les courriers existants n'ont pas d'échéance. **Une sauvegarde précède toujours la mise à jour.**

## Questions RGPD du standard (section 9.3)

| Question | Réponse | Suite |
| --- | --- | --- |
| Nouvelles données personnelles ? | **Oui** : suppléances (qui remplace qui, quand) et journal des actions faites en suppléance ; tâches (à qui, consigne) et mentions ; motifs de correction de date et de prolongation ; courrier sortant (destinataire, texte de la lettre, signataire, mode et date d'envoi, numéro de suivi) ; contact des services ; réglages de messagerie (compte SMTP, mot de passe chiffré). Le journal d'audit ne garde ni objet, ni texte, ni adresse | Inscrire au registre des traitements et à l'AIPD avec le DPO (action 48) ; aucune durée de conservation appliquée avant l'étape 20 |
| Nouvelle finalité ? | **Oui, dans le même traitement** : la réponse au courrier (courrier sortant) et l'accusé de réception. Pas de profilage, pas de décision automatisée | À décrire dans le registre des traitements (action 48) |
| Nouveau destinataire ? | **Oui** : l'expéditeur reçoit un accusé de réception et le destinataire d'un courrier sortant reçoit la lettre (par courriel via le serveur SMTP réglé, ou par la poste) ; un suppléant lit, pendant la période, les courriers normaux de la personne absente. Les courriers restreints et confidentiels ne sont jamais ouverts par une suppléance. PostgreSQL, une fois basculé, reste sur NIXUS (aucun hébergeur nouveau) | Avis du DPO avant toute donnée réelle (actions 35, 43 et 48) |

## Scripts de recette

- `recette.mjs` attend la version 0.6.0 par défaut et 20 fiches d'aide ; son contrôle du menu suit le nouvel ordre (« Tableau de bord » puis « Bannettes ») ; il parcourt aussi le tableau de bord, les suppléances et la création d'un courrier sortant.
- `recette-faq.mjs`, `recette-agent.mjs`, `recette-e55.mjs` et `recette-confidentialite.mjs` : inchangés.
- **`recette-v060.mjs`** (nouveau) : avec deux comptes de test, un contact et deux courriers fictifs, joue le tableau de bord, la recherche globale et les exports (formule neutralisée), les jours fériés, une tâche, la correction de la date de réception, l'accusé de réception et sa lettre PDF, les modèles, les réglages de messagerie (lecture seule, jamais le mot de passe), une suppléance (lecture ouverte puis refermée, bandeau), et un courrier sortant de bout en bout (réponse liée, numéro de départ, lettre PDF, recommandé refusé sans suivi, envoi par la poste, « répondu »). Nettoyage à la fin, même en cas d'échec : comptes désactivés, courriers annulés, tâche retirée, brouillon abandonné. **Un courrier sortant fictif garde son numéro de départ** (un numéro donné n'est jamais repris) ; aucun courriel n'est envoyé.
- Lancement comme d'habitude, sur le PC, avec `RECETTE_URL`, `RECETTE_USER` et `RECETTE_PASSWORD` tapés dans PowerShell (mot de passe masqué). Le compte doit être administrateur et tenir le registre de l'AC.

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, avec `courrier-v0_6_0.tar.gz` (taille et empreinte SHA-256 donnés dans la conversation) : sauvegarde, extraction après test de l'archive, **construction avec `--no-cache`**, démarrage ; aucune commande ponctuelle ; `.env` inchangé. **Retour arrière** : l'archive 0.5.0 **avec** restauration de la base de la sauvegarde, puisque les migrations 012 à 015 changent le schéma.

## Liste de contrôle de la recette

1. Version `v0.6.0` au bas du menu ; `/api/version` rend `0.6.0` ; les lignes `012_delais` à `015_sortant` dans `schema_migrations` ; `docker compose ps` : deux conteneurs `Up (healthy)`, aucun `courrier-db`.
2. `recette.mjs`, `recette-faq.mjs`, `recette-agent.mjs`, `recette-e55.mjs`, `recette-confidentialite.mjs` et `recette-v060.mjs` : tous conformes ; puis vérifier que les comptes `recette-…@exemple.test` sont désactivés.
3. À la main, avec le compte d'essai du secrétariat : enregistrer un courrier d'un type avec délai ; voir son échéance ; le prolonger avec un motif ; préparer son accusé de réception et télécharger la lettre PDF ; corriger sa date de réception.
4. Avec l'agent d'essai : répondre à ce courrier depuis sa fiche, valider, télécharger la lettre, l'envoyer « par la poste » ; la fiche d'entrée affiche « Répondu le … ».
5. Types de courrier : relire les modèles de message et la lettre ; Paramètres › Messagerie sortante : ne régler le serveur SMTP qu'avec le service informatique, puis « Envoyer un message d'essai ».

## À confirmer avec l'utilisatrice clé

Suppléance (E88) ; circuit et courrier sortant (E89) ; accusé de réception par clic, SMTP seulement (E90) ; page d'arrivée (E91) ; rappels et valeurs par défaut (E92) ; date de réception dans l'année du numéro (E93) ; textes réels des modèles et contact des services (action 47). Restent aussi celles de la 0.5.0 (E76 à E78, action 41).

## Limites connues

Voir `ETAT.md`, section 5, et `ECARTS-CDC.md` (E3, E60, E64, E66, E85 à E95). Entité active dans l'en-tête, demande d'enregistrement complet d'un pli, raccourcis clavier, visite guidée, dépôt d'un document final sur un courrier sortant et impression en série viennent ensuite ; relève des boîtes Microsoft 365, transfert entre entités, circuits paramétrables, statistiques, conservation et reprise d'iCourrier restent au planning. **L'application ne remplace pas encore iCourrier** : il lui manque la base PostgreSQL basculée, la relève des boîtes partagées et l'avis du DPO, et l'accord de Renaud pour la production.
