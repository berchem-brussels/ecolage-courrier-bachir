# Notes de livraison, version 0.7.1 du 15/12/2026

## Périmètre

Correctif de la 0.7.0 avant sa publication. La 0.7.0 (relève, circuits de visa, statistiques, conservation : voir `NOTES_LIVRAISON_v0.7.0.md`) a été installée sur NIXUS et recettée (351 contrôles) le 15/12/2026 ; sur sa demande de fusion n° 22, CodeQL a relevé trois alertes de gravité élevée dans `backend/src/services/intake.js`. La 0.7.1 les corrige ; elle est publiée à la place de la 0.7.0, avec elle.

## Ce qui change

| Alerte | Correction |
| --- | --- |
| `js/polynomial-redos` (ligne 55) : contrôle de l'adresse d'une boîte relevée par une expression régulière qui peut tourner très longtemps sur une adresse piégée | Fonction `isEmail` sans expression régulière à retours arrière (longueur 5 à 200, un seul « @ », domaine avec un point) |
| `js/incomplete-multi-character-sanitization` (ligne 117, deux alertes) : texte d'un courriel HTML nettoyé par expressions régulières | Lecture caractère par caractère : balises retirées, blocs `script` et `style` sautés, entités décodées en un seul passage. Le texte ne sert qu'au PDF du courriel, jamais réaffiché en HTML |

Exposition : nulle sur NIXUS (la relève n'y est pas réglée ; le contrôle d'adresse n'est accessible qu'à l'administrateur). Un test ajouté (adresses refusées dont celle de l'alerte, texte sans balise) ; deux preuves d'échec, détectées.

## Questions RGPD du standard (section 9.3)

Aucune donnée personnelle nouvelle, aucun tiers nouveau.

## Mise à jour

`docs/APRES-DEPLOIEMENT.md`, section 2 : archive déposée dans `projet demo courrier\v0.7.1`, sauvegarde, `check 0_7_1`, `extract 0_7_1`, construction sans `--no-cache`, démarrage (aucune migration), version 0.7.1. Recopier `recette.mjs` (version attendue 0.7.1) dans le dossier de recette. Retour arrière : archive 0.7.0.

## Liste de contrôle de la recette

1. `/api/version` rend `0.7.1` ; `v0.7.1` au bas du menu ; deux conteneurs `Up (healthy)`.
2. `recette-tout.mjs` : 351 contrôles conformes.
3. GitHub : CI verte ; CodeQL sans alerte ouverte.

## Limites connues

Celles de la 0.7.0 (`ETAT.md`, section 5). Captures de l'aide non refaites : elles montrent encore « v0.7.0 » au bas du menu.
