import User from '../models/User.js';
import { query as dbQuery } from '../config/db.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendVerificationEmail, sendPasswordResetEmail, send2FAOTPEmail } from '../config/email.js';
import { setAuthCookie } from '../middleware/auth.js';
import { validatePasswordStrength } from '../config/security.js';
import { generateOTP, generateOTPExpiry } from '../utils/otpGenerator.js';
import { resolveProduct, getProductVariantInfo } from '../modules/catalog/productResolver.js';

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: '7d',
    });
};

// =============================================================================
// @desc    Register a new user
// @route   POST /api/users/signup
// @access  Public
// @security Input validated, Password strength enforced
// =============================================================================
export const signup = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validate input
        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'Please provide name, email, and password'
            });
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

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        // Generate verification token
        const verificationToken = crypto.randomBytes(32).toString('hex');
        const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        const requireEmailVerification = process.env.REQUIRE_EMAIL_VERIFICATION === 'true';
        const isVerified = !requireEmailVerification;

        // Create user
        const user = await User.create({
            name,
            email,
            password,
            isVerified,
            verificationToken: requireEmailVerification ? verificationToken : undefined,
            verificationTokenExpires: requireEmailVerification ? verificationTokenExpires : undefined,
        });

        // Send verification email (non-blocking) if required
        if (requireEmailVerification) {
            sendVerificationEmail(email, name, verificationToken)
                .then(() => {
                    console.log(`Verification email sent to ${email}`);
                })
                .catch((emailError) => {
                    console.error('Email sending failed:', emailError.message);
                });
        }

        const token = generateToken(user._id);

        res.status(201).json({
            message: requireEmailVerification
                ? 'Registration successful! Please check your email to verify your account.'
                : 'Registration successful! Welcome to Vedika Ayurveda.',
            requiresVerification: requireEmailVerification,
            token,
            user: {
                id: user._id,
                _id: user._id,
                name: user.name,
                email: user.email,
                isVerified: user.isVerified,
            },
        });
    } catch (error) {
        console.error('Signup error:', error);

        // Handle duplicate key error
        if (error.code === 11000) {
            return res.status(400).json({
                message: 'User already exists with this email'
            });
        }

        // Handle validation errors
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                message: messages.join('. ')
            });
        }

        res.status(500).json({
            message: 'Server error during registration. Please try again later.',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// @desc    Verify email
// @route   GET /api/users/verify-email/:token
// @access  Public
export const verifyEmail = async (req, res) => {
    try {
        const { token } = req.params;
        console.log('Verifying token:', token);

        // First, try to find user with the token
        let user = await User.findOne({
            verificationToken: token,
        });

        console.log('User found by token:', user ? user.email : 'No user found');

        // If found with token
        if (user) {
            // Check if already verified
            if (user.isVerified) {
                console.log('User already verified:', user.email);
                // Clear the token anyway
                user.verificationToken = undefined;
                user.verificationTokenExpires = undefined;
                await user.save();

                return res.json({
                    success: true,
                    message: 'Email already verified! You can log in.',
                    user: {
                        id: user._id,
                        name: user.name,
                        email: user.email,
                        isVerified: user.isVerified,
                    },
                });
            }

            // Check if expired
            if (user.verificationTokenExpires && new Date(user.verificationTokenExpires).getTime() < Date.now()) {
                return res.status(400).json({
                    success: false,
                    message: 'Verification token has expired. Please request a new one.'
                });
            }

            // Token is valid, verify the user
            user.isVerified = true;
            user.verificationToken = undefined;
            user.verificationTokenExpires = undefined;
            await user.save();

            console.log('User verified successfully:', user.email);

            return res.json({
                success: true,
                message: 'Email verified successfully! You can now log in.',
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    isVerified: user.isVerified,
                },
            });
        }

        // Token not found - check if there's a verified user (link already used)
        console.log('Token not found in database');

        return res.status(400).json({
            success: false,
            message: 'This verification link has already been used or is invalid. If you already verified your email, please login.'
        });
    } catch (error) {
        console.error('Email verification error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during email verification'
        });
    }
};

