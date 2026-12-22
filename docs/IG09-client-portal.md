# IG-09 · Client portal for inventusglobal.com

**Review proposal only.** No routes, credentials, migrations, invitations or deployments. The MVP gives each client a read-only view of released project information. Staff prepare and publish updates. Client sign-off, comments, client uploads and live provider queries are outside this first release.

## Repository fit

Reviewed [the agency fork on main](https://github.com/inventusglobal/Inventusglobal-next.js/tree/main) through GitHub. The local website-patch directory contains proposed changes, not a full checkout. Recheck the target commit and pending patches before coding. This review did not inspect running infrastructure.

| Observed source | Design consequence |
|---|---|
| [package.json](https://github.com/inventusglobal/Inventusglobal-next.js/blob/main/package.json) declares Next ^15.2.1, React 19, TypeScript and pg. [Root layout](https://github.com/inventusglobal/Inventusglobal-next.js/blob/main/src/app/layout.tsx) wraps children in marketing UI and Google Analytics. | Use App Router server components. Move public scripts and widgets into a public route group. A nested portal layout alone inherits the root scripts. Use separate root layouts with full document navigation between public and private areas. Regression-test existing URLs, metadata and admin. |
| [Middleware](https://github.com/inventusglobal/Inventusglobal-next.js/blob/main/src/middleware.ts) matches /admin only. [Auth](https://github.com/inventusglobal/Inventusglobal-next.js/blob/main/src/lib/auth.ts) uses an admin session and has a hardcoded secret fallback. | Give the portal independent identity and sessions. Never accept a CMS cookie. Track removal of the CMS fallback and verification of secret configuration before shared-origin release. |
| [DB adapter](https://github.com/inventusglobal/Inventusglobal-next.js/blob/main/src/lib/db.ts) rewrites SQL and dispatches individual pool queries. Remote TLS certificate verification is disabled in the pool configuration. [Upload](https://github.com/inventusglobal/Inventusglobal-next.js/blob/main/src/app/api/upload/route.ts) creates a media table and uses CMS auth. | Use a dedicated portal database role and verified TLS, native parameterized PostgreSQL and one checked-out connection per transaction. Keep all portal bytes out of CMS media. |

## User journey and authorization

At /portal/login use managed OIDC with authorization code, PKCE, state, nonce and exact callback URLs. Require MFA and pre-provisioned identities keyed by issuer and subject. No self-enrollment or email-domain matching. Use a maintained library, opaque revocable server sessions, a Secure HttpOnly SameSite=Lax host-only cookie, rotation at login and idle and absolute expiry. Rate-limit sign-in, validate origin and CSRF tokens on mutations, revoke on logout and disablement. Fail closed on missing configuration.

At /portal show only assigned projects with current released status, last update and next milestone. At /portal/projects/[projectId] show timeline, due dates, completed dates, approved creative previews and downloads, sanitized published copy and date-filtered performance. Label source, reporting timezone, unit, period and last successful refresh. Distinguish zero, missing and stale values. Show an empty state for no assignments.

| Principal | Maximum permissions |
|---|---|
| Client viewer | Read released records and download current approved clean versions in assigned projects. |
| Staff editor | Read assigned project drafts, update status, milestones and content, upload new versions and stage metric imports. Cannot release. |
| Staff publisher | Review assigned project drafts, verify source mapping, release or withdraw specific versions. Require a different reviewer from the author. |
| Access manager | Manage scoped memberships and assignments with audit history. No implicit project reads, self-grants or cross-tenant administration. Bootstrap through a separately reviewed operator process. |
| Import worker | Write staging rows for one authorized connection and project per job. No publishing, membership or file permissions. |

### Enforce the boundary twice

1. Create a server-only module under src/lib/portal. Every page loader, action, route handler, preview, download and job must validate a live identity and permission. Resolve tenant from a verified active membership and assignment. Treat all browser IDs as selectors only. Require explicit context for multi-client staff. Never use a default tenant. Return 401 for unauthenticated API calls, uniform 404 for missing or inaccessible objects and 403 for forbidden actions on visible resources.
2. Model principals, tenants, memberships(tenant_id, principal_id, role, active), projects(tenant_id, project_id), assignments(tenant_id, project_id, principal_id). Reference both membership and project with composite foreign keys. Scope status revisions, milestones, content versions, assets, asset versions, connections, metric batches, facts and audit events by tenant and, for project data, project. Carry the full parent scope through foreign keys and unique constraints. Keep internal notes separate. Allowlist client response fields.
3. Start a transaction, set transaction-local principal and tenant context from trusted server state, then check current grants and query with explicit scope. Enable and force row-level security on scoped tables, with read predicates and write checks for scope, assignment, role and publication state. Missing context denies access. Restrict membership reads to own grants or scoped management through nonrecursive policies. Use a separate migration owner. Runtime roles cannot own tables, bypass RLS, truncate or change policies. Revoke public grants and exclude CMS roles. Commit or roll back before release, discarding failed connections. See [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) and [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
4. Make portal rendering dynamic. Disable shared data caches, static generation, CDN caching and image optimization for private bytes. Send private, no-store, no-referrer and noindex headers. Exclude portal URLs from sitemaps, session replay and analytics. Clear client state on logout or tenant switch and revalidate on browser history restore. Log actor, scope, action, resource ID, outcome and time without content, secrets, signed URLs or metric values.

## Files and release workflow

Staff request an upload slot for a specific authorized project. Generate an immutable random version key under tenant/project/asset/version in private quarantine. Issue a short-lived upload grant restricted to that key, size and checksum with overwrite denied. Verify the stored object and uploader before finalizing. Start with JPEG, PNG and PDF, proposed limit 20 MiB. Validate signature, type and size, scan for malware, strip image metadata and generate private raster previews in isolation. Reject active formats, mismatches, failed scans and timeouts. Follow [OWASP upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

Promote verified bytes to private immutable storage. Record object version, digest, scan result, author and review decision. Approval binds to that exact version. Atomically switch the released pointer after review. A replacement starts as a draft. Withdrawal clears the pointer. Apply the same review flow to content, progress updates and metric batches. Never expose draft fields through history.

Serve GET /api/portal/assets/[versionId]/download through an authenticated streaming handler. Recheck active assignment, scope, current release and clean verdict before every request including ranges and previews. Resolve keys server-side. Block public bucket access, use encryption at rest and separate worker credentials. Force attachment for originals with safe filenames and nosniff. No reusable client download links. Revocation stops future reads. Already downloaded copies cannot be recalled. Agree retention and backup deletion periods before real uploads.

## Integration sequence

Start with manual project updates and validated staff CSV imports. Require a reviewed binding between tenant, project, provider and external account or property. Reject mismatched, mixed or unmapped rows as a whole. Never infer scope from a spreadsheet name or client name. Review account ownership against independent evidence before publishing. Exclude raw identifiers and personal data from reports.

Store daily facts keyed by scope, connection, source date, metric, dimensions, unit and batch. Deduplicate repeated batches by scoped digest and select only the current released revision per grain. Sum compatible counts and spend within one currency. Compute CTR as total clicks divided by total impressions, undefined at zero impressions. Keep source definitions separate. On failure retain the last released batch and mark it stale.

Later add read-only GA4, Google Ads and Meta Ads connectors as needed. Keep scoped tokens in a secret manager, verify account binding on every job and retry, stop on revocation and use bounded retries. Never send provider tokens to browsers. Keep inquiry data and CMS content separate. No automatic onboarding or email.

## Review order

1. Approve role matrix, identity provider, storage region, retention, file limits and reporting definitions. Use synthetic fixtures only.
2. Review isolated schema, grants, policies and rollback scripts against disposable PostgreSQL. Require negative tests before UI work.
3. Review layout split, sessions and read-only project views behind a default-off server flag. Test public and CMS regressions.
4. Review quarantine, publication, downloads and CSV staging separately. Run the [acceptance suite](IG-09-acceptance.md). Keep connectors in later changes.

Each change should include its own tests and rollback notes. While disabled, deny portal routes and stop workers. Emergency rollback disables access, revokes sessions and grants, and preserves private data for review. Deployment and client onboarding require separate decisions.

