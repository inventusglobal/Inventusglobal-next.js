# IG-09 · Review 2A · Client read policy

This isolated prototype covers the viewer portion of [acceptance case 04](IG-09-acceptance.md). It has no app connection, login role, staff write path, external storage or deployment hook. The fixture administrator bypasses row security only for setup and revocation. Assertions run as the restricted reader.

Run from the workspace root in PowerShell with Node.js and npm. Use a fresh scratch directory for the dependency.

```powershell
npm.cmd install --prefix ./tmp/ig09-check --ignore-scripts --no-audit --no-fund --save-exact @electric-sql/pglite@0.6.4
Push-Location ./tmp/ig09-check
try { node ../../website-patch/test/ig09-check.mjs } finally { Pop-Location }
```

Expected output is three PASS lines for creation, fixtures with assertions, and teardown. The runner creates a fresh in-memory PostgreSQL database. Never run the fixtures or teardown on shared data. Teardown drops the entire prototype dataset.

## Limits and review gates

- The role is a trusted server capability. Anyone able to execute arbitrary SQL as the reader can change the session settings. Never issue database access to browsers. Before integration, bind verified session identity to a server-only transaction helper using one connection, parameterized transaction-local settings and explicit tenant/project filters. No user-supplied principal IDs. Test against a real concurrent pool with a distinct CMS role and verified TLS.
- Each typed table represents current display data. A null or future release date hides a row. Withdrawal clears the date. Keep version history and replacement drafts separate so edits cannot overwrite a live release. Only a future reviewed publication transaction may populate these tables. RLS cannot detect an upstream import mislabeled with the wrong tenant.
- Identity registry, independent approvals, verified source bindings, download authorization and audit events remain separate work. No provider or hosting selection is assumed. Keep the portal disabled until the remaining acceptance cases pass.

