# Browser-Based SQLScript Edge/CDP Add-on

The user signs in manually in the browser; ABIX does not bundle a shared browser-automation skill. Start
Edge with remote debugging (loopback CDP) only with the user's approval, never copy an authenticated
profile without explicit consent, and keep to the boundaries below.

## SQLScript-specific boundaries

- Verify the approved Datasphere/HANA Cloud tenant, SQL editor, database, schema, and target object before interaction.
- Keep database-native SQL/HANA tooling as the default validation path; use browser automation for visible UI state, diagnostics, deployment messages, and approved screenshots.
- Ask before executing SQL, deploying procedures, changing schemas, importing/exporting artifacts, or touching production data.
- A successful browser connection does not validate SQLScript semantics or authorize a database mutation.
