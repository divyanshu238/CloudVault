import multer from 'multer';
import path from 'path';
import { env } from '../config/env.js';
import { ALLOWED_EXTENSIONS, ALLOWED_MIME_TYPES } from '../utils/fileHelpers.js';

// Store uploaded file temporarily in RAM buffer instead of local disk.
// This ensures files go directly to Supabase Storage and works cleanly on stateless hosts like Render.
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    const err = new Error(
      `Unsupported file extension (${ext || 'none'}). Allowed: PDF, DOCX, TXT, CSV, MD, JPG, PNG, WEBP, GIF, ZIP, RAR, 7Z.`
    );
    err.statusCode = 400;
    return cb(err, false);
  }

  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const err = new Error(`Unsupported file MIME type: ${file.mimetype}`);
    err.statusCode = 400;
    return cb(err, false);
  }

  cb(null, true);
};

export const uploadSingleFile = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeBytes,
  },
  fileFilter,
}).single('file');

// Wrapper to translate Multer errors into clean JSON HTTP responses
export const handleUploadMiddleware = (req, res, next) => {
  uploadSingleFile(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const maxMb = Math.round(env.maxFileSizeBytes / (1024 * 1024));
        return res.status(400).json({
          success: false,
          message: `File exceeds the maximum allowed size of ${maxMb} MB.`,
        });
      }
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    }

    return res.status(err.statusCode || 400).json({
      success: false,
      message: err.message || 'Invalid file upload request.',
    });
  });
};
