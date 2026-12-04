# Testing against a separate Phi instance

[Home](../../README.md) · [Français](../fr/testing.md)

Automated `npm test` uses a stateful simulated browser. For real integration tests, create a **new, empty Phi user-data directory**, not a copy of a signed-in profile. This is data isolation on the same Windows account, not a VM or OS security boundary. Do not sign in or enable browser sync in the test instance.

1. Launch the installed Phi executable with `--user-data-dir="<absolute empty test folder>"`. Keep the test data under `private/` and use a clearly named folder.
2. In this separate instance, enable both agent controls under Settings → Developer. Do not change the controls in your regular Phi. Set pin scope to Profile.
3. Configure the test terminal before running any integration command:

```powershell
$env:PHI_USER_DATA_DIR = Join-Path (Get-Location) 'private\phi-sandbox\user-data'
$env:LOCALAPPDATA = Join-Path (Get-Location) 'private\phi-sandbox\local-app-data'
$env:PHI_NO_LAUNCH = '1'
$env:ARC_PHI_ISOLATED = '1'
node scripts/phi-smoke.mjs
```

Use the **same absolute user-data directory** for launching Phi and for `PHI_USER_DATA_DIR`. The alternative `LOCALAPPDATA` is set only in the test terminal to exclude normal discovery locations. The integration guard requires exactly one advertised control pipe, matching the test directory; otherwise it stops before browser operations. Auto-launch is disabled. A legacy `C:\phi-fx-test` instance, if present, will cause the guard to refuse the test.

The smoke test imports fictional data into new test profiles/spaces, repeats the same run and verifies that the creation count does not increase. By default, ordinary Arc tabs are saved in bookmark folders for persistence. The HTTP API, runner bridge, migration engine and live readback are all exercised. It does not automate the visual confirmation button.

After restarting **only the separate test instance**, verify the saved run with:

```powershell
node scripts/phi-smoke.mjs --verify
```

`--open-tabs` on a new smoke test selects session tabs instead of bookmark folders. On Phi 0.9.0.31, immediate import passed, but those tabs were not reliably restored after restart in the clean test instance, including with Restore last session enabled. Do not treat tab session restoration as a guarantee of this importer.

Test files remain under `private/integration/`. Keep them for diagnosis or remove them after shutting down the test instance. There is no automatic browser-object cleanup. Never use a broad process-name kill to restart Phi: identify the specific test process by its `--user-data-dir` argument.
