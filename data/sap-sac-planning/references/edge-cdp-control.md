# SAC Planning Edge/CDP Add-on

The user signs in manually in the browser; ABIX does not bundle a shared browser-automation skill. Start
Edge with remote debugging (loopback CDP) only with the user's approval, never copy an authenticated
profile without explicit consent, and keep to the boundaries below.

## Planning-specific boundaries

- Verify the approved tenant, story, planning model, page, and current version before interaction.
- Default to read-only inspection of planning tables, data action status, console errors, and screenshots.
- Require explicit approval before writeback, publish, data actions, multi actions, comments, version changes, lock changes, or other planning mutations.
- Keep the shared browser layer responsible for authentication and target selection; keep planning authorization and before/after validation here.
- Report blocked authentication or ambiguous target selection as blocked, not as a completed planning action.
