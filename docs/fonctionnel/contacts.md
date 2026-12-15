# Contacts : fiche, organisation reliée, fusion et numéro BCE (version 0.6.6)

Exigences CE-130 à CE-133 du cahier des charges, écarts E57, E58, E59 (clos) et E102 (ouvert).

## Qui peut s'en servir

Toute personne qui tient le registre (secrétariat ou gestionnaire) d'au moins une entité, comme pour créer ou corriger un contact. Un contact est commun à l'AC et au CPAS. L'agent et l'administrateur sans rôle de registre n'ont pas l'écran Contacts.

## Fiche d'un contact (CE-133, E58)

Le bouton « Fiche », sur chaque ligne de l'écran Contacts (y compris pour un contact désactivé), ouvre un panneau à droite :

- la nature, l'organisation reliée (pour une personne), le numéro d'entreprise (pour une organisation), l'adresse e-mail, le téléphone, l'adresse et la langue de correspondance ;
- « Courriers reçus de ce contact » : numéro, date de réception, objet et statut des 50 plus récents, avec le total ;
- « Courriers envoyés à ce contact » : numéro de départ, date, objet et statut des 50 plus récents, avec le total ;
- pour une organisation, « Personnes reliées à cette organisation » : un clic ouvre la fiche de la personne.

Les deux listes ne montrent que ce que la personne voit ailleurs : courriers de ses entités, de ses services, et dans la limite de la confidentialité. Un registre de l'AC ne voit pas les courriers du CPAS envoyés par le même contact ; le total ne les compte pas.

## Personne reliée à une organisation (CE-130, E57)

Pour un contact de nature « Personne », le champ « Organisation (dans la liste des contacts) » se remplit en tapant au moins deux lettres du nom de l'organisation. Seules les organisations actives sont proposées. Dans les listes et au choix de l'expéditeur, le libellé de la personne reprend le nom de l'organisation reliée.

L'ancien champ libre « Organisation (texte libre, ancienne fiche) » n'est affiché que s'il est déjà rempli, pour ne pas perdre ce qui y était écrit. Une organisation ne peut pas être reliée à une autre organisation.

## Fusion de deux contacts en doublon (CE-131, E102)

Depuis la fiche du doublon à faire disparaître : « Fusionner ce doublon dans un autre contact », puis choix du « Contact à garder » (même nature, actif) et motif obligatoire.

En une seule opération :

- tous les courriers entrants dont il était l'expéditeur passent sur le contact gardé ;
- tous les courriers sortants dont il était le destinataire passent sur le contact gardé ;
- pour une organisation, les personnes reliées passent sur l'organisation gardée ;
- le doublon est désactivé, garde le motif et la mention « Fusionné » ; sa fiche renvoie au contact gardé.

La fusion vaut pour toute l'application, AC et CPAS ensemble, y compris pour les courriers que la personne qui fusionne ne voit pas (elle n'en voit ni le contenu ni le nombre). Ce choix est à confirmer avec les utilisatrices clés (E102). La fusion ne se défait pas d'un clic : le journal garde les identifiants pour une correction à la main.

Journal d'audit : `contact.merge` avec l'identifiant du doublon, celui du contact gardé et les nombres de courriers entrants, sortants et de personnes reportés ; aucune coordonnée.

## Numéro d'entreprise (CE-132, E59)

Le numéro BCE est contrôlé à l'écran et au serveur : dix chiffres, le premier 0 ou 1, et les deux derniers égaux à 97 moins le reste de la division des huit premiers par 97. « BE », les points, les espaces, les tirets et l'ancien format à neuf chiffres sont acceptés ; le numéro est enregistré sous la forme 0123.456.749 (exemple fictif). Le numéro n'est pas consulté à la Banque-Carrefour des Entreprises : un numéro juste mais inexistant passe.

## API et MCP

| Route | Outil MCP | Effet |
| --- | --- | --- |
| `GET /api/contacts/:id/history` | `get_contact_history` | Fiche, courriers reçus et envoyés visibles, personnes reliées |
| `POST /api/contacts/:id/merge` (`into_id`, `reason`) | `prepare_merge_contacts` puis `confirm_merge_contacts` (jeton) | Fusion du contact `:id` dans `into_id` |
| `GET /api/contacts?kind=organisation` | `list_contacts` | Filtre par nature |
| `POST` et `PUT /api/contacts` (`organisation_id`) | `create_contact`, `update_contact` | Organisation reliée |

Erreurs : `BCE_INVALID` (400), `ORG_INVALID`, `MERGE_SAME`, `MERGE_KIND`, `CANCELLED` (409), `FORBIDDEN` (403), `NOT_FOUND` (404).
