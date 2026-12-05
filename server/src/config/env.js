import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173'];
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  allowedOrigins: parseOrigins(process.env.CLIENT_URL),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseBucket: process.env.SUPABASE_BUCKET || 'cloudvault-files',
  maxUserStorageBytes: (Number(process.env.MAX_USER_STORAGE_MB) || 100) * 1024 * 1024,
  maxFileSizeBytes: (Number(process.env.MAX_FILE_SIZE_MB) || 25) * 1024 * 1024,
};

export const isSupabaseConfigured = () => {
  return (
    Boolean(env.supabaseUrl) &&
    !env.supabaseUrl.includes('your-project-id') &&
    Boolean(env.supabaseServiceRoleKey) &&
    !env.supabaseServiceRoleKey.includes('your-supabase')
  );
};
