# Notes de livraison, version 0.6.3 du 08/12/2026

## Périmètre

Version de la prochaine étape annoncée le 08/12/2026 (« go » du conducteur). Migration 017. Aucune dépendance changée : construction **sans** `--no-cache`. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Document final (CE-103, E66) | Cadre « Document final » sur la fiche d'un courrier sortant : dépôt d'un PDF (la lettre signée, par exemple) tant que le courrier n'est ni envoyé ni abandonné ; remplacement sans effacement ; lien « Ouvrir le document » ; envoyé par courriel, c'est lui qui part. Migration 017 |
| Envoi en série (CE-107, E89) | Écran « Envoi en série » (menu du registre) : courriers validés à poster, lettres en un seul PDF (toutes ou cochées), « Envoyés par la poste » en une fois, liste de dépôt postal du jour en PDF (FR ou NL) |
| Corrections | Lettre avec pied de page sur une seule page (deux depuis la 0.6.0) ; compteurs de clés PostgreSQL remis après les migrations ; test d'écran instable de la CI de la 0.6.2 stabilisé |
| Aide | Fiche « Envoi en série », procédure « Déposer le document final signé », fiche fonctionnelle `docs/fonctionnel/sortant.md` ; captures régénérées |
| Recette | `recette-v063.mjs` (21 contrôles), joué par `recette-tout.mjs` (sept scripts, une session) |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : oui, une seule, le document final déposé (la lettre envoyée, qui contient déjà le nom et l'adresse du destinataire, présents dans le contact et dans la lettre produite). La liste de dépôt postal reprend les noms et adresses des destinataires : elle est remise à la poste, qui les lit déjà sur les enveloppes. Nouvelle finalité : non (envoi du courrier). Nouveau destinataire : non. Le journal d'audit ne garde ni nom de fichier, ni objet, ni adresse. Les documents remplacés restent conservés, sans durée de conservation appliquée (E37). À reporter au registre des traitements avec le DPO (action 48).

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2 : copie de l'archive, sauvegarde, test et extraction, construction sans `--no-cache`, démarrage (migration 017 appliquée), version. Retour arrière : archive 0.6.2, sans restauration de base (la migration 017 ajoute une table et une nature d'historique que la 0.6.2 ignore).

## Liste de contrôle de la recette

1. `/api/version` rend `0.6.3` ; `v0.6.3` au bas du menu ; deux conteneurs `Up (healthy)` ; `[DB] Migration 017_sortant_document appliquée`.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49 et 21 contrôles conformes (258), une seule connexion du compte de recette.
3. À l'écran : menu « Envoi en série » ; « Imprimer les lettres (PDF) » ouvre un PDF d'une lettre par page ; « Liste de dépôt postal (PDF) » ; sur la fiche d'un courrier sortant, le cadre « Document final ».
4. GitHub : CI verte ; CodeQL peut signaler sur `upload.js` ou `outgoing.js` des alertes de chemin de la famille E25 (chemins générés par le serveur).

## Ce que `recette-v063.mjs` laisse sur l'instance

Deux courriers sortants fictifs « Courrier sortant de recette … », validés puis notés envoyés par la poste : leurs numéros de départ restent au registre de départ (un numéro donné n'est jamais repris) ; un petit PDF fictif reste déposé sur le premier. Le contact fictif est désactivé à la fin. Aucun courriel n'est envoyé.

## Limites connues

Celles de `ETAT.md`, section 5. Le PDF de la série ne reprend pas les documents finals (D-02). L'envoi en série ne note que la poste ordinaire. La liste de dépôt reste à valider avec l'utilisatrice clé (action 54).
