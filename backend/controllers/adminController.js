import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import Admin, { SiteSettings } from '../models/Admin.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { query as dbQuery } from '../config/db.js';
import { sendAdminPasswordResetEmail } from '../config/email.js';
import { setAuthCookie } from '../middleware/auth.js';
import { validatePasswordStrength, getClientIp, getSafeUserAgent } from '../config/security.js';

// =============================================================================
// Admin login with enhanced security
// =============================================================================
export const adminLogin = async (req, res) => {
    try {
        const { username, password } = req.body;
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.headers['user-agent'];

        const identifier = String(username || '').trim();
        const isEmailLogin = identifier.includes('@');

        // Check if admin exists by username or email
        let admin = await Admin.findOne(
            isEmailLogin ? { email: identifier.toLowerCase() } : { username: identifier }
        );

        // If no admin exists and credentials match env, create default super admin (timing-safe)
        const envAdminPass = process.env.ADMIN_PASSWORD || '';
        const envPassMatches =
            envAdminPass.length >= 12 &&
            typeof password === 'string' &&
            password.length === envAdminPass.length &&
            crypto.timingSafeEqual(Buffer.from(password), Buffer.from(envAdminPass));
        if (!admin && identifier === (process.env.ADMIN_USERNAME || 'admin') && envPassMatches) {
            const hashedPassword = await bcrypt.hash(password, 12);
            admin = new Admin({
                username: process.env.ADMIN_USERNAME || 'admin',
                email: process.env.ADMIN_EMAIL || 'pureayurvedicvedika@gmail.com',
                password: hashedPassword,
                role: 'super_admin',
                permissions: {
                    manageProducts: true,
                    manageOrders: true,
                    manageUsers: true,
                    viewAnalytics: true,
                    manageAdmins: true,
                    manageSettings: true
                }
            });
            await admin.save();
        }

        if (!admin) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check if account is locked
        if (admin.isLocked) {
            const lockTimeRemaining = Math.ceil((new Date(admin.lockUntil).getTime() - Date.now()) / 60000);
            return res.status(423).json({
                message: `Account locked. Try again in ${lockTimeRemaining} minutes.`,
                locked: true,
                lockTimeRemaining
            });
        }

        // Check if account is active
        if (!admin.isActive) {
            return res.status(403).json({ message: 'Account has been deactivated' });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, admin.password);

        // Log login attempt
        admin.loginHistory.push({
            ip,
            userAgent,
            timestamp: new Date(),
            success: isMatch
        });

        // Keep only last 50 login attempts
        if (admin.loginHistory.length > 50) {
            admin.loginHistory = admin.loginHistory.slice(-50);
        }

        if (!isMatch) {
            await admin.incLoginAttempts();
            await admin.save();

            const attemptsRemaining = 5 - (admin.failedLoginAttempts + 1);
            return res.status(401).json({
                message: `Invalid credentials. ${attemptsRemaining > 0 ? `${attemptsRemaining} attempts remaining.` : 'Account will be locked.'}`
            });
        }

        // Reset failed attempts on successful login
        admin.failedLoginAttempts = 0;
        admin.lockUntil = undefined;
        admin.lastLogin = new Date();
        await admin.save();

        // Create token with more info
        const token = jwt.sign(
            {
                id: admin._id,
                username: admin.username,
                role: admin.role,
                permissions: admin.permissions
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        setAuthCookie(res, 'vedika_admin_token', token, 8 * 60 * 60);

        res.json({
            token,
            admin: {
                id: admin._id,
                username: admin.username,
                email: admin.email,
                role: admin.role,
                permissions: admin.permissions,
                profileImage: admin.profileImage,
                lastLogin: admin.lastLogin
            }
        });
    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({ message: 'Unable to sign in right now. Please try again.' });
    }
};

// Verify admin token
export const verifyToken = async (req, res) => {
    try {
        const admin = await Admin.findById(req.admin.id).select('-password -twoFactorSecret -loginHistory');
        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }
        if (!admin.isActive) {
            return res.status(403).json({ message: 'Account has been deactivated' });
        }
        res.json(admin);
    } catch (error) {
        console.error('Admin operation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// =============================================================================
// Change admin password with security validation
// =============================================================================
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Validate password strength using security config
        const passwordValidation = validatePasswordStrength(newPassword);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                message: 'Password does not meet security requirements',
                errors: passwordValidation.errors,
                hint: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character'
            });
        }

        const admin = await Admin.findById(req.admin.id).select('+passwordHistory +password');

        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }

        const isMatch = await bcrypt.compare(currentPassword, admin.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        // Check if new password is same as current
        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: 'New password must be different from current password'
            });
        }

        // Check password history (prevent reuse of last 5 passwords)
        if (admin.passwordHistory && admin.passwordHistory.length > 0) {
            for (const oldPassword of admin.passwordHistory) {
                const wasUsed = await bcrypt.compare(newPassword, oldPassword.hash);
                if (wasUsed) {
                    return res.status(400).json({
                        message: 'This password was used recently. Please choose a different password.',
                        hint: 'For security, you cannot reuse your last 5 passwords'
                    });
                }
            }
        }

        // Also check against current password
        const matchesCurrent = await bcrypt.compare(newPassword, admin.password);
        if (matchesCurrent) {
            return res.status(400).json({
                message: 'New password must be different from current password'
            });
        }

        // Store current password in history before updating
        if (!admin.passwordHistory) {
            admin.passwordHistory = [];
        }
        admin.passwordHistory.push({
            hash: admin.password,
            changedAt: new Date()
        });

        // Keep only last 5 passwords
        if (admin.passwordHistory.length > 5) {
            admin.passwordHistory = admin.passwordHistory.slice(-5);
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);
        admin.password = hashedPassword;
        admin.passwordChangedAt = new Date();
        await admin.save();

        res.json({
            message: 'Password changed successfully',
            passwordChangedAt: admin.passwordChangedAt
        });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ message: 'Unable to update password right now.' });
    }
};

