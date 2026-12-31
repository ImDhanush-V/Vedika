import nodemailer from 'nodemailer';
import { createQuickActionToken } from '../modules/auth/quickActionToken.js';
import { getCircuitBreaker } from '../modules/resilience/circuitBreaker.js';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Parse `"Display Name" <addr@example.com>` into { name, email }
const parseFromAddress = (fromStr = '') => {
  const match = String(fromStr).match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>\s*$/);
  if (match) return { name: match[1].trim(), email: match[2].trim() };
  return { name: 'VEDIKA Ayurveda', email: String(fromStr || process.env.EMAIL_ID || '').trim() };
};

const cleanEnvSecret = (val = '') =>
  String(val || '').trim().replace(/^['"]+|['"]+$/g, '').trim();

// Create transporter: prefers HTTPS email APIs (Brevo / Resend) because Render Free
// blocks outbound SMTP ports (25/465/587), and falls back to Gmail SMTP with fast timeouts.
const createTransporter = () => {
  // 1. Brevo HTTP API (300 free emails/day over HTTPS port 443)
  const brevoKey = cleanEnvSecret(process.env.BREVO_API_KEY);
  if (brevoKey) {
    return {
      sendMail: async (mailOptions) => {
        if (/^xsmtpsib-/i.test(brevoKey)) {
          throw new Error('BREVO_API_KEY is an SMTP key (xsmtpsib-...). Please use a REST API v3 key (xkeysib-...) from Brevo → SMTP & API → API Keys.');
        }
        const sender = parseFromAddress(process.env.EMAIL_FROM || mailOptions.from || process.env.EMAIL_ID);
        const toList = (Array.isArray(mailOptions.to) ? mailOptions.to : [mailOptions.to])
          .filter(Boolean)
          .map((email) => ({ email: String(email).trim() }));
        const res = await getCircuitBreaker('brevo-email-api', { failureThreshold: 5, resetTimeoutMs: 30_000, timeoutMs: 10_000 })
          .execute(() => fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
              'api-key': brevoKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              sender,
              to: toList,
              replyTo: mailOptions.replyTo ? { email: mailOptions.replyTo } : undefined,
              subject: mailOptions.subject,
              htmlContent: mailOptions.html,
            }),
            signal: AbortSignal.timeout(10000),
          }));
        if (!res.ok) {
          const body = await res.text();
          const hint = res.status === 401
            ? ` (expected xkeysib-... key; received length=${brevoKey.length}, hasPrefixXkeysib=${/^xkeysib-/i.test(brevoKey)})`
            : '';
          throw new Error(`Brevo API error (${res.status}): ${body.slice(0, 200)}${hint}`);
        }
        return res.json();
      },
    };
  }

  // 2. Resend HTTP API (100 free emails/day over HTTPS port 443)
  const resendKey = cleanEnvSecret(process.env.RESEND_API_KEY);
  if (resendKey) {
    return {
      sendMail: async (mailOptions) => {
        const from = process.env.EMAIL_FROM || mailOptions.from || 'VEDIKA Ayurveda <onboarding@resend.dev>';
        const res = await getCircuitBreaker('resend-email-api', { failureThreshold: 5, resetTimeoutMs: 30_000, timeoutMs: 10_000 })
          .execute(() => fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from,
              to: Array.isArray(mailOptions.to) ? mailOptions.to : [mailOptions.to],
              reply_to: mailOptions.replyTo || undefined,
              subject: mailOptions.subject,
              html: mailOptions.html,
            }),
            signal: AbortSignal.timeout(10000),
          }));
        if (!res.ok) {
          const body = await res.text();
          throw new Error(`Resend API error (${res.status}): ${body.slice(0, 200)}`);
        }
        return res.json();
      },
    };
  }

  // 3. Gmail SMTP fallback (with explicit timeouts so blocked SMTP never hangs requests)
  if (!process.env.EMAIL_ID || !process.env.EMAIL_PASSWORD) {
    console.warn('Email credentials not configured. Email sending will be disabled.');
    return null;
  }

  try {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_ID,
        pass: process.env.EMAIL_PASSWORD,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  } catch (error) {
    console.error('Failed to create email transporter:', error);
    return null;
  }
};

