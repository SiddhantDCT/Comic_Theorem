# Engineering upgrade
The development branch is `engineering-upgrade`, based on `98339e5`. The public release remains separate. See the [current status by phase](#current-handoff) for the scope of verification and remaining work.

## Baseline and early checks

Baseline production build passed in 35.344 s. 49 baseline tests passed. Desktop and phone captures in evidence. Existing library was a compressed 3,800-character cookie, with reading and Studio data split across browser keys. Signed-in persistence depended on that browser. Server verification and scoped cookie names already existed.

Migration 001 applied to isolated loopback PostgreSQL. Loaded 145 series, 3,422 issue credits and 1,508 editions. Bundled snapshot has mixed refresh dates. DATABASE_URL gates persistent mode.

Idempotent reimport changed zero series, issues and editions. Account document endpoint and client replication wired for signed-in readers. Guests retain the existing cookie path. Daily refresh now persists a snapshot before cache publication.

Database integration suite passed 3 tests including invalid ownership, disconnected merge, replay, aborted import, revision racing, deletion and page reset. Legacy backups now use the same schema on import and on the server.

First isolated production build passed. Two Chromium contexts with separate sessions and a test-only Firebase lookup fixture transferred Saga, reopened Pepper & Carrot episode 36 on page 12 and returned page 13 to desktop. The first run caught duplicated library controls, now removed. 56 tests passed with PostgreSQL enabled. The production dependency audit found no known vulnerabilities. Automated WCAG checks no longer report the homepage credit contrast failure at either viewport. Baseline keyword and hybrid search MRR were 0.500 and 0.938 on twelve small judgments. The metadata recommender beat the experimental mixed score on the six single-seed examples. Keep the metadata ranking for single seeds and validate the mixed strategy separately.

The extended browser scenario found a missed synonym in a synopsis. Added shared token normalization, a narrative match and regression test. Hybrid MRR@10 on the development set moved to 0.958. Finalized metadata-only single-seed selection, structured browse filters, owner-checked migration, request-size limits, source retry, local benchmark and CI scripts.

## Current handoff

[File inventory](files.md) · [Architecture and ER diagram](architecture.md) · [Setup, costs and rollback](operations.md) · [Measurements](results.md) · [Demo and interview notes](demo.md)

The Next.js 16, React 19, Firebase Auth, TypeScript and Zod stack remains in place. postgres supplies parameterized queries, pooling and transactions. ml-matrix computes the local semantic projection. The new development packages are Playwright for browser automation, axe-core for automated contrast and accessibility checks, ESLint and its TypeScript parser. The change set leaves the homepage composition, mascot, games and comic assets intact.

| Area | Status | Evidence and remaining work |
| --- | --- | --- |
| 1. Audit and baseline | Implemented and verified | 49 original tests passed, mobile and desktop captures, build and local timings recorded. |
| 2. PostgreSQL | Implemented and verified | Local migration 001, 145 series, 3,422 issue credits and 1,508 editions. Mixed refresh dates retained. Repeat imports, rejected import and recovery tested. Hosted persistence needs configuration. |
| 3. Account sync | Implemented but awaiting external configuration | Tested real PostgreSQL with isolated identity fixtures. Requires a separate development Firebase project, authorized preview domain and DATABASE_URL for live end-to-end checks. |
| 3. Guest migration | Partially implemented | Merge library and room history with account-first collisions. Other guest data stays separate. Cross-document writes are individually recoverable. |
| 4. Daily ingestion | Partially implemented | Existing Vercel schedule, bounded retry, timestamp preservation, atomic snapshot updates and import statistics. Live cron, backup recovery and provider changes require operational verification. |
| 5. Search | Partially implemented | Issue links, credits, name aliases, access and length filters, typo handling, LSA and rank fusion verified. Advanced natural language constraints, transformer embeddings and pgvector deferred. |
| 6–7. Discovery | Partially implemented | Single-seed metadata baseline, local multi-title scoring, reasons, dismissals, restore and opt-out. No collaborative model, onboarding wizard or measured real-user effects. |
| 8. Performance | Partially implemented | Warm database snapshot, deferred replica, compact suggestions and cached projections. Transfer size increased in samples. Investigate the shared client catalog and media before claiming an improvement. |
| 9. Security | Partially implemented | Owner-bound operations, non-cacheable responses, same-origin checks, body limits, schema validation, secret scan and dependency audit. No independent penetration test. Verify historical credential revocation, host throttling and role permissions before release. |
| 10. Automated testing | Implemented and verified | 63 Node tests passed with the isolated PostgreSQL integration enabled and no skipped tests. Browser coverage is described below. |
| 11. CI | Implemented and verified | GitHub Actions runs checks with isolated PostgreSQL on pushes and pull requests. [Hosted verification passed](https://github.com/SiddhantDCT/Comic_Theorem/actions/runs/52551319006) on 9a73e8f, including the nine-table restore drill. Vercel reported a successful protected preview. Its health route required Vercel sign-in. No production deployment. |
| 12. Benchmarks | Implemented and verified | Reproducible local measurements, evaluation scripts and four-client smoke run. No sustained capacity estimate. |
| 13. Monitoring | Partially implemented | Health endpoint and import history available. External error tracking, alerts and dashboards deferred. |
| 14. Accessibility | Partially implemented | Fixed card credit contrast. Automated dark homepage checks passed at both widths. Test more routes, light mode and real assistive technology. |
| 15. Optional enhancements | Deferred | Service worker, shared collections and additional statistics would expand the privacy and cache surface. |
| 16–17. Documentation | Implemented and verified | README, architecture, setup, evaluation, recovery procedure, demo and résumé notes checked against this branch. |

The highest priority next step is a private preview using an isolated hosted database and real test identities. Confirm token revocation and sign-out, simulate interrupted writes and perform a restore using the intended hosting provider. Keep production on its current revision until those checks and explicit approval.

### Acceptance checks

Playwright passed both the desktop-to-mobile page 12 round trip and the combined guest, Studio and sign-out scenario. The latter verified the Saga #1 result link, located The Walking Dead through a concept query, saved two guest titles, resumed an episode after migration, dismissed a suggestion, opened the saved Studio project on a simulated phone and downloaded a file with a valid GIF89a header and trailer. The test confirmed the private title left the UI on sign-out. The Playwright test checks the file signature. A separate local export decoded to 80 frames at 500 × 400 with 64 distinct frame hashes. Account isolation and recovery after an invalid import passed in PostgreSQL. Firebase provider responses were test fixtures, while application routes, browser storage and the database were real. No live Firebase users or production data were used.

The third Playwright scenario passed with one context offline while another edited the same library. After reconnection the local version remained visible until the reader explicitly selected the cloud version. The staged snapshot was also checked for common credential patterns. A separate history review found credentials in earlier commits. Confirm revocation with the providers before release. A clean scan of the current tree cannot establish that old credentials are inactive.

### Follow-up verification

The reader now has an explicit **Read again** action. Opening a finished episode for reference preserves its completion until the reader chooses to restart. A restart resets this reading session and leaves the series milestone intact.

The follow-up workflow pins the Node 24 versions of checkout and setup-node. It exercises episode completion and restart, a second account on the same browser profile, token claim rejection and a PostgreSQL 17 restore into an empty database. The restore comparison checks every row in all nine application tables after running browser tests. See the [latest workflow results](https://github.com/SiddhantDCT/Comic_Theorem/actions/workflows/verify.yml?query=branch%3Aengineering-upgrade) for the branch. The drill uses synthetic records and performs no operations against any hosted user database.

The hosted browser download held up the next verification run for several minutes. CI now selects Chrome already installed on the Ubuntu runner and bounds the fallback browser installation to three minutes. The browser version is recorded in each job.

### Game navigation

The floating gamepad launches Panel Street directly. Ink Dash has a single launch link in the center of the footer. The old street query parameter no longer redirects to Ink Dash. Playwright checked the destination headings, unique links and footer centering at 390 and 1440 pixels. Both scenarios passed against a local production build.

### Review fixes

- A length constraint could override the title. Searching for `Batman under 130 chapters` returned unrelated series. Matching now requires both the text and the constraint. Missing chapter totals are excluded from that filter. Both `Saga #1` and `Saga issue #1` select the first issue.
- A comparison such as `Comics similar to Berserk but less dark` could return Berserk itself. Comparison searches exclude the seed. The lighter option excludes horror and tragedy tags and states that rule in the result explanation. It cannot measure a story's tone.
- A guest completion could undo a deliberate account restart. The account's saved position and completion state now win. Queue-only histories trigger the migration prompt, which validates guest history using the same schema as the API.
- Carousel and genre controls have larger tap targets. The reader slider and Studio title input are taller. Browser tests check the two groups of dots at phone and desktop widths.

A separate browser check on the preceding branch build covered 21 routes at 360, 390, 430, 768, 1366 and 1920 CSS pixels. It found no document overflow greater than one pixel or misaligned visible footer runner beyond two pixels. Touch emulation covered theme persistence, walking between genres, opening a shop, scoring, pausing, resuming and restarting Ink Dash, and Studio PNG and GIF downloads. These checks used Chromium and blocked external requests. Screen readers, physical phones and third-party availability still need verification.
