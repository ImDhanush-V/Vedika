import { createPgModel } from '../db/pgModel.js';

export const SiteSettings = createPgModel({
    modelName: 'SiteSettings',
    tableName: 'site_settings',
    fieldMap: {
        recoveryEmail: 'recovery_email',
        siteName: 'site_name',
        supportEmail: 'support_email',
        platformCharges: 'platform_charges',
        deliveryCharges: 'delivery_charges',
        codEnabled: 'cod_enabled',
        pickupAddress: 'pickup_address',
        pickupAddressConfigured: 'pickup_address_configured',
        lensSettings: 'lens_settings',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    },
    jsonbFields: ['pickupAddress', 'lensSettings'],
    numberFields: ['platformCharges', 'deliveryCharges'],
    defaults: {
        recoveryEmail: 'pureayurvedicvedika@gmail.com',
        siteName: 'Vedika Ayurveda',
        supportEmail: 'pureayurvedicvedika@gmail.com',
        platformCharges: 0,
        deliveryCharges: 0,
        codEnabled: true,
        pickupAddress: { pickupLocationName: 'Primary', country: 'India' },
        pickupAddressConfigured: false,
        lensSettings: {
            powerTypes: {
                antiGlare: { enabled: true, price: 499, label: 'Anti Glare Lenses' },
                blueBlock: { enabled: true, price: 699, label: 'Blue Block Lenses' },
                photochromic: { enabled: true, price: 1299, label: 'Photochromic Lens' },
                colour: { enabled: true, price: 899, label: 'Colour Lenses' },
            },
            powerRanges: {
                upto5: { price: 0, label: 'UPTO +/- 5' },
                upto10: { price: 899, label: 'UPTO +/- 10' },
            },
            lensColors: [],
        },
    },
});

const Admin = createPgModel({
    modelName: 'Admin',
    tableName: 'admins',
    fieldMap: {
        username: 'username',
        email: 'email',
        password: 'password',
        role: 'role',
        permissions: 'permissions',
        isActive: 'is_active',
        lastLogin: 'last_login',
        loginHistory: 'login_history',
        failedLoginAttempts: 'failed_login_attempts',
        lockUntil: 'lock_until',
        twoFactorEnabled: 'two_factor_enabled',
        twoFactorSecret: 'two_factor_secret',
        profileImage: 'profile_image',
        resetPasswordToken: 'reset_password_token',
        resetPasswordExpires: 'reset_password_expires',
        passwordHistory: 'password_history',
        passwordChangedAt: 'password_changed_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    },
    jsonbFields: ['permissions', 'loginHistory', 'passwordHistory'],
    numberFields: ['failedLoginAttempts'],
    defaults: {
        role: 'admin',
        permissions: {
            manageProducts: true,
            manageOrders: true,
            manageUsers: false,
            viewAnalytics: true,
            manageAdmins: false,
            manageSettings: false,
        },
        isActive: true,
        loginHistory: [],
        failedLoginAttempts: 0,
        twoFactorEnabled: false,
        passwordHistory: [],
    },
    virtuals: {
        isLocked() {
            return Boolean(this.lockUntil && new Date(this.lockUntil).getTime() > Date.now());
        },
    },
    methods: {
        async incLoginAttempts() {
            const expired = this.lockUntil && new Date(this.lockUntil).getTime() < Date.now();
            if (expired) {
                this.failedLoginAttempts = 1;
                this.lockUntil = null;
                return Admin.findByIdAndUpdate(this._id || this.id, { failedLoginAttempts: 1, lockUntil: null }, { new: true });
            }
            const nextAttempts = (Number(this.failedLoginAttempts) || 0) + 1;
            const update = { failedLoginAttempts: nextAttempts };
            if (nextAttempts >= 5) {
                update.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
            }
            this.failedLoginAttempts = nextAttempts;
            if (update.lockUntil) this.lockUntil = update.lockUntil;
            return Admin.findByIdAndUpdate(this._id || this.id, update, { new: true });
        },
    },
});

export default Admin;
