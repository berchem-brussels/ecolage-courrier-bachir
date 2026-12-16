# Accessibilité

État et limites. L'application vise le niveau AA des règles WCAG 2.1. Ce document dit ce qui est contrôlé à chaque version, ce qui ne l'est pas, et ce qui reste à faire. L'écran « Accessibilité » de l'application y renvoie.

## Ce qui est en place

- Tous les composants viennent d'Ant Design 5, qui gère le clavier, le focus et les rôles ARIA des menus, fenêtres, listes et tableaux.
- Un lien d'évitement mène au contenu principal ; le focus est visible sur les boutons, les listes et les champs.
- La langue de la page suit la langue choisie par la personne, français ou néerlandais.
- Chaque champ a une étiquette reliée ; un groupe de boutons ou de cases porte son nom par `role="group"` et `aria-labelledby` (composant `frontend/src/components/GroupItem.tsx`).
- Chaque champ de saisie porte un nom et un attribut `autocomplete`.
- Les captures de l'aide ont un texte de remplacement ; l'aide décrit chaque geste en texte, sans dépendre de l'image.
- Thème clair et thème sombre ; affichage utilisable de 360 px au grand écran ; mode « Simple » qui réduit l'écran à l'essentiel.
- Raccourcis clavier sur l'enregistrement, la file et la fiche ; la touche `?` en donne la liste.

## Contrôles joués à chaque version

| Contrôle | Commande | Portée |
| --- | --- | --- |
| Règles statiques | `npm run a11y` dans `frontend/` | Tout le code des écrans, par `eslint-plugin-jsx-a11y` ; 0 erreur exigée |
| Audit des écrans rendus | `npm test` dans `frontend/` | `axe-core` sur les écrans et les fenêtres rendus par les tests ; aucune violation tolérée |
| Étiquettes | `npm test` dans `frontend/` | Toute étiquette vise un champ ; aucun champ sans nom |
| Remarques du navigateur | `frontend/help-capture/recette.mjs` | Sur l'instance installée : aucune remarque de Chrome sur les étiquettes et les champs des écrans parcourus |

## Limites des contrôles

- Les tests rendent les écrans dans `jsdom`, qui ne calcule pas les couleurs : le contraste n'est pas mesuré par l'audit automatique. Il repose sur la palette du standard et sur un contrôle visuel.
- La règle `region` d'`axe-core` est désactivée dans les tests qui rendent une fenêtre seule, hors de la page complète.
- Un audit automatique ne trouve qu'une partie des défauts. Aucun essai avec un lecteur d'écran n'a été fait, ni aucun essai avec des personnes concernées.
- Le parcours complet au clavier n'est pas rejoué par un script à chaque version.

## Limites connues de l'application

- L'aperçu d'un fichier déposé est affiché par le lecteur PDF du navigateur : son accessibilité dépend du navigateur et du fichier. Un courrier scanné est une image sans texte ; l'application ne fait pas de reconnaissance de caractères.
- Les lettres et listes PDF produites par l'application ne sont pas des PDF balisés.
- Les statistiques sont un tableau avec des barres dessinées en CSS ; les valeurs sont dans le tableau, lisibles sans les barres.
- La visite guidée et les raccourcis clavier n'existent que sur une partie des écrans.
- Les textes néerlandais de l'interface et de l'aide sont à faire relire par une personne dont c'est la langue.

## Ce qui reste à faire avant la production

1. Mesurer le contraste des deux thèmes sur l'interface construite, dans un navigateur.
2. Jouer les parcours principaux au clavier seul et avec un lecteur d'écran : enregistrer un courrier, l'attribuer, le traiter, y répondre.
3. Publier la déclaration d'accessibilité de l'administration, avec le contact pour signaler un défaut. L'application transmet déjà un signalement par le bouton « Signaler ».
