# Arc → Phi

**Move your Arc organization into Phi, on your own terms.**

[Français](README.fr.md) · [Getting started](docs/en/getting-started.md) · [Agent guide](docs/en/agent-guide.md) · [Report a problem](https://github.com/So6Rallye/arc-to-phi/issues)

![Windows](https://img.shields.io/badge/platform-Windows-355e4b) ![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-355e4b) ![MIT license](https://img.shields.io/badge/license-MIT-355e4b)

A local migration assistant with checkboxes for spaces, Essentials, folders, bookmarks and open tabs. Preview the destinations before importing, then verify the result in Phi.

**Phi now includes native Arc migration.** For a standard move, try **Phi menu → More tools → Migrate from Arc…** first. [Phi for Windows 0.10.0](https://github.com/phibrowser/phibrowser-win/releases/tag/v0.10.0) adds reconstruction of Arc profiles, Spaces, pinned tabs, folders and Favorites, plus history, cookies and extensions. You do not need this repository for that workflow. Use this assistant when you want individual item selection, custom destinations, a preview and a local migration journal. Choose one approach for the same content to avoid duplicates.

**Choose your path:** use the graphical app below (**no AI agent required**), or follow the [local-agent guide](docs/en/agent-guide.md) with your own assistant. Both approaches run on the Windows computer where Phi is installed.

![Selecting individual folders, bookmarks and tabs in an example space](docs/assets/customize.png)

## Start here

Tested with **Phi 0.9.0.31 and 0.10.0.33**, Windows 11 x64 and Node.js 22.22.3. Selected imports, immediate verification and reruns passed on both builds; bookmark-folder mode also passed verification after a process restart. Open-tab persistence is not guaranteed. See the [version-by-version results](docs/VALIDATION.md#tested-versions).

You need **Windows**, **Node.js 22 or newer**, **Phi Browser**, and an Arc Windows sidebar file. There are no npm dependencies to install. The application opens in your browser and runs on your computer.

1. Download this repository with **Code → Download ZIP**, then extract it to a writable folder.
2. Open Phi. Under **Settings → Developer**, enable **Allow agents to control Phi** and **Allow agents to operate your Spaces**.
3. If you want Essentials, use **Profile** as the pinned-tab scope in Phi.
4. Double-click **`Start.cmd`**. Keep the console window open.
5. Find your Arc data or select a `StorableSidebar.json` file. Choose destinations and items, review the plan, then confirm **Import to Phi**.

For detailed instructions and recovery, see [Getting started](docs/en/getting-started.md) and [Troubleshooting](docs/en/troubleshooting.md).

**Preview without touching Phi:** run `npm run demo` and open the local address it prints. The demo uses fictional data and disables import.

## The workflow in pictures

The selection above shows a bookmark excluded, a nested link retained, and an ordinary tab selected for storage in a bookmark folder. Your choices are summarized before import.

<details>
<summary>See the start, confirmation and verified-result screens</summary>

**1. Choose an Arc source.** Detect the Windows installation or select a sidebar file, then connect to Phi. This step does not import anything.

![Choosing the Arc sidebar file](docs/assets/start.png)

**2. Review and confirm.** Check profile mappings, destination names and counts. The import button stays disabled until you check the confirmation box.

![Import plan awaiting confirmation, using the same fictional selection](docs/assets/review.png)

**3. Read the verification result.** The app compares the created objects with your plan. This screenshot comes from the same fictional import, actually run and verified in a separate Phi instance.

![Successful verification of the fictional import](docs/assets/verified.png)

</details>

All screenshots use fictional browsing data. For the illustrated instructions, see [Getting started](docs/en/getting-started.md).

## What moves

| Arc                     | Phi                          | Behavior                                                                             |
| ----------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| Profiles                | Profiles                     | Keep distinct profiles separate; explicitly choose an existing profile or create one |
| Spaces                  | Spaces                       | Choose existing destinations or new spaces with your chosen name and theme           |
| Essentials              | Pinned tiles                 | Select individually; shared once per profile                                         |
| Pinned tabs and folders | Bookmarks and folders        | Preserve selected hierarchy, titles and order                                        |
| Ordinary open tabs      | Open tabs or bookmark folder | Choose session tabs or durable saved links                                           |
| Pinned split views      | Bookmark folders             | Preserve the selected links, without split layout                                    |
| Open split views        | Separate open tabs           | Preserve selected links, without split layout                                        |
| Dynamic folders         | Static folders               | Keep selected contents                                                               |

Cookies, passwords, history and extensions are **not** migrated by this tool. Local file links remain links; their files are not copied. Browser themes are Phi presets rather than exact Arc colors. Existing destination spaces retain their names and appearance.

**Complete the migration in Phi:** open the destination space, then **Phi menu → More tools → Import from another browser…**. Select Arc and the matching source entry to import **cookies, browsing history and extensions** with Phi's own importer. If this tool already imported your bookmarks, leave **Bookmarks** off to avoid duplicates. These browsing categories belong to the space's **profile**: spaces sharing a profile share them, so repeat for each distinct destination profile. Follow the [native-import walkthrough](docs/en/phi-native-import.md).

Imported session tabs were not reliably restored after restarting Phi 0.9.0.31 in a clean test instance. Choose **Bookmark folder** when you want to keep those links. See the [validation record](docs/VALIDATION.md).

## How imports behave

- Scanning and planning do not change Phi. Import requires confirmation in the interface.
- Selected objects are appended. Existing bookmarks and Essentials are preserved, including matching links: this is not a deduplicator or a synchronizer.
- Resume an existing run to reuse its recorded identities. Creating a **new plan** creates a separate import and can create duplicates.
- Every confirmed creation is recorded locally. If a browser write is interrupted before its identity is saved, automatic retry stops for manual review.
- Readback compares the result with your selection. Verification is not an automatic rollback, and a separate verification after restarting Phi is recommended.

## Local data

The interface binds to `127.0.0.1`, requires a per-launch access key, and loads no external fonts, scripts or analytics. The app does not upload your browsing data. Opening selected tabs loads their websites; Phi itself may sync according to your settings.

Plans, source copies, destination inventories, journals and reports stay in **`private/runs/`**, excluded from Git. Keep this folder for resuming. Never attach it to a public issue. See [Privacy](docs/en/privacy.md).

## Prefer a local agent?

Follow the [agent guide](docs/en/agent-guide.md) using the common [analyze](prompts/en/01-analyze.txt), [import](prompts/en/02-import.txt) and [verify](prompts/en/03-verify.txt) prompts. Use an agent on the same Windows computer as Phi and read the official skill shipped with your installed version.

## Development

```powershell
npm start         # Real local assistant
npm run demo      # Fictional preview; no Phi connection
npm test          # Parser, planning, migration and HTTP tests
npm run check     # Syntax, local documentation links and publishable-file checks
```

See [Architecture](docs/en/architecture.md), [isolated integration testing](docs/en/testing.md), [Contributing](CONTRIBUTING.md) and the [validation record](docs/VALIDATION.md). Compatibility is based on the installed Phi runner; newer builds may change its management interface.

```text
src/       Arc reader, planner, migration engine, Phi bridge, local server
ui/        English / French interface
prompts/   Agent workflow in English and French
docs/      Setup, recovery, privacy and architecture
examples/  Fictional Arc sidebar
tests/     Stateful browser test double and automated checks
private/   Local data only; never committed
```

## Community

Use [GitHub Issues](https://github.com/So6Rallye/arc-to-phi/issues) for bugs, questions, compatibility reports and suggestions. Include versions and a sanitized description, not your sidebar or journal.

[MIT licensed](LICENSE). Independent community project; not affiliated with or endorsed by Arc, The Browser Company, or Phi Browser. The Phi runner is supplied by Phi and is not redistributed here.
