-- =============================================================================
-- VEDIKA AYURVEDA — POSTGRESQL RELATIONAL SCHEMA
-- Compatible with PostgreSQL 14+, Supabase, Neon, and Render Postgres
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── 1. Products ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    legacy_id            INTEGER,
    name                 TEXT NOT NULL,
    theme                TEXT,
    headline             TEXT DEFAULT '',
    subheadline          TEXT DEFAULT '',
    badge                TEXT DEFAULT '',
    volume_text          TEXT DEFAULT '',
    botanical_accent     TEXT DEFAULT '',
    bg_gradient          TEXT DEFAULT '',
    category             TEXT NOT NULL,
    price                NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    image                TEXT NOT NULL,
    images               JSONB NOT NULL DEFAULT '[]'::jsonb,
    description          TEXT NOT NULL,
    detailed_description TEXT DEFAULT '',
    features             JSONB NOT NULL DEFAULT '[]'::jsonb,
    scrolly_features     JSONB NOT NULL DEFAULT '[]'::jsonb,
    specifications       JSONB NOT NULL DEFAULT '{}'::jsonb,
    colors               JSONB NOT NULL DEFAULT '[]'::jsonb,
    stock                INTEGER NOT NULL DEFAULT 50 CHECK (stock >= 0),
    in_stock             BOOLEAN NOT NULL DEFAULT TRUE,
    rating               NUMERIC(3, 2) NOT NULL DEFAULT 4.8,
    reviews              INTEGER NOT NULL DEFAULT 18,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_stock_legacy ON products (category, in_stock DESC, legacy_id ASC);
CREATE INDEX IF NOT EXISTS idx_products_legacy_id ON products (legacy_id);
CREATE INDEX IF NOT EXISTS idx_products_theme ON products (theme);
CREATE INDEX IF NOT EXISTS idx_products_price ON products (price);
CREATE INDEX IF NOT EXISTS idx_products_created_desc ON products (created_at DESC);

-- ── 2. Users ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                      TEXT NOT NULL,
    email                     TEXT NOT NULL UNIQUE,
    password                  TEXT NOT NULL,
    is_verified               BOOLEAN NOT NULL DEFAULT FALSE,
    verification_token        TEXT,
    verification_token_expires TIMESTAMPTZ,
    reset_password_token      TEXT,
    reset_password_expires    TIMESTAMPTZ,
    password_history          JSONB NOT NULL DEFAULT '[]'::jsonb,
    failed_login_attempts     INTEGER NOT NULL DEFAULT 0,
    lock_until                TIMESTAMPTZ,
    password_changed_at       TIMESTAMPTZ,
    two_factor_enabled        BOOLEAN NOT NULL DEFAULT FALSE,
    two_factor_secret         TEXT,
    two_factor_expires        TIMESTAMPTZ,
    phone                     TEXT,
    gender                    TEXT DEFAULT '',
    date_of_birth             TIMESTAMPTZ,
    profile_image             TEXT DEFAULT '',
    addresses                 JSONB NOT NULL DEFAULT '[]'::jsonb,
    cart                      JSONB NOT NULL DEFAULT '[]'::jsonb,
    wishlist                  JSONB NOT NULL DEFAULT '[]'::jsonb,
    orders                    JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_verification_token ON users (verification_token);
CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users (reset_password_token);

