/**
 * =============================================================================
 * PM2 ECOSYSTEM — Load Balancer via Cluster Mode
 * =============================================================================
 *
 * PM2 cluster mode starts N worker processes (one per CPU core) and
 * round-robin load-balances incoming requests between them, fully utilising
 * multi-core servers.
 *
 * Usage:
 *   npm install -g pm2
 *   pm2 start ecosystem.config.cjs
 *   pm2 save           # persist on reboot
 *   pm2 startup        # generate startup script
 *
 * Zero-downtime reload (hot restart without dropping requests):
 *   pm2 reload vedika-api
 *
 * Monitoring:
 *   pm2 monit          # real-time CPU / memory per worker
 *   pm2 logs vedika-api
 */

module.exports = {
  apps: [
    {
      name: 'vedika-api',
      script: 'server.js',

      // ── Cluster mode load balancing ──────────────────────────────────────
      // 'max' = one worker per available CPU core
      instances: process.env.NODE_INSTANCES || 'max',
      exec_mode: 'cluster',

      // ── Environment ──────────────────────────────────────────────────────
      env: {
        NODE_ENV: 'development',
        PORT: 5000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
      },

      // ── Worker management ────────────────────────────────────────────────
      // Restart a worker if it uses more than 512 MB (memory leak guard)
      max_memory_restart: '512M',

      // Wait 3 s before marking a worker healthy (allows DB connection)
      wait_ready: true,
      listen_timeout: 10000,

      // Kill a worker that doesn't shut down within 5 s
      kill_timeout: 5000,

      // Exponential back-off for crash loops
      exp_backoff_restart_delay: 100,

      // ── Logging ──────────────────────────────────────────────────────────
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: 'logs/error.log',
      out_file:   'logs/out.log',
      merge_logs: true,

      // ── Watch (dev only — disable in production) ─────────────────────────
      watch: false,
      ignore_watch: ['node_modules', 'logs'],
    },
  ],
};
