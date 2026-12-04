# Compléter la migration avec l’importeur natif de Phi

[Accueil](../../README.fr.md) · [English](../en/phi-native-import.md)

**Pour une migration classique avec Phi Windows 0.10.0 ou plus récent, commencez plutôt par Plus d’outils → Migrer depuis Arc…** Les [notes de version 0.10.0](https://github.com/phibrowser/phibrowser-win/releases/tag/v0.10.0) décrivent une migration native qui recrée l’organisation Arc et importe les données de navigation ensemble. Les instructions ci-dessous concernent le cas où vous avez choisi l’assistant sélectif de ce dépôt et souhaitez compléter ses destinations existantes. Ne lancez pas les deux migrations complètes pour le même contenu.

L’assistant Arc → Phi reconstruit les espaces, Essentiels et favoris sélectionnés. L’importeur de navigateur intégré à Phi sert ensuite à transférer les cookies, l’historique de navigation et les extensions. Le menu et les catégories ci-dessous existent dans le build Windows utilisé pour ce guide ; les options peuvent varier selon la version.

Cette étape se fait manuellement dans Phi, sans utiliser l’application d’assistance ni un agent IA.

## Choisir la destination avant d’importer

Ouvrez d’abord **l’espace de destination dans Phi**. Son **profil associé** reçoit les cookies, l’historique et les extensions. Il ne s’agit pas de copies indépendantes pour chaque espace : deux espaces utilisant le même profil partagent ces données.

Par exemple, si Personal et Reading partagent un profil, importez ces catégories une seule fois pour ce profil. Un espace Work utilisant un autre profil nécessite un import séparé depuis la source Arc correspondante. Appuyez-vous sur les associations du plan de migration vérifié.

## Importer depuis Arc

1. Activez le bon espace de destination dans Phi.
2. Ouvrez **menu Phi → Plus d’outils → Importer depuis un autre navigateur…**.
3. Choisissez **Arc**, puis la source Arc correspondante dans sa liste déroulante. Vérifiez la source et la destination ; un nom d’affichage identique ne suffit pas à établir une correspondance entre profils.
4. Quittez Arc lorsque Phi le demande, avant de lancer l’import.
5. Sélectionnez les catégories voulues :

   | Option native            | Après utilisation de l’assistant Arc → Phi           |
   | ------------------------ | ---------------------------------------------------- |
   | Favoris                  | Laisser désactivé si l’assistant les a déjà importés |
   | Historique de navigation | Activer si vous souhaitez le transférer              |
   | Cookies                  | Activer si vous souhaitez les transférer             |
   | Extensions               | Activer si vous souhaitez que Phi les importe        |

6. Suivez la confirmation de Phi, puis contrôlez le résultat dans ce profil de destination. Recommencez pour chaque **profil distinct**, en adaptant la source Arc.

## Garder les deux étapes distinctes

Réimporter les favoris avec Phi après la reconstruction de la barre latérale peut créer des doublons. L’assistant n’effectue, ne journalise et ne vérifie pas cet import natif. Sa vérification réussie concerne ses propres objets sélectionnés, pas les connexions aux sites, l’historique ou le fonctionnement des extensions.

Ne sélectionnez que les catégories proposées par votre version de Phi. Ce guide ne revendique pas le transfert des mots de passe et ne garantit pas que les cookies rétablissent toutes les connexions. Si une catégorie manque, utilisez les possibilités prises en charge par cette version plutôt que de copier des bases de navigateur.
