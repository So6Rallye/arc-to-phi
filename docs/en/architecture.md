# Architecture

[Home](../../README.md) · [Français](../fr/architecture.md)

The app uses Node.js built-ins only. There is no build step or npm dependency. `Start.cmd` launches a loopback HTTP server; its browser interface uses static HTML, CSS and JavaScript with English and French copy.

| Module            | Responsibility                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| `src/arc.mjs`     | Validate Swift-Codable-style Arc dictionaries, relationships, profiles and source order; construct a selected plan |
| `src/server.mjs`  | Discover/read sources, authenticate local API calls, save immutable run plans, dispatch jobs                       |
| `src/phi.mjs`     | Discover Phi's external runner, send a program through stdin, parse explicit result messages                       |
| `src/migrate.mjs` | Apply a saved plan through injected management helpers, journal writes and verify readback                         |
| `ui/`             | Connect, customize, review, confirm, resume and verify                                                             |

Profiles map by explicit destination ID, not display-name inference. Spaces sharing an Arc profile share a Phi profile and one set of Essentials. Distinct source profiles cannot merge. All new objects are appended; no destructive browser verbs are called.

Every create operation records an intent before sending it, then commits the returned identity with a temporary-file/rename write. A pending intent without a committed identity blocks retry. This favors a visible manual-recovery case over unrecorded duplicate creations. Each run also holds an exclusive filesystem lock while importing or verifying; the server serializes active browser jobs.

A source SHA-256 prevents applying an outdated automatically discovered source. An explicitly uploaded file is a local snapshot. The journal includes a hash of the full immutable plan. Ordinary resumption uses saved identities; it does not rediscover objects by matching URLs or names.

Verification rereads selected profiles, spaces, pins, bookmark trees and open tabs. It checks identity, association, title/URL, selected hierarchy and order. Space order relative to pre-existing spaces and exact appearance are not verified. Open tab URL redirects are reported rather than silently accepted.

The external runner API is version-dependent. A real fictional import, immediate verification, resumption and restart verification in bookmark-folder mode passed in a separate Phi instance. See [Validation](../VALIDATION.md) for the exact scope and session-tab limitations. The optional [integration test](testing.md) rejects fallback discovery so it cannot silently target the regular browser instance.
