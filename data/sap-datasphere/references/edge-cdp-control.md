# Datasphere Edge/CDP Add-on

The user signs in manually in the browser; ABIX does not bundle a shared browser-automation skill. Start
Edge with remote debugging (loopback CDP) only with the user's approval, never copy an authenticated
profile without explicit consent, and keep to the boundaries below.

## Datasphere-specific boundaries

- Verify the tenant, space, Data Builder/Business Builder area, connection, catalog, or monitoring page before interaction.
- Use browser automation for visible UI state, diagnostics, screenshots, and approved navigation; prefer Datasphere APIs/CLI for deterministic metadata and deployment checks.
- Ask for explicit approval before saving, deploying, deleting, importing, exporting, running task chains, changing spaces, or changing users/roles.
- Do not infer that a copied profile or successful CDP connection authorizes Datasphere mutations.
- Record the selected target, authentication status, visible errors, evidence, and any omitted or unavailable UI state.
