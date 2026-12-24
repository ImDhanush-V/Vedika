# VEDIKA Ayurveda — 100% Free End-to-End Hosting Guide (PostgreSQL Stack)

Everything in this stack runs on **₹0 / $0 fixed monthly cost** with **0% payment gateway fees**:

| Layer | Free Service | Free Allowance / Notes |
| --- | --- | --- |
| **PostgreSQL Database** | **Neon** (<https://neon.tech>) or **Supabase** (<https://supabase.com>) | Free forever PostgreSQL (500 MB), never expires after 30 days |
| **Backend API** | **Render Free Web Service** (<https://render.com>) | Deploys from `render.yaml`; keep warm with UptimeRobot |
| **Keep-Alive Ping** | **UptimeRobot Free** (<https://uptimerobot.com>) | Pings `/api/health` every 10 minutes so Render stays awake |
| **Frontend Storefront** | **Vercel Hobby Free** (<https://vercel.com>) | Free HTTPS, custom domain, global CDN, SPA rewrites (`frontend/vercel.json`) |
| **Payments** | **Direct Merchant UPI QR + UTR** + **COD** | **0% gateway fees**; money goes directly to your bank |
| **Emails & Guest OTP** | **Gmail SMTP + 16-char App Password** | Free up to 500 emails/day |
| **Shipping** | **Shiprocket Starter Plan** | ₹0/month subscription; pay only per shipped parcel |

---

## Step 1: Create Your Free PostgreSQL Database (Neon or Supabase)

### Option A: Neon (Fastest, 1 minute)
1. Sign up free at <https://neon.tech> and create a project named `vedika-ayurveda` (Region: **Singapore** or **Mumbai** if available).
2. Copy the **Connection String** (it looks like: `postgresql://neondb_owner:xxxx@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`).

### Option B: Supabase
1. Sign up free at <https://supabase.com> → **New Project**.
2. Go to **Project Settings → Database → Connection string (URI / Session pooler)** and copy the `postgresql://...` URL (replace `[YOUR-PASSWORD]` with your DB password).

> On first backend startup, `backend/config/db.js` automatically runs `backend/db/schema.sql` to create all 11 PostgreSQL tables and seeds your 5 Ayurvedic products, coupons (`VEDIKA10`, etc.), and initial admin account!

---

## Step 2: Generate a 16-Character Gmail App Password

> Note: A normal Gmail password (or a 9-char password) will be rejected by Gmail SMTP.

1. Open your Google Account (<https://myaccount.google.com/security>) and turn **ON** **2-Step Verification**.
2. Visit <https://myaccount.google.com/apppasswords>.
3. Create an App Password named `Vedika Store` → copy the **16-character code** (remove spaces).
4. Set:
   - `EMAIL_ID=yourstore@gmail.com`
   - `EMAIL_PASSWORD=your16charapppassword`
   - `ADMIN_EMAIL=yourstore@gmail.com` *(receives all new order & UTR confirmation alerts)*

---

## Step 3: Set Your Real Merchant UPI QR Code

1. Replace `frontend/public/images/vedika-upi-qr.jpeg` with your real GPay / PhonePe / Paytm Business / Bank QR code image.
2. Set `UPI_ID=yourmerchant@okaxis` and `UPI_DISPLAY_NAME=Vedika Ayurveda`.

---

## Step 4: Deploy Backend for Free on Render

1. Push your repository to **GitHub** (ensure `backend/.env` is gitignored and never pushed).
2. Go to <https://render.com> → **New + → Blueprint** → select your GitHub repo.
3. Render reads `render.yaml` automatically (`rootDir: backend`, `npm install`, `npm start`, `/api/health`).
4. Enter your Environment Variables in Render:
   - `DATABASE_URL` → Your Neon or Supabase `postgresql://...` URI
   - `FRONTEND_URL` → *(update right after Step 5 with your Vercel URL)*
   - `ADMIN_PASSWORD` → Strong admin login password
   - `ADMIN_EMAIL`, `EMAIL_ID`, `EMAIL_PASSWORD` → From Step 2
   - `UPI_ID`, `UPI_DISPLAY_NAME`, `UPI_QR_IMAGE` → From Step 3
   - `REQUIRE_EMAIL_VERIFICATION=true`
   - `REQUIRE_GUEST_EMAIL_OTP=true`
   - `GUEST_OTP_MODE=all` *(or `cod_only`)*
   - `PICKUP_PINCODE` → Your dispatch city pincode
   - `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION` → From Shiprocket
5. Copy your Render API URL (e.g. `https://vedika-ayurveda-api.onrender.com`) and verify `https://vedika-ayurveda-api.onrender.com/api/health` returns `{"status":"OK","ready":true}`.
6. Add a free monitor on <https://uptimerobot.com> hitting `https://vedika-ayurveda-api.onrender.com/api/health` every **10 minutes**.

---

## Step 5: Deploy Frontend for Free on Vercel & Align Both Ends

1. Go to <https://vercel.com> → **Add New Project** → import the same GitHub repo.
2. Set **Root Directory** to `frontend`.
3. Add **Environment Variables** in Vercel:
   - `VITE_API_URL=https://vedika-ayurveda-api.onrender.com/api`
   - `VITE_FRONTEND_URL=https://your-store.vercel.app`
4. Click **Deploy**.
5. Copy your live Vercel URL (e.g. `https://vedika-ayurveda.vercel.app`), go back to **Render → Environment**, set `FRONTEND_URL=https://vedika-ayurveda.vercel.app` (or comma-separated if you add a custom domain later), and save so CORS and email links match!

---

## Step 6: Configure Shiprocket Webhooks

1. In Shiprocket (<https://app.shiprocket.in>): **Settings → API → Add New API User** (put email/password in Render).
2. Under **Settings → API → Webhooks**:
   - **URL:** `https://vedika-ayurveda-api.onrender.com/api/shipping-webhook/webhook`
   - **Token (`x-api-key`):** copy `SHIPROCKET_WEBHOOK_TOKEN` from Render's Environment tab.
