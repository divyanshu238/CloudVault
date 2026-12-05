import { requireSupabaseConfigured } from '../config/supabase.js';

/**
 * Verifies the Supabase JWT access token sent in the Authorization header.
 * Attaches the authenticated user object to req.user so downstream controllers
 * never rely on a client-supplied user ID.
 */
export const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Missing Bearer token.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Empty token.',
      });
    }

    const supabase = requireSupabaseConfigured();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session. Please sign in again.',
      });
    }

    req.user = data.user;
    next();
  } catch (error) {
    next(error);
  }
};