-- ── 3. Admins & Site Settings ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
    id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username               TEXT NOT NULL UNIQUE,
    email                  TEXT UNIQUE,
    password               TEXT NOT NULL,
    role                   TEXT NOT NULL DEFAULT 'admin',
    permissions            JSONB NOT NULL DEFAULT '{"manageProducts":true,"manageOrders":true,"manageUsers":false,"viewAnalytics":true,"manageAdmins":false,"manageSettings":false}'::jsonb,
    is_active              BOOLEAN NOT NULL DEFAULT TRUE,
    last_login             TIMESTAMPTZ,
    login_history          JSONB NOT NULL DEFAULT '[]'::jsonb,
    failed_login_attempts  INTEGER NOT NULL DEFAULT 0,
    lock_until             TIMESTAMPTZ,
    two_factor_enabled     BOOLEAN NOT NULL DEFAULT FALSE,
    two_factor_secret      TEXT,
    profile_image          TEXT,
    reset_password_token   TEXT,
    reset_password_expires TIMESTAMPTZ,
    password_history       JSONB NOT NULL DEFAULT '[]'::jsonb,
    password_changed_at    TIMESTAMPTZ,
    created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_settings (
    id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recovery_email            TEXT NOT NULL DEFAULT 'pureayurvedicvedika@gmail.com',
    site_name                 TEXT NOT NULL DEFAULT 'Vedika Ayurveda',
    support_email             TEXT NOT NULL DEFAULT 'pureayurvedicvedika@gmail.com',
    platform_charges          NUMERIC(12, 2) NOT NULL DEFAULT 0,
    delivery_charges          NUMERIC(12, 2) NOT NULL DEFAULT 0,
    cod_enabled               BOOLEAN NOT NULL DEFAULT TRUE,
    pickup_address            JSONB NOT NULL DEFAULT '{"pickupLocationName":"Primary","country":"India"}'::jsonb,
    pickup_address_configured BOOLEAN NOT NULL DEFAULT FALSE,
    lens_settings             JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── 4. Orders ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number          TEXT UNIQUE,
    user_id               UUID REFERENCES users(id) ON DELETE SET NULL,
    customer_name         TEXT NOT NULL,
    customer_email        TEXT DEFAULT '',
    customer_phone        TEXT,
    items                 JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_amount          NUMERIC(12, 2) NOT NULL,
    subtotal              NUMERIC(12, 2) NOT NULL DEFAULT 0,
    shipping_fee          NUMERIC(12, 2) NOT NULL DEFAULT 0,
    discount              NUMERIC(12, 2) NOT NULL DEFAULT 0,
    coupon_code           TEXT,
    status                TEXT NOT NULL DEFAULT 'pending',
    shipping_address      JSONB NOT NULL DEFAULT '{}'::jsonb,
    payment_method        TEXT NOT NULL DEFAULT 'upi',
    upi_payment_status    TEXT,
    upi_utr               TEXT,
    upi_screenshot_url    TEXT,
    upi_utr_submitted_at  TIMESTAMPTZ,
    upi_verified_at       TIMESTAMPTZ,
    upi_verified_by       TEXT,
    upi_rejected_at       TIMESTAMPTZ,
    upi_rejected_by       TEXT,
    upi_rejection_reason  TEXT,
    payment_status        TEXT NOT NULL DEFAULT 'pending',
    payment_id            TEXT,
    razorpay_order_id     TEXT,
    razorpay_payment_id   TEXT,
    razorpay_signature    TEXT,
    refund_status         TEXT NOT NULL DEFAULT 'not_applicable',
    refund_id             TEXT,
    refund_amount         NUMERIC(12, 2),
    refund_initiated_at   TIMESTAMPTZ,
    refund_completed_at   TIMESTAMPTZ,
    refund_notes          TEXT,
    payment_token         TEXT,
    payment_token_expires TIMESTAMPTZ,
    stock_reserved        BOOLEAN NOT NULL DEFAULT FALSE,
    stock_deducted_at     TIMESTAMPTZ,
    notes                 TEXT,
    admin_notes           TEXT,
    emails_sent           JSONB NOT NULL DEFAULT '{}'::jsonb,
    hidden_from_user      BOOLEAN NOT NULL DEFAULT FALSE,
    webhook_events        JSONB NOT NULL DEFAULT '[]'::jsonb,
    payment_timeline      JSONB NOT NULL DEFAULT '[]'::jsonb,
    shiprocket            JSONB NOT NULL DEFAULT '{"shipmentStatus":"not_created","trackingHistory":[]}'::jsonb,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_status ON orders (user_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders (customer_email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders (payment_status, upi_payment_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created_desc ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_payment_token ON orders (payment_token);
CREATE INDEX IF NOT EXISTS idx_orders_razorpay_id ON orders (razorpay_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_upi_utr ON orders (upi_utr);

-- ── 5. Reviews ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id        UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name         TEXT NOT NULL,
    user_email        TEXT NOT NULL,
    rating            INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title             TEXT NOT NULL,
    comment           TEXT NOT NULL,
    verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
    order_id          UUID REFERENCES orders(id) ON DELETE SET NULL,
    helpful_votes     INTEGER NOT NULL DEFAULT 0,
    helpful_voters    JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_approved       BOOLEAN NOT NULL DEFAULT TRUE,
    admin_response    JSONB,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product_approved ON reviews (product_id, is_approved, created_at DESC);

-- ── 6. Coupons, Returns, Refunds, Audit Logs ─────────────────────────────────
CREATE TABLE IF NOT EXISTS coupons (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code             TEXT NOT NULL UNIQUE,
    discount_type    TEXT NOT NULL,
    discount_value   NUMERIC(12, 2) NOT NULL CHECK (discount_value >= 0),
    minimum_order    NUMERIC(12, 2) NOT NULL DEFAULT 0,
    maximum_discount NUMERIC(12, 2),
    usage_limit      INTEGER,
    per_user_limit   INTEGER DEFAULT 1,
    used_count       INTEGER NOT NULL DEFAULT 0,
    used_by          JSONB NOT NULL DEFAULT '[]'::jsonb,
    starts_at        TIMESTAMPTZ DEFAULT NOW(),
    expires_at       TIMESTAMPTZ,
    active           BOOLEAN NOT NULL DEFAULT TRUE,
    description      TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coupons_active_dates ON coupons (active, starts_at, expires_at);

CREATE TABLE IF NOT EXISTS returns (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id         UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    order_number     TEXT,
    user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
    customer_name    TEXT,
    customer_email   TEXT,
    customer_phone   TEXT,
    reason           TEXT NOT NULL,
    description      TEXT NOT NULL,
    images           JSONB NOT NULL DEFAULT '[]'::jsonb,
    status           TEXT NOT NULL DEFAULT 'REQUESTED',
    admin_notes      TEXT,
    processed_by     TEXT,
    processed_at     TIMESTAMPTZ,
    tracking_details TEXT,
    refund_id        UUID,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_returns_order_id ON returns (order_id);
CREATE INDEX IF NOT EXISTS idx_returns_status ON returns (status);

CREATE TABLE IF NOT EXISTS refunds (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id         UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    order_number     TEXT,
    return_id        UUID REFERENCES returns(id) ON DELETE SET NULL,
    user_id          UUID REFERENCES users(id) ON DELETE SET NULL,
    customer_name    TEXT,
    customer_email   TEXT,
    refund_amount    NUMERIC(12, 2) NOT NULL CHECK (refund_amount >= 0),
    refund_method    TEXT NOT NULL,
    refund_status    TEXT NOT NULL DEFAULT 'PENDING',
    refund_reference TEXT,
    bank_details     JSONB NOT NULL DEFAULT '{}'::jsonb,
    processed_by     TEXT,
    processed_at     TIMESTAMPTZ,
    notes            TEXT,
    failure_reason   TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refunds_order_id ON refunds (order_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON refunds (refund_status);

CREATE TABLE IF NOT EXISTS audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_username  TEXT NOT NULL,
    action          TEXT NOT NULL,
    order_id        UUID REFERENCES orders(id) ON DELETE SET NULL,
    order_number    TEXT,
    previous_status TEXT,
    new_status      TEXT,
    metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_desc ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_order_id ON audit_logs (order_id);

-- ── 7. Contact Messages ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_messages (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name             TEXT NOT NULL,
    email            TEXT NOT NULL,
    phone            TEXT DEFAULT '',
    subject          TEXT NOT NULL,
    message          TEXT NOT NULL,
    status           TEXT NOT NULL DEFAULT 'new',
    email_dispatched BOOLEAN NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_created_desc ON contact_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages (status);
CREATE INDEX IF NOT EXISTS idx_contact_messages_status_created ON contact_messages (status, created_at DESC);

-- ── 8. Storefront Funnel & Analytics Events ──────────────────────────────────
CREATE TABLE IF NOT EXISTS store_events (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id     TEXT NOT NULL,
    event_type     TEXT NOT NULL,
    product_id     TEXT,
    product_name   TEXT,
    quantity       INTEGER NOT NULL DEFAULT 1,
    cart_value     NUMERIC(12, 2) NOT NULL DEFAULT 0,
    customer_name  TEXT,
    customer_email TEXT,
    customer_phone TEXT,
    order_number   TEXT,
    metadata       JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_events_created_desc ON store_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_events_type_created ON store_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_events_session ON store_events (session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_events_product ON store_events (product_name, event_type);

-- ── 9. Creator & Brand Collaboration columns on coupons (safe upgrade) ───────
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS partner_name TEXT;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS partner_email TEXT;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS commission_percent NUMERIC(5, 2) NOT NULL DEFAULT 0;
