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

  const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/verify-email?token=${token}`;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: email,
    subject: 'Verify Your Email - VEDIKA Ayurveda',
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
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to VEDIKA!</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>Thank you for signing up with VEDIKA Ayurveda! We're excited to have you join our wellness community.</p>
              <p>To complete your registration and start shopping our Ayurvedic rituals, please verify your email address by clicking the button below:</p>
              <center>
                <a href="${verificationUrl}" class="button">Verify Email Address</a>
              </center>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #6b7280;">${verificationUrl}</p>
              <p><strong>Note:</strong> This verification link will expire in 24 hours.</p>
              <p>If you didn't create an account with VEDIKA, please ignore this email.</p>
              <p>Best regards,<br>The VEDIKA Ayurveda Team</p>
            </div>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} VEDIKA Ayurveda. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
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

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: email,
    subject: 'Reset Your Password - VEDIKA Ayurveda',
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
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Password Reset Request</h1>
            </div>
            <div class="content">
              <h2>Hi ${name},</h2>
              <p>You recently requested to reset your password for your VEDIKA Ayurveda account. Click the button below to reset it:</p>
              <center>
                <a href="${resetUrl}" class="button">Reset Password</a>
              </center>
              <p>Or copy and paste this link into your browser:</p>
              <p style="word-break: break-all; color: #6b7280;">${resetUrl}</p>
              <p><strong>Note:</strong> This password reset link will expire in 1 hour.</p>
              <p>If you didn't request a password reset, please ignore this email or contact us at pureayurvedicvedika@gmail.com if you have concerns.</p>
              <p>Best regards,<br>The VEDIKA Ayurveda Team</p>
            </div>
            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} VEDIKA Ayurveda. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `,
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

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/admin/reset-password?token=${token}`;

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
  (process.env.FRONTEND_URL || 'https://vedika.skinn.workers.dev')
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
    <div style="text-align:center;">
      <img src="${logoUrl}" alt="VEDIKA Ayurveda" width="68" height="68" style="width:68px;height:68px;border-radius:14px;object-fit:cover;display:block;margin:0 auto 8px auto;" />
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:600;letter-spacing:5px;color:#111111;text-transform:uppercase;">VEDIKA</div>
      <div style="font-family:Arial,sans-serif;font-size:10px;letter-spacing:2.5px;color:#A87528;text-transform:uppercase;margin-top:2px;">VEDIKA AYURVEDA</div>
    </div>
  `;
};

