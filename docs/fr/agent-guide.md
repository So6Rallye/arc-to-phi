# Migrer avec un agent local

[Accueil](../../README.fr.md) · [English](../en/agent-guide.md)

Cette méthode est une alternative à l’interface graphique. Utilisez un agent local capable de lire des fichiers et d’exécuter des commandes sur le **même ordinateur Windows que Phi**. La méthode est commune aux agents ; leur configuration dépend de l’agent et de la version de Phi.

## Préparer

1. Dans Phi, activez **Settings → Developer → Allow agents to control Phi** et **Allow agents to operate your Spaces**.
2. Utilisez **Add skill to…** pour installer le skill officiel dans votre agent si celui-ci est proposé. Sinon, suivez les instructions de Phi pour cet agent.
3. Vérifiez Node.js 22+ et les accès de l’agent à la barre latérale Arc et au transport local de Phi.
4. Créez un dossier de travail vide. Ne réutilisez pas les fichiers d’exécution de l’interface graphique comme journal pour l’agent.

L’agent doit lire `SKILL.md`, `references/install.md`, `references/management.md` et les sections utiles de `references/verbs.md` du skill installé. Ne supposez pas une API identique selon les versions de Phi. Un agent uniquement hébergé dans le cloud ne peut pas accéder directement au transport Windows local.

## Trois prompts

Utilisez les prompts complets dans cet ordre :

1. **[Analyser sans modification](../../prompts/fr/01-analyze.txt).** Détecter la source, lire les associations réelles aux profils et préparer un plan privé. Résoudre les destinations ambiguës avant de poursuivre.
2. **[Appliquer le plan vérifié](../../prompts/fr/02-import.txt).** Adaptez l’autorisation du prompt à votre sélection avant de l’envoyer. L’agent journalise les identifiants, conserve les données existantes et relit le résultat. Il peut proposer un petit test avant la migration.
3. **[Vérifier après redémarrage](../../prompts/fr/03-verify.txt).** Redémarrez Phi vous-même, puis demandez une comparaison en lecture seule. Gardez le dossier et le journal en cas de reprise.

Ces prompts demandent à l’agent de préparer une migration adaptée à l’installation réelle. Ils ne signifient pas que chaque agent ou build Phi a été testé. Ses scripts peuvent différer de l’importeur graphique, notamment pour les vues partagées et la réutilisation des destinations, à décider dans le plan.

## Périmètre et reprise

Conservez les profils source distincts, y compris lorsque plusieurs espaces partagent un même profil. Ne déduisez pas les identifiants d’un nom de répertoire Chromium. Ne copiez pas les bases Chromium brutes et ne contournez aucun refus de permission. Une suppression demande une intention séparée de l’utilisateur et peut être indisponible via l’API agent de Phi.

Cookies, mots de passe, historique et extensions sont exclus de ce workflow avec un agent. Pour les cookies, l’historique et les extensions, suivez la [procédure d’import natif de Phi](phi-native-import.md) depuis le bon espace de destination. Son profil reçoit ces données ; répétez une fois par profil distinct et laissez les favoris désactivés s’ils sont déjà reconstruits. La vérification de la barre latérale ne contrôle pas la réussite de cet import natif.

Gardez données de navigation, plans, captures, journaux et rapports dans un dossier privé ignoré par Git. Ne les joignez jamais aux issues. Voir [Confidentialité](privacy.md) et [Dépannage](troubleshooting.md).

Le skill installé de Phi fait référence pour les opérations disponibles ; il n’est pas redistribué ici.
