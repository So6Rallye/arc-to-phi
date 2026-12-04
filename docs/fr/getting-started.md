# Démarrer sur Windows

[Accueil](../../README.fr.md) · [English](../en/getting-started.md)

L’application graphique s’utilise sans Codex, Claude ou autre agent IA. Le [guide avec un agent](agent-guide.md) propose une méthode facultative distincte. Les captures suivent une même sélection fictive, jusqu’à son import réel de test dans une instance Phi séparée.

## 1. Préparer

Installez [Node.js](https://nodejs.org/) 22 ou plus récent et Phi Browser. Conservez une sauvegarde de la barre latérale Arc. Utilisez une copie récente et évitez de modifier Arc pendant la préparation et l’import.

Dans Phi, activez **Settings → Developer → Allow agents to control Phi** et **Allow agents to operate your Spaces**. Pour les Essentiels, la portée des onglets épinglés doit être **Profile**. L’application vérifie ce réglage avant les créations, sans le modifier.

Décompressez le dépôt dans un dossier accessible en écriture. Double-cliquez sur `Start.cmd`, ou lancez `npm start` dans PowerShell depuis ce dossier. Aucune commande `npm install` n’est nécessaire. Gardez la console ouverte et ouvrez l’adresse locale affichée. Elle contient une clé d’accès ; la même adresse sans clé peut échouer dans une autre session de navigateur.

## 2. Analyser Arc

**Rechercher mes données Arc** détecte la barre latérale de l’installation Windows Store :

```text
%LOCALAPPDATA%\Packages\TheBrowserCompany.Arc_*\LocalCache\Local\Arc\StorableSidebar.json
```

Si plusieurs sources existent ou si aucune n’est trouvée, utilisez le sélecteur de fichier. Chaque plan utilise une copie locale figée. Avec la détection automatique, le fichier original est aussi vérifié avant le premier import. Une fois l’exécution commencée, reprise et vérification utilisent la copie, même si Arc change ou est désinstallé. Fermez Arc avant l’analyse pour stabiliser la source initiale.

L’application se connecte à Phi en lecture seule pour proposer les destinations. En cas d’échec, consultez le [dépannage](troubleshooting.md), puis cliquez sur **Se connecter à Phi**. L’analyse et la connexion ne réalisent aucun import.

![Choix de la source et prérequis Phi](../assets/start.fr.png)

## 3. Personnaliser

- Pour chaque profil Arc, créez un profil au nom distinct ou choisissez explicitement un profil Phi existant. Deux profils Arc distincts ne peuvent pas être fusionnés dans une même destination.
- Dépliez **Essentiels** pour choisir chaque tuile. Ils sont partagés par les espaces du même profil et importés une seule fois.
- Sélectionnez les espaces, le nom et le thème des nouveaux espaces, ou une destination existante. Celle-ci doit appartenir au bon profil et conservera son nom et son apparence.
- Dépliez **Favoris** et **Onglets ouverts** pour choisir dossiers et liens. Cocher un dossier coche ses descendants ; sélectionner un lien imbriqué conserve ses dossiers parents.
- Dans **Onglets ouverts**, choisissez si les liens sélectionnés deviennent un **dossier de favoris** (destination par défaut, conservée après redémarrage) ou de vrais **onglets ouverts**. La restauration des onglets de session a été peu fiable sur le build testé, même avec Restore last session activé.
- Les onglets ordinaires sont **décochés par défaut**. Leur ouverture charge les sites et peut changer l’espace affiché dans Phi. Gardez une fenêtre par espace de destination et au moins une fenêtre Phi visible.

Cette version crée les nouveaux espaces dans l’ordre Arc. Elle ne réordonne pas les espaces Phi existants et ne propose pas de glisser-déposer. Les favoris et Essentiels sont ajoutés après le contenu existant, sans recherche de liens correspondants ni dédoublonnage.

![Un espace fictif avec un favori décoché et un onglet sélectionné pour être conservé dans les favoris](../assets/customize.fr.png)

Dans cet exemple, **Documentation** est décoché, **Getting started** reste dans ses dossiers parents et **Today** est conservé comme favori plutôt qu’ouvert. Les noms des nouvelles destinations sont modifiables avant de vérifier le plan.

## 4. Vérifier et importer

Cliquez sur **Vérifier le plan**. Vérifiez destinations, associations aux profils et quantités. Cochez la confirmation, puis **Importer dans Phi**.

![La sélection et les destinations en attente de confirmation](../assets/review.fr.png)

Gardez Phi, l’application et sa console ouverts, sans modifier les destinations. Les créations confirmées sont inscrites dans `private/runs/<identifiant>/journal.json`. Une écriture interrompue sans identifiant enregistré bloque la reprise automatique pour éviter les doublons.

L’application relit les objets dans Phi et n’annonce la réussite que si la comparaison correspond au plan. Un onglet redirigé peut être signalé comme différent même s’il a chargé. La vérification contrôle identifiants, URL et ordre ; elle ne prouve ni les connexions aux sites, ni l’exactitude des couleurs, ni la persistance future du navigateur.

![Le même import fictif après vérification réelle réussie](../assets/verified.fr.png)

## 5. Vérifier ou reprendre

Après redémarrage de Phi, relancez l’application et utilisez **Vérifier** dans **Imports précédents**. **Reprendre** continue une exécution incomplète. Un plan préparé mais jamais confirmé ne propose ni reprise ni vérification. Conservez `private/runs/` : supprimer le journal retire les identifiants nécessaires à la reprise. Les identifiants d’onglets peuvent changer entre sessions Phi ; leur contrôle par identité n’est fiable que dans la même session. Le mode dossier de favoris est recommandé pour une conservation durable.

Un nouveau plan est un nouvel import et peut créer des doublons. Consultez le [dépannage](troubleshooting.md) pour les verrous, sources modifiées et écritures incertaines.

Gardez le dossier de travail au même emplacement absolu tant que ses exécutions restent utiles. Chaque nouveau plan conserve une copie source locale ; les plans inutilisés ne sont pas supprimés automatiquement.

## 6. Compléter l’import des données dans Phi

Pour les cookies, l’historique et les extensions, utilisez [l’importeur natif de Phi](phi-native-import.md) depuis l’espace de destination. Laissez Favoris désactivé s’ils ont déjà été reconstruits ici. Répétez pour chaque profil de destination distinct ; les espaces d’un même profil partagent ces données.

## Configuration facultative

`PHI_SKILL_PATH` peut pointer vers le dossier du skill de votre installation Phi, contenant `scripts/runner.mjs`. `ARC_PHI_PORT` fixe le port local ; sinon, un port libre est attribué.

```powershell
$env:PHI_SKILL_PATH = 'D:\Apps\Phi\resources\phi-browser-skill'
npm start
```

Le runner est recherché dans l’installation Phi, puis dans le dossier standard du skill Codex. Il n’est pas inclus dans le dépôt. Aucun agent local n’est nécessaire pour utiliser l’interface graphique.
