# Validation record

Prepared on 2026-12-04. This record distinguishes actual checks from planned validation.

Final automated suite: **37 tests passed**. See the [independent Opus review](REVIEW.md) for findings and corrections.

## Checked

- Automated parser tests: source order, shared/distinct profiles, hierarchy, invalid JSON/version, broken references, cycles and active URL rejection.
- Planning tests: partial nested selection, counts, destination profile constraints and unknown item rejection.
- Stateful browser test double: full selected import, preserving pre-existing objects, rerun without new creations, verification without browser writes, source changes, scope refusals, destination removal, uncertain-write blocking and modified-URL detection.
- HTTP tests: local authentication, Origin rejection, private file exclusion, demo isolation, saved-plan boundary and job result handling.
- Read-only compatibility: real Windows Arc sidebar parsed; official installed Phi runner returned live profile and space lists.
- Visual preview in Phi using only the fictional example: source selection, customization, review, disabled demo import, and English/French switching.
- Real integration on Windows with Phi **0.9.0.31** and Node **22.22.3**, using a new `--user-data-dir`, a separate control pipe, no account connection and strict fallback rejection.
- HTTP import of 2 new profiles, 3 spaces, 3 Essentials, 9 bookmarks, 6 folders and 3 open tabs: immediate readback passed; repeating the same run created no additional objects.
- A separate import saving ordinary tabs in bookmark folders: 2 new profiles, 3 spaces, 3 Essentials, 12 bookmarks, 9 folders and no opened tabs. Import, repeat and immediate readback passed.
- Ordinary imported tabs were not reliably restored after restart, both with Restore last session initially off and after enabling it in the test instance. The UI offers bookmark-folder storage as the durable alternative.
- The live test exposed an initial-navigation race: a newly created tab can briefly report a blank URL. Verification now waits briefly for that state to settle; a regression test covers it.
- Bookmark-folder mode verified after restarting only the separate Phi process: no differences in profiles, spaces, Essentials, bookmarks, hierarchy or order. The expected 2 profiles, 3 spaces, 3 Essentials, 12 bookmarks and 9 folders remained.
- The open-tab limitation was checked against actual URL lists, not solely runtime tab identities: the inspected restored test spaces contained blank/new-tab entries instead of the expected imported URLs. Runtime tab identities can also change after restart, so identity-only open-tab verification is scoped to the same Phi session.
- Illustrated documentation captured from a complete fictional UI run: exclude one bookmark, select one ordinary tab for bookmark-folder storage, rename destinations, confirm through the interface and read back the result. The plan and successful result agree: 2 new profiles, 3 spaces, 3 Essentials, 9 bookmarks and 7 folders (24 created objects). English and French images show this same selection; no personal browsing data is used.

## Not yet checked

- Other Phi builds and Windows installations beyond the isolated local integration environment. Real migration remains Windows only.

## Published repository checks

The [first public GitHub Actions run](https://github.com/So6Rallye/arc-to-phi/actions/runs/47318304237) passed all four configurations: Windows and Ubuntu, each with Node.js 22 and 24. Every configuration ran the 37 automated tests and static checks. This validates the automated suite across those environments, not real Phi migration on Linux.

The earlier personal migration is not used as proof for these results. The integration used fictional data and the new application code. It exercised the HTTP routes and runner rather than automating the confirmation button. Test run files remain private.

## Français

L’import réel a été contrôlé dans une instance Phi séparée avec des données fictives. Import immédiat, relecture et reprise sans créations supplémentaires ont réussi. Les onglets de session ne sont pas restaurés de façon fiable après redémarrage sur le build testé ; l’application permet de conserver leurs liens dans des dossiers de favoris. Après publication, les 37 tests automatisés et les contrôles statiques ont réussi sur Windows et Ubuntu, avec Node.js 22 et 24. La migration réelle reste réservée à Windows.
