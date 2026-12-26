# Vedika Operations, Security & Reliability Blueprint

## 1. Preview Environment Isolation (Zero Production Contamination)
- **Database**: Create a dedicated Neon branch for staging/PR previews:
  ```bash
  neon checkout preview --create
  ```
  Set `APP_ENV=preview`, `PREVIEW_DATABASE_URL=<preview-branch-url>`, and `PRODUCTION_DB_HOST=<prod-endpoint-host>` on preview backends. [db.js](../backend/config/db.js) **refuses to start** if a preview accidentally targets production data.
- **Protect Preview Links**: Enable **Cloudflare Zero Trust → Access → Applications** for `*-vedika.skinn.workers.dev` preview URLs (free up to 50 users) so only your team can open preview deployments.

## 2. Redis Caching (Optional Upstash Free Tier)
- Local/zero-config defaults to `node-cache` automatically.
- To enable distributed Redis across horizontally scaled instances, create a free **Upstash Redis** database and set in Render:
  - `UPSTASH_REDIS_REST_URL`
  - `UPSTASH_REDIS_REST_TOKEN`
- [cache.js](../backend/config/cache.js) switches to `redis-upstash` automatically with zero code changes.

## 3. Password Hashing Status
- Customer & Admin passwords are hashed using **`bcryptjs` (12 salt rounds)** with password-history reuse blocking (last 5 passwords) and account lockout after failed attempts.
- Switching directly to native `argon2id` requires recompiling C++ bindings and invalidating existing hashes; `bcryptjs` cost 12 remains OWASP-accepted and portable across Windows and Render Free. To migrate transparently later, introduce `@node-rs/argon2` and re-hash on login.

## 4. Automated Backups & Auto-Rollbacks
- **Backups**:
  1. **Neon Built-in PITR**: Instant point-in-time branch restore in Neon Console.
  2. **Daily Offsite `pg_dump`**: [.github/workflows/backup-db.yml](../.github/workflows/backup-db.yml) runs nightly at 08:00 IST once you add the GitHub secret `NEON_DATABASE_URL` (retains compressed `.sql.gz` artifacts for 14 days).
- **Auto-Rollbacks**:
  - Render monitors `GET /api/health` (`healthCheckPath` in [render.yaml](../render.yaml)) — if a new deploy fails health checks, Render automatically keeps the previous healthy container live.
  - Cloudflare Workers Versions support instant 1-click rollback in **Workers → `vedika` → Deployments**.

## 5. Horizontal Scaling, Load Balancing & Observability
- **Stateless Services**: All OTPs, 1-tap approval tokens, and JWTs are HMAC-signed; Redis (`UPSTASH_REDIS_*`) shares cache & idempotency keys across instances.
- **Load Balancer & CDN**: Cloudflare Anycast Edge (`vedika.skinn.workers.dev`) + Render reverse proxy (`trust proxy: 1`).
- **OpenTelemetry-Compatible Tracing & P95 Metrics**: [observability.js](../backend/middleware/observability.js) propagates W3C `traceparent` + `X-Request-Id`, emits structured JSON logs, and exposes P50/P95/P99 latency, circuit breakers, and queue stats at admin-only `GET /api/metrics`.
