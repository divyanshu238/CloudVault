import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, isSupabaseConfigured } from './config/env.js';
import fileRoutes from './routes/fileRoutes.js';
import healthRoutes from './routes/healthRoutes.js';

const app = express();

// Security HTTP headers
app.use(helmet());

// Restrict CORS to configured frontend origins
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g., curl, health checks, server-to-server)
      if (!origin) return callback(null, true);
      if (env.allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error(`CORS blocked: Origin ${origin} is not allowed.`);
      err.statusCode = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json());

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/files', fileRoutes);

// 404 Handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'API route not found.',
  });
});

// Safe global error handler (hides internal details in production)
app.use((err, _req, res, _next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[CloudVault Server Error]:', err.message);
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 && env.nodeEnv === 'production'
        ? 'An internal server error occurred.'
        : err.message || 'Something went wrong.',
  });
});

app.listen(env.port, '0.0.0.0', () => {
  console.log(`CloudVault API listening on http://0.0.0.0:${env.port}`);
  if (!isSupabaseConfigured()) {
    console.warn(
      '[WARNING] Supabase credentials are not configured yet. Copy server/.env.example to server/.env and add your Supabase project keys.'
    );
  }
});
