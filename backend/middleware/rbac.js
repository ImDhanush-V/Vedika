/**
 * Middleware: Role-Based Access Control (RBAC)
 * =============================================================================
 * Enforces fine-grained roles (`super_admin`, `admin`, `staff`) and boolean
 * permission flags stored on the Admin record and signed into the admin JWT.
 */
export const requireRole = (...allowedRoles) => (req, res, next) => {
    if (!req.admin) {
        return res.status(401).json({ message: 'Admin authentication required' });
    }
    const role = String(req.admin.role || '').toLowerCase();
    if (!allowedRoles.includes(role)) {
        return res.status(403).json({
            message: 'Insufficient role privileges for this action',
            requiredRoles: allowedRoles,
        });
    }
    next();
};

export const requirePermission = (permissionKey) => (req, res, next) => {
    if (!req.admin) {
        return res.status(401).json({ message: 'Admin authentication required' });
    }
    const role = String(req.admin.role || '').toLowerCase();
    if (role === 'super_admin') return next();

    const permissions = req.admin.permissions || {};
    if (permissions[permissionKey] === true) return next();

    return res.status(403).json({
        message: `Missing required permission: ${permissionKey}`,
    });
};