// Update admin profile
export const updateProfile = async (req, res) => {
    try {
        const { email, profileImage } = req.body;
        const admin = await Admin.findById(req.admin.id);

        if (email) admin.email = email;
        if (profileImage) admin.profileImage = profileImage;

        await admin.save();

        res.json({
            message: 'Profile updated successfully',
            admin: {
                id: admin._id,
                username: admin.username,
                email: admin.email,
                role: admin.role,
                profileImage: admin.profileImage
            }
        });
    } catch (error) {
        console.error('Admin operation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Get dashboard analytics
export const getDashboardAnalytics = async (req, res) => {
    try {
        const now = new Date();
        const startOfToday = new Date(now.setHours(0, 0, 0, 0));
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

        // Orders analytics
        const [
            totalOrders,
            todayOrders,
            weekOrders,
            monthOrders,
            pendingOrders,
            processingOrders,
            shippedOrders,
            deliveredOrders,
            cancelledOrders
        ] = await Promise.all([
            Order.countDocuments(),
            Order.countDocuments({ createdAt: { $gte: startOfToday } }),
            Order.countDocuments({ createdAt: { $gte: startOfWeek } }),
            Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
            Order.countDocuments({ status: 'pending' }),
            Order.countDocuments({ status: 'processing' }),
            Order.countDocuments({ status: 'shipped' }),
            Order.countDocuments({ status: 'delivered' }),
            Order.countDocuments({ status: 'cancelled' })
        ]);

        // Revenue analytics (PostgreSQL SQL)
        const [revRes, monthRevRes, lastMonthRevRes] = await Promise.all([
            dbQuery(`SELECT COALESCE(SUM(total_amount), 0)::float AS total, COUNT(*)::int AS count FROM orders WHERE payment_status = 'paid'`),
            dbQuery(`SELECT COALESCE(SUM(total_amount), 0)::float AS total FROM orders WHERE payment_status = 'paid' AND created_at >= $1`, [startOfMonth]),
            dbQuery(`SELECT COALESCE(SUM(total_amount), 0)::float AS total FROM orders WHERE payment_status = 'paid' AND created_at >= $1 AND created_at < $2`, [startOfLastMonth, startOfMonth]),
        ]);

        // User analytics
        const [totalUsers, verifiedUsers, newUsersThisMonth] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ isVerified: true }),
            User.countDocuments({ createdAt: { $gte: startOfMonth } })
        ]);

        // Product analytics
        const [totalProducts, outOfStock, lowStock] = await Promise.all([
            Product.countDocuments(),
            Product.countDocuments({ inStock: false }),
            Product.countDocuments({ inStock: true })
        ]);

        // Top selling products
        const allOrderItemsRes = await dbQuery(`SELECT items FROM orders`);
        const productSalesMap = new Map();
        for (const row of allOrderItemsRes.rows) {
            for (const item of row.items || []) {
                const name = item.productName || 'Product';
                const qty = Number(item.quantity) || 0;
                const rev = (Number(item.price) || 0) * qty;
                const prev = productSalesMap.get(name) || { _id: name, totalSold: 0, revenue: 0 };
                prev.totalSold += qty;
                prev.revenue += rev;
                productSalesMap.set(name, prev);
            }
        }
        const topProducts = Array.from(productSalesMap.values())
            .sort((a, b) => b.totalSold - a.totalSold)
            .slice(0, 5);

        // Recent orders
        const recentOrders = await Order.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .select('customerName customerEmail totalAmount status paymentStatus createdAt');

        // Sales by day (last 7 days)
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        const salesRows = await dbQuery(
            `SELECT total_amount::float AS total, created_at
             FROM orders
             WHERE payment_status = 'paid' AND created_at >= $1`,
            [sevenDaysAgo]
        );
        const salesMap = new Map();
        for (const row of salesRows.rows) {
            const dayKey = new Date(row.created_at).toISOString().split('T')[0];
            const prev = salesMap.get(dayKey) || { _id: dayKey, revenue: 0, orders: 0 };
            prev.revenue += Number(row.total) || 0;
            prev.orders += 1;
            salesMap.set(dayKey, prev);
        }
        const salesByDay = Array.from(salesMap.values()).sort((a, b) => a._id.localeCompare(b._id));

        // Orders by status for pie chart
        const ordersByStatus = [
            { name: 'Pending', value: pendingOrders, color: '#f59e0b' },
            { name: 'Processing', value: processingOrders, color: '#3b82f6' },
            { name: 'Shipped', value: shippedOrders, color: '#8b5cf6' },
            { name: 'Delivered', value: deliveredOrders, color: '#22c55e' },
            { name: 'Cancelled', value: cancelledOrders, color: '#ef4444' }
        ];

        const currentMonthRev = monthRevRes.rows[0]?.total || 0;
        const lastMonthRev = lastMonthRevRes.rows[0]?.total || 0;
        const revenueGrowth = lastMonthRev > 0
            ? (((currentMonthRev - lastMonthRev) / lastMonthRev) * 100).toFixed(1)
            : 100;

        res.json({
            orders: {
                total: totalOrders,
                today: todayOrders,
                thisWeek: weekOrders,
                thisMonth: monthOrders,
                byStatus: ordersByStatus
            },
            revenue: {
                total: revRes.rows[0]?.total || 0,
                thisMonth: currentMonthRev,
                lastMonth: lastMonthRev,
                growth: parseFloat(revenueGrowth)
            },
            users: {
                total: totalUsers,
                verified: verifiedUsers,
                newThisMonth: newUsersThisMonth
            },
            products: {
                total: totalProducts,
                outOfStock,
                lowStock
            },
            topProducts,
            recentOrders,
            salesByDay
        });
    } catch (error) {
        console.error('Analytics error:', error);
        res.status(500).json({ message: 'Unable to load analytics right now.' });
    }
};