// =============================================================================
// @desc    Login user
// @route   POST /api/users/login
// @access  Public
// @security Account lockout, Failed attempt tracking, 2FA support
// =============================================================================
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user and include password and lockout fields
        const user = await User.findOne({ email }).select('+password +failedLoginAttempts +lockUntil +twoFactorEnabled');

        if (!user) {
            // Don't reveal that user doesn't exist (timing attack prevention)
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Check if account is locked
        if (user.isLocked) {
            const lockTimeRemaining = Math.ceil((new Date(user.lockUntil).getTime() - Date.now()) / 60000);
            return res.status(423).json({
                message: `Account temporarily locked due to too many failed login attempts. Try again in ${lockTimeRemaining} minutes.`,
                locked: true,
                lockTimeRemaining
            });
        }

        // Check if email is verified only if explicitly configured
        if (process.env.REQUIRE_EMAIL_VERIFICATION === 'true' && !user.isVerified) {
            return res.status(403).json({
                message: 'Please verify your email before logging in. Check your inbox for the verification link.',
                needsVerification: true,
            });
        }

        // Compare passwords
        const isPasswordMatch = await user.comparePassword(password);

        if (!isPasswordMatch) {
            // Increment failed login attempts
            await user.incLoginAttempts();

            // Get updated attempts count
            const attemptsRemaining = 5 - (user.failedLoginAttempts + 1);

            return res.status(401).json({
                message: `Invalid email or password${attemptsRemaining > 0 && attemptsRemaining < 3 ? `. ${attemptsRemaining} attempts remaining before account lockout.` : ''}`
            });
        }

        // If 2FA is enabled, send OTP instead of logging in
        if (user.twoFactorEnabled) {
            // Generate OTP
            const otp = generateOTP();
            const otpExpiry = generateOTPExpiry(10); // 10 minutes

            // Save OTP to user
            user.twoFactorSecret = otp;
            user.twoFactorExpires = otpExpiry;
            await user.save();

            // Send OTP via email
            try {
                await send2FAOTPEmail(user.email, user.name, otp);
            } catch (emailError) {
                console.error('Failed to send 2FA OTP email:', emailError);
                return res.status(500).json({
                    message: 'Failed to send verification code. Please try again.'
                });
            }

            return res.status(200).json({
                message: 'Verification code sent to your email',
                requires2FA: true,
                userId: user._id,
                email: user.email
            });
        }

        // Reset failed login attempts on successful login
        await user.resetLoginAttempts();

        // Generate token + hardened HttpOnly cookie
        const token = generateToken(user._id);
        setAuthCookie(res, 'vedika_user_token', token, 7 * 24 * 60 * 60);

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                isVerified: user.isVerified,
                twoFactorEnabled: user.twoFactorEnabled
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
};

// @desc    Resend verification email
// @route   POST /api/users/resend-verification
// @access  Public
export const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.isVerified) {
            return res.status(400).json({ message: 'Email is already verified' });
        }

        // Generate new verification token
        const verificationToken = crypto.randomBytes(32).toString('hex');
        const verificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);

        user.verificationToken = verificationToken;
        user.verificationTokenExpires = verificationTokenExpires;
        await user.save();

        // Send verification email
        await sendVerificationEmail(email, user.name, verificationToken);

        res.json({ message: 'Verification email sent successfully' });
    } catch (error) {
        console.error('Resend verification error:', error);
        res.status(500).json({ message: 'Failed to send verification email' });
    }
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
export const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('orders')
            .populate('cart.product')
            .populate('wishlist');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                gender: user.gender,
                dateOfBirth: user.dateOfBirth,
                profileImage: user.profileImage,
                addresses: user.addresses,
                isVerified: user.isVerified,
                twoFactorEnabled: user.twoFactorEnabled || false,
                orders: user.orders,
                cart: user.cart,
                wishlist: user.wishlist,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
