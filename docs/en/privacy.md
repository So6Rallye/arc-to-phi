# Privacy

[Home](../../README.md) · [Français](../fr/privacy.md)

The app reads your chosen Arc Windows sidebar and Phi's profile/space lists. Importing uses the official installed Phi runner. It does not read or transfer cookies, passwords, history or extensions.

The interface listens only on `127.0.0.1`. API calls require a random key generated at launch; the key travels in the initial URL fragment and is kept in the browser tab's session storage. The UI removes it from the visible URL after loading. Requests also check the Host and Origin headers. Do not share the launch address while the app is running.

The UI contains no remote assets, analytics or update checks. No application component uploads your data. Phi can sync browser objects according to its own settings, and selected open tabs contact the websites they load. Ordinary browser storage may retain the launch key until the tab session ends.

Preparing a real plan creates `private/runs/<run-id>/` containing:

- `source.json`: the Arc file used to prepare the plan, including browsing data.
- `plan.json`: selected URLs, titles, profile mappings and the source path/hash.
- `phi-before.json`: profile and space inventory before import, not a full browser backup.
- `journal.json`: confirmed object identities and any uncertain pending operation.
- `report.json`: readback status and error codes.

This directory is ignored by Git and is never served by the HTTP server. The app's console reports its launch address, not your browsing contents. Phi runner errors are mapped to generic messages rather than displayed verbatim.

Keep run data for as long as you need resume and verification. There is no automatic expiry. After you no longer need these capabilities, you can delete the corresponding run folder yourself with the app stopped. Preserve another backup if necessary. Removing local files does not remove objects already imported into Phi.

Public issues must not contain sidebar files, journals, connection tokens or screenshots of private URLs. Screenshots and examples included in this repository use fictional data only.
