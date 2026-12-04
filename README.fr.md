# Arc → Phi

**Retrouvez votre organisation Arc dans Phi, avec un import au choix.**

[English](README.md) · [Démarrer](docs/fr/getting-started.md) · [Guide avec un agent](docs/fr/agent-guide.md) · [Signaler un problème](https://github.com/So6Rallye/arc-to-phi/issues)

![Windows](https://img.shields.io/badge/plateforme-Windows-355e4b) ![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-355e4b) ![Licence MIT](https://img.shields.io/badge/licence-MIT-355e4b)

Un assistant local avec des cases à cocher pour les espaces, Essentiels, dossiers, favoris et onglets. Vérifiez les destinations avant l’import, puis contrôlez le résultat dans Phi.

**Phi propose désormais une migration Arc native.** Pour un transfert classique, essayez d’abord **menu Phi → Plus d’outils → Migrer depuis Arc…**. [Phi pour Windows 0.10.0](https://github.com/phibrowser/phibrowser-win/releases/tag/v0.10.0) ajoute la reconstruction des profils, espaces, onglets épinglés, dossiers et favoris Arc, ainsi que l’historique, les cookies et les extensions. Ce dépôt n’est pas nécessaire pour ce parcours. Cet assistant reste une alternative pour sélectionner les éléments individuellement, personnaliser les destinations, prévisualiser le plan et conserver un journal local. Choisissez une seule méthode pour un même contenu afin d’éviter les doublons.

**Choisissez votre méthode :** utilisez l’application graphique ci-dessous (**aucun agent IA nécessaire**), ou suivez le [guide avec un agent local](docs/fr/agent-guide.md). Les deux méthodes fonctionnent sur le même ordinateur Windows que Phi.

![Sélection individuelle de dossiers, favoris et onglets dans un espace fictif](docs/assets/customize.fr.png)

## Démarrer

Testé avec **Phi 0.9.0.31 et 0.10.0.33**, Windows 11 x64 et Node.js 22.22.3. Import sélectionné, vérification immédiate et reprise réussis sur les deux builds ; le mode dossiers de favoris a aussi passé la vérification après redémarrage du processus. La persistance des onglets ouverts n’est pas garantie. Voir les [résultats par version](docs/VALIDATION.md#tested-versions).

Prérequis : **Windows**, **Node.js 22 ou plus récent**, **Phi Browser** et une barre latérale Arc Windows. Aucune dépendance npm à installer. L’interface s’ouvre dans votre navigateur et fonctionne sur votre ordinateur.

1. Téléchargez le dépôt via **Code → Download ZIP**, puis décompressez-le dans un dossier accessible en écriture.
2. Ouvrez Phi. Dans **Settings → Developer**, activez **Allow agents to control Phi** et **Allow agents to operate your Spaces**.
3. Pour les Essentiels, choisissez la portée **Profile** des onglets épinglés dans Phi.
4. Double-cliquez sur **`Start.cmd`**. Gardez la console ouverte.
5. Recherchez vos données Arc ou sélectionnez `StorableSidebar.json`. Choisissez les destinations et les éléments, vérifiez le plan, puis confirmez **Importer dans Phi**.

Consultez le [guide de démarrage](docs/fr/getting-started.md) et le [dépannage](docs/fr/troubleshooting.md) pour les détails et la reprise.

**Essayer sans modifier Phi :** lancez `npm run demo` et ouvrez l’adresse locale affichée. La démo utilise des données fictives et désactive l’import.

## Le parcours en images

La sélection ci-dessus montre un favori décoché, un lien imbriqué conservé et un onglet ordinaire sélectionné pour être enregistré dans un dossier de favoris. Vos choix sont résumés avant l’import.

<details>
<summary>Voir les écrans de démarrage, de confirmation et de résultat vérifié</summary>

**1. Choisir la source Arc.** Détectez l’installation Windows ou choisissez un fichier de barre latérale, puis connectez Phi. Cette étape ne réalise aucun import.

![Choix du fichier de barre latérale Arc](docs/assets/start.fr.png)

**2. Vérifier et confirmer.** Contrôlez les profils, les noms de destination et les quantités. Le bouton d’import reste désactivé tant que la confirmation n’est pas cochée.

![Plan de la même sélection fictive, en attente de confirmation](docs/assets/review.fr.png)

**3. Lire le résultat de la vérification.** L’application compare les objets créés au plan. Cette capture provient du même import fictif, réellement exécuté et vérifié dans une instance Phi séparée.

![Vérification réussie de l’import fictif](docs/assets/verified.fr.png)

</details>

Toutes les captures utilisent des données de navigation fictives. Les étapes illustrées sont dans le [guide de démarrage](docs/fr/getting-started.md).

## Ce qui est transféré

| Arc                        | Phi                           | Comportement                                                                                |
| -------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------- |
| Profils                    | Profils                       | Profils distincts conservés ; destination existante choisie explicitement ou nouveau profil |
| Espaces                    | Espaces                       | Destination existante ou nouvel espace avec nom et thème au choix                           |
| Essentiels                 | Tuiles épinglées              | Sélection individuelle ; partagés une seule fois par profil                                 |
| Épingles et dossiers       | Favoris et dossiers           | Hiérarchie, titres et ordre sélectionnés conservés                                          |
| Onglets ordinaires ouverts | Onglets ou dossier de favoris | Onglets de session ou liens conservés durablement au choix                                  |
| Favoris en vue partagée    | Dossiers de favoris           | Liens sélectionnés conservés, sans disposition en volets                                    |
| Vues partagées ouvertes    | Onglets séparés               | Liens sélectionnés conservés, sans disposition en volets                                    |
| Dossiers dynamiques        | Dossiers statiques            | Contenu sélectionné conservé                                                                |

Les cookies, mots de passe, historique et extensions **ne sont pas transférés par notre outil**. Les liens vers des fichiers locaux restent des liens ; les fichiers ne sont pas copiés. Les thèmes sont des préréglages Phi. Les espaces de destination existants conservent leurs noms et leur apparence.

**Complétez la migration dans Phi :** ouvrez l’espace de destination, puis **menu Phi → Plus d’outils → Importer depuis un autre navigateur…**. Sélectionnez Arc et la source correspondante pour importer **cookies, historique de navigation et extensions** avec l’importeur de Phi. Si notre outil a déjà importé les favoris, laissez **Favoris** désactivé pour éviter les doublons. Ces données dépendent du **profil** associé à l’espace : les espaces partageant un profil les partagent aussi. Répétez donc pour chaque profil de destination distinct. Voir la [procédure d’import natif](docs/fr/phi-native-import.md).

La restauration des onglets importés après redémarrage n’a pas été fiable avec Phi 0.9.0.31 dans une instance neuve. Choisissez **Dossier de favoris** pour conserver ces liens. Voir le [bilan des vérifications](docs/VALIDATION.md).

## Fonctionnement des imports

- L’analyse et le plan ne modifient pas Phi. L’import demande une confirmation dans l’interface.
- Les éléments choisis sont ajoutés à la suite. Les favoris et Essentiels existants sont conservés, même si les liens correspondent. Ce n’est ni un dédoublonneur ni une synchronisation.
- Reprenez une exécution existante pour réutiliser ses identifiants. Un **nouveau plan** crée un import indépendant et peut produire des doublons.
- Chaque création confirmée est journalisée. Si une interruption empêche d’enregistrer son identifiant, la reprise automatique s’arrête pour examen manuel.
- La relecture compare le résultat à votre sélection. Elle n’annule pas l’import. Une vérification supplémentaire après redémarrage de Phi est recommandée.

## Données locales

L’application écoute sur `127.0.0.1` avec une clé d’accès différente à chaque lancement. Elle n’utilise ni scripts externes, ni polices distantes, ni suivi d’audience. Elle n’envoie pas vos données de navigation à un serveur. Les onglets ouverts chargent leurs sites ; Phi peut synchroniser selon ses propres réglages.

Copies source, plans, inventaires de destination, journaux et rapports restent dans **`private/runs/`**, exclu de Git. Conservez ce dossier pour la reprise et ne le joignez jamais à une issue publique. Voir [Confidentialité](docs/fr/privacy.md).

## Avec votre agent local

Suivez le [guide avec un agent](docs/fr/agent-guide.md) et utilisez les prompts [analyser](prompts/fr/01-analyze.txt), [importer](prompts/fr/02-import.txt) et [vérifier](prompts/fr/03-verify.txt). L’agent doit fonctionner sur le même Windows que Phi et lire le skill officiel livré avec la version installée.

## Développement

```powershell
npm start         # Assistant local réel
npm run demo      # Aperçu fictif, sans connexion à Phi
npm test          # Tests de lecture, planification, migration et API locale
npm run check     # Syntaxe, liens locaux et fichiers destinés à la publication
```

Voir [Architecture](docs/fr/architecture.md), [tests dans une instance séparée](docs/fr/testing.md), [Contribuer](CONTRIBUTING.md) et le [bilan des vérifications](docs/VALIDATION.md). La compatibilité dépend du runner fourni par Phi ; une mise à jour peut modifier cette interface.

Les dossiers `src/` et `ui/` contiennent le programme ; `prompts/` et `docs/`, les guides bilingues ; `examples/` et `tests/`, les exemples fictifs et les tests. `private/` contient exclusivement des données locales non publiées.

## Communauté

Centralisez bugs, questions, retours de compatibilité et suggestions dans les [issues GitHub](https://github.com/So6Rallye/arc-to-phi/issues). Indiquez les versions et une description anonymisée, sans votre barre latérale ni votre journal.

[Licence MIT](LICENSE). Projet communautaire indépendant, sans affiliation avec Arc, The Browser Company ou Phi Browser. Le runner Phi est fourni par Phi et n’est pas redistribué ici.
