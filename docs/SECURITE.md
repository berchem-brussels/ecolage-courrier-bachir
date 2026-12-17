

## Version 0.11.1

Correctif de la 0.11.0, installée et recettée sur NIXUS (618 contrôles conformes) mais non publiée : un contrôle de `recette-v0110.mjs` a montré que les menus du kit se lisaient avec le nom anglais de leurs icônes (« check Complet », « inbox Réception du courrier ») : Ant Design donne à chaque icône un rôle `img` et un nom. Sans effet sur la sécurité. Correction : icônes des menus (menu latéral, menu de la personne) et des composants du mode d'emploi cachées aux technologies d'assistance (`aria-hidden`) ; choix actif du menu de la personne dit en texte pour le lecteur d'écran. Les autres boutons à icône de l'application gardent ce défaut, présent depuis la 0.1.0 (E125, accessibilité). Aucune route, aucun schéma, aucune migration nouvelle.

### Preuves d'échec de la version 0.11.1 (16/12/2026)

`node docs/essais/preuves-echec.mjs interface 0.11.1` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.1 · Menu : nom anglais des icônes lu avec chaque entrée | `src/kit/menu.tsx` | Détecté (1 en échec) |
| 0.11.1 · Menu de la personne : coche lue « check » | `src/components/AppLayout.tsx` | Détecté (1 en échec) |
| 0.11.1 · Menu de la personne : choix actif non dit | `src/components/AppLayout.tsx` | Détecté (1 en échec) |
| 0.11.1 · Mode d’emploi : nom de l’icône lu avec les boutons | `src/pages/HelpPage.tsx` | Détecté (1 en échec) |

4 contournements détectés sur 4.

Jeu complet vérifié : 256 motifs, tous présents une seule fois dans le code de la 0.11.1.
