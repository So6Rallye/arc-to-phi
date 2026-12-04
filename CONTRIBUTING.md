# Contributing

English and French contributions are welcome. Use [Issues](https://github.com/So6Rallye/arc-to-phi/issues) for questions, bugs, suggestions and compatibility reports.

## Before opening an issue

Include Windows, Phi and Node versions, what you selected, what you expected, and a sanitized error description. Do not upload real Arc files, browser tokens, run folders, journals or screenshots containing private URLs. Reproduce with `examples/arc-sidebar.json` where possible.

## Development

Use Node.js 22 or newer. No dependency installation is required.

```powershell
npm run demo
npm test
npm run check
```

Keep changes focused. Explain the behavior change and validation in your pull request. Update English and French copy together. Use fictional `example.com` URLs in fixtures. Add meaningful tests for parsing, destination mapping, mutation and recovery changes.

Browser writes must use the installed Phi runner. Never read credentials, patch Phi databases, bypass capability refusals, automatically delete user data, or infer profile mappings from Chromium directory names. Preserve distinct source profiles, user-selected hierarchy and intentional repeated URLs.

Resume operates on the original immutable plan and journal. An uncertain mutation must stop, never trigger a blind retry. Review the [architecture](docs/en/architecture.md) before changing this behavior.

## Publishing

Run the checks, inspect the staged file list, and review the [validation record](docs/VALIDATION.md). Only publish after the repository owner approves the prepared content. Treat the Phi runner as an external prerequisite, not vendored code.

Contributions are provided under this repository's MIT license. Be respectful, provide reproducible reports, and keep personal information out of public discussions.

## Français

Les contributions en français sont acceptées. Centralisez les échanges dans les issues, fournissez les versions et une reproduction anonymisée. Ne publiez aucun fichier de navigation réel, journal, jeton ou capture privée. Maintenez les deux langues et lancez les tests avant une pull request.
