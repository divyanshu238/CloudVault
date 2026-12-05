import { createClient } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from './env.js';

// Server-side Supabase client using the service_role key.
// SECURITY: Never expose this client or key to the browser.
// Every endpoint must still verify the user's JWT and scope queries by req.user.id.
export const supabaseAdmin = isSupabaseConfigured()
  ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

export const requireSupabaseConfigured = () => {
  if (!supabaseAdmin) {
    const error = new Error(
      'Supabase is not configured on the server. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in server/.env.'
    );
    error.statusCode = 503;
    throw error;
  }
  return supabaseAdmin;
};
