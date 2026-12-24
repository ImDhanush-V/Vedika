/**
 * PostgreSQL UUID & Identifier Utilities
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Check whether a value is a valid PostgreSQL UUID.
 * @param {unknown} value
 * @returns {boolean}
 */
export const isValidId = (value) => {
    if (!value) return false;
    return UUID_REGEX.test(String(value).trim());
};
