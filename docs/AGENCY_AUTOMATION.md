# Inventus Global agency automation

This draft adds a parallel growth-audit intake. It does not replace existing contact forms or enable external sends.

## First path

The growth-audit form captures service, market, limited attribution and explicit response consent. The API validates the request and writes an inquiry, qualification task and pending owner-alert outbox entry in one PostgreSQL transaction. A repeated event ID with the same payload returns the existing reference. A changed payload with the same ID is rejected. Test events create no tasks or alerts.

The protected tasks endpoint is read-only. The outbox has no delivery worker yet. No email is sent by this patch.

## Setup and verification

1. Review the SQL and back up the target database. Apply `db/agency-intake.sql` to a staging PostgreSQL database first.
2. Set `DATABASE_URL` or `POSTGRES_URL` securely. Set a random `AGENCY_OPS_TOKEN` of at least 32 characters. Leave `AGENCY_INTAKE_ENABLED` unset until staging is ready.
3. Enable intake in staging with `AGENCY_INTAKE_ENABLED=true`. Run `node --test test/agency-intake.test.mjs` using Node 22 or newer and run the Next.js build.
4. Submit a labeled test request and verify it is excluded from task and alert queues. Verify replay and database failure handling. Protect staging from public traffic.
5. Before production, add platform rate limiting and abuse controls, configure a monitored outbox worker with bounded retries and delivery evidence, establish retention and access policies, and verify an authorized owner alert. Review consent wording and privacy notice with the owner.
6. Enable production only after approval. Roll back by disabling the feature flag and reverting the release. Retain records and review pending outbox items before re-enabling.

## Remaining work

Connect regional scheduling and signed booking events, qualification and opportunity stages, consent withdrawal and suppression, authenticated mail delivery, billing webhooks and reconciliation, SEO and content review, channel reporting and owner dashboards. Keep paid campaigns, marketing sends and publishing gated until their source evidence and approvals are in place.

The OttoCall guides inform the architecture. No OttoCall credentials, customer data, campaign budgets or production workflow IDs are reused.

## Regional preview checks

With intake off, /growth-audit should offer only a link to /contact in place of the audit form. The existing contact form posts to /api/leads. Leave that path unchanged. The audit page requests no indexing. Restrict preview access separately.

In isolated staging with intake enabled, open each link and confirm the selection remains editable.

- /growth-audit?market=mumbai for Mumbai and Maharashtra
- /growth-audit?market=pnw_us for the US Pacific Northwest
- /growth-audit?market=lower_mainland_bc for the BC Lower Mainland

Missing, repeated or unknown market values should show the market prompt. Check the network request for campaign fields only in source. Never put personal data in links. The shared layout includes analytics. Use synthetic data and isolate analytics for staging. The browser form creates ordinary inquiries. For a test without tasks or alerts, use a staging API fixture with isTest set to true.

## Client portal discovery

The contact FAQ mentions Looker Studio reporting. Confirm the actual report owner, access process and client-specific permissions before linking it. No client login was identified in the header or footer. The admin middleware and agency task token are for internal use. Neither establishes a client's identity.

Start with a private reporting pilot if clients only need dashboards. Verify that an invited client can see their own report, cannot open another client's report by direct URL and loses access after revocation. Keep public sharing disabled.

If clients also need approvals, files or invoices, first define organization membership, roles, data owners and retention. Require server-side authorization per record, audit history and cross-client isolation tests before exposing any portal route. No portal or navigation change is included here.
