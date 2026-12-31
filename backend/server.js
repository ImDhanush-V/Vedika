import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import zlib from "zlib";
import { fileURLToPath } from "url";
import helmet from "helmet";
import compression from "compression";
import connectDB, { closeDB, isDbConnected, getLastDbError } from "./config/db.js";
import { getCacheBackendStatus } from "./config/cache.js";
import { observabilityMiddleware, getMetricsSnapshot } from "./middleware/observability.js";
import { authMiddleware } from "./middleware/auth.js";
import { requireRole } from "./middleware/rbac.js";
import { createCsrfProtection } from "./middleware/csrf.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import shiprocketRoutes from "./routes/shiprocketRoutes.js";
import shiprocketWebhookRoutes from "./routes/shiprocketWebhookRoutes.js";
import upiRoutes from "./routes/upiRoutes.js";
import ecommerceRoutes from "./routes/ecommerceRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";

// Security imports
import { validateEnvironment } from "./config/security.js";
import { standardLimiter, publicLimiter } from "./middleware/rateLimiter.js";
import { globalSanitizer } from "./middleware/validation.js";

// Load environment variables (backend/.env first, then root .env.local from Neon CLI)
const __serverDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
const rootNeonEnv = path.resolve(__serverDir, "../.env.local");
if (fs.existsSync(rootNeonEnv)) {
    dotenv.config({ path: rootNeonEnv, override: false });
}

// Validate required environment variables on startup
validateEnvironment();

// Initialize express app
const app = express();

// Connect to PostgreSQL
connectDB();

// =============================================================================
// OBSERVABILITY (W3C traceparent / X-Request-Id / JSON logs / P95 latency)
// & REQUEST TIMEOUT GUARD (25s)
// =============================================================================

app.use(observabilityMiddleware);
app.use((req, res, next) => {
  res.setTimeout(25_000, () => {
    if (!res.headersSent) {
      res.status(504).json({ message: "Request timed out", requestId: req.requestId });
    }
  });
  next();
});

// =============================================================================
// COMPRESSION MIDDLEWARE — Brotli (br) + gzip fallback for API JSON payloads
// =============================================================================

app.use((req, res, next) => {
  const accept = req.headers["accept-encoding"] || "";
  if (!accept.includes("br") || req.method === "HEAD") return next();
  const origJson = res.json.bind(res);
  res.json = (body) => {
    try {
      const payload = Buffer.from(JSON.stringify(body), "utf8");
      if (payload.length < 1024 || res.headersSent) return origJson(body);
      const compressed = zlib.brotliCompressSync(payload, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
      });
      res.setHeader("Content-Encoding", "br");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("Content-Length", compressed.length);
      return res.end(compressed);
    } catch {
      return origJson(body);
    }
  };
  next();
});

app.use(
  compression({
    // Only compress responses above 1 KB (avoid overhead on tiny responses)
    threshold: 1024,
    // Compression level 6 is the sweet spot between speed and ratio
    level: 6,
    // Skip already-compressed assets (images, video, etc.)
    filter: (req, res) => {
      if (res.getHeader("Content-Encoding")) return false;
      const ct = res.getHeader("Content-Type") || "";
      if (/image|video|audio|font/.test(ct)) return false;
      return compression.filter(req, res);
    },
  })
);

// =============================================================================
// SECURITY MIDDLEWARE (Applied before routes)
// =============================================================================

// Force HTTPS in production behind reverse proxy (Render / Cloudflare)
app.set("trust proxy", 1);
app.use((req, res, next) => {
  if (
    process.env.NODE_ENV === "production" &&
    req.path !== "/api/health" &&
    req.headers["x-forwarded-proto"] === "http"
  ) {
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  }
  next();
});

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  })
);

// =============================================================================
// CDN & STATIC CACHE HEADERS — applied globally
// =============================================================================

app.use((req, res, next) => {
  // Public GET endpoints: tell CDN/browser to cache briefly
  if (req.method === "GET") {
    const path = req.path;
    if (path.startsWith("/api/products")) {
      // Products: short browser/CDN cache so Admin price/product edits appear quickly
      res.setHeader("Cache-Control", "public, max-age=10, s-maxage=30, stale-while-revalidate=15");
      res.setHeader("Vary", "Accept-Encoding, Accept");
    } else if (path.startsWith("/api/reviews")) {
      res.setHeader("Cache-Control", "public, max-age=120, s-maxage=300");
    } else if (path.startsWith("/api/health")) {
      res.setHeader("Cache-Control", "no-cache");
    } else if (path.startsWith("/api/orders") || path.startsWith("/api/users") || path.startsWith("/api/admin")) {
      // Private / user-specific data: never cache at CDN
      res.setHeader("Cache-Control", "private, no-store");
    }
  }
  next();
});

// =============================================================================
// CORS CONFIGURATION
// =============================================================================

const envOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);

