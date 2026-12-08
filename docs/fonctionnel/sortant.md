# Courrier sortant (versions 0.6.0 et 0.6.3)

Exigences : CE-013, CE-014, CE-100 à CE-107 du cahier des charges. Écarts : E66 (clos en 0.6.3), E89.

## Statuts

| Statut | Sens | Numéro de départ |
| --- | --- | --- |
| Brouillon | En rédaction ; se modifie, se soumet ou s'abandonne avec motif | Aucun |
| En validation | Soumis au responsable du service quand l'entité exige une validation ; il valide ou renvoie en brouillon avec motif | Aucun |
| Validé | Prêt à partir ; ne se modifie plus | `D-<préfixe>-<année>-<numéro>`, donné à la validation, jamais repris |
| Envoyé | Date, mode (courriel, poste, recommandé avec suivi, main propre) et suivi notés ; une réponse liée fait passer le courrier reçu à « répondu » | Conservé |
| Abandonné | Brouillon sans suite, motif gardé | Aucun |

Qui lit : l'auteur, le registre de l'entité (secrétariat, gestionnaire) et les membres du service rédacteur. L'administrateur sans rôle de registre et l'autre entité ne lisent rien.

## Document final (0.6.3, CE-103)

1. Sur la fiche, le cadre « Document final » reçoit le PDF produit hors de l'application, par exemple la lettre imprimée, signée et scannée.
2. Déposent : l'auteur, le registre de l'entité, le responsable du service ; tant que le courrier n'est ni envoyé ni abandonné (un courrier validé reçoit donc encore sa version signée).
3. PDF seulement, vérifié sur son contenu, sous le plafond des pièces (50 Mo par défaut). Un nouveau dépôt remplace le précédent, qui reste conservé ; l'historique cite chaque dépôt.
4. Envoyé par courriel, c'est le document déposé qui part en pièce jointe, nommé d'après le numéro de départ. Sinon, il s'imprime par son lien « Ouvrir le document ».

## Envoi en série (0.6.3, CE-107)

Écran « Envoi en série » (menu du registre, `/sortant/serie`), une entité à la fois, un jour à la fois (aujourd'hui par défaut).

1. **À imprimer et poster** : les courriers validés le jour choisi ou avant, pas encore envoyés, avec leur adresse. « Imprimer les lettres (PDF) » rassemble les lettres en un seul PDF, une lettre par page : toute la liste sans coche, les courriers cochés sinon. Un courrier qui porte un document final n'est pas dans ce PDF (l'application ne sait pas assembler des PDF, D-02) : il s'imprime par son lien.
2. **Envoyés par la poste** : les courriers cochés passent à « envoyé », mode poste ordinaire, en une fois ; si l'un d'eux ne peut pas partir (déjà envoyé, autre entité), aucun ne part. Un recommandé s'envoie depuis sa fiche, avec son numéro de suivi.
3. **Postés ce jour** et **Liste de dépôt postal (PDF)** : les courriers envoyés ce jour-là par la poste ou en recommandé ; la liste donne le numéro de départ, le destinataire et son adresse, le mode, le numéro de suivi, les totaux par mode, et deux cadres pour la signature de la personne qui dépose et le cachet de la poste. Elle est dans la langue de l'écran.

## API et assistants (MCP)

| Route | Outil MCP |
| --- | --- |
| `POST /api/outgoing/:id/document` (multipart, champ `file`) | `deposit_outgoing_document` (PDF en base64) |
| `GET /api/outgoing/:id/document` | `read_outgoing_document` |
| `GET /api/outgoing/batch?entity_id=&date=` | `get_outgoing_batch` |
| `GET /api/outgoing/batch/letters?entity_id=&date=&ids=` | `get_outgoing_batch_letters` |
| `GET /api/outgoing/batch/deposit-list?entity_id=&date=&lang=` | `get_outgoing_deposit_list` |
| `POST /api/outgoing/batch/send` (`entity_id`, `ids`) | `send_outgoing_batch` |

Le journal d'audit note les dépôts (empreinte et taille), les impressions (jour et nombre) et chaque envoi (numéro et mode), jamais un objet, un nom de fichier ou une adresse.

## À confirmer avec l'utilisatrice clé (action 54)

La série « du jour ou d'avant », la poste ordinaire seule dans l'envoi en série, les colonnes de la liste de dépôt et la place du document final.
