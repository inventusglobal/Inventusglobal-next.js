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
