# Import, API et connecteurs, liens et liste du Collège (version 0.8.0)

Exigences CI-020 (services et agents), CI-024 (webhooks, applications métier), CE-066 (liste du Collège et du Bureau permanent), CA-003 et CA-008 (MCP, OAuth 2.1) du cahier des charges ; étapes 18, 19 et 21 du planning, livrées ensemble à la demande du conducteur (« Go » du 15/12/2026). Écarts E106 à E108 (nouveaux), E7 (réduit), E61 (clos).

## Import des services et des agents (étape 18)

**Administration › Import**, administrateur seulement, en attendant la lecture de SAGA. Trois temps :

1. **Fichier** : choisir « Services » ou « Agents », télécharger le modèle Excel si besoin, déposer un classeur `.xlsx` ou un fichier CSV (séparateur `;` ou `,`), 2 Mo et 5 000 lignes au plus, première ligne : les en-têtes.
2. **Correspondance** : l'application propose une colonne du fichier pour chaque champ (d'après l'en-tête, en français, en néerlandais ou en anglais) ; l'administrateur corrige. Les premières lignes sont montrées.
3. **Résultat** : « Simuler » d'abord (rien n'est écrit), puis « Importer ». Le rapport donne, ligne par ligne, ce qui est créé, mis à jour, inchangé ou ignoré, avec la raison de chaque ligne ignorée.

| Ressource | Colonnes | Règles |
| --- | --- | --- |
| Services | nom français (obligatoire), nom néerlandais, service parent, entités (codes séparés par `;`, vide : toutes) | Clé : le nom français, sans tenir compte des majuscules ni des accents. Un service existant est complété (nom néerlandais, parent, entités ajoutées), jamais renommé ni désactivé. Le parent peut être dans le même fichier. |
| Agents | adresse électronique, prénom, nom (obligatoires), langue, entité et rôle (obligatoires), services (séparés par `;`) | Clé : l'adresse. Un compte nouveau reçoit un mot de passe aléatoire que personne ne voit : la personne entre par la connexion Microsoft ou par « mot de passe oublié » de l'administrateur. Un compte existant reçoit le rôle et les services en plus ; rien n'est retiré. L'administrateur qui importe ne modifie jamais son propre compte par ce chemin. |

L'import ajoute et met à jour ; il ne retire ni ne désactive jamais rien. Un fichier rejoué ne crée pas de doublon. Le journal garde les nombres de lignes, jamais leur contenu ; « Imports précédents » montre les cinquante derniers. Par le connecteur MCP, un assistant peut simuler puis importer des lignes déjà lues (`simulate_import`, `run_import` en deux temps) ; le dépôt du fichier reste un geste d'écran.

## Liens d'un courrier (étape 19)

Cadre **Liens et applications** de la fiche d'un courrier :

- **Ajouter un lien** vers un autre courrier (par son numéro : il faut pouvoir le lire ; le lien apparaît des deux côtés) ou vers un dossier d'une application métier : BOS, STEGA, SAGA, Population, Finances, autre. Un dossier métier porte une référence, un libellé et, si on la donne, une adresse `http(s)` qui ouvre le dossier dans l'application.
- Qui peut commenter le courrier peut ajouter et retirer un lien. Un lien vers un courrier que la personne ne lit pas ne lui est pas montré.
- Les **commentaires** et le signalement **« traité »** déposés par une application métier s'affichent ici, avec le nom de l'application. « Traité » informe le service : la clôture reste le geste d'une personne, avec son motif.

Les liens vers BOS, STEGA, Population et Finances sont des références saisies ou déposées par l'application métier : l'application courrier ne lit pas ces systèmes (E108).

## Liste du Collège et du Bureau permanent (étape 19, CE-066)

