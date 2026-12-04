# Confidentialité

[Accueil](../../README.fr.md) · [English](../en/privacy.md)

L’application lit la barre latérale Arc Windows choisie et les listes de profils et espaces Phi. L’import passe par le runner officiel installé. Aucun cookie, mot de passe, historique ou extension n’est lu ou transféré.

Le serveur écoute uniquement sur `127.0.0.1`. Les appels à l’API nécessitent une clé aléatoire créée au lancement. Elle est transmise dans le fragment initial de l’adresse, puis conservée dans le stockage de session de l’onglet et retirée de l’adresse visible. Les en-têtes Host et Origin sont également vérifiés. Ne partagez pas l’adresse de lancement tant que l’application fonctionne.

L’interface ne contient ni ressource distante, ni suivi d’audience, ni recherche de mise à jour. Aucun composant de l’application n’envoie vos données à un serveur. Phi peut synchroniser selon ses réglages et les onglets ouverts contactent leurs sites. Le navigateur peut conserver la clé de lancement jusqu’à la fin de la session de l’onglet.

Un plan réel crée `private/runs/<identifiant>/` avec :

- `source.json` : copie source Arc avec les données de navigation.
- `plan.json` : URL, titres, associations aux profils, chemin et empreinte source.
- `phi-before.json` : inventaire initial des profils et espaces, sans sauvegarde complète du navigateur.
- `journal.json` : identifiants des créations confirmées et opération incertaine éventuelle.
- `report.json` : état de la relecture et codes d’erreur.

Ce dossier est ignoré par Git et n’est jamais servi par le serveur HTTP. La console affiche l’adresse de lancement, sans contenu de navigation. Les erreurs brutes du runner sont remplacées par des messages généraux.

Conservez les exécutions tant que vous avez besoin de reprendre et vérifier. Aucune expiration automatique n’est prévue. Vous pouvez ensuite supprimer manuellement un dossier d’exécution, application arrêtée, en conservant une autre sauvegarde si nécessaire. Cela ne supprime pas les objets déjà importés dans Phi.

Ne publiez jamais fichier Arc, journal, jeton ou capture contenant des liens privés dans une issue. Les exemples et captures du dépôt sont entièrement fictifs.
