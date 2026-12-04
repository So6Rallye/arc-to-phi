# Troubleshooting and recovery

[Home](../../README.md) · [Français](../fr/troubleshooting.md)

| Problem                                 | What to do                                                                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Launcher closes or says Node is missing | Install Node.js 22+, reopen the terminal and run `npm start` to read the error                                                                                           |
| Local page rejects access               | Open the complete address printed by the current launcher, including the part after `#`                                                                                  |
| Arc source missing or ambiguous         | Choose the actual Windows `StorableSidebar.json` file manually                                                                                                           |
| Unsupported Arc version, item or URL    | Do not edit the file to force acceptance. Report a sanitized issue or use the agent method for review                                                                    |
| Phi runner missing                      | Check the Phi installation or set `PHI_SKILL_PATH`; no Phi code is bundled here                                                                                          |
| Cannot connect or operations refused    | Open Phi, close its dialogs and enable both agent controls under Settings → Developer                                                                                    |
| Essentials require profile scope        | Set pinned-tab scope to Profile in Phi, or deselect Essentials                                                                                                           |
| Profile name exists                     | Explicitly choose that profile or give the new profile a different name                                                                                                  |
| Several windows show the destination    | Keep one window per destination space and resume the same run                                                                                                            |
| Source changed                          | Before the first import, analyze again. For a started run, restore its saved source copy if it was edited; later live Arc changes do not prevent resume or verification. |
| Readback differs                        | Read the local `report.json`; check reordered objects, removed objects and redirected tabs. Do not assume a retry will fix it                                            |

## Interrupted import

Relaunch the app and use **Resume** on the original run. Do not build a new plan to resume. Do not delete `journal.json` or change `plan.json`: their identities are what prevent duplicate creations during ordinary resumption.

If the journal has `pending`, an operation was sent but its identity was not committed. **Automatic resumption is intentionally blocked.** Keep the entire run folder. Compare the pending operation with the actual Phi state locally, preferably with an experienced contributor or local agent. Do not clear the pending entry blindly. Recovery requires identifying and recording the exact created object or proving that the operation never happened; this version has no automatic reconciliation UI.

If `migration.lock` remains after a crash, first ensure no application or runner process is importing that run. Only then remove that run's `migration.lock`, leaving its plan and journal intact. Removing a lock does not resolve an uncertain write.

There is no automatic rollback. Cleanup is a manual operation in Phi. Deleting a profile or folder can remove unrelated data, so identify imported objects before doing it.

## Local report codes

`PROFILE_MISSING`, `SPACE_MISMATCH`, `PIN_MISMATCH` and `BOOKMARK_MISMATCH` indicate a difference in the selected destination objects. `TAB_ORDER_MISMATCH` compares the relative order of imported tabs. `TAB_MISSING_OR_REDIRECTED` means the recorded tab ID or source URL did not match; successful website navigation can redirect to a different URL.

The journal is private. For [Issues](https://github.com/So6Rallye/arc-to-phi/issues), send versions, codes and fictional reproduction steps, not the run folder.

## Expert journal reconciliation

`TAB_SPACE_NOT_OPEN` means the space must be opened before its session tabs can be inspected. `TAB_SESSION_CHANGED` means the original IDs are absent but the expected URL occurrences are present; this is not treated as verified identity, and no new tabs are opened automatically.

Back up the complete run before any manual repair. A pending creation records `kind`, `title`, optional `url`, the destination `table` and `entry`, and the expected identity `record` (profile/space, parent, index or window). Never change `planHash`.

If readback proves the operation was never applied, clear only `pending` and resume the same run. If it was applied, identify the exact object at the recorded destination and position. For `profiles` or `spaces`, set `journal[table][entry]` to its exact profileId or spaceId. For `items`, set that entry to the saved `record` plus `guid` (pin/bookmark/folder) or `tabId` (tab). Then increase `completed` once, clear `pending`, and verify before resuming. Ambiguous matches require expert review; never guess by URL alone. Even a seemingly definite refusal can occur after another helper step, so automatic clearing is not attempted.
