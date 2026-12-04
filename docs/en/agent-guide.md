# Migrate with a local agent

[Home](../../README.md) · [Français](../fr/agent-guide.md)

This is an alternative to the graphical app. Use a local agent capable of reading files and running commands on the **same Windows computer as Phi**. The workflow is common to agents; installation details depend on your agent and Phi version.

## Prepare

1. Open Phi and enable **Settings → Developer → Allow agents to control Phi** and **Allow agents to operate your Spaces**.
2. Use **Add skill to…** in Phi to install its official browser skill for your agent, if supported. Otherwise follow Phi's installed instructions for that agent.
3. Ensure Node.js 22+ is available and the agent can read the Arc sidebar and use Phi's local transport.
4. Create an empty local working folder. Do not reuse the graphical app's run files as an agent journal.

The agent must read the installed `SKILL.md`, `references/install.md`, `references/management.md`, and relevant `references/verbs.md` sections. Do not assume the API is identical across Phi builds. A cloud-only agent cannot directly reach the local Windows transport.

## Three prompts

Use the full prompts in sequence:

1. **[Analyze without making changes](../../prompts/en/01-analyze.txt).** Discover the source, inspect real profile associations and prepare a private plan. Resolve ambiguous destinations before proceeding.
2. **[Apply the reviewed plan](../../prompts/en/02-import.txt).** Review and adapt the prompt's authorization to your selection before sending it. The agent records identities, preserves existing data and reads the result back. It may propose a small test before the actual migration.
3. **[Verify after restarting](../../prompts/en/03-verify.txt).** Restart Phi yourself, then ask for read-only comparison. Keep the working folder and journal if resumption is needed.

These are instructions for an agent to prepare a migration for the actual installation, not a claim that every agent or Phi build has been tested. Agent-created scripts can differ from this repository's graphical importer. In particular, split-view handling and destination reuse must be agreed in the plan.

## Scope and recovery

Keep distinct source profiles separate, including when multiple spaces share one profile. Do not infer identity from a Chromium directory's name. Do not copy raw Chromium databases or bypass permission refusals. Deletions require separate user intent and may be unavailable through Phi's agent API.

Cookies, passwords, history and extensions are outside this agent workflow. For cookies, history and extensions, follow the separate [Phi native-import walkthrough](phi-native-import.md) from the correct destination space. Its profile receives these categories; repeat once per distinct profile, and leave bookmarks off if already reconstructed. Native-import success is not checked by the agent's sidebar verification.

Keep browser data, plans, snapshots, journals and screenshots in a Git-ignored private folder. Never paste them into public issues. See [Privacy](privacy.md) and [Troubleshooting](troubleshooting.md).

The installed Phi skill is the reference for supported operations; this repository does not redistribute it.
