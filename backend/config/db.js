/**
 * PostgreSQL Database Pool & Schema Bootstrap
 * =============================================================================
 * Connects to PostgreSQL via `DATABASE_URL` (Supabase, Neon, Render Postgres,
 * or local PostgreSQL), initializes `backend/db/schema.sql`, and auto-seeds
 * initial Vedika Ayurveda products, coupons, and admin user if empty.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let pool = null;
let connected = false;
let lastDbError = null;
let customExecutor = null;

/**
 * Strip accidental surrounding quotes or `psql ` prefix from DATABASE_URL values.
 */
export const normalizeDatabaseUrl = (raw = '') => {
    let value = String(raw || '').trim();
    if (!value) return '';
    value = value.replace(/^['"]+|['"]+$/g, '').trim();
    if (/^psql\s+/i.test(value)) {
        value = value.replace(/^psql\s+/i, '').trim().replace(/^['"]+|['"]+$/g, '').trim();
    }
    return value;
};

/**
 * Resolve PostgreSQL connection configuration from environment variables.
 * Enforces preview/production database isolation so preview deployments never
 * read or mutate production customer data.
 */
const buildPoolConfig = () => {
    const isPreview =
        process.env.APP_ENV === 'preview' ||
        process.env.VERCEL_ENV === 'preview' ||
        process.env.IS_PULL_REQUEST === 'true' ||
        process.env.CLOUDFLARE_PREVIEW === 'true';

    const rawUrl = isPreview && process.env.PREVIEW_DATABASE_URL
        ? process.env.PREVIEW_DATABASE_URL
        : process.env.DATABASE_URL;

    const connectionString = normalizeDatabaseUrl(rawUrl);
    if (!connectionString) return null;

    if (
        isPreview &&
        process.env.ALLOW_PROD_DB_IN_PREVIEW !== 'true' &&
        !process.env.PREVIEW_DATABASE_URL
    ) {
        throw new Error(
            'Preview isolation guard: set PREVIEW_DATABASE_URL to a dedicated test/staging Neon branch (never connect previews to production DATABASE_URL).'
        );
    }

    if (
        isPreview &&
        process.env.PRODUCTION_DB_HOST &&
        connectionString.includes(process.env.PRODUCTION_DB_HOST) &&
        process.env.ALLOW_PROD_DB_IN_PREVIEW !== 'true'
    ) {
        throw new Error(
            'Preview isolation guard: PREVIEW_DATABASE_URL matches PRODUCTION_DB_HOST. Aborting to protect production data.'
        );
    }

    const isLocal =
        connectionString.includes('localhost') ||
        connectionString.includes('127.0.0.1');

    const useSsl =
        process.env.PGSSL === 'true' ||
        (!isLocal && process.env.PGSSL !== 'false');

    const rejectUnauthorized =
        process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false';

    return {
        connectionString,
        max: Number(process.env.PG_POOL_MAX || 10),
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
        ...(useSsl ? { ssl: { rejectUnauthorized } } : {}),
    };
};

/**
 * Allow injecting an in-memory PostgreSQL executor (e.g. pg-mem) for automated tests.
 */
export const setPool = (poolLike) => {
    customExecutor = poolLike;
    pool = poolLike;
    connected = Boolean(poolLike);
};

export const getPool = () => {
    if (customExecutor) return customExecutor;
    if (!pool) {
        const cfg = buildPoolConfig();
        if (!cfg) return null;
        pool = new Pool(cfg);
        pool.on('error', (err) => {
            console.error('Unexpected PostgreSQL pool error:', err.message);
        });
    }
    return pool;
};

export const isDbConnected = () => connected;
export const getLastDbError = () => lastDbError;

/**
 * Execute a parameterized SQL query against PostgreSQL.
 */
export const query = async (text, params = []) => {
    const activePool = getPool();
    if (!activePool) {
        throw new Error('PostgreSQL is not configured. Set DATABASE_URL in backend/.env.');
    }
    return activePool.query(text, params);
};

/**
 * Run a callback inside a PostgreSQL transaction (`BEGIN` / `COMMIT` / `ROLLBACK`).
 */
export const withTransaction = async (fn) => {
    const activePool = getPool();
    if (!activePool) {
        throw new Error('PostgreSQL is not configured. Set DATABASE_URL in backend/.env.');
    }
    const client = await activePool.connect();
    try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
};

/**
 * Execute `backend/db/schema.sql` idempotently.
 */
export const ensureSchema = async () => {
    const schemaPath = path.resolve(__dirname, '../db/schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    await query(sql);
    console.log('✓ PostgreSQL schema & indexes verified');
};

/**
 * Connect to PostgreSQL, initialize schema, and auto-seed if catalog is empty.
 */
const connectDB = async () => {
    if (!normalizeDatabaseUrl(process.env.DATABASE_URL) && !customExecutor) {
        lastDbError = 'DATABASE_URL is not set';
        console.warn('⚠️ DATABASE_URL is not set. Please set it in backend/.env (Supabase / Neon / Render Postgres).');
        return;
    }

    try {
        await query('SELECT 1');
        connected = true;
        lastDbError = null;
        console.log('✓ PostgreSQL Connected');

        await ensureSchema();

        const countRes = await query('SELECT COUNT(*)::int AS cnt FROM products');
        const count = countRes.rows[0]?.cnt || 0;
        if (count === 0) {
            console.log('Product catalog is empty. Auto-seeding Vedika Ayurveda catalog...');
            const { seedDatabase } = await import('../seedProducts.js');
            await seedDatabase();
        }
    } catch (err) {
        connected = false;
        lastDbError = err.message;
        console.error(`PostgreSQL Connection Error: ${err.message}`);
        console.warn('⚠️ Server will continue in resilient mode. Check DATABASE_URL and network access.');
    }
};

export const closeDB = async () => {
    connected = false;
    if (pool && typeof pool.end === 'function') {
        await pool.end();
        pool = null;
        customExecutor = null;
    }
};

export default connectDB;
