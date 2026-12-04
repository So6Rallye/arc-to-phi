# Dépannage et reprise

[Accueil](../../README.fr.md) · [English](../en/troubleshooting.md)

| Problème                                       | Action                                                                                                                                                                                                   |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Console fermée ou Node absent                  | Installez Node.js 22+, rouvrez le terminal et lancez `npm start` pour lire l’erreur                                                                                                                      |
| Page locale refusée                            | Ouvrez l’adresse complète du lanceur actuel, y compris la partie après `#`                                                                                                                               |
| Source Arc absente ou ambiguë                  | Choisissez manuellement le véritable `StorableSidebar.json` Windows                                                                                                                                      |
| Version, élément ou URL Arc non pris en charge | Ne modifiez pas le fichier pour forcer son acceptation ; signalez une issue anonymisée ou utilisez la méthode avec un agent                                                                              |
| Runner Phi absent                              | Vérifiez l’installation ou définissez `PHI_SKILL_PATH` ; aucun code Phi n’est embarqué                                                                                                                   |
| Connexion ou opérations refusées               | Ouvrez Phi, fermez ses dialogues et activez les deux contrôles d’agent dans Settings → Developer                                                                                                         |
| Essentiels refusés                             | Choisissez la portée Profile dans Phi ou décochez les Essentiels                                                                                                                                         |
| Nom de profil existant                         | Choisissez explicitement ce profil ou donnez un autre nom au nouveau                                                                                                                                     |
| Plusieurs fenêtres de destination              | Gardez une fenêtre par espace et reprenez la même exécution                                                                                                                                              |
| Source modifiée                                | Avant le premier import, refaites l’analyse. Pour une exécution commencée, restaurez sa copie source si elle a été modifiée ; les changements ultérieurs d’Arc ne bloquent plus reprise et vérification. |
| Différences à la relecture                     | Consultez le `report.json` local ; vérifiez déplacements, suppressions et redirections. Réessayer n’est pas nécessairement une correction                                                                |

## Import interrompu

Relancez l’application et cliquez sur **Reprendre** pour l’exécution initiale. Un nouveau plan ne reprend pas un import. Ne supprimez pas `journal.json` et ne modifiez pas `plan.json` : les identifiants conservés évitent les nouvelles créations lors d’une reprise ordinaire.

Si le journal contient `pending`, une opération a été envoyée sans enregistrement de son identifiant. **La reprise automatique est volontairement bloquée.** Gardez le dossier complet et comparez l’opération à l’état réel dans Phi, localement, avec l’aide d’une personne expérimentée ou d’un agent local si nécessaire. N’effacez pas cette entrée au hasard. Il faut retrouver et enregistrer l’identifiant exact, ou prouver que l’opération n’a pas eu lieu. Cette version ne propose pas d’interface de réconciliation automatique.

Si `migration.lock` subsiste après un arrêt brutal, vérifiez d’abord qu’aucune application ou aucun runner n’importe cette exécution. Supprimez ensuite uniquement le verrou de cette exécution, en conservant plan et journal. Retirer le verrou ne résout pas une écriture incertaine.

Il n’y a pas d’annulation automatique. Le nettoyage se fait manuellement dans Phi, en identifiant les objets importés avant toute suppression pour préserver les données sans rapport avec l’import.

## Codes du rapport local

`PROFILE_MISSING`, `SPACE_MISMATCH`, `PIN_MISMATCH` et `BOOKMARK_MISMATCH` désignent une différence dans les destinations. `TAB_ORDER_MISMATCH` compare l’ordre relatif des onglets importés. `TAB_MISSING_OR_REDIRECTED` signifie que l’identifiant ou l’URL source ne correspond plus ; une navigation réussie peut rediriger vers une autre URL.

Le journal est privé. Dans les [issues](https://github.com/So6Rallye/arc-to-phi/issues), partagez versions, codes et reproduction fictive, jamais le dossier d’exécution.

## Réconciliation du journal par une personne expérimentée

`TAB_SPACE_NOT_OPEN` indique qu’il faut ouvrir l’espace avant de contrôler ses onglets. `TAB_SESSION_CHANGED` indique que les identifiants initiaux ont disparu, mais que les occurrences d’URL attendues sont présentes. L’identité n’est pas déclarée vérifiée et aucun onglet n’est rouvert automatiquement.

Sauvegardez le dossier complet avant toute réparation. Une création en attente enregistre `kind`, `title`, éventuellement `url`, la destination `table` et `entry`, et le `record` attendu (profil/espace, parent, index ou fenêtre). Ne modifiez jamais `planHash`.

Si la relecture prouve que l’opération n’a jamais eu lieu, effacez uniquement `pending` et reprenez la même exécution. Si elle a eu lieu, retrouvez l’objet exact à la destination et à la position enregistrées. Pour `profiles` ou `spaces`, renseignez `journal[table][entry]` avec son profileId ou spaceId exact. Pour `items`, renseignez cette entrée avec le `record` conservé, complété par `guid` (Essentiel/favori/dossier) ou `tabId` (onglet). Incrémentez `completed` une seule fois, effacez `pending`, puis vérifiez avant de reprendre. Une correspondance ambiguë exige un examen approfondi ; ne devinez pas sur la seule URL. Un refus peut suivre une étape intermédiaire, donc aucun effacement automatique n’est tenté.
