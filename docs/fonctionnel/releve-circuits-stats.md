# Relève du courrier, circuits de visa, statistiques et conservation (version 0.7.0)

Exigences CE-022 à CE-027, CE-046, CE-047, CE-064, CE-065, CE-126, CE-128, CG-010 et CG-011 du cahier des charges ; étapes 12, 14 et 20 du planning, livrées ensemble à la demande du conducteur (15/12/2026). Écarts E103 (réduit), E104, E105.

## Relève du courrier électronique et des copieurs (étape 12)

Réglage par l'administrateur dans **Administration › Paramètres › Relève automatique du courrier** :

| Champ | Contenu |
| --- | --- |
| Identifiant de l'annuaire, de l'application, secret client | Inscription d'application Entra ID dédiée, permission d'application `Mail.ReadWrite` accordée par l'administrateur du tenant. Le secret est chiffré en base et n'est jamais réaffiché ; laissé vide, il est gardé. |
| Boîtes relevées | Adresse, registre (AC ou CPAS), usage, dossier où ranger les courriels traités. Usage « Courrier reçu » (boîte partagée du courrier), « Transferts des agents » (boîte où les agents transfèrent un courriel reçu personnellement), « Copieur » (scan vers courriel). |
| Dossier de dépôt des copieurs | Un sous-dossier par code de registre (`AC`, `CPAS`) dans le dossier indiqué ; un fichier y est repris une minute après son dernier changement, puis déplacé dans `traites/`. |
| Doublons, purge | Jours de recherche des doublons (30 par défaut) ; jours avant la suppression du fichier d'une pièce rejetée ou d'un courriel écarté (31 par défaut). |

Toutes les 5 minutes (et par « Relever maintenant ») :

- chaque courriel non lu d'une boîte arrive dans **À enregistrer** : son texte en PDF, puis ses pièces jointes acceptées (PDF, images) ; une pièce jointe refusée (Word, TIFF, trop volumineuse, vide) est citée dans un bandeau ;
- pour la boîte des transferts, l'expéditeur réel est lu dans le texte transféré (« De : », « From: », « Van: ») et l'agent qui a transféré est affiché ;
- un fichier identique, ou un courriel de même expéditeur et même objet, reçu dans la période, porte l'étiquette « Doublon possible » ;
- le courriel est marqué lu ; une fois enregistré, il est rangé dans le dossier choisi de sa boîte.

Le secrétariat enregistre le courriel comme un scan : l'objet est prérempli, l'expéditeur choisi quand une seule fiche active porte cette adresse. Rejeter une pièce d'un courriel écarte tout le courriel. Rien n'est enregistré sans une personne.

## Circuits de visa et règles de proposition (étape 14)

Écran **Administration › Circuits de visa**, pour l'administrateur et les gestionnaires des types.

- **Circuit** : nom FR et NL ; déclenché par un type de courrier (dès l'enregistrement) ou par un service traitant (à l'attribution) ; 1 à 20 étapes, chacune de nature visa, prise de connaissance ou validation, visée par une personne (qui doit avoir un rôle dans le registre), par le secrétariat ou par le chef du service traitant. Un circuit en cours garde ses étapes si le circuit change ; « Désactiver » l'arrête pour les nouveaux courriers.
- **Sur la fiche** : cadre « Circuit de visa » avec les étapes, qui a visé et quand, les remarques. L'acteur de l'étape en cours voit le courrier (même sans autre droit) dans l'onglet **À viser** de ses bannettes et choisit « Viser », « Viser avec remarque » ou « Réorienter » (remarque obligatoire pour ces deux derniers). Réorienter arrête le circuit et prévient le secrétariat. Un courrier confidentiel n'entre jamais dans un circuit.
- **Règles de proposition** : expéditeur, mot de l'objet (sans tenir compte des accents) ou boîte de réception ; la première règle qui correspond, dans l'ordre, propose un type et un service à l'enregistrement. Un champ déjà choisi n'est jamais remplacé. Avec un service, le courrier est attribué dès l'enregistrement.

## Statistiques et rapport trimestriel (étape 20)

Écran **Statistiques** (secrétariat, gestionnaires, auditeurs, administrateur) : registre, période, regroupement par service, type, canal, langue ou mois ; reçus, envoyés, clos, délai moyen, part dans le délai, retards du jour ; export Excel. Aucun objet ni expéditeur n'apparaît.

Rapport trimestriel : éteint par défaut ; une fois activé par l'administrateur, chaque début de trimestre, les gestionnaires de chaque registre reçoivent par courriel le fichier Excel du trimestre écoulé (messagerie sortante réglée nécessaire).

## Conservation appliquée et export d'une personne (étape 20)

- Chaque nuit, un courrier dont la durée de conservation de son type est écoulée (date de réception + durée) est **anonymisé** : objet remplacé par « [Anonymisé] », expéditeur détaché, notes, commentaires, tâches, remarques de visa et courriel d'origine effacés, fichiers des pièces supprimés. Le numéro, les dates, le type et le service restent pour le registre et les statistiques. Un type sans durée n'est jamais anonymisé.
- Une personne (contact de nature « personne ») dont tous les courriers reçus sont anonymisés et qui n'a reçu aucun courrier sortant est anonymisée à son tour.
- Écran RGPD, onglet Conservation : **Simuler** (rien n'est modifié) et **Appliquer maintenant** (avec confirmation) ; historique des passages dans « Journal et anonymisations ».
- Contacts › Fiche : **Exporter ses données** produit un fichier Excel (fiche, courriers reçus et envoyés, pièces), noté au journal.
