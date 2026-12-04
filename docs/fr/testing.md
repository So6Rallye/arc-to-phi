# Tester dans une instance Phi séparée

[Accueil](../../README.fr.md) · [English](../en/testing.md)

`npm test` utilise un navigateur simulé avec état. Pour tester réellement, créez un **nouveau dossier de données Phi vide**, sans copier un profil connecté. Il s’agit d’une isolation des données sous le même compte Windows, pas d’une machine virtuelle. Ne connectez aucun compte et n’activez pas la synchronisation dans cette instance.

1. Lancez Phi avec `--user-data-dir="<chemin absolu du dossier de test vide>"`. Conservez ce dossier sous `private/`, avec un nom clair.
2. Dans cette instance distincte, activez les deux contrôles d’agent dans Settings → Developer et la portée Profile des Essentiels. Ne modifiez pas les réglages de votre Phi habituel.
3. Configurez le terminal de test :

```powershell
$env:PHI_USER_DATA_DIR = Join-Path (Get-Location) 'private\phi-sandbox\user-data'
$env:LOCALAPPDATA = Join-Path (Get-Location) 'private\phi-sandbox\local-app-data'
$env:PHI_NO_LAUNCH = '1'
$env:ARC_PHI_ISOLATED = '1'
node scripts/phi-smoke.mjs
```

Le lancement de Phi et `PHI_USER_DATA_DIR` doivent viser **le même dossier absolu**. La valeur alternative de `LOCALAPPDATA` exclut les emplacements habituels uniquement dans ce terminal. Le contrôle exige un seul canal annoncé, correspondant au dossier de test, sinon aucune opération n’est effectuée. Le lancement automatique est désactivé. Une instance historique dans `C:\phi-fx-test`, si elle existe, provoquera un refus du test.

Le test importe des données fictives dans de nouveaux profils et espaces, reprend la même exécution et vérifie que le nombre de créations n’augmente pas. Par défaut, les onglets ordinaires sont enregistrés dans des dossiers de favoris. L’API HTTP, le runner, le moteur et la relecture réelle sont exercés. Le clic de confirmation visuel n’est pas automatisé.

Après redémarrage **uniquement de l’instance de test** :

```powershell
node scripts/phi-smoke.mjs --verify
```

`--open-tabs` sur un nouveau test choisit des onglets de session. Avec Phi 0.9.0.31, l’import immédiat a réussi, mais la restauration de ces onglets après redémarrage n’a pas été fiable dans l’instance neuve, même avec Restore last session activé. L’importeur ne garantit donc pas cette restauration.

Les fichiers restent dans `private/integration/`. Conservez-les pour diagnostic ou supprimez-les après arrêt de l’instance de test. Le nettoyage des objets Phi n’est pas automatique. Pour redémarrer, identifiez le processus de test par son argument `--user-data-dir` ; ne terminez jamais tous les processus portant le nom Phi.
