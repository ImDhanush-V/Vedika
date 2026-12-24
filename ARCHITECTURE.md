# VEDIKA Ayurveda — PostgreSQL Micro-Modular Architecture

This document explains how every part of the **VEDIKA Ayurveda** e-commerce platform connects end-to-end across **Frontend (React + Vite)**, **Backend (Express + Micro-Modules)**, **PostgreSQL**, **Payments (UPI + COD + optional Razorpay)**, and **Shipping (Shiprocket)**.

---

## 1. System Connection Map (How Everything Connects)

```
  [ Mobile / Laptop Browser ]
              │
              ▼
  [ Vercel / Cloudflare Frontend (React + Vite) ]
     • Uses VITE_API_URL  ──►  https://<your-backend>.onrender.com/api
     • CartContext + CartDrawer Micro-Modal (localStorage + /api/users/cart sync)
     • Checkout.tsx (Address + Pincode check + Guest Email OTP + UPI / COD / Razorpay)
     • Orders.tsx (Logged-in orders + Guest order tracking by Order ID + Phone/Email)
              │
              ▼ HTTPS + CORS (allowedOrigins in backend/server.js)
  [ Render Free Web Service (Node.js / Express) ]
     ├── routes/        ──► Rate limiting, input validation, JWT auth guards
     ├── controllers/   ──► Thin HTTP adapters
     ├── modules/       ──► Micro-modular domain logic:
     │     ├── auth/guestVerificationService.js  (Stateless HMAC Guest Email OTP)
     │     ├── catalog/productResolver.js        (UUID / legacyId / theme / name)
     │     ├── inventory/inventoryService.js     (Stock assert, deduct, restore)
     │     ├── pricing/pricingService.js         (Server-authoritative totals & coupons)
     │     ├── orders/orderFactory.js            (VD-YYYYMMDD-XXXX + address normalizer)
     │     ├── payments/razorpayGateway.js       (Gateway flags + HMAC verification)
     │     └── shipping/shippingService.js       (Shiprocket pincode ETA & COD check)
     ├── models/        ──► PostgreSQL repository models backed by db/pgModel.js
     ├── db/schema.sql  ──► Normalized PostgreSQL tables + UUIDs + JSONB + indexes
     └── config/
           ├── db.js         (pg.Pool + auto-schema + auto-seed)
           ├── email.js      (Gmail SMTP for Guest OTP, Order Receipts, Owner Alerts)
           └── shiprocket.js (Shiprocket Auth, Order, AWB, Label, Pickup)
              │
              ▼ SSL Connection Pool (DATABASE_URL)
  [ PostgreSQL (Neon / Supabase Free Tier) ]
     Tables: products, users, admins, site_settings, orders, reviews,
             coupons, returns, refunds, audit_logs, contact_messages
```

---

## 2. End-to-End Customer Flow (Mobile & Laptop)

1. **Browse & Add to Cart**:
   - Customer opens Home / Collections / Product Detail on mobile or desktop.
   - Clicking **Add to Cart** updates `CartContext` (matching across PostgreSQL UUID `_id` and `legacyId` `1..5`) and opens the **Cart Micro-Modal (`CartDrawer.tsx`)**.
   - If signed in, `CartContext` syncs with PostgreSQL via `POST /api/users/cart`.
2. **Checkout (Guest or Logged-In)**:
   - **Pincode Lookup**: Entering 6 digits auto-fills City/State and checks `GET /api/shiprocket/serviceability/:pincode` for delivery estimate and COD eligibility.
   - **Guest Verification (No Login Needed)**: If not logged in and `REQUIRE_GUEST_EMAIL_OTP=true`, the buyer verifies their email using a 6-digit OTP (`POST /api/upi/guest/send-otp` → `POST /api/upi/guest/verify-otp`).
   - **Payment Choice**:
     - **Direct Merchant UPI (0% Fee)**: Creates order `VD-YYYYMMDD-XXXX` (`POST /api/upi/create-order`), shows `upi://pay` app link + Official QR / Exact-Amount QR, then buyer submits 12-digit UTR (`POST /api/upi/submit-utr`).
     - **Cash on Delivery (COD)**: Creates confirmed COD order (`POST /api/payment/cod`) up to `COD_MAX_AMOUNT`.
     - **Razorpay (Optional)**: Enabled automatically if `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` are set.
3. **Order ID, Confirmation Emails & Tracking**:
   - Customer receives their `VD-YYYYMMDD-XXXX` Order Number on screen and via `sendOrderReceivedEmail`.
   - Owner receives instant email alert via `sendAdminOrderNotification` (`ADMIN_EMAIL`).
   - Customer can track anytime at `/orders` using Order Number + Phone/Email (`POST /api/orders/track`).
4. **Admin Verification & Shiprocket Dispatch (`/admin`)**:
   - For Direct UPI orders, Admin checks bank/UPI app for the UTR and clicks **Verify Payment** (`POST /api/upi/admin/verify`).
   - Admin clicks **Quick Ship** (`POST /api/shiprocket/orders/:id/quick-ship`) → creates Shiprocket shipment, assigns AWB, schedules pickup, and emails tracking to customer.
   - Shiprocket webhooks (`POST /api/shipping-webhook/webhook`) update tracking scans automatically.
