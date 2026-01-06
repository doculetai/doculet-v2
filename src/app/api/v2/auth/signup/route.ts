/**
 * Signup API Route
 *
 * POST /api/v2/auth/signup - Alias for register endpoint
 *
 * This route re-exports the register endpoint to support both
 * /api/v2/auth/register and /api/v2/auth/signup paths.
 */

export { POST } from '../register/route'
