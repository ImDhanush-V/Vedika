/**
 * Non-default Admin Portal base path.
 * Override at build time with VITE_ADMIN_PATH (e.g. "/my-private-ops").
 * Legacy "/admin" intentionally renders 404 NotFound to deter automated scanners.
 */
const rawPath = (import.meta.env.VITE_ADMIN_PATH as string | undefined) || '/Lord'
export const ADMIN_BASE_PATH = (rawPath.startsWith('/') ? rawPath : `/${rawPath}`).replace(/\/+$/, '')

export const ADMIN_ROUTES = {
    login: ADMIN_BASE_PATH,
    dashboard: `${ADMIN_BASE_PATH}/dashboard`,
    forgotPassword: `${ADMIN_BASE_PATH}/forgot-password`,
    resetPassword: `${ADMIN_BASE_PATH}/reset-password`,
} as const
