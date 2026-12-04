# Complete the migration with Phi's native importer

[Home](../../README.md) · [Français](../fr/phi-native-import.md)

**For a standard migration on Windows Phi 0.10.0 or later, start with More tools → Migrate from Arc… instead.** The [0.10.0 release notes](https://github.com/phibrowser/phibrowser-win/releases/tag/v0.10.0) describe a native migration that creates the Arc organization and imports browsing data together. The instructions below apply when you chose this repository's selective assistant and want to add browsing data to its existing destinations. Do not run both full migrations on the same content.

The Arc → Phi assistant reconstructs your selected spaces, Essentials and bookmarks. Phi's own browser importer is the separate step for cookies, browsing history and extensions. The menu and categories below are available in the Windows Phi build used for this guide; available options can differ between versions.

This step is performed manually in Phi. It does not require the assistant application or an AI agent.

## Choose the destination before importing

Open the **destination space in Phi** before starting. Its associated **profile** is the destination for cookies, history and extensions. These categories are not independent copies for every space: two spaces using the same profile share them.

For example, if Personal and Reading share a profile, import these categories once for that profile. A Work space with a different profile needs a separate import from the corresponding Arc source. Use the profile associations from your reviewed migration plan.

## Import from Arc

1. Activate the intended Phi destination space.
2. Open **Phi menu → More tools → Import from another browser…**.
3. Choose **Arc**, then select the matching Arc source entry in its dropdown. Check both the source and destination; the same display name alone does not establish a profile match.
4. Quit Arc when Phi asks you to, before starting the import.
5. Select the categories you want:

   | Native option    | After using the Arc → Phi assistant              |
   | ---------------- | ------------------------------------------------ |
   | Bookmarks        | Leave off if the assistant already imported them |
   | Browsing history | Enable if you want to transfer it                |
   | Cookies          | Enable if you want to transfer them              |
   | Extensions       | Enable if you want Phi to import them            |

6. Follow Phi's import confirmation, then inspect the result in that destination profile. Repeat for each **distinct profile**, changing the Arc source as appropriate.

## Keep the two steps separate

Re-importing bookmarks with Phi after reconstructing the sidebar can create duplicates. The assistant does not perform, journal or verify this native import. Its successful verification applies to its own selected objects, not to website sign-ins, browsing history or extension behavior.

Only select categories actually offered by your installed Phi. This guide does not claim password transfer or guarantee that importing cookies will restore every website session. If a category is absent, use Phi's supported options for that version rather than copying browser databases.
