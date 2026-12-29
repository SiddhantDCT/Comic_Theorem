# Running the engineering branch

Use Node 24, npm and a private development database. The default without a database still supports guests and the old browser-local Firebase experience. No credentials are required for unit tests, retrieval or the default build.

## Isolated development

```sh
npm ci
docker run --name theorem-dev -d -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:5447:5432 postgres:17
docker exec theorem-dev pg_isready -U postgres
export DATABASE_URL=postgres://postgres@127.0.0.1:5447/postgres
npm run db migrate
npm run db import
npm run db status
npm run dev
```

Wait for readiness before migrating. Trust authentication here assumes a private development computer with no untrusted local users or containers. Use authenticated TLS for hosted databases. The migration can run repeatedly. Import again and expect zero changed series, issues and editions for the same input. The CLI reads the shell environment. Next.js can also read the ignored .env.local file. The local port is 3000. Keep database URLs out of screenshots, shell history and public variables.

## Verification

```sh
npm run lint
npm run typecheck
npm run check:secrets
TEST_DB=1 npm test
TEST_DB=1 npm run evaluate
npm audit --omit=dev
npm run build
npx playwright install chromium
export TEST_READER=$(node -p 'crypto.randomUUID()')
node --require ./e2e/identity.cjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3053 &
server=$!
curl --retry-connrefused --retry 6 --fail http://127.0.0.1:3053/api/health
npm run e2e
npm run benchmark -- 3053
node scripts/metrics.cjs 3053 after
kill "$server"
```

Run verification with the isolated database above. TEST_DB seeds unique fixture records and exercises a rejected import. The browser tests require a fresh TEST_READER UUID per run. The preload supplies a fixture for the external identity lookup only in the loopback test process. Do not use that preload in a deployment. Browser tests exercise the Firebase client with mocked provider responses. CHROMIUM_PATH can select an existing Chromium executable. The metrics command writes screenshots under docs/evidence and reports resource transfer sizes and axe violations. Never load-test a public endpoint with these scripts.

## Deployment checklist

- Create a separate Neon development branch or Supabase PostgreSQL project. Copy a server-side PostgreSQL connection string from its Connect dialog into a secret store. Use a migration-capable direct connection for migration and import. Provide a pooled, TLS-enabled connection as DATABASE_URL to the Next.js **preview** environment. Keep the theorem schema private. Use the schema owner for setup and a dedicated runtime role with schema usage, table read/write and sequence usage. Limit delete to entries. Avoid granting schema creation or public access.
- In the Firebase Console create a development web app, enable the desired Authentication providers, add the preview hostname to authorized domains and set the matching public web config in lib/firebase-config.ts for that environment. Client and server must agree on project ID. Test real email sign-in, reset, revocation, Google popup and sign-out with disposable accounts. The repository still uses its original public project configuration.
- Link the branch to a Vercel preview using the Next.js preset. Keep production environment variables separate. Use a generated random CRON_SECRET for any scheduled environment. Keep the existing schedule in vercel.json. A preview does not prove cron is running. Review the hosting plan's maximum function duration against the 300 s refresh route before scheduling.
- Check /api/health, /api/catalog, sign-in, migration and a second browser. Review import outcomes and provider freshness. Add request throttles on authenticated writes and expensive lookups at the hosting edge before public rollout. Configure alerts for sustained 5xx, slow auth, exhausted connections or missing daily refresh. No alert provider is connected.
- Local tools have no subscription fee. Incremental hosting may be $0 within eligible free tiers. Compute, function duration, storage, egress, auth quotas and backup retention depend on provider limits. No paid plan was enabled. Review current quotas before inviting users.

## Backups, monitoring and rollback

Use PostgreSQL client tools matching the server and a secure location outside the repository. The archive contains private data. These examples use the loopback container and a separate empty restore database.

```sh
umask 077
docker exec theorem-dev pg_dump -U postgres -Fc -n theorem postgres > "$HOME/theorem-dev.dump"
docker exec theorem-dev createdb -U postgres theorem_restore
docker exec -i theorem-dev pg_restore -U postgres -d theorem_restore --no-owner --exit-on-error < "$HOME/theorem-dev.dump"
docker exec theorem-dev psql -U postgres theorem_restore -c 'select count(*) from theorem.series'
docker exec theorem-dev psql -U postgres postgres -c 'select started,finished,outcome,stats from theorem.imports order by id desc limit 5'
```

Health returns 503 for an unavailable or uninitialized configured database. A 200 with browser storage means persistence is disabled. Check catalogAttempt and per-series refreshed timestamps independently. Failed source attempts preserve prior rows. A rejected snapshot leaves the previous transaction intact. Re-run import after correcting the input. A stale import cannot replace newer data.

Rollback uses the previous application build and a retained database. Pause writes first, let pending clients sync, export affected libraries and take a backup. Restore into a new isolated database if needed, verify counts and account samples, then switch the preview connection. Reverting to the cookie build hides cloud-only changes and may fork local state. Reconcile before re-enabling cloud sync. Do not drop the schema or overwrite existing user data. A live restore drill and production release require separate approval.

## Automated restore verification

The GitHub Actions job starts a dedicated PostgreSQL 17 service for each run. After tests, a custom format dump streams from that service directly to pg_restore in the same service, targeting an empty database. The job compares digests of the deterministically ordered JSON rows for all nine tables. Only table names and pass or fail status reach the log. This checks fixture recovery. A provider-specific drill must also check grants, connection limits, application failover and recovery time.
