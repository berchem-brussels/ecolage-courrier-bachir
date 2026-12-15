# Notes de livraison, version 0.7.0 du 15/12/2026

## Périmètre

Version lancée le 15/12/2026 par le conducteur : « Tu me fais le 14, le 20 et le 12 directement en même temps. On avance au plus vite possible, au maximum. » Trois étapes du planning dans une seule version : relève du courrier électronique et des copieurs (étape 12), circuits de visa et règles de proposition (étape 14), statistiques, rapport trimestriel, conservation appliquée et export des données d'une personne (étape 20). Écarts E103 (réduit), E104 et E105 (nouveaux).

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Relève (CE-022 à CE-027, CE-046) | Paramètres › « Relève automatique du courrier » (administrateur) : inscription Entra ID, secret chiffré jamais réaffiché, boîtes relevées (courrier reçu, transferts des agents, copieur), dossier de dépôt des copieurs, doublons, purge ; toutes les 5 minutes, courriels (texte en PDF et pièces jointes acceptées) et fichiers des copieurs dans « À enregistrer » ; file regroupée par courriel, pièces refusées citées, doublon signalé, objet et expéditeur préremplis ; courriel rangé après l'enregistrement |
| Circuits de visa (CE-064, CE-065) | Écran « Circuits de visa » (administrateur, gestionnaires des types) ; circuit par type ou par service, étapes visa, prise de connaissance ou validation ; cadre sur la fiche, onglet « À viser », « Viser », « Viser avec remarque », « Réorienter » ; notifications |
| Règles de proposition (CE-047) | Onglet « Règles de proposition » : expéditeur, mot de l'objet, boîte ; type et service proposés à l'enregistrement ; service traitant facultatif à l'enregistrement avec attribution immédiate |
| Statistiques (CE-126, CE-128, CL-007) | Écran « Statistiques » (registre, auditeur, administrateur), regroupement par service, type, canal, langue ou mois, export Excel ; rapport trimestriel par courriel, éteint par défaut |
| Conservation et export (CG-010, CG-011) | Anonymisation chaque nuit des courriers échus et des personnes sans courrier vivant ; « Simuler », « Appliquer maintenant » et historique dans l'écran RGPD ; « Exporter ses données » sur la fiche d'un contact |
| MCP | 23 outils nouveaux (relève, circuits, règles, statistiques, conservation, export d'un contact), test de parité étendu |
| Aide | Fiches « Circuits de visa » et « Statistiques » (24 fiches) ; procédures nouvelles dans cinq fiches ; fiche RGPD mise à jour ; captures refaites |
| Recette | `recette-v070.mjs` (27 contrôles) dans `recette-tout.mjs` ; anciens scripts adaptés (24 fiches, onglet « À viser », version 0.7.0) |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : oui, quand la relève sera réglée. Le contenu des courriels reçus dans les boîtes relevées (expéditeur, objet, texte, pièces jointes) entre dans la file « À enregistrer » comme un scan ; le texte est gardé avec le courriel d'origine et anonymisé avec le courrier ; un courriel écarté est purgé après 31 jours (trace sans contenu). Nouveau tiers destinataire : Microsoft 365 (Graph), qui ne reçoit aucune donnée de l'application (lecture des boîtes, marquage lu, rangement) ; ajouté à la liste de l'écran RGPD. Les remarques de visa sont des données du courrier, anonymisées avec lui. La conservation appliquée et l'export des données d'une personne répondent à CG-010 et CG-011. Les statistiques ne contiennent que des nombres. L'analyse d'impact et l'avis du DPO restent hors du champ de Claude ; le conducteur les a reportés à la fin du développement.

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, par `courrier-deploy` depuis le PC du conducteur : archive déposée dans `projet demo courrier\v0.7.0`, copie sur NIXUS, sauvegarde (obligatoire : migration 021), test et extraction, construction sans `--no-cache`, démarrage (migration 021 appliquée), version. Retour arrière : archive 0.6.7, sans restauration de base.

Sur le PC, avant la recette : recopier depuis l'archive, dans le dossier de recette, `recette.mjs`, `recette-agent.mjs`, `recette-tout.mjs`, `recette-v060.mjs`, `recette-v067.mjs` et le nouveau `recette-v070.mjs` (dossier `frontend/help-capture/`).

Ne pas régler la relève sur NIXUS avant l'inscription Entra ID dédiée (action 61). Aucun type de courrier n'a de durée de conservation sur NIXUS : la tâche de nuit n'y anonymise rien.

## Liste de contrôle de la recette

1. `/api/version` rend `0.7.0` ; `v0.7.0` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 021_releve_circuits_conservation appliquée`.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49, 21, 15, 9, 16, 26 et 27 contrôles conformes (351), une seule connexion du compte de recette.
3. À l'écran : menus « Circuits de visa » et « Statistiques », onglet « À viser », cadre « Relève automatique du courrier » (éteint), boutons « Simuler » et « Appliquer maintenant » (seulement « Simuler » sur NIXUS).
4. GitHub : CI verte ; CodeQL sans alerte nouvelle attendue.

## Ce que `recette-v070.mjs` laisse sur l'instance

Un contact fictif « Recette … » désactivé ; un courrier fictif de l'AC, attribué, visé avec une remarque fictive puis annulé avec motif (son numéro reste au registre, marqué annulé) ; un circuit fictif désactivé ; une règle de proposition créée puis supprimée. La relève est seulement lue (le test de connexion est refusé faute de réglage) ; la conservation est seulement simulée. Les écritures restent au journal d'audit.

## Limites connues

Celles de `ETAT.md`, section 5. Relève jamais jouée contre un vrai tenant (faux serveur Graph dans les tests) ; origine « courriel » hors de la liste des canaux (E104) ; statistiques sans graphique (E105) ; conservation limitée au courrier entrant et aux personnes, sans option de suppression ni rôle DPO (E103) ; circuits sans délai par étape.
