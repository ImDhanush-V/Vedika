import bcrypt from 'bcryptjs';
import { createPgModel } from '../db/pgModel.js';

const User = createPgModel({
    modelName: 'User',
    tableName: 'users',
    fieldMap: {
        name: 'name',
        email: 'email',
        password: 'password',
        isVerified: 'is_verified',
        verificationToken: 'verification_token',
        verificationTokenExpires: 'verification_token_expires',
        resetPasswordToken: 'reset_password_token',
        resetPasswordExpires: 'reset_password_expires',
        passwordHistory: 'password_history',
        failedLoginAttempts: 'failed_login_attempts',
        lockUntil: 'lock_until',
        passwordChangedAt: 'password_changed_at',
        twoFactorEnabled: 'two_factor_enabled',
        twoFactorSecret: 'two_factor_secret',
        twoFactorExpires: 'two_factor_expires',
        phone: 'phone',
        gender: 'gender',
        dateOfBirth: 'date_of_birth',
        profileImage: 'profile_image',
        addresses: 'addresses',
        cart: 'cart',
        wishlist: 'wishlist',
        orders: 'orders',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    },
    jsonbFields: ['passwordHistory', 'addresses', 'cart', 'wishlist', 'orders'],
    numberFields: ['failedLoginAttempts'],
    hiddenFields: ['password', 'passwordHistory', 'twoFactorSecret', 'twoFactorExpires'],
    defaults: {
        isVerified: false,
        passwordHistory: [],
        failedLoginAttempts: 0,
        twoFactorEnabled: false,
        gender: '',
        profileImage: '',
        addresses: [],
        cart: [],
        wishlist: [],
        orders: [],
    },
    populates: {
        'cart.product': { model: 'Product' },
        wishlist: { model: 'Product', isArray: true },
        orders: { model: 'Order', isArray: true },
    },
    virtuals: {
        isLocked() {
            return Boolean(this.lockUntil && new Date(this.lockUntil).getTime() > Date.now());
        },
    },
    preSave: async function () {
        if (this.email) {
            this.email = String(this.email).trim().toLowerCase();
        }
        // Hash password only when new or plaintext was assigned (not already a bcrypt hash)
        const isAlreadyHashed = typeof this.password === 'string' && /^\$2[aby]\$\d{2}\$/.test(this.password);
        if (this.password && !isAlreadyHashed) {
            if (!this._isNew && (this._id || this.id)) {
                const existing = await User.findById(this._id || this.id).select('+passwordHistory +password');
                if (existing?.password) {
                    const history = Array.isArray(existing.passwordHistory) ? [...existing.passwordHistory] : [];
                    history.push({ hash: existing.password, changedAt: new Date() });
                    this.passwordHistory = history.slice(-5);
                }
            }
            const salt = await bcrypt.genSalt(12);
            this.password = await bcrypt.hash(this.password, salt);
            this.passwordChangedAt = new Date();
        }
    },
    methods: {
        async comparePassword(candidatePassword) {
            if (!this.password) {
                const fresh = await User.findById(this._id || this.id).select('+password');
                if (!fresh?.password) return false;
                return bcrypt.compare(candidatePassword, fresh.password);
            }
            return bcrypt.compare(candidatePassword, this.password);
        },
        async isPasswordInHistory(newPassword) {
            const fresh = await User.findById(this._id || this.id).select('+passwordHistory +password');
            if (!fresh) return false;
            if (fresh.password && (await bcrypt.compare(newPassword, fresh.password))) return true;
            if (Array.isArray(fresh.passwordHistory)) {
                for (const entry of fresh.passwordHistory) {
                    if (entry?.hash && (await bcrypt.compare(newPassword, entry.hash))) return true;
                }
            }
            return false;
        },
        async incLoginAttempts() {
            const expired = this.lockUntil && new Date(this.lockUntil).getTime() < Date.now();
            if (expired) {
                this.failedLoginAttempts = 1;
                this.lockUntil = null;
                return User.findByIdAndUpdate(this._id || this.id, { failedLoginAttempts: 1, lockUntil: null }, { new: true });
            }
            const nextAttempts = (Number(this.failedLoginAttempts) || 0) + 1;
            const update = { failedLoginAttempts: nextAttempts };
            if (nextAttempts >= 5) {
                update.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
            }
            this.failedLoginAttempts = nextAttempts;
            if (update.lockUntil) this.lockUntil = update.lockUntil;
            return User.findByIdAndUpdate(this._id || this.id, update, { new: true });
        },
        async resetLoginAttempts() {
            this.failedLoginAttempts = 0;
            this.lockUntil = null;
            return User.findByIdAndUpdate(this._id || this.id, { failedLoginAttempts: 0, lockUntil: null }, { new: true });
        },
    },
});

export default User;
