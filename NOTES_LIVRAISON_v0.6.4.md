# Notes de livraison, version 0.6.4 du 09/12/2026

## Périmètre

Version suivante lancée le 09/12/2026 par le conducteur (« Je t'ai dit de lancer la prochaine version »), sur le lot annoncé d'après la section 4 d'ETAT.md : défense en profondeur sur les alertes CodeQL de la 0.6.3 (E100) et audit du chatbot (E70). Les notifications par courriel (E92) attendent la messagerie de NIXUS. Aucune migration, aucune dépendance changée : construction **sans** `--no-cache`. Les adresses, ports et dossiers de ce document sont des valeurs d'exemple.

## Ce qui change

| Domaine | Changement |
| --- | --- |
| Fichiers temporaires (E100, E25) | Le chemin d'un fichier reçu n'est lu, déplacé ou effacé que s'il désigne, directement dans le dossier temporaire, un fichier au nom généré par le serveur ; sinon « fichier absent » (400). Pièces, document final d'un courrier sortant, effacement par `upload.js` |
| Envoi en série (E100) | Le service contrôle lui-même le type de l'entité, de la date, des ids et de la langue : une liste à la place d'un texte ou d'un nombre (paramètre répété) est refusée en 400, même sans passer par la route |
| Assistant (E70) | 23 intentions FR et NL, dont 14 nouvelles (courrier sortant, document final, envoi, envoi en série, tâches, suppléances, échéances, prise en charge et clôture, tableau de bord, confidentialité, accusé de réception, tickets, raccourcis et visite, entité active) ; question sans accent ni majuscule ; bouton « Ouvrir l'écran » seulement si le rôle de la personne ouvre l'écran, sinon la phrase « Cet écran n'est pas ouvert à votre rôle » ; aucun appel au serveur |
| Défauts de l'assistant corrigés | « registre » ouvrait « Enregistrer un courrier » ; un agent recevait des liens vers des écrans du registre ou du journal des consultations, qu'il ne peut pas ouvrir |
| Aide | Question « À quoi sert le bouton rond en bas à droite ? » dans la fiche du mode d'emploi ; `docs/fonctionnel/aide.md` décrit l'assistant |
| Recette | `recette-v064.mjs` (15 contrôles), joué par `recette-tout.mjs` (huit scripts, une session) ; `recette-v063.mjs` accepte une instance plus récente que la 0.6.3 |

## Questions RGPD du standard (section 9.3)

Nouvelles données personnelles : non. Nouvelle finalité : non. Nouveau destinataire : non. L'assistant tourne dans le navigateur : la question tapée n'est envoyée nulle part, ni gardée, ni inscrite dans un journal ; elle disparaît à la fermeture de la fenêtre. Rien à reporter au registre des traitements pour cette version.

## Mise à jour

Procédure de `docs/APRES-DEPLOIEMENT.md`, section 2, par `courrier-deploy` depuis le PC du conducteur, après son accord pour la session : copie de l'archive, sauvegarde, test et extraction, construction sans `--no-cache`, démarrage (aucune migration), version. Retour arrière : archive 0.6.3, sans restauration de base (la base ne change pas).

Sur le PC, avant la recette : recopier depuis l'archive extraite, dans le dossier de recette, `recette.mjs`, `recette-v063.mjs`, `recette-tout.mjs` et le nouveau `recette-v064.mjs` (dossier `frontend/help-capture/`).

## Liste de contrôle de la recette

1. `/api/version` rend `0.6.4` ; `v0.6.4` au bas du menu ; deux conteneurs `Up (healthy)` ; aucune migration appliquée.
2. `recette-tout.mjs` sur le PC : 41, 5, 36, 69, 37, 49, 21 et 15 contrôles conformes (273), une seule connexion du compte de recette.
3. À l'écran : bouton rond en bas à droite ; « où déposer un scan ? » répond et propose « Ouvrir l'écran » pour un compte du registre ; avec un compte d'agent, la même question donne la réponse et la phrase « Cet écran n'est pas ouvert à votre rôle », sans bouton.
4. GitHub : CI verte ; relire les alertes CodeQL : celles de E100 devraient se fermer ou se réduire ; les restantes sont à fermer avec Renaud comme faux positifs (E25, E100).

## Ce que `recette-v064.mjs` laisse sur l'instance

Rien : il ne fait que des lectures, et l'assistant n'appelle pas le serveur.

## Limites connues

Celles de `ETAT.md`, section 5. L'assistant reconnaît des mots clés, sans intelligence artificielle : une question formulée autrement renvoie au mode d'emploi. Ses réponses sont à faire valider par l'utilisatrice clé, et leurs textes néerlandais à faire relire (action 55). Les notifications par courriel (E92) ne sont pas dans cette version.
