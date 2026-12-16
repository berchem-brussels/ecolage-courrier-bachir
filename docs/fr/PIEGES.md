# Pièges rencontrés et parades

Erreurs réellement rencontrées pendant la construction de l'application, avec la parade retenue. Chaque ligne vient d'un défaut constaté, pas d'une précaution théorique. Avant de modifier une zone du code, lisez la section qui la concerne.

## Dépendances et construction

| Piège | Parade |
| --- | --- |
| Avec Vite 8, l'import `antd/locale/fr_FR` (fichier CommonJS) laisse l'interface construite en anglais, dates au format américain. Les tests passent quand même : ils lisent ces fichiers par Node, pas par le moteur de construction | Importer `antd/es/locale/fr_FR` et `antd/es/locale/nl_NL` ; le test `frontend/src/test/imports.test.ts` interdit les autres chemins. Un écran se contrôle sur l'interface construite |
| `npm install` sous npm 10 s'arrête sur une erreur interne quand il réécrit le verrou de l'interface | Écrire le verrou avec npm 11 ; `npm ci` sous npm 10 le relit sans erreur |
| `npm audit` ne signalait rien sur une dépendance que GitHub signalait dix fois | Lire à chaque version les alertes de Dependabot et de CodeQL, en plus de `npm audit --omit=dev` |
| `npm audit fix` monte des paquets sans qu'on le voie | Interdit. Corriger un paquet à la fois par `npm update <paquet>`, puis relire le verrou par `npm ci` |
| Une dépendance changée mais une image reconstruite depuis le cache | `docker compose build --no-cache` chaque fois qu'un Dockerfile ou une dépendance change ; les notes de livraison le disent |

## Tests

| Piège | Parade |
| --- | --- |
| Un message d'Ant Design ouvert hors de l'arbre rendu se ferme seul par un minuteur. S'il tombe pendant que l'environnement de test se retire, la suite échoue hors de tout test, alors que tous les tests ont réussi | `frontend/src/test/fin-de-fichier.tsx` rend ces messages sans animation et les ferme à la fin de chaque fichier |
| Un test d'écran lit une valeur avant la fin du chargement et échoue de temps en temps | Attendre la valeur chargée avant d'agir ; ne jamais allonger un délai pour cacher une course |
| Un test de sécurité qui passe toujours, même sans le contrôle qu'il couvre | Retirer le contrôle, voir le test échouer, noter la preuve dans `docs/SECURITE.md` ; `docs/essais/preuves-echec.mjs` rejoue ces preuves |
| Sur PostgreSQL, une migration qui reconstruit une table laisse le compteur de clés en arrière | Après les migrations, le compteur repart après la plus grande clé présente ; toute la suite du serveur se rejoue sur PostgreSQL |
| Une documentation écrite à la main reste à une version ancienne sans que rien ne le signale | `REFERENCE.md` est écrit par le code ; `backend/tests/documentation.test.js` échoue s'il n'est plus à jour ou si une traduction perd une section |

## nginx et Docker

| Piège | Parade |
| --- | --- |
| Un `add_header` dans un bloc `location` remplace tous ceux du serveur | Chaque bloc qui en pose un redéclare les en-têtes dont il a besoin ; un test relit `frontend/nginx.conf` |
| Un dossier de fichiers statiques du même nom qu'un écran (`/help`) déclenche une redirection de nginx | `absolute_redirect off` et `try_files $uri /index.html` |
| nginx transmet le nom d'hôte sans son port : les adresses annoncées au connecteur perdent un port non standard | En-tête `X-Forwarded-Host $http_host` dans chaque bloc relayé vers l'API |
| Une limite de taille différente dans Express et dans nginx : la requête est refusée par l'un alors que l'autre l'accepte | Même limite des deux côtés pour chaque route à limite propre |
| Le `wget` de l'image nginx ne suit pas la redirection de HTTP vers HTTPS : le contrôle de santé échoue | Contrôle de santé par `openssl s_client` |
| Changer l'utilisateur du conteneur laisse le volume de données à l'ancien propriétaire | Une commande `chown` unique, donnée dans les notes de livraison de la version qui change l'utilisateur |

## Sécurité

| Piège | Parade |
| --- | --- |
| Une expression régulière ambiguë sur une adresse ou un texte reçu peut bloquer le serveur avec une entrée piégée | Contrôle par une fonction en temps linéaire, sans expression régulière ; test de durée |
| Nettoyer du HTML par expressions régulières laisse passer des balises recomposées | Lecture caractère par caractère, entités décodées en un seul passage ; le texte n'est jamais réaffiché en HTML |
| Un chemin de fichier temporaire qui vient de la requête | Le chemin se reconstruit à partir du dossier temporaire et d'un nom généré par le serveur ; tout autre chemin vaut « fichier absent » |
| Un retour après connexion contrôlé par « commence par `/` » accepte `//site` et redirige vers un autre site | Contrôle strict, identique côté serveur et côté interface, avec test |
| Un administrateur se retire son propre rôle et perd l'accès | Le serveur refuse qu'on change son propre rôle ou qu'on désactive son propre compte |
| Une adresse, un port ou un nom réel recopié dans un document du dépôt public | `backend/tests/depot.test.js` les refuse ; les documents portent des valeurs d'exemple |

## Données

| Piège | Parade |
| --- | --- |
| À l'import d'une configuration, le texte du fichier était rogné avant la comparaison, pas le texte en place : un fichier réimporté sur la même instance annonçait une modification | Comparer les deux textes après la même mise en forme |
| Réattribuer un courrier au service qui l'avait en copie était refusé | Le nouveau service traitant quitte la liste des copies |
| Une lettre PDF avec pied de page s'étalait sur deux pages | La lettre se dessine page par page |

## Recette et déploiement

| Piège | Parade |
| --- | --- |
| Un script de recette crée une donnée d'essai au titre fixe : au passage suivant, elle entre en collision avec celle du passage précédent | Titre unique à chaque passage ; nettoyage à la fin, même en cas d'échec |
| Six scripts de recette à la suite atteignent la limite de connexion | `frontend/help-capture/recette-tout.mjs` ouvre une seule session pour tous les scripts |
| Un script interrompu hors d'un contrôle se disait conforme | Toute interruption compte comme un échec, avec un code de sortie différent de zéro |
| Un script ouvrait le premier courrier du registre, qui pouvait être annulé ou confidentiel | Choisir le premier courrier qui convient au contrôle, pas le premier de la liste |
| Le client de requêtes de Playwright n'envoie pas un cookie `Secure` sur une adresse HTTP locale | Se connecter par la page de connexion |
| Une archive rangée ailleurs que prévu par le navigateur, ou tronquée | Vérifier l'empreinte SHA-256 avant d'extraire ; tester l'archive avant de retirer l'ancien code |
| Une commande du poste tapée dans la session SSH du serveur, ou l'inverse | Chaque commande dit sur quelle machine elle se tape ; fermer la session SSH avant les commandes du poste |
