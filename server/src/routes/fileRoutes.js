import { Router } from 'express';
import {
  downloadFile,
  getFiles,
  getStats,
  removeFile,
  uploadFile,
} from '../controllers/fileController.js';
import { authenticateUser } from '../middleware/authMiddleware.js';
import { handleUploadMiddleware } from '../middleware/uploadMiddleware.js';

const router = Router();

// All file routes require a verified Supabase Auth JWT
router.use(authenticateUser);

router.get('/stats', getStats);
router.get('/', getFiles);
router.post('/upload', handleUploadMiddleware, uploadFile);
router.get('/:id/download', downloadFile);
router.delete('/:id', removeFile);

export default router;