const renderOrderSummaryTable = (order, customerName) => {
  const orderRef = escapeHtml(order.orderNumber || order._id);
  const payMethod = escapeHtml((order.paymentMethod || 'UPI').toUpperCase());
  const payStatus = (order.paymentStatus || 'pending').toUpperCase();
  const isPaid = payStatus === 'PAID';
  const subtotal = Number(order.subtotal || order.totalAmount || 0);
  const discount = Number(order.discount || 0);
  const shipping = Number(order.shippingFee || 0);
  const total = Number(order.totalAmount || 0);

  const itemRows = (order.items || []).map((item) => {
    const imgUrl = resolveEmailImageUrl(item.productImage || item.image || '/images/logo.jpg');
    const lineTotal = (Number(item.price || 0) * Number(item.quantity || 1)).toFixed(2);
    return `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid #f0f0f0;width:72px;vertical-align:middle;">
          <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(item.productName)}" width="60" height="60" style="width:60px;height:60px;border-radius:8px;object-fit:cover;border:1px solid #e5e7eb;display:block;" />
        </td>
        <td style="padding:14px 12px;border-bottom:1px solid #f0f0f0;vertical-align:middle;color:#111111;font-size:14px;">
          <strong>${escapeHtml(item.productName)} &times; ${item.quantity}</strong>
          ${item.selectedColor ? `<div style="font-size:12px;color:#6b7280;margin-top:3px;">${escapeHtml(item.selectedColor)}</div>` : ''}
        </td>
        <td style="padding:14px 0;border-bottom:1px solid #f0f0f0;vertical-align:middle;color:#111111;font-size:14px;font-weight:600;text-align:right;white-space:nowrap;">
          Rs. ${lineTotal}
        </td>
      </tr>
    `;
  }).join('');

  return `
    <div style="margin:26px 0 0 0;">
      <h2 style="font-size:16px;font-weight:600;color:#111111;margin:0 0 6px 0;">Order summary</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        <tbody>
          ${itemRows}
        </tbody>
      </table>

      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:14px;">
        <tbody>
          <tr>
            <td style="padding:5px 0;font-size:13px;color:#6b7280;">Subtotal</td>
            <td style="padding:5px 0;font-size:13px;color:#111111;text-align:right;">Rs. ${subtotal.toFixed(2)}</td>
          </tr>
          ${discount > 0 ? `
          <tr>
            <td style="padding:5px 0;font-size:13px;color:#15803d;">Discount</td>
            <td style="padding:5px 0;font-size:13px;color:#15803d;text-align:right;">-Rs. ${discount.toFixed(2)}</td>
          </tr>` : ''}
          <tr>
            <td style="padding:5px 0;font-size:13px;color:#6b7280;">Shipping</td>
            <td style="padding:5px 0;font-size:13px;color:#111111;text-align:right;">Rs. ${shipping.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding:14px 0 4px 0;border-top:1px solid #e5e7eb;font-size:16px;font-weight:700;color:#111111;">Total</td>
            <td style="padding:14px 0 4px 0;border-top:1px solid #e5e7eb;font-size:18px;font-weight:700;color:#111111;text-align:right;">Rs. ${total.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div style="margin:28px 0 8px 0;padding-top:22px;border-top:1px solid #e5e7eb;">
      <h2 style="font-size:16px;font-weight:600;color:#111111;margin:0 0 14px 0;">Customer information</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
        <tr>
          <td style="width:55%;vertical-align:top;padding-right:16px;font-size:13px;line-height:1.6;color:#4b5563;">
            <div style="font-weight:600;color:#111111;margin-bottom:4px;">Shipping address</div>
            ${order.shippingAddress ? `
              ${escapeHtml(order.shippingAddress.name || customerName)}<br>
              ${escapeHtml(order.shippingAddress.street)}<br>
              ${escapeHtml(order.shippingAddress.zipCode || order.shippingAddress.pincode || '')} ${escapeHtml(order.shippingAddress.city)} ${escapeHtml(order.shippingAddress.state)}<br>
              ${escapeHtml(order.shippingAddress.country || 'India')}${order.shippingAddress.phone ? `<br>${escapeHtml(order.shippingAddress.phone)}` : ''}
            ` : escapeHtml(customerName)}
          </td>
          <td style="width:45%;vertical-align:top;font-size:13px;line-height:1.6;color:#4b5563;">
            <div style="font-weight:600;color:#111111;margin-bottom:4px;">Payment</div>
            ${payMethod}<br>
            <span style="display:inline-block;margin-top:4px;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:600;background:${isPaid ? '#dcfce7' : '#fef3c7'};color:${isPaid ? '#166534' : '#92400e'};">${escapeHtml(payStatus)}</span>
            <div style="font-size:11px;color:#9ca3af;margin-top:8px;">Order ${orderRef}</div>
          </td>
        </tr>
      </table>
    </div>
  `;
};

// Email template base — Clean Shopify/Zoroy-inspired pure-white receipt layout
const getEmailTemplate = (title, headerColor, content) => `
  <!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #111111; margin: 0; padding: 0; background-color: #ffffff; }
        .wrap { background-color: #ffffff; padding: 28px 16px; }
        .container { max-width: 580px; margin: 0 auto; background: #ffffff; }
        .brand-bar { padding: 8px 0 22px 0; text-align: center; border-bottom: 1px solid #f0f0f0; }
        .hero-strip { padding: 22px 0 6px 0; text-align: left; }
        .content { background: #ffffff; padding: 6px 0 24px 0; }
        .order-box { background: #fafafa; padding: 16px 18px; border-radius: 8px; margin: 16px 0; border: 1px solid #e5e7eb; }
        .button { display: inline-block; background: #191614; color: #ffffff !important; padding: 13px 26px; text-decoration: none; border-radius: 6px; font-size: 14px; font-weight: 500; }
        .footer { text-align: left; color: #6b7280; font-size: 12px; padding: 20px 0 8px 0; border-top: 1px solid #e5e7eb; }
      </style>
    </head>
    <body>
      <div class="wrap">
        <div class="container">
          <div class="brand-bar">
            ${getBrandLogoHtml()}
          </div>
          <div class="hero-strip">
            <h1 style="margin:0;font-size:24px;font-weight:500;color:#111111;letter-spacing:-0.3px;">${title}</h1>
          </div>
          <div class="content">
            ${content}
          </div>
          <div class="footer">
            <p style="margin:0 0 6px 0;">If you have any questions, reply to this email or contact us at <a href="mailto:pureayurvedicvedika@gmail.com" style="color:#87322A;text-decoration:none;">pureayurvedicvedika@gmail.com</a></p>
            <p style="margin:0;color:#9ca3af;">&copy; ${new Date().getFullYear()} VEDIKA Ayurveda · +91 93801 64882</p>
          </div>
        </div>
      </div>
    </body>
  </html>
`;