- Depuis la fiche, le secrétariat ou un gestionnaire **inscrit** le courrier à la liste : état « à soumettre », « soumis » ou « retiré », date de séance, note pour la séance, référence du point BOS.
- Écran **Collège et Bureau** (registre de l'entité) : filtre par entité, état et séance ; **Imprimer la liste** et **Exporter (Excel)**. L'AC y lit la liste du Collège, le CPAS celle du Bureau permanent ; chaque registre garde sa liste.
- Un pli confidentiel n'entre jamais dans la liste. Le journal garde l'inscription, jamais la note.

## API et connecteurs (étapes 19 et 21)

**Administration › API et connecteurs**, administrateur seulement, quatre onglets.

**Points d'accès** : adresses de l'API, du contrat OpenAPI, du connecteur pour assistant IA et des routes d'intégration, à donner aux équipes des applications métier.

**Jetons d'application** : un jeton par application métier, pour une entité, avec des droits choisis.

| Droit | Route | Effet |
| --- | --- | --- |
| Lire l'état d'un courrier | `GET /api/integration/mails/{numéro}` | Numéro, état, type, service, date de réception, échéance. Jamais l'objet, l'expéditeur ni une pièce. |
| Commenter | `POST /api/integration/mails/{numéro}/comments` | Commentaire visible sur la fiche, au nom de l'application ; le service traitant est prévenu. |
| Signaler traité | `POST /api/integration/mails/{numéro}/treated` | Information sur la fiche ; ne clôt pas le courrier. |
| Relier un dossier | `POST /api/integration/mails/{numéro}/links` | Référence du dossier métier sur la fiche. |

Le jeton (`crt_…`) est montré une seule fois, à la création ; l'application n'en garde qu'une empreinte. Il s'envoie dans l'en-tête `Authorization: Bearer`. Il n'ouvre que les quatre routes d'intégration, pour les courriers normaux de son entité : un courrier restreint, confidentiel, annulé ou d'une autre entité répond « introuvable ». 60 appels par minute. Chaque appel est journalisé (onglet, bouton « Journal ») ; un jeton se révoque d'un clic.

**Webhooks** : une application métier s'abonne à des événements (courrier enregistré, modifié, attribué, répondu, clos, annulé), pour une entité ou toutes. L'application courrier envoie alors un message JSON signé à l'adresse donnée :

- contenu : l'événement, l'heure, le code de l'entité, et pour le courrier son identifiant, son numéro, son état, son type, son service, sa date de réception et son échéance ; jamais l'objet, l'expéditeur ni une pièce ; pour un courrier restreint ou confidentiel, le numéro seul ;
- signature : en-tête `X-Courrier-Signature: sha256=…`, HMAC du corps avec le secret (`whs_…`) montré une seule fois à la création ;
- envoi : 5 secondes au plus, aucune redirection suivie, cinq essais espacés, puis abandon ; la réponse de l'application n'est pas gardée ; historique de 30 jours ; bouton « Essayer ».

**Assistants connectés** : qui a relié quel assistant IA, depuis quand ; l'administrateur peut déconnecter.

## Connecteur pour assistant IA : MCP complet (étape 21)

- Adresse du connecteur : `https://<adresse de l'application>/api/mcp`. L'assistant la reçoit, découvre seul où s'autoriser (`/.well-known/oauth-protected-resource`, `/.well-known/oauth-authorization-server`), s'inscrit et ouvre l'écran de connexion de l'application.
- La personne se connecte comme d'habitude, lit l'écran **Connecter un assistant** (nom de l'assistant, adresse de retour, compte utilisé) et choisit « Autoriser » ou « Refuser ». L'assistant agit ensuite avec les droits de cette personne, ni plus ni moins : mêmes refus, même journal (canal « mcp »).
- OAuth 2.1 : code d'autorisation à usage unique de 60 secondes, PKCE S256 obligatoire, clients publics, jeton d'accès d'une heure, jeton de rafraîchissement de 30 jours renouvelé à chaque usage ; un jeton rejoué coupe l'autorisation. Le jeton d'accès n'ouvre que `/api/mcp`.
- **Menu du compte › Assistants connectés** : chacun voit ses assistants et les déconnecte.
- **Invites métier** proposées par le connecteur : courriers en retard, résumer un courrier, préparer une réponse, courriers à viser, chiffres du trimestre.
- Outils nouveaux : imports, webhooks, jetons d'application, liens, liste du Collège. La création d'un jeton d'application ou d'un webhook est refusée à un assistant : le secret n'est montré qu'à une personne, à l'écran.

## Limites

- Le serveur OAuth est écrit dans l'application, sans bibliothèque (le module du gabarit n'était pas disponible) : à faire relire par Renaud avant la production (E106).
- Pas de lecture de SAGA : l'import par fichier la remplace en attendant (E108). Pas d'interface vers BOS : la référence du point est saisie.
- Webhooks et jetons : une adresse interne est acceptée (les applications métier sont sur le réseau de la commune) ; seul l'administrateur les règle.
