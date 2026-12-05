import { Router } from 'express';
import { env, isSupabaseConfigured } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'CloudVault API',
    status: 'healthy',
    storageProvider: 'Supabase Storage',
    bucket: env.supabaseBucket,
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