// Send order received/confirmation email
export const sendOrderReceivedEmail = async (customerEmail, customerName, order) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.warn('Email transporter not available. Skipping email send.');
    return Promise.resolve();
  }

  const content = `
    <p style="font-size:16px;color:#191614;margin-top:0;">hey ${escapeHtml(customerName)} ✨</p>
    <p style="color:#5C4F44;font-size:14px;">thanks for shopping with us! we've got your order and our apothecary team is already prepping your ritual with care.</p>

    ${renderOrderSummaryTable(order, customerName)}

    <div style="text-align:center;margin:26px 0 18px 0;">
      <a href="${getBrandBaseUrl()}/orders" class="button">View Your Order</a>
    </div>

    <p style="color:#7A6A5C;font-size:13px;text-align:center;margin-bottom:0;">
      dispatch window: <strong>24–48 hrs</strong> · estimated delivery: <strong>3–7 business days</strong>
    </p>
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: customerEmail,
    subject: `Order Received! Order #${order.orderNumber || order._id.toString().slice(-8)} - VEDIKA Ayurveda`,
    html: getEmailTemplate('Order Received! 🎉', 'linear-gradient(135deg, #87322A 0%, #C69745 100%)', content),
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

  const statusConfig = {
    confirmed: {
      title: 'Order Confirmed! Payment Received',
      color: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      message: 'Thank you! Your payment has been successfully received and your order is confirmed. We will dispatch it within 24–48 hours (estimated delivery: 3–7 business days).',
      icon: '✓'
    },
    processing: {
      title: 'Order is Being Processed 📦',
      color: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
      message: 'Great news! Your order is now being processed and prepared for shipping.',
      icon: '📦'
    },
    shipped: {
      title: 'Order Shipped! 🚚',
      color: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
      message: 'Your order is on its way! It has been handed over to our delivery partner.',
      icon: '🚚'
    },
    delivered: {
      title: 'Order Delivered! 🎉',
      color: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      message: 'Your order has been delivered successfully. We hope you love your Ayurvedic beauty rituals!',
      icon: '🎉'
    },
    cancelled: {
      title: 'Order Cancelled ❌',
      color: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
      message: 'Your order has been cancelled. If you have any questions, please contact our support team.',
      icon: '❌'
    }
  };

  const config = statusConfig[newStatus] || {
    title: `Order Update: ${newStatus}`,
    color: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    message: `Your order status has been updated to: ${newStatus}`,
    icon: '📋'
  };

  const content = `
    <p style="font-size:16px;color:#191614;margin-top:0;">hey ${escapeHtml(customerName)} ${config.icon}</p>
    <p style="color:#5C4F44;font-size:14px;">${config.message}</p>

    ${renderOrderSummaryTable(order, customerName)}

    <div style="text-align:center;margin:26px 0 18px 0;">
      <a href="${getBrandBaseUrl()}/orders" class="button">Track Your Order</a>
    </div>

    ${newStatus === 'delivered' ? `
      <div style="background:#FAF5EE;border:1px solid #C69745;padding:14px 16px;border-radius:12px;margin:18px 0;text-align:center;">
        <p style="margin:0;font-size:13px;color:#191614;"><strong>loving your ritual?</strong></p>
        <p style="margin:4px 0 0 0;font-size:12px;color:#6B5B4E;">drop a quick review on our site — it genuinely makes our small batch team's day ✨</p>
      </div>
    ` : ''}
  `;

  const mailOptions = {
    from: `"VEDIKA Ayurveda" <${process.env.EMAIL_ID}>`,
    to: customerEmail,
    subject: `${config.title} - Order #${order.orderNumber || order._id.toString().slice(-8)}`,
    html: getEmailTemplate(config.title, config.color, content),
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

  const dashboardUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/admin/dashboard`;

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