// Get all users (admin only)
export const getAllUsers = async (req, res) => {
    try {
        const { page = 1, limit = 20, search, verified } = req.query;

        const query = {};
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ];
        }
        if (verified !== undefined) {
            query.isVerified = verified === 'true';
        }

        const users = await User.find(query)
            .select('-password -verificationToken -resetPasswordToken -cart')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(parseInt(limit));

        const total = await User.countDocuments(query);

        res.json({
            users,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Admin operation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Get user details
export const getUserById = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password -verificationToken -resetPasswordToken');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Get user's order history
        const orders = await Order.find({ userId: user._id })
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({ user, orders });
    } catch (error) {
        console.error('Admin operation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Get all admins (super admin only)
export const getAllAdmins = async (req, res) => {
    try {
        if (req.admin.role !== 'super_admin') {
            return res.status(403).json({ message: 'Access denied. Super admin only.' });
        }

        const admins = await Admin.find()
            .select('-password -twoFactorSecret -loginHistory')
            .sort({ createdAt: -1 });

        res.json(admins);
    } catch (error) {
        console.error('Get admins error:', error);
        res.status(500).json({ message: 'Unable to load admin accounts.' });
    }
};

// Create new admin (super admin only)
export const createAdmin = async (req, res) => {
    try {
        if (req.admin.role !== 'super_admin') {
            return res.status(403).json({ message: 'Access denied. Super admin only.' });
        }

        const { username, email, password, role, permissions } = req.body;

        const existingAdmin = await Admin.findOne({ $or: [{ username }, { email }] });
        if (existingAdmin) {
            return res.status(400).json({ message: 'Username or email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const newAdmin = new Admin({
            username,
            email,
            password: hashedPassword,
            role: role || 'admin',
            permissions: permissions || {}
        });

        await newAdmin.save();

        res.status(201).json({
            message: 'Admin created successfully',
            admin: {
                id: newAdmin._id,
                username: newAdmin.username,
                email: newAdmin.email,
                role: newAdmin.role,
                permissions: newAdmin.permissions
            }
        });
    } catch (error) {
        console.error('Create admin error:', error);
        res.status(500).json({ message: 'Unable to create admin account.' });
    }
};

// Update admin (super admin only)
export const updateAdmin = async (req, res) => {
    try {
        if (req.admin.role !== 'super_admin') {
            return res.status(403).json({ message: 'Access denied. Super admin only.' });
        }

        const { role, permissions, isActive } = req.body;
        const admin = await Admin.findById(req.params.id);

        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }

        // Prevent deactivating yourself
        if (req.admin.id === req.params.id && isActive === false) {
            return res.status(400).json({ message: 'Cannot deactivate your own account' });
        }

        if (role) admin.role = role;
        if (permissions) admin.permissions = { ...admin.permissions, ...permissions };
        if (isActive !== undefined) admin.isActive = isActive;

        await admin.save();

        res.json({
            message: 'Admin updated successfully',
            admin: {
                id: admin._id,
                username: admin.username,
                role: admin.role,
                permissions: admin.permissions,
                isActive: admin.isActive
            }
        });
    } catch (error) {
        console.error('Update admin error:', error);
        res.status(500).json({ message: 'Unable to update admin account.' });
    }
};

// Delete admin (super admin only)
export const deleteAdmin = async (req, res) => {
    try {
        if (req.admin.role !== 'super_admin') {
            return res.status(403).json({ message: 'Access denied. Super admin only.' });
        }

        if (req.admin.id === req.params.id) {
            return res.status(400).json({ message: 'Cannot delete your own account' });
        }

        const admin = await Admin.findByIdAndDelete(req.params.id);
        if (!admin) {
            return res.status(404).json({ message: 'Admin not found' });
        }

        res.json({ message: 'Admin deleted successfully' });
    } catch (error) {
        console.error('Admin operation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Get login history
export const getLoginHistory = async (req, res) => {
    try {
        const admin = await Admin.findById(req.admin.id).select('loginHistory');
        res.json(admin.loginHistory.reverse().slice(0, 20));
    } catch (error) {
        console.error('Admin operation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// Export data
export const exportData = async (req, res) => {
    try {
        const { type } = req.params;
        let data;

        switch (type) {
            case 'orders':
                data = await Order.find().sort({ createdAt: -1 });
                break;
            case 'users':
                data = await User.find().select('-password -verificationToken -resetPasswordToken').sort({ createdAt: -1 });
                break;
            case 'products':
                data = await Product.find().sort({ createdAt: -1 });
                break;
            default:
                return res.status(400).json({ message: 'Invalid export type' });
        }

        res.json({ data, exportedAt: new Date(), count: data.length });
    } catch (error) {
        console.error('Admin operation error:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// @desc    Update user details
// @route   PUT /api/admin/users/:id
// @access  Private/Admin
export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone } = req.body;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if email is being changed and if it's already taken
        if (email && email !== user.email) {
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: 'Email already in use' });
            }
            user.email = email;
        }

        if (name) user.name = name;
        if (phone !== undefined) user.phone = phone;

        await user.save();

        res.json({
            message: 'User updated successfully',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                isVerified: user.isVerified,
                createdAt: user.createdAt,
                addresses: user.addresses
            }
        });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ message: 'Unable to update user right now.' });
    }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Delete user's orders
        await Order.deleteMany({ userId: user._id });

        // Delete the user
        await User.findByIdAndDelete(id);

        res.json({ message: 'User and associated orders deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ message: 'Unable to delete user right now.' });
    }
};

// @desc    Admin forgot password
// @route   POST /api/admin/forgot-password
// @access  Public
export const adminForgotPassword = async (req, res) => {
    try {
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({ message: 'Please provide username' });
        }

        // Find admin by username
        const admin = await Admin.findOne({ username });

        if (!admin) {
            // For security, don't reveal if username exists
            return res.json({ message: 'If an account exists with this username, a password reset email will be sent to the recovery email.' });
        }

        // Get site settings for recovery email
        let settings = await SiteSettings.findOne();
        if (!settings) {
            settings = await SiteSettings.create({});
        }

        const recoveryEmail = settings.recoveryEmail || admin.email || process.env.ADMIN_EMAIL || process.env.EMAIL_ID;
        if (!recoveryEmail) {
            return res.status(400).json({ message: 'No recovery email configured for this admin account.' });
        }

        // Generate reset token (store SHA-256 hash in DB, email raw token)
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
        const resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        admin.resetPasswordToken = resetTokenHash;
        admin.resetPasswordExpires = resetTokenExpires;
        await admin.save();

        // Send password reset email to recovery email
        await sendAdminPasswordResetEmail(recoveryEmail, admin.username, resetToken);

        res.json({
            message: 'If an account exists with this username, a password reset email will be sent to the recovery email.',
            // In development, you might want to show the email
            ...(process.env.NODE_ENV === 'development' && { recoveryEmail })
        });
    } catch (error) {
        console.error('Admin forgot password error:', error);
        res.status(500).json({ message: 'Server error. Please try again later.' });
    }
};

// =============================================================================
// @desc    Admin reset password
// @route   POST /api/admin/reset-password/:token
// @access  Public
// @security Password history check, Strength validation
// =============================================================================
export const adminResetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({ message: 'Please provide a new password' });
        }

        // Validate password strength
        const passwordValidation = validatePasswordStrength(password);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                message: 'Password does not meet security requirements',
                errors: passwordValidation.errors,
                hint: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character'
            });
        }

        // Find admin with valid hashed reset token
        const tokenHash = crypto.createHash('sha256').update(String(token || '')).digest('hex');
        const admin = await Admin.findOne({
            resetPasswordToken: tokenHash,
            resetPasswordExpires: { $gt: new Date() }
        }).select('+passwordHistory +password');

        if (!admin) {
            return res.status(400).json({ message: 'Invalid or expired reset token' });
        }

        // Check password history (prevent reuse)
        if (admin.passwordHistory && admin.passwordHistory.length > 0) {
            for (const oldPassword of admin.passwordHistory) {
                const wasUsed = await bcrypt.compare(password, oldPassword.hash);
                if (wasUsed) {
                    return res.status(400).json({
                        message: 'This password was used recently. Please choose a different password.',
                        hint: 'For security, you cannot reuse your last 5 passwords'
                    });
                }
            }
        }

        // Check against current password
        const matchesCurrent = await bcrypt.compare(password, admin.password);
        if (matchesCurrent) {
            return res.status(400).json({
                message: 'New password must be different from current password'
            });
        }

        // Store current password in history before updating
        if (!admin.passwordHistory) {
            admin.passwordHistory = [];
        }
        admin.passwordHistory.push({
            hash: admin.password,
            changedAt: new Date()
        });

        // Keep only last 5 passwords
        if (admin.passwordHistory.length > 5) {
            admin.passwordHistory = admin.passwordHistory.slice(-5);
        }

        // Atomically consume reset token so concurrent/replayed requests cannot reuse it
        const consumed = await dbQuery(
            `UPDATE admins
             SET reset_password_token = NULL, reset_password_expires = NULL
             WHERE id = $1 AND reset_password_token = $2 AND reset_password_expires > NOW()
             RETURNING id`,
            [admin._id || admin.id, tokenHash]
        );
        if (!consumed.rows || consumed.rows.length === 0) {
            return res.status(400).json({ message: 'Reset link has already been used or expired' });
        }

        // Hash new password and save (use null so pgModel clears SQL columns)
        const hashedPassword = await bcrypt.hash(password, 12);
        admin.password = hashedPassword;
        admin.resetPasswordToken = null;
        admin.resetPasswordExpires = null;
        admin.failedLoginAttempts = 0;
        admin.lockUntil = null;
        admin.passwordChangedAt = new Date();
        await admin.save();

        res.json({ message: 'Password reset successfully. You can now login with your new password.' });
    } catch (error) {
        console.error('Admin reset password error:', error);
        res.status(500).json({ message: 'Server error. Please try again later.' });
    }
};

