# Getting started on Windows

[Home](../../README.md) · [Français](../fr/getting-started.md)

You can use the graphical application without Codex, Claude or another AI agent. The [agent guide](agent-guide.md) is a separate optional method. The images below follow one fictional selection all the way through an actual test import in a separate Phi instance.

## 1. Prepare

Install [Node.js](https://nodejs.org/) 22 or newer and Phi Browser. Keep an Arc sidebar backup before migrating. Use a fresh copy of the sidebar and avoid changing Arc while preparing or importing a plan.

In Phi, open **Settings → Developer** and enable both **Allow agents to control Phi** and **Allow agents to operate your Spaces**. To import Essentials, the pinned-tab scope must be **Profile**. The app checks this before creating objects and will not change this preference for you.

Extract the repository into a folder where you can write files. Double-click `Start.cmd`, or run `npm start` in PowerShell from that folder. There is no `npm install` step. Keep the console window open and open the local address it prints. The launcher's address includes an access key; reopening just the address without it may fail in a different browser session.

## 2. Analyze Arc

Choose **Find my Arc data** to discover the Windows Store Arc sidebar under:

```text
%LOCALAPPDATA%\Packages\TheBrowserCompany.Arc_*\LocalCache\Local\Arc\StorableSidebar.json
```

If the source is missing or ambiguous, use the file picker. Every plan uses a saved local source copy. With automatic discovery, the original Arc file is also checked before the first import starts. Once a run has started, resume and verification use the saved copy, even if Arc later changes or is uninstalled. Close Arc before scanning to keep the initial source stable.

The app connects to Phi in read-only mode to list possible destinations. If this fails, follow [Troubleshooting](troubleshooting.md), then choose **Connect to Phi**. Scanning and connecting do not import anything.

![Source selection and Phi prerequisites](../assets/start.png)

## 3. Customize

- For each Arc profile, choose **Create a new profile**, or explicitly select an existing Phi profile. Choose unique names for new profiles. Distinct Arc profiles cannot share a Phi destination profile.
- Expand **Essentials** to select tiles individually. Essentials are shared by all spaces using that profile, and are imported once.
- Select spaces, choose new names and Phi themes, or choose existing destination spaces. Existing spaces must belong to the selected destination profile and are not renamed or restyled.
- Expand **Bookmarks** and **Open tabs** to select folders or individual links. Selecting a folder selects its descendants; selecting a nested link keeps its ancestor folders.
- Under **Open tabs**, choose whether selected links become a **bookmark folder** (the default destination, retained after restart) or actual **open tabs**. Session-tab restoration was unreliable on the tested Phi build, even with Restore last session enabled.
- Ordinary open tabs are **off by default**. Opening them loads their sites and may switch the visible Phi space. Keep one Phi window per destination space and at least one visible Phi window.

The first version uses Arc's space order when creating new spaces. It does not reorder existing Phi spaces or offer drag-and-drop ordering. Bookmarks and Essentials are appended after existing content. It does not match or deduplicate pre-existing links.

![An example space with one bookmark excluded and one ordinary tab selected for bookmark-folder storage](../assets/customize.png)

In this example, **Documentation** is unchecked, **Getting started** remains inside its parent folders, and **Today** is saved as a bookmark rather than opened. New destination names can be changed before reviewing.

## 4. Review and import

Choose **Review import**. Check destination names, profile associations and counts. Check the confirmation box, then choose **Import to Phi**.

![The selected items and destinations awaiting confirmation](../assets/review.png)

Keep Phi, the application and its console open. Do not edit the destination spaces during import. Each confirmed creation is saved in `private/runs/<run-id>/journal.json`. An interrupted write without a recorded identity blocks automatic resumption to prevent duplicates.

The app reads the imported objects back and reports success only if they match the plan. Open tabs that redirect can be reported as different even if they loaded successfully. The check confirms selected object identities, URLs and ordering; it does not confirm website sign-ins, exact visual colors or future browser persistence.

![The same fictional import after successful live verification](../assets/verified.png)

## 5. Verify or resume

After restarting Phi, run the launcher again and use **Verify** under **Previous imports**. Use **Resume** for an incomplete run. Prepared plans that have never been confirmed have no resume/verify controls. Keep `private/runs/`: deleting a journal removes the identities needed to resume. Open-tab identities may change between Phi sessions, so their identity check is reliable only in the same session; the durable bookmark-folder alternative is recommended.

Creating a new plan is a new import and may create duplicate objects. It is not a way to resume. See the [recovery instructions](troubleshooting.md) for stale locks, changed sources and uncertain writes.

Keep the working folder at the same absolute location while you need its run data. Preparing another plan creates another local source copy; unused plans are not removed automatically.

## 6. Complete browsing-data import in Phi

For cookies, browsing history and extensions, use [Phi's native importer](phi-native-import.md) from the destination space. Leave Bookmarks off if they were already reconstructed here. Repeat for each distinct destination profile; spaces sharing a profile share these categories.

## Optional configuration

`PHI_SKILL_PATH` can point to the skill folder of a custom Phi installation (the folder containing `scripts/runner.mjs`). `ARC_PHI_PORT` can set a fixed local port. Otherwise the OS assigns a free port.

```powershell
$env:PHI_SKILL_PATH = 'D:\Apps\Phi\resources\phi-browser-skill'
npm start
```

The bundled runner is discovered first in the Phi installation and then in Codex's standard skill folder. It is not included in this repository. A local agent is not needed to use the graphical app.