export const updateProfile = async (req, res) => {
    try {
        const { name, phone, gender, dateOfBirth, profileImage } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (name) user.name = name;
        if (phone !== undefined) user.phone = phone;
        if (gender !== undefined) user.gender = gender;
        if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
        if (profileImage !== undefined) user.profileImage = profileImage;

        await user.save();

        res.json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                gender: user.gender,
                dateOfBirth: user.dateOfBirth,
                profileImage: user.profileImage,
                addresses: user.addresses,
                isVerified: user.isVerified,
            },
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Add address
// @route   POST /api/users/addresses
// @access  Private
export const addAddress = async (req, res) => {
    try {
        const { name, phone, street, city, state, zipCode, country, type, isDefault } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // If this is set as default, remove default from other addresses
        if (isDefault) {
            user.addresses.forEach(addr => addr.isDefault = false);
        }

        // If this is the first address, make it default
        const makeDefault = user.addresses.length === 0 || isDefault;

        user.addresses.push({
            _id: crypto.randomUUID(),
            name,
            phone,
            street,
            city,
            state,
            zipCode,
            country: country || 'India',
            type: type || 'home',
            isDefault: makeDefault,
        });

        await user.save();

        res.status(201).json({
            message: 'Address added successfully',
            addresses: user.addresses,
        });
    } catch (error) {
        console.error('Add address error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Update address
// @route   PUT /api/users/addresses/:addressId
// @access  Private
export const updateAddress = async (req, res) => {
    try {
        const { addressId } = req.params;
        const { name, phone, street, city, state, zipCode, country, type, isDefault } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const address = user.addresses.find(addr => String(addr._id || addr.id) === String(addressId));

        if (!address) {
            return res.status(404).json({ message: 'Address not found' });
        }

        // If this is set as default, remove default from other addresses
        if (isDefault) {
            user.addresses.forEach(addr => addr.isDefault = false);
        }

        if (name) address.name = name;
        if (phone) address.phone = phone;
        if (street) address.street = street;
        if (city) address.city = city;
        if (state) address.state = state;
        if (zipCode) address.zipCode = zipCode;
        if (country) address.country = country;
        if (type) address.type = type;
        if (isDefault !== undefined) address.isDefault = isDefault;

        await user.save();

        res.json({
            message: 'Address updated successfully',
            addresses: user.addresses,
        });
    } catch (error) {
        console.error('Update address error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Delete address
// @route   DELETE /api/users/addresses/:addressId
// @access  Private
export const deleteAddress = async (req, res) => {
    try {
        const { addressId } = req.params;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const addressIndex = user.addresses.findIndex(addr => addr._id.toString() === addressId);

        if (addressIndex === -1) {
            return res.status(404).json({ message: 'Address not found' });
        }

        const wasDefault = user.addresses[addressIndex].isDefault;
        user.addresses.splice(addressIndex, 1);

        // If deleted address was default and there are other addresses, make first one default
        if (wasDefault && user.addresses.length > 0) {
            user.addresses[0].isDefault = true;
        }

        await user.save();

        res.json({
            message: 'Address deleted successfully',
            addresses: user.addresses,
        });
    } catch (error) {
        console.error('Delete address error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get cart
// @route   GET /api/users/cart
// @access  Private
export const getCart = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate('cart.product');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({
            cart: user.cart,
        });
    } catch (error) {
        console.error('Get cart error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Add to cart
// @route   POST /api/users/cart
// @access  Private
export const addToCart = async (req, res) => {
    try {
        const { productId, quantity, selectedColor } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Resolve product by _id, legacyId, or theme slug
        const product = await resolveProduct(productId);

        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        const resolvedId = product._id.toString();

        // Calculate available stock via micro-module
        const variantInfo = getProductVariantInfo(product, selectedColor);
        if (variantInfo.invalidVariant) {
            return res.status(400).json({
                message: `Selected color "${selectedColor}" not found.`,
                invalidColor: true
            });
        }

        const availableStock = variantInfo.availableStock;
        if (!variantInfo.inStock || availableStock === 0) {
            return res.status(400).json({
                message: selectedColor ? `Selected color "${selectedColor}" is out of stock.` : 'Product is out of stock.',
                insufficientStock: true,
                availableStock: 0
            });
        }

        // Check if product already exists in cart
        const existingItemIndex = user.cart.findIndex(
            item => item.product.toString() === resolvedId && (item.selectedColor || undefined) === (selectedColor || undefined)
        );

        // Calculate total quantity that would be in cart
        const currentCartQty = existingItemIndex > -1 ? user.cart[existingItemIndex].quantity : 0;
        const requestedQty = Number(quantity) || 1;
        const totalQty = currentCartQty + requestedQty;

        // Validate stock availability
        if (totalQty > availableStock) {
            return res.status(400).json({
                message: `Cannot add ${requestedQty} item(s). Only ${availableStock - currentCartQty} more available.`,
                availableStock,
                currentCartQty,
                insufficientStock: true
            });
        }

        if (existingItemIndex > -1) {
            user.cart[existingItemIndex].quantity += requestedQty;
            if (selectedColor) {
                user.cart[existingItemIndex].selectedColor = selectedColor;
            }
        } else {
            user.cart.push({
                product: product._id,
                quantity: requestedQty,
                selectedColor,
            });
        }

        await user.save();
        await user.populate('cart.product');

        res.json({
            message: 'Item added to cart',
            cart: user.cart,
        });
    } catch (error) {
        console.error('Add to cart error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Update cart item
// @route   PUT /api/users/cart/:productId
// @access  Private
export const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity, selectedColor } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const product = await resolveProduct(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        const resolvedId = product._id.toString();

        const itemIndex = user.cart.findIndex(
            item => item.product.toString() === resolvedId
        );

        if (itemIndex === -1) {
            return res.status(404).json({ message: 'Item not found in cart' });
        }

        // Calculate available stock
        const cartItemColor = user.cart[itemIndex].selectedColor || selectedColor;
        const { availableStock } = getProductVariantInfo(product, cartItemColor);

        if (quantity <= 0) {
            // Remove item if quantity is 0 or less
            user.cart.splice(itemIndex, 1);
        } else {
            // Validate stock availability
            if (quantity > availableStock) {
                return res.status(400).json({
                    message: `Cannot update quantity. Only ${availableStock} available.`,
                    availableStock,
                    insufficientStock: true
                });
            }
            user.cart[itemIndex].quantity = quantity;
            if (selectedColor) {
                user.cart[itemIndex].selectedColor = selectedColor;
            }
        }

        await user.save();
        await user.populate('cart.product');

        res.json({
            message: 'Cart updated',
            cart: user.cart,
        });
    } catch (error) {
        console.error('Update cart error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Remove from cart
// @route   DELETE /api/users/cart/:productId
// @access  Private
export const removeFromCart = async (req, res) => {
    try {
        const { productId } = req.params;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const product = await resolveProduct(productId);
        const targetId = product ? product._id.toString() : String(productId);

        const itemIndex = user.cart.findIndex(
            item => item.product.toString() === targetId
        );

        if (itemIndex === -1) {
            return res.status(404).json({ message: 'Item not found in cart' });
        }

        user.cart.splice(itemIndex, 1);

        await user.save();
        await user.populate('cart.product');

        res.json({
            message: 'Item removed from cart',
            cart: user.cart,
        });
    } catch (error) {
        console.error('Remove from cart error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Clear cart
// @route   DELETE /api/users/cart
// @access  Private
export const clearCart = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.cart = [];
        await user.save();

        res.json({
            message: 'Cart cleared',
            cart: [],
        });
    } catch (error) {
        console.error('Clear cart error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Sync cart (merge local cart with server cart)
// @route   POST /api/users/cart/sync
// @access  Private
export const syncCart = async (req, res) => {
    try {
        const { items } = req.body; // Array of { productId, quantity, selectedColor }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Merge local cart with server cart in parallel (eliminates N+1 product lookups)
        const resolvedCartProducts = await Promise.all(
            (items || []).map((item) => resolveProduct(item.productId, item.productName))
        );
        for (let i = 0; i < (items || []).length; i++) {
            const item = items[i];
            const product = resolvedCartProducts[i];
            if (!product) continue;

            const resolvedId = product._id.toString();
            const existingItemIndex = user.cart.findIndex(
                cartItem => cartItem.product.toString() === resolvedId
            );

            const qty = Math.max(1, Number(item.quantity) || 1);
            const { availableStock } = getProductVariantInfo(product, item.selectedColor);

            if (existingItemIndex > -1) {
                const nextQty = user.cart[existingItemIndex].quantity + qty;
                user.cart[existingItemIndex].quantity = availableStock > 0 ? Math.min(nextQty, availableStock) : nextQty;
                if (item.selectedColor) {
                    user.cart[existingItemIndex].selectedColor = item.selectedColor;
                }
            } else {
                user.cart.push({
                    product: product._id,
                    quantity: availableStock > 0 ? Math.min(qty, availableStock) : qty,
                    selectedColor: item.selectedColor,
                });
            }
        }

        await user.save();
        await user.populate('cart.product');

        res.json({
            message: 'Cart synced successfully',
            cart: user.cart,
        });
    } catch (error) {
        console.error('Sync cart error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// =============================================================================
// @desc    Change password
// @route   PUT /api/users/change-password
// @access  Private
// @security Password history check, Strength validation
// =============================================================================
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Validate new password strength
        const passwordValidation = validatePasswordStrength(newPassword);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                message: 'New password does not meet security requirements',
                errors: passwordValidation.errors,
                hint: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character'
            });
        }

        const user = await User.findById(req.user.id).select('+password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check current password
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(400).json({ message: 'Current password is incorrect' });
        }

        // Check if new password is same as current
        if (currentPassword === newPassword) {
            return res.status(400).json({
                message: 'New password must be different from current password'
            });
        }

        // Check if password was used before (OWASP recommendation)
        const isInHistory = await user.isPasswordInHistory(newPassword);
        if (isInHistory) {
            return res.status(400).json({
                message: 'This password was used recently. Please choose a different password.',
                hint: 'For security, you cannot reuse your last 5 passwords'
            });
        }

        // Update password (pre-save hook will hash it and update history)
        user.password = newPassword;
        await user.save();

        res.json({
            message: 'Password changed successfully',
            passwordChangedAt: user.passwordChangedAt
        });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Request password reset
// @route   POST /api/users/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Generate reset token (store SHA-256 hash in DB, email raw token)
        const resetToken = crypto.randomBytes(32).toString('hex');
        const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
        const resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        user.resetPasswordToken = resetTokenHash;
        user.resetPasswordExpires = resetTokenExpires;
        await user.save();

        // Send password reset email
        await sendPasswordResetEmail(email, user.name, resetToken);

        res.json({ message: 'Password reset email sent successfully' });
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({ message: 'Failed to send password reset email' });
    }
};

// =============================================================================
// @desc    Reset password
// @route   POST /api/users/reset-password/:token
// @access  Public
// @security Password history check, Strength validation, Token validation
// =============================================================================
export const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        // Validate password strength
        const passwordValidation = validatePasswordStrength(password);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                message: 'Password does not meet security requirements',
                errors: passwordValidation.errors,
                hint: 'Password must be at least 8 characters with uppercase, lowercase, number, and special character'
            });
        }

        const tokenHash = crypto.createHash('sha256').update(String(token || '')).digest('hex');
        const user = await User.findOne({
            resetPasswordToken: tokenHash,
            resetPasswordExpires: { $gt: new Date() },
        }).select('+passwordHistory +password');

        if (!user) {
            return res.status(400).json({ message: 'Invalid or expired reset token' });
        }

        // Check if password was used before (OWASP recommendation)
        const isInHistory = await user.isPasswordInHistory(password);
        if (isInHistory) {
            return res.status(400).json({
                message: 'This password was used recently. Please choose a different password.',
                hint: 'For security, you cannot reuse your last 5 passwords'
            });
        }

        // Atomically consume reset token so concurrent/replayed requests cannot reuse it
        const consumed = await dbQuery(
            `UPDATE users
             SET reset_password_token = NULL, reset_password_expires = NULL
             WHERE id = $1 AND reset_password_token = $2 AND reset_password_expires > NOW()
             RETURNING id`,
            [user._id || user.id, tokenHash]
        );
        if (!consumed.rows || consumed.rows.length === 0) {
            return res.status(400).json({ message: 'Reset link has already been used or expired' });
        }

        user.password = password;
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;
        // Reset any account lockout
        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        await user.save();

        res.json({ message: 'Password reset successful. You can now log in with your new password.' });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ message: 'Server error during password reset' });
    }
};

// =============================================================================
// @desc    Verify 2FA OTP
// @route   POST /api/users/verify-2fa
// @access  Public
// =============================================================================
export const verify2FAOTP = async (req, res) => {
    try {
        const { userId, otp } = req.body;

        if (!userId || !otp) {
            return res.status(400).json({ message: 'User ID and OTP are required' });
        }

        // Find user and include 2FA fields
        const user = await User.findById(userId).select('+twoFactorSecret +twoFactorExpires +failedLoginAttempts +lockUntil');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if account is locked
        if (user.isLocked) {
            const lockTimeRemaining = Math.ceil((new Date(user.lockUntil).getTime() - Date.now()) / 60000);
            return res.status(423).json({
                message: `Account temporarily locked. Try again in ${lockTimeRemaining} minutes.`,
                locked: true
            });
        }

        // Check if OTP exists and is not expired
        if (!user.twoFactorSecret || !user.twoFactorExpires) {
            return res.status(400).json({ message: 'No OTP found. Please request a new one.' });
        }

        if (new Date(user.twoFactorExpires).getTime() < Date.now()) {
            return res.status(400).json({
                message: 'OTP has expired. Please request a new one.',
                expired: true
            });
        }

        // Verify OTP
        if (user.twoFactorSecret !== otp) {
            // Increment failed attempts
            await user.incLoginAttempts();

            const attemptsRemaining = 5 - (user.failedLoginAttempts + 1);
            return res.status(401).json({
                message: `Invalid OTP${attemptsRemaining > 0 && attemptsRemaining < 3 ? `. ${attemptsRemaining} attempts remaining.` : ''}`
            });
        }

        // OTP is valid - clear it and login
        user.twoFactorSecret = undefined;
        user.twoFactorExpires = undefined;
        await user.resetLoginAttempts();
        await user.save();

        // Generate token + hardened HttpOnly cookie
        const token = generateToken(user._id);
        setAuthCookie(res, 'vedika_user_token', token, 7 * 24 * 60 * 60);

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                isVerified: user.isVerified,
                twoFactorEnabled: user.twoFactorEnabled
            },
        });
    } catch (error) {
        console.error('Verify 2FA OTP error:', error);
        res.status(500).json({ message: 'Server error during OTP verification' });
    }
};

// =============================================================================
// @desc    Resend 2FA OTP
// @route   POST /api/users/resend-2fa-otp
// @access  Public
// =============================================================================
export const resend2FAOTP = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.twoFactorEnabled) {
            return res.status(400).json({ message: '2FA is not enabled for this account' });
        }

        // Generate new OTP
        const otp = generateOTP();
        const otpExpiry = generateOTPExpiry(10);

        user.twoFactorSecret = otp;
        user.twoFactorExpires = otpExpiry;
        await user.save();

        // Send OTP via email
        try {
            await send2FAOTPEmail(user.email, user.name, otp);
            res.json({ message: 'New verification code sent to your email' });
        } catch (emailError) {
            console.error('Failed to send 2FA OTP email:', emailError);
            res.status(500).json({ message: 'Failed to send verification code' });
        }
    } catch (error) {
        console.error('Resend 2FA OTP error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// =============================================================================
// @desc    Enable/Disable 2FA
// @route   PUT /api/users/2fa-settings
// @access  Private (requires authentication)
// =============================================================================
export const update2FASettings = async (req, res) => {
    try {
        const { enabled } = req.body;
        const userId = req.user.id; // From auth middleware

        if (typeof enabled !== 'boolean') {
            return res.status(400).json({ message: 'Enabled must be a boolean value' });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.twoFactorEnabled = enabled;

        // Clear any existing OTP when disabling
        if (!enabled) {
            user.twoFactorSecret = undefined;
            user.twoFactorExpires = undefined;
        }

        await user.save();

        res.json({
            message: `2FA ${enabled ? 'enabled' : 'disabled'} successfully`,
            twoFactorEnabled: user.twoFactorEnabled
        });
    } catch (error) {
        console.error('Update 2FA settings error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// =============================================================================
// WISHLIST FUNCTIONS
// =============================================================================

// @desc    Get user wishlist
// @route   GET /api/users/wishlist
// @access  Private
export const getWishlist = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate('wishlist');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({ wishlist: user.wishlist || [] });
    } catch (error) {
        console.error('Get wishlist error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Add item to wishlist
// @route   POST /api/users/wishlist/add
// @access  Private
export const addToWishlist = async (req, res) => {
    try {
        const { productId } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const product = await resolveProduct(productId);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        const resolvedId = product._id.toString();

        // Check if product already in wishlist
        if (user.wishlist.some(id => id.toString() === resolvedId)) {
            return res.status(400).json({ message: 'Product already in wishlist' });
        }

        user.wishlist.push(product._id);
        await user.save();

        // Populate and return updated wishlist
        await user.populate('wishlist');

        res.json({
            message: 'Added to wishlist',
            wishlist: user.wishlist
        });
    } catch (error) {
        console.error('Add to wishlist error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Remove item from wishlist
// @route   DELETE /api/users/wishlist/remove
// @access  Private
export const removeFromWishlist = async (req, res) => {
    try {
        const { productId } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const product = await resolveProduct(productId);
        const targetId = product ? product._id.toString() : String(productId);

        // Remove product from wishlist
        user.wishlist = user.wishlist.filter(id => id.toString() !== targetId);
        await user.save();

        // Populate and return updated wishlist
        await user.populate('wishlist');

        res.json({
            message: 'Removed from wishlist',
            wishlist: user.wishlist
        });
    } catch (error) {
        console.error('Remove from wishlist error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Sync local wishlist with server
// @route   POST /api/users/wishlist/sync
// @access  Private
export const syncWishlist = async (req, res) => {
    try {
        const { productIds } = req.body;
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Add new product IDs that aren't already in wishlist (parallelized to avoid N+1)
        if (productIds && Array.isArray(productIds)) {
            const existingIds = user.wishlist.map(id => id.toString());
            const resolvedWishlistProducts = await Promise.all(
                productIds.map((rawId) => resolveProduct(rawId))
            );
            const newIds = [];
            for (const product of resolvedWishlistProducts) {
                if (product && !existingIds.includes(product._id.toString()) && !newIds.includes(product._id.toString())) {
                    newIds.push(product._id.toString());
                }
            }
            user.wishlist = [...user.wishlist, ...newIds];
            await user.save();
        }

        // Populate and return updated wishlist
        await user.populate('wishlist');

        res.json({
            message: 'Wishlist synced',
            wishlist: user.wishlist
        });
    } catch (error) {
        console.error('Sync wishlist error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Clear wishlist
// @route   DELETE /api/users/wishlist
// @access  Private
export const clearWishlist = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.wishlist = [];
        await user.save();

        res.json({ message: 'Wishlist cleared', wishlist: [] });
    } catch (error) {
        console.error('Clear wishlist error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
