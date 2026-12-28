# Release and recovery runbook

## Scaling and job rollout

Before publishing this version, provision the private queues once in the production account with Wrangler. Use distinct queue names and bindings for any separate staging deployment. Keep previews isolated from the production consumer.

```sh
npx wrangler queues create araccoon-failed
npx wrangler queues create araccoon-jobs
```

Verify the backup, apply migration 15 using the existing production migration procedure, then follow the release gate. Keep migration 15 during rollback. Confirm the consumer is attached only to the intended Worker. Run Check listings in Products and reload to verify updated listing timestamps. Inspect queue age, retries, failed messages and job.failed logs before raising concurrency. On the [Free plan](https://developers.cloudflare.com/queues/platform/limits/) messages expire after 24 hours. Investigate failed jobs promptly. A normal small job uses three of the [10,000 included daily operations](https://developers.cloudflare.com/queues/platform/pricing/). Retries consume more.

- Workers manages horizontal HTTP scaling and request distribution. Any warm or cold instance can use the same Postgres sessions, Hyperdrive pool and production Upstash counters. There is no session affinity requirement or fixed percentage split. Database capacity and the password coordinator remain shared limits.
- The queue distributes one job per invocation across up to four consumers. The Check listings endpoint returns HTTP 202 with a queued count. Each message carries a product ID and version markers. Replayed results and edits during a check cannot overwrite a newer listing. Unavailable listings retry with backoff and finish as unknown after the fourth attempt. Persistent processing failures go to araccoon-failed. Image cleanup checks current product and setup references before deleting. An enqueue failure after a committed edit can leave an orphan image. Check image_cleanup_enqueue_failed logs before reconciling storage.
- Each isolate independently stops calling a provider after three consecutive network errors, 429s or 5xx responses. After 30 seconds one recovery probe is allowed. Redis cache and rate limiting have independent circuits. Security checks keep their existing failure policies. Look for circuit.open and circuit.closed events.
- A client retrying product creation, product duplication or manual conversion recording should reuse the same Idempotency-Key header for the same submission. Use a UUID. Receipts are scoped to actor and operation, and retained for at least 24 hours. A replay returns the existing record with Idempotency-Replayed set to true. Changed input returns 409 and a removed record returns 410. Legacy unkeyed requests have no such guarantee. Staff forms retain retry keys while open. After a reload verify the record before resubmitting. Webhooks continue to use eventId and clicks use their client event ID.

## Release gate

### Crossing the staff role migration

Migration 14 grants admin to the earliest enabled account with a sign-in method. Confirm the intended administrator privately on a restored copy before proceeding. The older Worker treats every signed-in staff member as an owner. It can serve public pages on the new schema while granting editors access to staff management.

1. Stop automatic publishing and verify the backup. Prepare a tested maintenance build that blocks both authentication and admin APIs. Keep private access closed throughout the transition, including the interval between migrating the database and switching Worker traffic.
2. After release approval, apply pending migrations once and use the initial release procedure for the first role-aware Worker. Keep the new schema. Confirm the correct administrator can sign in and an editor receives 403 on the staff list while their own profile remains available.
3. If the first release fails, use a compatible forward fix. Never roll back to a Worker that predates staff roles. Keep maintenance in place until public checks and staff permissions pass. Only enable normal rollback once both versions enforce the same role boundaries.

Use Node 24+, npm ci, Wrangler credentials and PostgreSQL client tools (including pg_dump and pg_restore, at least the server major version). Set DEPLOY_ORIGIN in the shell to the exact public HTTPS origin, with no path. Use a single deployment writer. Disable parallel automatic deployments that bypass this command.

- For the first version with version headers and the PasswordCoordinator v1 migration, take and verify a snapshot, coordinate database migrations, and run `npm run deploy -- --initial`. This publishes and checks without a rollback target. Prepare a compatible forward fix before crossing a migration boundary.
- Afterwards run `npm run deploy`. The command runs the full database suite, checks the current stable release and deploys through Wrangler. It checks health SQL, a small catalog read and rendered homepage against the published version every eight seconds, allowing five attempts for two consecutive passes. Each HTTP probe times out after ten seconds.
- Failed verification triggers rollback only when the same deployment is current. The command exits nonzero even after verified recovery. A failed publish with unknown outcome, changed deployment, API outage or unverified rollback requires inspection with `npx wrangler deployments status --json`. Check the public origin and version headers. Where compatible, use `npx wrangler rollback <known-good-version-id>` and verify all three routes. There is a race between the last status read and rollback, so serialize releases.
- This gate covers the deployment window. It cannot revert database writes, schema changes or incompatible Durable Object migrations. Use backwards-compatible schema expansion and defer destructive changes until previous versions are retired.

## Observe requests

Enable Workers Analytics Engine for the account. Set CF_USAGE_ACCOUNT_ID and a server-only CF_USAGE_TOKEN with Account Analytics Read via Wrangler secrets. Under Admin > Usage, the hourly API request count and p95 refresh from a snapshot cached for up to five minutes. A missing or failed reading displays Unavailable. Allow time for the first data points.

Worker handler time includes server-side waits and 504s. It excludes client networking, response streaming, and platform failures that terminate execution before logging. Normal requests have 12 seconds, image uploads 55 seconds, and CSV exports 25 seconds. Check current state before retrying any timed-out write. A deadline cannot undo an already committed operation.

Filter Workers Logs by correlationId from X-Correlation-ID, or event api.request, status, route and version. Follow traceId in Workers Traces for sampled requests (5%). Native OpenTelemetry spans include api.request, db.query and db.transaction. No external collector is configured. Query strings are redacted. Review platform trace metadata and retention before enabling external export. Inspect slow routes in Analytics Engine with

```sql
SELECT blob1 AS route, blob2 AS method, blob3 AS version,
       quantileWeighted(0.95, double1, _sample_interval) AS p95_ms,
       sum(_sample_interval) AS requests
FROM araccoon_api WHERE timestamp >= NOW() - INTERVAL '1' HOUR
GROUP BY blob1, blob2, blob3 ORDER BY p95_ms DESC LIMIT 20
```

## Nightly PostgreSQL backup

1. Enable R2 via Storage & databases > R2 > Overview and complete checkout. Create a dedicated private Standard bucket with no public domain. The [free allowance](https://developers.cloudflare.com/r2/pricing/) includes 10 GB-month shared across Standard storage. For example, 30 daily 100 MB snapshots occupy about 3 GB. Excess usage can incur charges. Configure a lifecycle rule for postgres/ (for example 30 days) and restrict deletion with a bucket lock if appropriate. Monitor storage, operation and Actions quotas. The script rejects encrypted snapshots over 300 MiB.
2. On a trusted offline machine run `age-keygen -o recovery.agekey`. Store two secured copies outside the repository, CI and Cloudflare. Only use the public age1 recipient in CI. Loss of the private key prevents recovery.
3. Restrict the GitHub backups environment to main. Set variables BACKUP_RECIPIENT, BACKUP_BUCKET, CLOUDFLARE_ACCOUNT_ID and secrets BACKUP_DATABASE_URL (direct Neon URL with read access to all required tables and sequences) and BACKUP_R2_TOKEN (object read/write scoped to that bucket). Protect workflow changes and restrict access to workflow logs.
4. Run Nightly database backup manually and perform the restore drill below. The scheduled run is 19:17 UTC daily. Check Actions failure notifications and the last verified object daily. Check for disabled schedules after repository inactivity. A missed job extends the potential loss window beyond 24 hours. No plaintext or encrypted dump is published as a GitHub artifact.
5. Back up Cloudinary originals, secrets and account configuration separately. Snapshots contain database records including personal data and credential hashes. Session, challenge, invite and recovery code rows are excluded.

### Restore drill

Use a trusted isolated host, restrictive file permissions and a new empty PostgreSQL database disconnected from production. Set PGHOST, PGUSER, PGDATABASE and secure authentication for that target. Verify the target first.

```sh
umask 077
npx wrangler r2 object get <bucket>/postgres/<file>.dump.age --remote --file snapshot.age
sha256sum snapshot.age
# Compare with the verified workflow checksum before decrypting.
age -d -i /secure/recovery.agekey -o snapshot.dump snapshot.age
pg_restore --exit-on-error --single-transaction --no-owner --no-privileges --dbname "$PGDATABASE" snapshot.dump
```

Verify product and owner counts, migrations, permissions and health with an isolated app. Reconcile changes since the snapshot, especially revoked accounts, passwords and passkeys. Regenerate recovery codes, review owner roles, restore appropriate database grants and invalidate caches before a controlled cutover. Preserve the old database for investigation. Securely dispose of temporary plaintext. Repeat quarterly and after schema changes.

## React errors

Set SENTRY_BUILD=production and VITE_SENTRY_DSN in the production build job. The exact production origin and project ingest host are allowlisted. A runtime secret alone has no effect. Leave the flag unset for local and preview builds. Use the script filename, line and column alongside the corresponding private build for diagnosis. No source maps are published.

## Email testing

Run `npm run test:email` with the PostgreSQL client and server tools on PATH. It creates a disposable local owner, issues a test invitation and regenerates recovery codes. It outputs only simulator fields. The harness never reads the project environment files or sends real links. Production invitation sharing remains manual.

The published Resend templates are `rh-test-staff-invite` (ROLE and HOURS) and `rh-test-security` (NOTICE). Use the authorized Resend connector with the preview payloads, or run `npm run test:email -- --send` with a dedicated sending-only key injected into RESEND_TEST_SENDING_KEY by a local secret manager. Never use a full-access setup key. The SDK sends only to delivered@resend.dev, replays each request with the same idempotency key and checks that the IDs match. Verify delivery and substitutions in the Resend dashboard. A fresh run generates new keys.

## Local recovery gate

On Windows, LOCAL_RECOVERY_CHECK=1 in the ignored local environment file requires a private RaccoonRecovery/daily.mjs runner under LocalAppData. It receives --target followed by the direct host, port and database path. A missing runner or nonzero exit blocks production migration. Keep credentials, encrypted copies, keys and verification records outside the checkout. The local schedule depends on a signed-in Windows session. Maintain independent off-device storage as well.
