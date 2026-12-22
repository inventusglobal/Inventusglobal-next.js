# IG-09 · MVP acceptance suite

**Specification, pending implementation.** Run against disposable services with synthetic data and outbound messaging disabled. Use real runtime database grants. Never use customer accounts or files.

Seed tenants A and B with projects A1, A2 and B1. Alice has A1 only, Bob has B1 only. Give each project unique markers in text, filenames, file bytes, thumbnails and metric values. Include draft, withdrawn and released versions. Add a staff editor assigned to A1 and B1, an A1 publisher, an A access manager and a disabled viewer. Use independent browser sessions.

| ID | Exercise | Required result |
|---|---|---|
| 01 | Visit deep links anonymously, with only CMS login, expired session, invalid OIDC state and unassigned identity. | No data in HTML or streamed payloads. Anonymous pages go to login, APIs return 401. Invalid callbacks fail. Unassigned users get no projects. |
| 02 | Alice opens dashboard and A1. Compare with released fixtures. | Correct status, next milestone, dates, released copy, clean creative and performance period. No draft or internal fields. Empty lists work. |
| 03 | As Alice substitute A2 and B1 IDs in paths, query, bodies and tenant headers. Repeat as Bob for A1. Cover list, detail, counts, filters, pagination, actions, previews, downloads and metrics. | Inaccessible objects match nonexistent 404 responses. Lists and totals include assigned rows only. No foreign markers in headers, server component payloads, HTML, JSON or bytes. No writes. |
| 04 | Run unfiltered SQL under runtime grants with no context, then Alice context. Try foreign inserts, reparenting, mixed-scope child keys and CMS reads. Alternate A and B on a pool of one after success and forced rollback. | Missing context reveals nothing. Alice sees released A1 only. Disallowed writes fail or affect zero rows. No inherited context. CMS cannot read portal tables. |
| 05 | Attempt client edits, editor release, author self-approval, manager self-grant, publisher access to B1 and cross-origin writes. Switch editor from A1 to B1 with an old A1 form open. | All denied without state changes. Valid editor draft followed by independent publisher approval succeeds. Audit records identify both actors. |
| 06 | Upload a valid image, oversized PDF, mislabeled executable, duplicate key and simulated scanner failure. Attempt direct bucket access and release before scan. | Only verified clean versions reach review. No anonymous reads, overwrite, quarantine previews or premature release. |
| 07 | Copy Alice’s download and preview URLs into Bob’s session. Try HEAD and Range. Replace the approved file, then publish replacement and withdraw it. | Bob gets no metadata or bytes. Old version stays current during draft review, then becomes inaccessible. Withdrawal blocks all new reads. |
| 08 | Import 10 clicks on 100 impressions and 10 on 300. Reimport, mix in a B row, use an unknown account, then simulate a failed refresh. | Released A1 totals remain 20 clicks, 400 impressions and 5% CTR. No duplicate totals or partial mixed batches. Show stale timestamp. Zero denominator shows unavailable. |
| 09 | Disable Alice or remove assignment during an active session. Retry requests, log out, sign in as Bob on the same browser, navigate back and reload. | Next protected read fails for revoked access. No A data restored for Bob. Repeat against warm shared cache and concurrent requests. |
| 10 | Capture network and logs on direct entry and public-to-portal navigation. Inspect private response headers, sitemap and image URLs. | No marketing requests, shared cache hits, public optimizer copies, indexed paths or sensitive log values. Public site, existing admin flow and CMS media still work. |
| 11 | Disable portal flag, remove required configuration and simulate unavailable identity, DB and storage services separately. | Fail closed without fallback credentials, sample client data or public links. Disabled workers do no work. No invitations or messages. |

Record commit, role, fixture, test ID and redacted assertion results for each run. Require all cases to pass before a release review. Any foreign value, unauthorized mutation or untested private endpoint blocks release.

