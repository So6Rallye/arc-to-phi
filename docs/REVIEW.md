# Independent release review

Date: 2026-12-04. Reviewer: **Claude Opus**, through the owner's installed Claude Code CLI (`claude-opus-5-5` reported by the service).

The initial review examined 50 public text files. Private browsing data, journals, sandbox browser data and connection tokens were excluded. Follow-up reviews checked the corrections. The reviewer received source and validation evidence; it did not run the tests itself.

## Findings resolved

| Finding                                                 | Resolution                                                                                                                                  |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| A started import still depended on live Arc files       | Every plan uses a saved source copy. Live Arc is checked before the first apply; resume and verification no longer depend on it             |
| Prepared but unconfirmed plans could be resumed         | History exposes only started runs' controls; the server requires explicit initial confirmation and rejects verification before a run starts |
| Generic errors hid stale locks                          | Preserve the dedicated lock error and distinguish missing source copies                                                                     |
| Windows could temporarily block journal replacement     | Flush the temporary file, then retry transient rename locks                                                                                 |
| Uncertain writes lacked reconciliation context          | Record operation kind, destination, title/URL and expected identity fields; document expert recovery                                        |
| A global runner timeout could kill a progressing import | Use an inactivity timeout reset by progress, with dedicated active/stalled-run tests                                                        |
| Runtime tab IDs could change across sessions            | Distinguish changed identities with matching URL occurrences from missing URLs; document same-session identity checks                       |

## Final verdict

The final targeted Opus review reported the last blocking finding fixed, no new blocker found, and readiness to publish **subject to the owner's approval and documented known limitations**.

Our checks: **37 passing automated tests**, static checks, real fictional imports in a separate Phi instance, resumption without new creations, restart verification in bookmark-folder mode, and a visual regression check showing unconfirmed plans cannot be resumed.

See [Validation](VALIDATION.md) for what was and was not tested.

## Remaining limitations

- Unsupported source item types or URL schemes reject analysis safely; they are not silently dropped.
- Some detailed errors remain in English in the French interface.
- Session tabs were not reliably restored by the tested Phi build. Bookmark-folder storage passed restart verification.
- Preparing multiple plans leaves local source copies; cleanup is manual.
- Keep the working folder at the same path while a run is needed: saved source paths are absolute.
- Automatic reconciliation of uncertain writes is not included; expert manual recovery is documented.

## Français

La revue indépendante Opus a conduit à corriger trois points bloquants et plusieurs problèmes de robustesse. Son dernier verdict indique qu’aucun nouveau blocage n’a été trouvé et que la publication est possible après accord du propriétaire, avec les limites ci-dessus. Les 37 tests ont été exécutés localement, ainsi que les tests réels dans une instance Phi séparée ; le relecteur n’a pas exécuté les tests lui-même.
