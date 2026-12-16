# Conservation des données

Ce que l'application garde, combien de temps, et ce qu'elle efface seule. L'application applique les durées qu'on lui règle ; elle ne les choisit pas. Les durées légales se fixent avec le délégué à la protection des données et l'archiviste, puis se saisissent dans l'écran « RGPD ». À l'installation, aucune durée n'est réglée : rien n'est anonymisé tant que personne n'a décidé.

## Principe

L'application anonymise plutôt qu'elle ne supprime : le registre garde le numéro, les dates, le type et le service, pour rester continu et pour les statistiques ; ce qui identifie une personne ou décrit son affaire est effacé. Une anonymisation ne se défait pas. Seule une sauvegarde antérieure la contient encore, jusqu'à sa propre échéance.

## Durées réglables

| Durée | Où la régler | Unité | Défaut |
| --- | --- | --- | --- |
| Courrier entrant, par type de courrier | « RGPD », onglet « Conservation » ; champs `retention_years` et `retention_ref` du type | Années | Vide |
| Courrier sortant | Même onglet, « Durées générales » ; paramètre `retention.outgoing_years` | Années | Vide |
| Journal | Paramètre `retention.journal_years` | Années | Vide |
| Tickets terminés | Paramètre `retention.tickets_years` | Années | Vide |
| File « À enregistrer » et fichiers rejetés | « Paramètres », relève ; paramètre `intake.purge_days` | Jours | `31` |
| Recherche des doublons de la relève | Paramètre `intake.dedup_days` | Jours | `30` |

La référence d'un type (`retention_ref`) sert à noter la règle qui justifie la durée, par exemple la ligne du tableau de tri des archives. Les durées générales valent pour toute l'instance, pas par entité.

## Ce que fait la tâche de conservation

Elle tourne une fois par jour. L'administrateur peut aussi la lancer dans l'écran « RGPD » : « Simuler » compte ce qui serait touché sans rien modifier, « Appliquer maintenant » demande une confirmation.

| Donnée | Quand | Ce qui est effacé | Ce qui reste |
| --- | --- | --- | --- |
| Courrier entrant | Date de réception plus la durée de son type | Objet, expéditeur, notes, commentaires, tâches, remarques de visa, courriel d'origine ; les fichiers sont supprimés du disque | Numéro, dates, type, service, état |
| Courrier sortant | Envoyé ou abandonné, et soit sa durée est passée, soit le courrier auquel il répond est anonymisé | Objet, texte, référence, signataire, numéro de suivi, motifs ; le document final est supprimé du disque | Numéro de départ, dates, service, mode d'envoi |
| Journal | Passé la durée du journal | Lignes du journal d'audit, du journal des consultations, des appels des applications métier et des alertes de sécurité (0.10.0) | Les lignes plus récentes |
| Ticket | Résolu, clos, rejeté ou annulé depuis plus longtemps que la durée | Titre, textes, contexte, capture, messages | Référence, type, priorité, état, dates |
| Contact de nature « personne » | Tous ses courriers, entrants et sortants, sont anonymisés | Nom, coordonnées, numéro d'entreprise | La ligne, marquée |

Un brouillon, un courrier sortant en validation et un ticket ouvert ne sont jamais touchés. Un type de courrier sans durée n'est jamais anonymisé. Chaque passage est inscrit dans l'historique de l'écran « RGPD » et au journal d'audit, avec des nombres, jamais des contenus.

## Ce qui expire sans réglage

| Donnée | Durée |
| --- | --- |
| Session d'une personne | 8 heures |
| Connexion Microsoft en cours (`auth_pending`) | 10 minutes |
| Fichier d'un envoi interrompu | 1 heure |
| Jeton de confirmation d'un outil en deux temps | 5 minutes |
| Code d'autorisation OAuth | 1 minute |
| Jeton d'accès OAuth, jeton de rafraîchissement | 1 heure, 30 jours |
| Historique des envois de webhooks | 30 jours |
| Sauvegardes gardées par `backup.sh` | 30 jours |

## Droits des personnes

- Accès : sur la fiche d'un contact, « Exporter ses données » produit un classeur de tout ce que l'application garde sur cette personne ; l'export est inscrit au journal.
- Rectification : un contact se corrige dans l'écran « Contacts » ; deux fiches en double se fusionnent.
- Effacement : il passe par l'anonymisation des courriers de la personne, donc par les durées ci-dessus. Il n'y a pas de bouton d'effacement immédiat d'une personne : une obligation de conservation peut s'y opposer, et la décision revient au délégué à la protection des données.

La marche à suivre de l'administration et le registre des traitements se rédigent dans l'écran « RGPD », en français et en néerlandais.

## Limites connues

- Pas de suppression à la place de l'anonymisation.
- Le journal échu est effacé, pas anonymisé.
- L'auteur d'un ticket anonymisé reste lié à son compte.
- La FAQ locale n'a pas de durée : elle ne doit porter aucune donnée de personne, et l'écran le rappelle.
- Pas de rôle propre au délégué à la protection des données : il lit l'écran « RGPD » avec le rôle d'auditeur.
- Les sauvegardes contiennent les données telles qu'elles étaient au jour de la sauvegarde, pendant trente jours.
