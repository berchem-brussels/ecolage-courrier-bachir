## Version 0.11.2

Version de sécurité. Alerte Dependabot n° 41, critique, ouverte sur la branche principale du dépôt le 17/12/2026 (avis GHSA-p4f5-76q4-ffq7, CVE-2026-140097) : le serveur de développement de `vite`, versions 8.3.0 à 8.3.6, exposé au réseau, permet d'exécuter du code à distance. `vite` 8.3.5 était en place depuis la 0.2.3 ; `npm audit` était à 0 à la livraison de la 0.11.1, l'avis est paru ensuite (E126).

Portée réelle : aucune sur l'instance. L'image de l'interface ne garde que les fichiers construits, servis par nginx ; le serveur de développement ne tourne jamais sur NIXUS. Il ne tourne que sur un poste de développement (`npm run dev`), où il n'est exposé au réseau qu'avec `--host`.

Correction : `vite` 8.3.8 (même série ; corrigé dès la 8.3.7), plage `^8.3.8` dans `frontend/package.json`. La 8.4.4 proposée par la demande de fusion de Dependabot n° 32 n'est pas retenue : elle change d'assembleur et de découpage de l'interface construite (`DECISIONS.md`, 17/12/2026). Audits `npm audit` et `npm audit --omit=dev` à 0 dans les deux dossiers.

Garde : `backend/tests/depot.test.js` refuse, dans les deux verrous et dans les plages des deux `package.json`, toute version d'un paquet touchée par un avis inscrit dans sa liste (pour commencer, `vite` de 8.3.0 à 8.3.6). Le test ne remplace ni `npm audit` ni Dependabot, qui restent la source des avis nouveaux : il empêche de revenir sur un avis déjà traité.

### Preuves d'échec de la version 0.11.2 (17/12/2026)

`node docs/essais/preuves-echec.mjs serveur 0.11.2` :

| Contournement | Fichier | Résultat |
| --- | --- | --- |
| 0.11.2 · Verrou : vite 8.3.5, touché par l’avis, accepté | `package-lock.json` | Détecté (1 en échec) |
| 0.11.2 · Plage : vite « ^8.3.5 » accepté dans package.json | `package.json` | Détecté (1 en échec) |

2 contournements détectés sur 2.

Jeu complet vérifié : 258 motifs, tous présents une seule fois dans le code de la 0.11.2.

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
