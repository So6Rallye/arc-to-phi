# Architecture

[Accueil](../../README.fr.md) · [English](../en/architecture.md)

L’application utilise uniquement les modules natifs Node.js, sans compilation ni dépendance npm. `Start.cmd` lance un serveur HTTP local. L’interface HTML, CSS et JavaScript propose anglais et français.

| Module            | Responsabilité                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `src/arc.mjs`     | Valider dictionnaires Arc, relations, profils et ordre ; construire le plan sélectionné             |
| `src/server.mjs`  | Détecter et lire la source, authentifier l’API locale, enregistrer les plans, lancer les opérations |
| `src/phi.mjs`     | Trouver le runner externe Phi, transmettre un programme sur stdin, lire les messages de résultat    |
| `src/migrate.mjs` | Appliquer le plan via les fonctions de gestion injectées, journaliser et vérifier                   |
| `ui/`             | Connecter, personnaliser, vérifier le plan, confirmer, reprendre et relire                          |

Les profils sont associés à des identifiants choisis explicitement, sans déduction par nom. Les espaces partageant un profil Arc partagent un profil Phi et un ensemble d’Essentiels. Les profils source distincts ne sont pas fusionnés. Les éléments sont ajoutés à la suite, sans opération destructive.

Chaque création enregistre une intention avant l’envoi, puis l’identifiant renvoyé via un fichier temporaire renommé. Une intention sans identifiant bloque toute nouvelle tentative automatique. Chaque exécution possède un verrou de fichier exclusif pendant l’import ou la vérification ; le serveur n’exécute qu’une opération de navigateur à la fois.

Une empreinte SHA-256 empêche d’appliquer une source détectée automatiquement qui a changé. Un fichier choisi est une copie locale figée. Le journal conserve aussi l’empreinte du plan complet immuable. La reprise utilise les identifiants enregistrés, sans recherche approximative par nom ou URL.

La vérification relit profils, espaces, Essentiels, arborescences de favoris et onglets. Elle contrôle identifiants, associations, titres, URL, hiérarchie et ordre sélectionnés. Elle ne vérifie ni l’ordre des espaces parmi les espaces préexistants, ni l’apparence exacte. Les redirections d’onglets sont signalées.

Le runner externe dépend de la version de Phi. Import fictif réel, relecture immédiate, reprise et vérification après redémarrage en mode dossier de favoris ont réussi dans une instance séparée. Voir le [bilan des vérifications](../VALIDATION.md) et les limites des onglets de session. Le [test d’intégration](testing.md) refuse les canaux de repli pour éviter de cibler silencieusement le navigateur habituel.