// @desc    Get site settings
// @route   GET /api/admin/settings
// @access  Private/Admin
export const getSiteSettings = async (req, res) => {
    try {
        let settings = await SiteSettings.findOne();
        if (!settings) {
            settings = await SiteSettings.create({});
        }
        res.json(settings);
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({ message: 'Unable to load settings right now.' });
    }
};

// @desc    Get public site settings (platform and delivery charges)
// @route   GET /api/admin/settings/public
// @access  Public
export const getPublicSiteSettings = async (req, res) => {
    try {
        let settings = await SiteSettings.findOne();
        if (!settings) {
            settings = await SiteSettings.create({});
        }
        // Only return public-facing settings
        res.json({
            platformCharges: settings.platformCharges || 0,
            deliveryCharges: settings.deliveryCharges || 0,
            siteName: settings.siteName,
            codEnabled: settings.codEnabled !== false,
            // Lens settings for lens selection wizard
            lensSettings: settings.lensSettings || {
                powerTypes: {
                    antiGlare: { enabled: true, price: 499, label: 'Anti Glare Lenses' },
                    blueBlock: { enabled: true, price: 699, label: 'Blue Block Lenses' },
                    photochromic: { enabled: true, price: 1299, label: 'Photochromic Lens' },
                    colour: { enabled: true, price: 899, label: 'Colour Lenses' }
                },
                powerRanges: {
                    upto5: { price: 0, label: 'UPTO +/- 5' },
                    upto10: { price: 899, label: 'UPTO +/- 10' }
                },
                lensColors: []
            }
        });
    } catch (error) {
        console.error('Get public settings error:', error);
        res.status(500).json({ message: 'Unable to load settings right now.' });
    }
};

