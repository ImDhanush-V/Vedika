import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const ADMIN_ROLES = new Set(['super_admin', 'admin', 'staff']);

const parseCookie = (req, name) => {
    const header = req.header('Cookie');
    if (!header) return null;
    for (const part of header.split(';')) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        if (part.slice(0, idx).trim() === name) {
            return decodeURIComponent(part.slice(idx + 1).trim());
        }
    }
    return null;
};

const extractToken = (req, cookieName) => {
    const authHeader = req.header('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }
    return parseCookie(req, cookieName) || null;
};

const isAdminPayload = (decoded) =>
    Boolean(decoded && (decoded.isAdmin || decoded.adminId || ADMIN_ROLES.has(String(decoded.role || '').toLowerCase())));

/**
 * Set a hardened HttpOnly cookie alongside Bearer JWT responses.
 */
export const setAuthCookie = (res, cookieName, token, maxAgeSeconds = 7 * 24 * 60 * 60) => {
    const isProd = process.env.NODE_ENV === 'production';
    const attrs = [
        `${cookieName}=${encodeURIComponent(token)}`,
        'HttpOnly',
        'Path=/',
        `Max-Age=${maxAgeSeconds}`,
        isProd ? 'SameSite=None' : 'SameSite=Lax',
    ];
    if (isProd) attrs.push('Secure');
    res.append('Set-Cookie', attrs.join('; '));
};

export const clearAuthCookie = (res, cookieName) => {
    const isProd = process.env.NODE_ENV === 'production';
    const attrs = [
        `${cookieName}=`,
        'HttpOnly',
        'Path=/',
        'Max-Age=0',
        isProd ? 'SameSite=None' : 'SameSite=Lax',
    ];
    if (isProd) attrs.push('Secure');
    res.append('Set-Cookie', attrs.join('; '));
};

// Admin authentication middleware — strictly rejects non-admin user tokens!
export const authMiddleware = (req, res, next) => {
    try {
        const token = extractToken(req, 'vedika_admin_token');

        if (!token) {
            return res.status(401).json({ message: 'No authentication token, access denied' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!isAdminPayload(decoded)) {
            return res.status(403).json({ message: 'Admin privileges required' });
        }
        req.admin = decoded;
        next();
    } catch {
        res.status(401).json({ message: 'Token is not valid' });
    }
};

// Combined auth middleware - accepts both user and admin tokens
export const protectOrAdmin = async (req, res, next) => {
    try {
        const token = extractToken(req, 'vedika_user_token') || extractToken(req, 'vedika_admin_token');

        if (!token) {
            return res.status(401).json({ message: 'No authentication token, access denied' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (isAdminPayload(decoded)) {
            req.admin = decoded;
            req.isAdmin = true;
            return next();
        }

        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        if (!user.isVerified) {
            return res.status(403).json({ message: 'Please verify your email first' });
        }

        req.user = user;
        req.isAdmin = false;
        next();
    } catch {
        res.status(401).json({ message: 'Token is not valid' });
    }
};

// User authentication middleware
export const protect = async (req, res, next) => {
    try {
        const token = extractToken(req, 'vedika_user_token');

        if (!token) {
            return res.status(401).json({ message: 'No authentication token, access denied' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (isAdminPayload(decoded)) {
            return res.status(403).json({ message: 'Please sign in with a customer account' });
        }

        const user = await User.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        if (!user.isVerified) {
            return res.status(403).json({ message: 'Please verify your email first' });
        }

        req.user = user;
        next();
    } catch {
        res.status(401).json({ message: 'Token is not valid' });
    }
};

/**
 * Optional user authentication middleware.
 */
export const optionalProtect = async (req, res, next) => {
    try {
        const token = extractToken(req, 'vedika_user_token');
        if (!token) return next();

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password');
        if (user && user.isVerified) {
            req.user = user;
        }
    } catch {
        // Ignore invalid/expired token and treat request as guest
    }
    next();
};
