# SAC Scripting Edge/CDP Add-on

The user signs in manually in the browser; ABIX does not bundle a shared browser-automation skill. Start
Edge with remote debugging (loopback CDP) only with the user's approval, never copy an authenticated
profile without explicit consent, and keep to the boundaries below.

## SAC scripting-specific boundaries

- Verify the approved tenant, story/application, page, widget, and runtime area before executing any script.
- Use CDP for local runtime inspection, widget diagnostics, console/network evidence, and approved screenshots.
- Preserve the story-layer/model immutability contract when the request is reporting-only; do not modify model metadata or invent unavailable fields.
- Ask before running tenant-changing scripts, planning operations, writeback, publish, data actions, permissions, or other mutations.
- If runtime inspection cannot be authenticated or verified, provide the complete implementation-ready specification and required evidence instead of claiming completion.