// @desc    Update site settings
// @route   PUT /api/admin/settings
// @access  Private/Admin (admin only)
export const updateSiteSettings = async (req, res) => {
    try {
        if (!['super_admin', 'admin'].includes(String(req.admin.role || '').toLowerCase())) {
            return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
        }

        const { recoveryEmail, siteName, supportEmail, platformCharges, deliveryCharges, codEnabled, pickupAddress, lensSettings } = req.body;

        let settings = await SiteSettings.findOne();
        if (!settings) {
            settings = new SiteSettings({});
        }

        if (recoveryEmail) settings.recoveryEmail = recoveryEmail;
        if (siteName) settings.siteName = siteName;
        if (supportEmail) settings.supportEmail = supportEmail;
        if (platformCharges !== undefined) settings.platformCharges = platformCharges;
        if (deliveryCharges !== undefined) settings.deliveryCharges = deliveryCharges;
        if (codEnabled !== undefined) settings.codEnabled = codEnabled;

        // Update lens settings if provided
        if (lensSettings) {
            if (!settings.lensSettings) {
                settings.lensSettings = {};
            }
            if (lensSettings.powerTypes) {
                settings.lensSettings.powerTypes = lensSettings.powerTypes;
            }
            if (lensSettings.powerRanges) {
                settings.lensSettings.powerRanges = lensSettings.powerRanges;
            }
            if (lensSettings.lensColors !== undefined) {
                settings.lensSettings.lensColors = lensSettings.lensColors;
            }
        }

        // Update pickup address if provided
        if (pickupAddress) {
            settings.pickupAddress = {
                pickupLocationName: pickupAddress.pickupLocationName || settings.pickupAddress?.pickupLocationName || 'Primary',
                name: pickupAddress.name || settings.pickupAddress?.name || '',
                email: pickupAddress.email || settings.pickupAddress?.email || '',
                phone: pickupAddress.phone || settings.pickupAddress?.phone || '',
                address: pickupAddress.address || settings.pickupAddress?.address || '',
                address2: pickupAddress.address2 || settings.pickupAddress?.address2 || '',
                city: pickupAddress.city || settings.pickupAddress?.city || '',
                state: pickupAddress.state || settings.pickupAddress?.state || '',
                country: pickupAddress.country || settings.pickupAddress?.country || 'India',
                pincode: pickupAddress.pincode || settings.pickupAddress?.pincode || '',
                lat: pickupAddress.lat || settings.pickupAddress?.lat || '',
                long: pickupAddress.long || settings.pickupAddress?.long || ''
            };

            // Mark as configured if essential fields are filled
            settings.pickupAddressConfigured = !!(
                pickupAddress.name &&
                pickupAddress.phone &&
                pickupAddress.address &&
                pickupAddress.city &&
                pickupAddress.state &&
                pickupAddress.pincode
            );
        }

        await settings.save();

        res.json({ message: 'Settings updated successfully', settings });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({ message: 'Unable to save settings right now.' });
    }
};