// Send verification email
export const sendVerificationEmail = async (email, name, token) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve(); // Don't throw error, just skip
  }

  const verificationUrl = `${getBrandBaseUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  const safeName = escapeHtml(name || 'Friend');

  const content = `
    <p style="font-size:15px;color:#191614;margin:0 0 12px 0;">Namaste ${safeName},</p>
    <p style="font-size:14px;color:#5C4E42;line-height:1.7;margin:0 0 22px 0;">
      Welcome to <strong>Vedika Ayurveda</strong> — a quieter space for small-batch botanical rituals rooted in timeless Indian wisdom. Confirm your email below to unlock faster checkout, saved rituals, and order updates.
    </p>
    <div style="text-align:center;margin:26px 0;">
      <a href="${verificationUrl}" style="display:inline-block;background:#87322A;color:#ffffff !important;padding:14px 34px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.3px;">Verify My Email &rarr;</a>
    </div>
    <p style="font-size:12px;color:#8C7B6B;line-height:1.6;margin:18px 0 0 0;text-align:center;">
      This link stays active for 24 hours. Didn&rsquo;t sign up? You can safely ignore this message.
    </p>
    <p style="font-size:11px;color:#9C8C7C;word-break:break-all;margin:14px 0 0 0;text-align:center;">
      ${verificationUrl}
    </p>
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: email,
    subject: 'Welcome to Vedika — Verify Your Email',
    html: getEmailTemplate('Welcome to Vedika', 'Your daily botanical ritual begins here', content),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Verification email sent to ${email}`);
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send verification email');
  }
};

// Send password reset email
export const sendPasswordResetEmail = async (email, name, token) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve(); // Don't throw error, just skip
  }

  const resetUrl = `${getBrandBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const safeName = escapeHtml(name || 'Friend');

  const content = `
    <p style="font-size:15px;color:#191614;margin:0 0 12px 0;">Hi ${safeName},</p>
    <p style="font-size:14px;color:#5C4E42;line-height:1.7;margin:0 0 22px 0;">
      We received a request to reset your Vedika Ayurveda password. Tap the button below to choose a fresh password and get back to your account.
    </p>
    <div style="text-align:center;margin:26px 0;">
      <a href="${resetUrl}" style="display:inline-block;background:#87322A;color:#ffffff !important;padding:14px 34px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:600;">Reset Password &rarr;</a>
    </div>
    <p style="font-size:12px;color:#8C7B6B;line-height:1.6;margin:18px 0 0 0;text-align:center;">
      This single-use link expires in <strong>1 hour</strong>. If you didn&rsquo;t request this, no action is needed.
    </p>
    <p style="font-size:11px;color:#9C8C7C;word-break:break-all;margin:14px 0 0 0;text-align:center;">
      ${resetUrl}
    </p>
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: email,
    subject: 'Reset Your Password — Vedika Ayurveda',
    html: getEmailTemplate('Reset Your Password', 'Quick and safe account recovery', content),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send password reset email');
  }
};

// Send admin password reset email
export const sendAdminPasswordResetEmail = async (email, username, token) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve();
  }

  const adminPath = (process.env.ADMIN_PATH || '/Lord').replace(/\/+$/, '');
  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}${adminPath}/reset-password?token=${token}`;

  const mailOptions = {
    from: `"VEDIKA Admin" <${process.env.EMAIL_ID}>`,
    to: email,
    subject: 'Admin Password Reset Request - VEDIKA Ayurveda',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #87322A 0%, #C69745 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #FAF5EE; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background: #87322A; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px; }
            .warning { background: #fef3c7; border: 1px solid #f59e0b; padding: 15px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Admin Password Reset</h1>
            </div>
            <div class="content">
              <h2>Hi ${username},</h2>
              <p>A password reset was requested for your VEDIKA Ayurveda admin account. Click the button below to reset your password:</p>
              <center>
                <a href="${resetUrl}" class="button">Reset Admin Password</a>
              </center>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #6b7280;">${resetUrl}</p>
              <div class="warning">
                <strong>⚠️ Security Notice:</strong> This link will expire in 1 hour. If you didn't request this password reset, please ignore this email and ensure your account is secure.
              </div>
              <p>Best regards,<br>The VEDIKA Ayurveda System</p>
            </div>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} VEDIKA Ayurveda Admin Panel. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Admin password reset email sent to ${email}`);
  } catch (error) {
    console.error('Error sending admin email:', error);
    throw new Error('Failed to send admin password reset email');
  }
};

// Send bill/invoice email
export const sendBillEmail = async (customerEmail, customerName, order) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve();
  }

  // Calculate totals
  const subtotal = order.totalAmount;
  const tax = subtotal * 0.18; // 18% GST
  const total = subtotal;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: customerEmail,
    subject: `Invoice for Order #${order.orderNumber || order._id.toString().slice(-8)} - VEDIKA Ayurveda`,
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 800px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #87322A 0%, #C69745 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .invoice-details { background: #FAF5EE; padding: 20px; border-radius: 0 0 10px 10px; }
            .bill-to { background: #fff; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #e5e7eb; }
            .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .items-table th { background: #87322A; color: white; padding: 12px; text-align: left; }
            .items-table td { padding: 12px; border-bottom: 1px solid #e5e7eb; }
            .total-section { background: #fff; padding: 15px; border-radius: 8px; margin: 20px 0; border: 2px solid #C69745; }
            .total-row { display: flex; justify-content: space-between; margin: 8px 0; }
            .grand-total { font-size: 1.5em; font-weight: bold; color: #87322A; border-top: 2px solid #C69745; padding-top: 10px; margin-top: 10px; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; padding: 20px; border-top: 1px solid #e5e7eb; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>INVOICE</h1>
              <p style="margin: 10px 0;">VEDIKA Ayurveda</p>
            </div>
            <div class="invoice-details">
              <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
                <div>
                  <p><strong>Invoice Number:</strong> INV-${order.orderNumber || order._id.toString().slice(-8)}</p>
                  <p><strong>Order ID:</strong> ${order.orderNumber || order._id}</p>
                  <p><strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
                <div style="text-align: right;">
                  <p><strong>Payment Status:</strong> <span style="color: ${order.paymentStatus === 'paid' ? '#10b981' : '#f59e0b'};">${order.paymentStatus.toUpperCase()}</span></p>
                  <p><strong>Order Status:</strong> ${order.status.toUpperCase()}</p>
                </div>
              </div>

              <div class="bill-to">
                <h3 style="margin-top: 0; color: #87322A;">Bill To:</h3>
                <p><strong>${customerName}</strong></p>
                <p>${customerEmail}</p>
                ${order.shippingAddress ? `
                  <p>${order.shippingAddress.street}</p>
                  <p>${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.zipCode || order.shippingAddress.pincode || ''}</p>
                  <p>${order.shippingAddress.country}</p>
                  ${order.shippingAddress.phone ? `<p>Phone: ${order.shippingAddress.phone}</p>` : ''}
                ` : ''}
              </div>

              <table class="items-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  ${order.items.map(item => `
                    <tr>
                      <td>
                        <strong>${item.productName}</strong>
                        ${item.selectedColor ? `<br><small>Variant: ${item.selectedColor}</small>` : ''}
                      </td>
                      <td>${item.quantity}</td>
                      <td>₹${item.price.toFixed(2)}</td>
                      <td>₹${(item.price * item.quantity).toFixed(2)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>

              <div class="total-section">
                <div class="total-row">
                  <span>Subtotal:</span>
                  <span>₹${subtotal.toFixed(2)}</span>
                </div>
                <div class="total-row grand-total">
                  <span>GRAND TOTAL:</span>
                  <span>₹${total.toFixed(2)}</span>
                </div>
              </div>

              <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #C69745;">
                <p style="margin: 0;"><strong>Payment Method:</strong> ${order.paymentMethod || 'N/A'}</p>
                ${(order.upiUtr || order.paymentId) ? `<p style="margin: 5px 0 0 0;"><strong>Transaction / UTR ID:</strong> ${order.upiUtr || order.paymentId}</p>` : ''}
              </div>

              <div style="margin: 20px 0; padding: 15px; background: #f0fdf4; border-radius: 8px; border-left: 4px solid #10b981;">
                <p style="margin: 0;"><strong>Thank you for your purchase!</strong></p>
                <p style="margin: 5px 0 0 0;">If you have any questions about this invoice, please contact us at pureayurvedicvedika@gmail.com or +91 93801 64882</p>
              </div>
            </div>
            <div class="footer">
              <p><strong>VEDIKA Ayurveda</strong></p>
              <p>Ancient Ayurvedic wisdom. Modern beauty rituals.</p>
              <p>&copy; ${new Date().getFullYear()} VEDIKA Ayurveda. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Bill email sent to ${customerEmail}`);
  } catch (error) {
    console.error('Error sending bill email:', error);
    throw new Error('Failed to send bill email');
  }
};

const getBrandBaseUrl = () =>
  (process.env.FRONTEND_URL || 'https://vedikaayurveda.in')
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');

const getBrandApiUrl = () =>
  (process.env.BACKEND_URL || process.env.API_PUBLIC_URL || 'https://vedika-ayurveda-api.onrender.com')
    .trim()
    .replace(/\/+$/, '');

const resolveEmailImageUrl = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  const val = raw.trim();
  if (/^https?:\/\//i.test(val)) return val;
  if (val.startsWith('/')) return `${getBrandBaseUrl()}${val}`;
  return `${getBrandBaseUrl()}/${val}`;
};

const getBrandLogoHtml = () => {
  const logoUrl = `${getBrandBaseUrl()}/images/logo.jpg`;
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
      <tr>
        <td style="text-align:center;">
          <a href="${getBrandBaseUrl()}" style="text-decoration:none;">
            <img src="${logoUrl}" alt="VEDIKA Ayurveda" width="60" height="60" style="width:60px;height:60px;border-radius:999px;object-fit:cover;display:block;margin:0 auto 10px auto;border:2px solid #C69745;" />
          </a>
          <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:600;letter-spacing:6px;color:#191614;text-transform:uppercase;line-height:1.2;">VEDIKA</div>
          <div style="font-family:Arial,sans-serif;font-size:9px;letter-spacing:3px;color:#9A6E26;text-transform:uppercase;margin-top:4px;">Pure Ayurvedic Rituals</div>
        </td>
      </tr>
    </table>
  `;
};

const renderJourneyBar = (activeStep = 1) => {
  const steps = ['Ordered', 'Preparing', 'Shipped', 'Delivered'];
  const cells = steps.map((label, idx) => {
    const num = idx + 1;
    const isDone = num < activeStep;
    const isActive = num === activeStep;
    const dotBg = isDone ? '#166534' : isActive ? '#87322A' : '#E5D8C3';
    const dotText = isDone || isActive ? '#FFFFFF' : '#8C7B6B';
    const labelColor = isDone || isActive ? '#191614' : '#9C8C7C';
    const labelWeight = isActive ? '700' : '500';
    return `
      <td style="width:25%;text-align:center;vertical-align:top;padding:0 2px;">
        <div style="width:24px;height:24px;line-height:24px;border-radius:999px;background:${dotBg};color:${dotText};font-size:11px;font-weight:700;margin:0 auto 6px auto;">${isDone ? '&#10003;' : num}</div>
        <div style="font-family:Arial,sans-serif;font-size:10px;color:${labelColor};font-weight:${labelWeight};letter-spacing:0.4px;">${label}</div>
      </td>
    `;
  }).join('');
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 8px 0;padding:16px 10px;background:#FAF5EE;border-radius:12px;border:1px solid #EDE1CE;">
      <tr>${cells}</tr>
    </table>
  `;
};

const RITUAL_NOTES = [
  'Consistency is the quiet secret of Ayurveda. Give your botanicals a calm 21-day rhythm — skin and scalp respond deeply to gentle, unhurried care.',
  'Apply your gel or oil slightly after bathing, while skin and pores are still warmly hydrated, to lock in pure botanical nourishment.',
  'Store your Vedika jars away from direct sunlight and close the lid gently after each ritual to preserve their natural aroma and potency.',
  'Pair every evening skincare ritual with three slow breaths — Ayurveda teaches that calm mind and glowing skin always travel together.',
];

const pickRitualNote = (seed = '') => {
  let hash = 0;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) hash = (hash + s.charCodeAt(i)) % RITUAL_NOTES.length;
  return RITUAL_NOTES[hash];
};

const renderRitualWisdomCard = (orderRef = '') => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0 0;background:#FAF5EE;border-left:3px solid #C69745;border-radius:0 12px 12px 0;">
    <tr>
      <td style="padding:16px 18px;">
        <div style="font-family:Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#9A6E26;margin-bottom:6px;">A Note From Our Apothecary</div>
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:14px;font-style:italic;line-height:1.65;color:#3D3229;">
          &ldquo;${pickRitualNote(orderRef)}&rdquo;
        </div>
      </td>
    </tr>
  </table>
`;

const renderNextOrderInvite = () => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0 0 0;background:#FFFFFF;border:1px dashed #C69745;border-radius:12px;">
    <tr>
      <td style="padding:14px 16px;text-align:center;">
        <div style="font-family:Arial,sans-serif;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;color:#87322A;font-weight:700;">For Your Next Ritual</div>
        <div style="font-family:Arial,sans-serif;font-size:13px;color:#5C4E42;margin-top:5px;">
          Enjoy <strong>10% off</strong> your next order above &#8377;499 with code
          <span style="display:inline-block;margin-left:4px;padding:2px 8px;background:#FAF5EE;border:1px solid #C69745;border-radius:6px;font-family:monospace;font-size:12px;font-weight:700;color:#87322A;letter-spacing:1px;">VEDIKA10</span>
        </div>
      </td>
    </tr>
  </table>
`;

const renderOrderSummaryTable = (order, customerName) => {
  const orderRef = escapeHtml(order.orderNumber || order._id);
  const payMethodRaw = String(order.paymentMethod || 'online').toLowerCase();
  const payMethod = payMethodRaw === 'razorpay' ? 'Online Payment' : payMethodRaw === 'cod' ? 'Cash on Delivery' : escapeHtml(payMethodRaw.toUpperCase());
  const payStatus = (order.paymentStatus || 'pending').toUpperCase();
  const isPaid = payStatus === 'PAID';
  const subtotal = Number(order.subtotal || order.totalAmount || 0);
  const discount = Number(order.discount || 0);
  const shipping = Number(order.shippingFee || 0);
  const total = Number(order.totalAmount || 0);
  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  const itemRows = (order.items || []).map((item) => {
    const imgUrl = resolveEmailImageUrl(item.productImage || item.image || '/images/logo.jpg');
    const lineTotal = (Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2);
    return `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid #F0E7D8;width:72px;vertical-align:middle;">
          <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(item.productName)}" width="60" height="60" style="width:60px;height:60px;border-radius:10px;object-fit:cover;border:1px solid #EDE1CE;display:block;" />
        </td>
        <td style="padding:14px 12px;border-bottom:1px solid #F0E7D8;vertical-align:middle;color:#191614;font-size:14px;line-height:1.45;">
          <div style="font-weight:600;color:#191614;">${escapeHtml(item.productName)}</div>
          <div style="font-size:12px;color:#7A6A5C;margin-top:3px;">
            Qty: ${item.quantity}${item.selectedColor ? ` &middot; ${escapeHtml(item.selectedColor)}` : ''}
          </div>
        </td>
        <td style="padding:14px 0;border-bottom:1px solid #F0E7D8;vertical-align:middle;color:#191614;font-size:14px;font-weight:600;text-align:right;white-space:nowrap;">
          &#8377;${lineTotal}
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div style="margin:26px 0 0 0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px;">
        <tr>
          <td style="font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:600;color:#191614;">Your Order</td>
          <td style="font-family:Arial,sans-serif;font-size:11px;color:#8C7B6B;text-align:right;letter-spacing:0.6px;">#${orderRef}${formattedDate ? ` &middot; ${formattedDate}` : ''}</td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border-top:1px solid #E8DCC8;">
        <tbody>
          ${itemRows}
        </tbody>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:14px;">
        <tbody>
          <tr>
            <td style="padding:4px 0;font-size:13px;color:#7A6A5C;">Subtotal</td>
            <td style="padding:4px 0;font-size:13px;color:#191614;text-align:right;">&#8377;${subtotal.toFixed(2)}</td>
          </tr>
          ${discount > 0 ? `
          <tr>
            <td style="padding:4px 0;font-size:13px;color:#166534;">Ritual Savings</td>
            <td style="padding:4px 0;font-size:13px;color:#166534;font-weight:600;text-align:right;">-&nbsp;&#8377;${discount.toFixed(2)}</td>
          </tr>` : ''}
          <tr>
            <td style="padding:4px 0;font-size:13px;color:#7A6A5C;">Shipping</td>
            <td style="padding:4px 0;font-size:13px;color:${shipping === 0 ? '#166534' : '#191614'};font-weight:${shipping === 0 ? '600' : '400'};text-align:right;">${shipping === 0 ? 'FREE' : `&#8377;${shipping.toFixed(2)}`}</td>
          </tr>
          <tr>
            <td style="padding:14px 0 4px 0;border-top:1px solid #E8DCC8;font-size:15px;font-weight:700;color:#191614;">${isPaid ? 'Total Paid' : 'Order Total'}</td>
            <td style="padding:14px 0 4px 0;border-top:1px solid #E8DCC8;font-size:19px;font-weight:700;color:#87322A;text-align:right;">&#8377;${total.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0 0;background:#FAF5EE;border-radius:12px;border:1px solid #EDE1CE;">
      <tr>
        <td style="width:55%;vertical-align:top;padding:16px;font-size:12.5px;line-height:1.65;color:#5C4E42;">
          <div style="font-size:10px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#9A6E26;margin-bottom:6px;">Delivering To</div>
          ${order.shippingAddress ? `
            <strong style="color:#191614;">${escapeHtml(order.shippingAddress.name || customerName)}</strong><br>
            ${escapeHtml(order.shippingAddress.street)}<br>
            ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} - ${escapeHtml(order.shippingAddress.zipCode || order.shippingAddress.pincode || '')}<br>
            ${escapeHtml(order.shippingAddress.country || 'India')}${order.shippingAddress.phone ? `<br>${escapeHtml(order.shippingAddress.phone)}` : ''}
          ` : escapeHtml(customerName)}
        </td>
        <td style="width:45%;vertical-align:top;padding:16px 16px 16px 0;font-size:12.5px;line-height:1.65;color:#5C4E42;">
          <div style="font-size:10px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#9A6E26;margin-bottom:6px;">Payment</div>
          <strong style="color:#191614;">${payMethod}</strong><br>
          <span style="display:inline-block;margin-top:5px;padding:3px 10px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:0.6px;background:${isPaid ? '#dcfce7' : '#fef3c7'};color:${isPaid ? '#166534' : '#92400e'};">${escapeHtml(payStatus)}</span>
          ${order.razorpayPaymentId || order.paymentId ? `<div style="font-size:10.5px;color:#8C7B6B;margin-top:8px;word-break:break-all;">Ref: ${escapeHtml(order.razorpayPaymentId || order.paymentId)}</div>` : ''}
        </td>
      </tr>
    </table>
  `;
};

// Unified Vedika Ayurveda Editorial Email Shell (mobile-responsive, Gmail/Apple Mail safe)
const getEmailTemplate = (title, subtitleOrLegacyColor, content) => {
  const isLegacyCss = /gradient|#|rgb/i.test(String(subtitleOrLegacyColor || ''));
  const subtitle = isLegacyCss ? '' : String(subtitleOrLegacyColor || '');
  return `
  <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${escapeHtml(title)} — VEDIKA Ayurveda</title>
    </head>
    <body style="margin:0;padding:0;background-color:#F5ECE0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#191614;-webkit-font-smoothing:antialiased;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F5ECE0;padding:24px 12px;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background-color:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E8DCC8;box-shadow:0 8px 32px rgba(25,22,20,0.06);">
              <!-- Gold/Vermilion Top Hairline -->
              <tr>
                <td style="height:4px;background:linear-gradient(90deg,#87322A 0%,#C69745 50%,#87322A 100%);font-size:0;line-height:0;">&nbsp;</td>
              </tr>
              <!-- Brand Header -->
              <tr>
                <td style="padding:28px 24px 20px 24px;text-align:center;border-bottom:1px solid #F0E7D8;background:#FFFCF8;">
                  ${getBrandLogoHtml()}
                </td>
              </tr>
              <!-- Editorial Title -->
              <tr>
                <td style="padding:28px 28px 8px 28px;text-align:center;">
                  <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:500;line-height:1.25;color:#191614;letter-spacing:-0.2px;">${title}</h1>
                  ${subtitle ? `<p style="margin:8px 0 0 0;font-family:Arial,sans-serif;font-size:13px;color:#8C7B6B;letter-spacing:0.2px;">${escapeHtml(subtitle)}</p>` : ''}
                </td>
              </tr>
              <!-- Body Content -->
              <tr>
                <td style="padding:18px 28px 30px 28px;font-size:14px;line-height:1.65;color:#3D3229;">
                  ${content}
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="padding:22px 28px;background:#FAF5EE;border-top:1px solid #EDE1CE;text-align:center;font-size:12px;line-height:1.7;color:#7A6A5C;">
                  <p style="margin:0 0 6px 0;font-family:Georgia,'Times New Roman',serif;font-size:13px;color:#191614;font-style:italic;">
                    Ancient Ayurvedic wisdom. Modern daily rituals.
                  </p>
                  <p style="margin:0 0 10px 0;">
                    Need help? Reply to this email or write to <a href="mailto:pureayurvedicvedika@gmail.com" style="color:#87322A;text-decoration:none;font-weight:600;">pureayurvedicvedika@gmail.com</a>
                    &nbsp;&middot;&nbsp;
                    <a href="https://wa.me/919380164882" style="color:#166534;text-decoration:none;font-weight:600;">WhatsApp</a>
                  </p>
                  <p style="margin:0;font-size:11px;color:#9C8C7C;">
                    &copy; ${new Date().getFullYear()} VEDIKA Ayurveda &middot; Handcrafted in India &middot; <a href="${getBrandBaseUrl()}" style="color:#9C8C7C;text-decoration:underline;">vedikaayurveda.in</a>
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `;
};

// Send order received/confirmation email
export const sendOrderReceivedEmail = async (customerEmail, customerName, order) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve();
  }

  const orderRef = order.orderNumber || String(order._id || '').slice(-8);
  const waHref = `https://wa.me/919380164882?text=${encodeURIComponent(`Hi Vedika! Please send updates for my order ${orderRef}.`)}`;
  const isPaid = String(order.paymentStatus || '').toLowerCase() === 'paid';

  const content = `
    <p style="font-size:15px;color:#191614;margin:0 0 10px 0;">Namaste ${escapeHtml(customerName)},</p>
    <p style="color:#5C4E42;font-size:14px;line-height:1.7;margin:0;">
      ${isPaid
        ? 'Thank you for choosing Vedika. Your payment is confirmed, and our team is preparing your small-batch botanicals with love and care.'
        : 'Thank you for placing your order with Vedika. We have reserved your rituals and will prepare them for dispatch right away.'}
    </p>

    ${renderJourneyBar(1)}
    ${renderOrderSummaryTable(order, customerName)}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px 0;">
      <tr>
        <td align="center" style="padding-bottom:10px;">
          <a href="${getBrandBaseUrl()}/orders?order=${encodeURIComponent(orderRef)}" style="display:inline-block;background:#87322A;color:#FFFFFF !important;padding:13px 32px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.3px;">Track Your Order &rarr;</a>
        </td>
      </tr>
      <tr>
        <td align="center">
          <a href="${waHref}" style="display:inline-block;background:#ECFDF5;color:#166534 !important;border:1px solid #A7F3D0;padding:10px 24px;border-radius:999px;text-decoration:none;font-size:12.5px;font-weight:600;">Get Updates on WhatsApp</a>
        </td>
      </tr>
    </table>

    <p style="color:#8C7B6B;font-size:12px;text-align:center;margin:14px 0 0 0;">
      Dispatched in <strong>24&ndash;48 hrs</strong> &middot; Estimated delivery: <strong>3&ndash;7 business days</strong>
    </p>

    ${renderRitualWisdomCard(orderRef)}
    ${renderNextOrderInvite()}
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: customerEmail,
    subject: `${isPaid ? 'Order Confirmed' : 'Order Received'}: #${orderRef} — Vedika Ayurveda`,
    html: getEmailTemplate(
      isPaid ? 'Your Ritual Is Confirmed' : 'We Received Your Order',
      `Order #${orderRef} • Handcrafted & packed with care`,
      content
    ),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Order confirmation email sent to ${customerEmail}`);
  } catch (error) {
    console.error('Error sending order confirmation email:', error);
    throw new Error('Failed to send order confirmation email');
  }
};

// Send order status update email
export const sendOrderStatusEmail = async (customerEmail, customerName, order, newStatus) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve();
  }

  const orderRef = order.orderNumber || String(order._id || '').slice(-8);
  const waHref = `https://wa.me/919380164882?text=${encodeURIComponent(`Hi Vedika! Quick question about my order ${orderRef}.`)}`;

  const statusConfig = {
    confirmed: {
      title: 'Order Confirmed',
      subtitle: 'Payment received • Preparing your ritual',
      step: 1,
      message: 'Your payment has been received and your order is confirmed. We will lovingly pack and dispatch your rituals within 24–48 hours.',
    },
    processing: {
      title: 'Hand-Packing Your Ritual',
      subtitle: 'Carefully prepared at our apothecary',
      step: 2,
      message: 'Our team is carefully inspecting, sealing, and packing your Vedika essentials so they arrive fresh and ready for your daily routine.',
    },
    shipped: {
      title: 'Your Ritual Is On Its Way',
      subtitle: 'Dispatched with live courier tracking',
      step: 3,
      message: 'Your parcel has left our hands and is now travelling toward you. Tap below anytime to follow its live journey to your doorstep.',
    },
    delivered: {
      title: 'Your Ritual Has Arrived',
      subtitle: 'Welcome home to calm, pure Ayurveda',
      step: 4,
      message: 'Your Vedika parcel has been delivered. Take a quiet moment to unbox it slowly — we hope these botanicals bring warmth and glow to your everyday.',
    },
    cancelled: {
      title: 'Order Cancelled',
      subtitle: `Order #${orderRef}`,
      step: 0,
      message: 'This order has been cancelled. If a payment was made, our team will process your refund as per our refund policy. Reach out anytime if you need help.',
    },
  };

  const config = statusConfig[newStatus] || {
    title: `Order Update`,
    subtitle: `Status: ${newStatus}`,
    step: 2,
    message: `Your order status has been updated to: ${newStatus}.`,
  };

  const content = `
    <p style="font-size:15px;color:#191614;margin:0 0 10px 0;">Namaste ${escapeHtml(customerName)},</p>
    <p style="color:#5C4E42;font-size:14px;line-height:1.7;margin:0;">${config.message}</p>

    ${config.step > 0 ? renderJourneyBar(config.step) : ''}
    ${renderOrderSummaryTable(order, customerName)}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 6px 0;">
      <tr>
        <td align="center" style="padding-bottom:10px;">
          <a href="${getBrandBaseUrl()}/orders?order=${encodeURIComponent(orderRef)}" style="display:inline-block;background:#87322A;color:#FFFFFF !important;padding:13px 32px;border-radius:999px;text-decoration:none;font-size:14px;font-weight:600;">${newStatus === 'delivered' ? 'View Order & Leave a Note' : 'Track Your Order'} &rarr;</a>
        </td>
      </tr>
      <tr>
        <td align="center">
          <a href="${waHref}" style="display:inline-block;background:#ECFDF5;color:#166534 !important;border:1px solid #A7F3D0;padding:10px 24px;border-radius:999px;text-decoration:none;font-size:12.5px;font-weight:600;">Chat on WhatsApp</a>
        </td>
      </tr>
    </table>

    ${newStatus === 'delivered' ? renderNextOrderInvite() : ''}
    ${newStatus !== 'cancelled' ? renderRitualWisdomCard(`${orderRef}-${newStatus}`) : ''}
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: customerEmail,
    subject: `${config.title} — #${orderRef} | Vedika Ayurveda`,
    html: getEmailTemplate(config.title, config.subtitle, content),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Order status email (${newStatus}) sent to ${customerEmail}`);
  } catch (error) {
    console.error('Error sending order status email:', error);
    throw new Error('Failed to send order status email');
  }
};

// Send payment failure email
export const sendPaymentFailureEmail = async (customerEmail, customerName, order) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve();
  }

  const content = `
    <h2>Hi ${customerName},</h2>
    <p>We noticed that your recent payment attempt was unsuccessful. Don't worry, your cart items are still saved!</p>
    
    <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center; border-left: 4px solid #ef4444;">
      <span style="font-size: 40px;">❌</span>
      <h3 style="margin: 10px 0; color: #dc2626;">Payment Failed</h3>
    </div>

    <div class="order-box">
      <p><strong>Order ID:</strong> ${order._id}</p>
      <p><strong>Amount:</strong> ₹${order.totalAmount.toFixed(2)}</p>
    </div>

    <p>Possible reasons for payment failure:</p>
    <ul>
      <li>Insufficient funds in your account</li>
      <li>Card details entered incorrectly</li>
      <li>Transaction declined by your bank</li>
      <li>Network connectivity issues</li>
    </ul>

    <div style="text-align: center; margin: 30px 0;">
      <a href="${process.env.FRONTEND_URL}/cart" class="button">Try Again</a>
    </div>

    <p style="color: #6b7280; font-size: 14px;">
      If you continue to face issues, please contact your bank or reach out to our support team at pureayurvedicvedika@gmail.com or +91 93801 64882.
    </p>
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: customerEmail,
    subject: `Payment Failed - VEDIKA Ayurveda`,
    html: getEmailTemplate('Payment Failed', 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', content),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Payment failure email sent to ${customerEmail}`);
  } catch (error) {
    console.error('Error sending payment failure email:', error);
    throw new Error('Failed to send payment failure email');
  }
};

// Send 2FA OTP email
export const send2FAOTPEmail = async (email, name, otp) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    throw new Error('Email service not configured');
  }

  const content = `
    <h2>Hi ${name},</h2>
    <p>You are attempting to log in to your VEDIKA Ayurveda account. To complete the login process, please use the One-Time Password (OTP) below:</p>
    
    <div style="background: linear-gradient(135deg, #87322A 0%, #C69745 100%); color: white; padding: 30px; text-align: center; border-radius: 10px; margin: 30px 0; font-size: 32px; font-weight: bold; letter-spacing: 8px;">
      ${otp}
    </div>

    <p><strong>This OTP will expire in 10 minutes.</strong></p>

    <div style="background: #fef3c7; border-left: 4px solid #C69745; padding: 15px; margin: 20px 0; border-radius: 5px;">
      <p style="margin: 0; color: #92400e;">
        <strong>Security Notice:</strong> Never share this OTP with anyone. VEDIKA Ayurveda support will never ask for your OTP.
      </p>
    </div>

    <p>If you didn't attempt to log in, please secure your account immediately by changing your password.</p>
    
    <p>Best regards,<br>The VEDIKA Ayurveda Team</p>
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: email,
    subject: 'Your 2FA Login Code - VEDIKA Ayurveda',
    html: getEmailTemplate('Two-Factor Authentication', 'linear-gradient(135deg, #87322A 0%, #C69745 100%)', content),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`2FA OTP email sent to ${email}`);
  } catch (error) {
    console.error('Error sending 2FA OTP email:', error);
    throw new Error('Failed to send 2FA OTP email');
  }
};

// ── Admin Notification: New UTR Submitted ──────────────────────────────────────
/**
 * Sends an email to the admin when a customer submits a UTR reference.
 * The admin should then open the dashboard → Orders to verify the payment.
 */
export const sendAdminOrderNotification = async (order) => {
  const transporter = createTransporter();

  // Admin email: prefer ADMIN_EMAIL env, else EMAIL_ID (sender account)
  const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_ID;
  if (!transporter || !adminEmail) {
    console.warn('Admin notification skipped: transporter or admin email not configured.');
    return;
  }

  const itemsList = (order.items || []).map(item =>
    `<tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(item.productName)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">₹${(item.price * item.quantity).toFixed(2)}</td>
    </tr>`
  ).join('');

  const adminPath = (process.env.ADMIN_PATH || '/Lord').replace(/\/+$/, '');
  const dashboardUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}${adminPath}/dashboard`;

  const isRazorpay = order.paymentMethod === 'razorpay';
  const isCod = order.paymentMethod === 'cod';
  const isUpi = !isRazorpay && !isCod;

  const headerTitle = isRazorpay
    ? 'New Paid Order (Razorpay)'
    : isCod
      ? 'New Cash on Delivery Order'
      : 'New UPI Payment — Verification Required';

  const introText = isRazorpay
    ? 'A customer has completed an online payment via Razorpay. The payment is verified and the order is ready for packing & Shiprocket dispatch.'
    : isCod
      ? 'A customer has placed a Cash on Delivery (COD) order. Please confirm and prepare the parcel for Shiprocket COD pickup.'
      : 'A customer has completed UPI payment and submitted their UTR reference. Please verify the payment in the Admin Dashboard.';

  const paymentRefRow = isRazorpay
    ? `<tr><td style="padding:6px 0;color:#6b7280;">Razorpay Payment ID</td><td style="padding:6px 0;font-weight:bold;color:#16a34a;">${order.razorpayPaymentId || order.paymentId || 'N/A'}</td></tr>`
    : isCod
      ? `<tr><td style="padding:6px 0;color:#6b7280;">Payment Method</td><td style="padding:6px 0;font-weight:bold;color:#d97706;">Cash on Delivery (Collect ₹${order.totalAmount?.toFixed(2)})</td></tr>`
      : `<tr><td style="padding:6px 0;color:#6b7280;">UTR Reference</td><td style="padding:6px 0;font-weight:bold;color:#87322A;font-size:16px;">${order.upiUtr || 'N/A'}</td></tr>`;

  const actionHtml = isUpi
    ? `1. Open your UPI app / bank account and search for UTR: <strong>${order.upiUtr || 'N/A'}</strong><br>
       2. Confirm the amount ₹${order.totalAmount?.toFixed(2)} is received.<br>
       3. Go to the Admin Dashboard → Orders → Find this order → Click "Verify Payment".`
    : `1. Open the Admin Dashboard → Orders → Find <strong>${order.orderNumber}</strong>.<br>
       2. Pack the items and click <strong>Quick Ship (Shiprocket)</strong> to generate the AWB label and schedule courier pickup.`;

  const subjectLine = isRazorpay
    ? `✅ Paid Order (Razorpay): ₹${order.totalAmount?.toFixed(2)} — ${order.orderNumber}`
    : isCod
      ? `📦 New COD Order: ₹${order.totalAmount?.toFixed(2)} — ${order.orderNumber}`
      : `💰 New UPI Payment: ₹${order.totalAmount?.toFixed(2)} — ${order.orderNumber} — UTR: ${order.upiUtr || 'Submitted'}`;

  const content = `
    <h2 style="color:#87322A;margin-top:0;">🔔 ${headerTitle}</h2>
    <p>${introText}</p>

    <div style="background:#fef9f0;border:2px solid #C69745;border-radius:10px;padding:20px;margin:20px 0;">
      <h3 style="margin-top:0;color:#191614;">Order Details</h3>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:6px 0;color:#6b7280;width:140px;">Order Number</td><td style="padding:6px 0;font-weight:bold;color:#191614;">${escapeHtml(order.orderNumber || order._id)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Customer Name</td><td style="padding:6px 0;">${escapeHtml(order.customerName)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Customer Phone</td><td style="padding:6px 0;">${escapeHtml(order.customerPhone || 'N/A')}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Customer Email</td><td style="padding:6px 0;">${escapeHtml(order.customerEmail || 'N/A')}</td></tr>
        ${paymentRefRow}
        <tr><td style="padding:6px 0;color:#6b7280;">Amount</td><td style="padding:6px 0;font-weight:bold;font-size:18px;color:#16a34a;">₹${order.totalAmount?.toFixed(2)}</td></tr>
        <tr><td style="padding:6px 0;color:#6b7280;">Order Date</td><td style="padding:6px 0;">${new Date(order.createdAt || Date.now()).toLocaleString('en-IN')}</td></tr>
      </table>
    </div>

    <div style="margin:20px 0;">
      <h3 style="color:#191614;margin-bottom:10px;">Items Ordered</h3>
      <table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
        <thead>
          <tr style="background:#f3f4f6;">
            <th style="padding:10px 12px;text-align:left;color:#374151;">Product</th>
            <th style="padding:10px 12px;text-align:center;color:#374151;">Qty</th>
            <th style="padding:10px 12px;text-align:right;color:#374151;">Amount</th>
          </tr>
        </thead>
        <tbody>${itemsList}</tbody>
      </table>
    </div>

    <div style="background:#fef2f2;border-left:4px solid #87322A;padding:15px;border-radius:0 8px 8px 0;margin:20px 0;">
      <p style="margin:0;font-weight:bold;color:#87322A;">Next Steps:</p>
      <p style="margin:8px 0 0 0;color:#374151;font-size:14px;">
        ${actionHtml}
      </p>
    </div>

    ${isUpi && order.orderNumber ? (() => {
      const apiBase = getBrandApiUrl();
      const approveUrl = `${apiBase}/api/upi/quick-action?token=${encodeURIComponent(createQuickActionToken({ orderNumber: order.orderNumber, action: 'verify' }))}`;
      const rejectUrl = `${apiBase}/api/upi/quick-action?token=${encodeURIComponent(createQuickActionToken({ orderNumber: order.orderNumber, action: 'reject' }))}`;
      return `
        <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:18px;margin:24px 0;text-align:center;">
          <p style="margin:0 0 12px 0;font-size:13px;font-weight:600;color:#111111;">1-Tap Approval (Straight from Gmail)</p>
          <a href="${approveUrl}" style="display:inline-block;background:#15803d;color:#ffffff !important;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;margin:4px;">✅ Confirm Payment (PAID)</a>
          <a href="${rejectUrl}" style="display:inline-block;background:#b91c1c;color:#ffffff !important;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;margin:4px;">❌ Reject UTR</a>
          <p style="margin:10px 0 0 0;font-size:11px;color:#6b7280;">Links are HMAC-signed and valid for 72 hours. No login needed.</p>
        </div>
      `;
    })() : ''}

    <div style="text-align:center;margin:20px 0;">
      <a href="${dashboardUrl}" class="button">Go to Admin Dashboard</a>
    </div>

    <p style="color:#6b7280;font-size:13px;">This is an automated notification from Vedika Ayurveda. Do not reply to this email.</p>
  `;

  const mailOptions = {
    from: `"Vedika Ayurveda Store" <${process.env.EMAIL_ID}>`,
    to: adminEmail,
    subject: subjectLine,
    html: getEmailTemplate(headerTitle, 'linear-gradient(135deg, #87322A 0%, #C69745 100%)', content),
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Admin notification sent to ${adminEmail} for order ${order.orderNumber}`);
  } catch (error) {
    console.error('Error sending admin notification:', error.message);
    // Don't throw — admin notification failure should not break the customer flow
  }
};

// ── Contact Inquiry Email (to store + auto-acknowledgment) ───────────────────
export const sendContactInquiryEmail = async (inquiry) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn('Email transporter not available. Contact inquiry saved to DB only.');
    return false;
  }

  const supportRecipient = process.env.CONTACT_EMAIL || process.env.ADMIN_EMAIL || process.env.EMAIL_ID || 'pureayurvedicvedika@gmail.com';
  const safeName = escapeHtml(inquiry.name);
  const safeEmail = escapeHtml(inquiry.email);
  const safePhone = escapeHtml(inquiry.phone || 'Not provided');
  const safeSubject = escapeHtml(inquiry.subject);
  const safeMessage = escapeHtml(inquiry.message).replace(/\n/g, '<br>');

  const adminContent = `
    <h2 style="color:#87322A;margin-top:0;">New Contact Message</h2>
    <p>A customer has submitted a message via the VEDIKA Contact page:</p>
    <div class="order-box">
      <p><strong>Name:</strong> ${safeName}</p>
      <p><strong>Email:</strong> ${safeEmail}</p>
      <p><strong>Phone:</strong> ${safePhone}</p>
      <p><strong>Subject:</strong> ${safeSubject}</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;" />
      <p style="margin-bottom:4px;"><strong>Message:</strong></p>
      <p style="margin-top:0;color:#374151;">${safeMessage}</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"VEDIKA Ayurveda Website" <${process.env.EMAIL_ID}>`,
    to: supportRecipient,
    replyTo: inquiry.email,
    subject: `[VEDIKA Contact] ${inquiry.subject} — ${inquiry.name}`,
    html: getEmailTemplate('New Customer Inquiry', 'linear-gradient(135deg, #87322A 0%, #C69745 100%)', adminContent),
  });

  return true;
};

// ── Guest Checkout Email OTP Verification ────────────────────────────────────
export const sendGuestCheckoutOTPEmail = async (email, name, otp) => {
  const transporter = createTransporter();
  if (!transporter) {
    throw new Error('Email service is not configured on the server.');
  }

  const safeName = escapeHtml(name || 'Guest');
  const content = `
    <h2 style="color:#87322A;margin-top:0;">Verify Your Email to Complete Checkout</h2>
    <p>Hi ${safeName},</p>
    <p>Use this one-time 6-digit code to verify your email address for your VEDIKA Ayurveda guest order (no account signup required):</p>
    <div style="background:#fef9f0;border:2px solid #C69745;border-radius:12px;padding:24px;text-align:center;margin:24px 0;">
      <div style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#87322A;font-family:monospace;">
        ${escapeHtml(otp)}
      </div>
      <p style="margin:10px 0 0 0;font-size:12px;color:#6b7280;">Valid for 10 minutes. Do not share this code with anyone.</p>
    </div>
    <p style="font-size:13px;color:#6b7280;">If you didn't request this verification code, you can safely ignore this email.</p>
  `;

  await transporter.sendMail({
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: email,
    subject: `${otp} is your VEDIKA Ayurveda Checkout Verification Code`,
    html: getEmailTemplate('Checkout Verification Code', 'linear-gradient(135deg, #87322A 0%, #C69745 100%)', content),
  });

  return true;
};