const isProd = process.env.NODE_ENV === "production";
const allowedOrigins = [
  ...(isProd ? [] : [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:3000",
    "http://localhost:4173",
  ]),
  "https://vedikaayurveda.in",
  "https://www.vedikaayurveda.in",
  "https://vedika.skinn.workers.dev",
  ...envOrigins,
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, server-to-server, curl, health checks)
      if (!origin) return callback(null, true);

      // Strict exact-origin allowlist (prevents wildcard subdomain hijack with credentials)
      const isAllowed =
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV === "development";

      if (isAllowed) {
        callback(null, true);
      } else {
        console.warn("CORS blocked origin:", origin);
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

// =============================================================================
// BODY PARSING & SANITIZATION
// =============================================================================

// API Payload compression: keep limit reasonable to avoid large attack vectors
// Preserve raw body for Razorpay webhook HMAC-SHA256 signature verification
app.use(express.json({
  limit: "15kb",
  verify: (req, res, buf) => {
    if (req.originalUrl && req.originalUrl.startsWith("/api/payment/webhook")) {
      req.rawBody = buf;
    }
  },
}));
app.use(express.urlencoded({ extended: true, limit: "15kb" }));

// Global input sanitization - prevents NoSQL injection and XSS
app.use(globalSanitizer);

// CSRF protection for cookie-authenticated state-changing requests
app.use(createCsrfProtection(allowedOrigins));

// =============================================================================
// RATE LIMITING
// =============================================================================

// Apply standard rate limiting to all routes
app.use("/api", standardLimiter);

// Public product routes have higher limits
app.use("/api/products", publicLimiter);

// =============================================================================
// REQUEST LOGGING (deferred — non-critical, does not block)
// =============================================================================

app.use((req, res, next) => {
  // Non-blocking log: schedule via setImmediate so it runs after response
  const start = Date.now();
  res.on("finish", () => {
    setImmediate(() => {
      const safePath = req.path.replace(/[<>]/g, "").substring(0, 200);
      const duration = Date.now() - start;
      console.log(
        `${new Date().toISOString()} ${req.method} ${safePath} ${res.statusCode} ${duration}ms`
      );
    });
  });
  next();
});

// =============================================================================
// API ROUTES
// =============================================================================

// Vedika core ecommerce & UPI
app.use("/api/upi", upiRoutes);
app.use("/api/ecommerce", ecommerceRoutes);

// Catalog, orders, users, reviews
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/users", userRoutes);
app.use("/api/reviews", reviewRoutes);

// Admin portal
app.use("/api/admin", adminRoutes);

// Contact inquiries
app.use("/api/contact", contactRoutes);

// Shipping & Fulfillment (Shiprocket)
app.use("/api/shiprocket", shiprocketRoutes);
app.use("/api/shipping-webhook", shiprocketWebhookRoutes);

// Optional legacy payment routes
app.use("/api/payment", paymentRoutes);

// =============================================================================
// HEALTH CHECK — Load balancer / Kubernetes readiness probe
// =============================================================================

app.get("/api/health", (req, res) => {
  const memUsage = process.memoryUsage();
  const dbReady = isDbConnected();
  const metrics = getMetricsSnapshot();
  res.json({
    status: "OK",
    service: "VEDIKA Ayurveda Ecommerce Backend",
    timestamp: new Date().toISOString(),
    version: "2.0.0",
    uptime: Math.round(process.uptime()),
    database: dbReady ? "connected" : (getLastDbError() || "disconnected"),
    cacheBackend: getCacheBackendStatus(),
    p95LatencyMs: metrics.latency.p95Ms,
    traceId: req.traceId,
    memory: {
      heapUsed:  Math.round(memUsage.heapUsed  / 1024 / 1024) + " MB",
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + " MB",
      rss:       Math.round(memUsage.rss       / 1024 / 1024) + " MB",
    },
    // Signal to load balancer that the node is ready
    ready: true,
  });
});

// Admin-protected observability metrics (P50/P95/P99 latency, circuit breakers, queue)
app.get("/api/metrics", authMiddleware, requireRole("super_admin", "admin"), (req, res) => {
  res.json({
    cacheBackend: getCacheBackendStatus(),
    ...getMetricsSnapshot(),
  });
});

// Root welcome route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "VEDIKA Luxury Ayurvedic Wellness API is live.",
    endpoints: {
      health:        "/api/health",
      products:      "/api/products",
      upiConfig:     "/api/upi/config",
      calculateCart: "/api/upi/calculate",
      createOrder:   "/api/upi/create-order",
      submitUtr:     "/api/upi/submit-utr",
      orderStatus:   "/api/upi/order-status/:id",
      trackOrder:    "/api/orders/track",
    },
  });
});

// =============================================================================
// ERROR HANDLING
// =============================================================================

app.use((err, req, res, next) => {
  console.error(`Error: ${err.message}`);
  if (process.env.NODE_ENV === "development") {
    console.error(err.stack);
  }

  const statusCode = err.status || 500;
  res.status(statusCode).json({
    success: false,
    message: statusCode === 500 ? "Internal server error" : err.message,
    error:
      process.env.NODE_ENV === "development"
        ? { message: err.message, stack: err.stack }
        : undefined,
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// =============================================================================
// START SERVER — Graceful shutdown support
// =============================================================================

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`✓ Vedika Server is running on port ${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`✓ Compression: gzip/brotli enabled`);
  console.log(`✓ Connection pooling: active`);
  console.log(`✓ Server-side cache: active`);
});

// Graceful shutdown — lets load balancer drain requests before killing
function gracefulShutdown(signal) {
  console.log(`\n${signal} received. Starting graceful shutdown...`);
  server.close((err) => {
    if (err) {
      console.error("Error during shutdown:", err);
      process.exit(1);
    }
    console.log("✓ HTTP server closed.");
    // Close PostgreSQL connection pool cleanly
    closeDB().then(() => {
      console.log("✓ PostgreSQL pool closed.");
      process.exit(0);
    }).catch(() => process.exit(1));
  });
  // Force kill after 30 s
  setTimeout(() => { console.error("Forced shutdown."); process.exit(1); }, 30000);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT",  () => gracefulShutdown("SIGINT"));

export default app;
