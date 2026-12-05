import path from 'path';

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const DOCUMENT_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.md',
  '.csv',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.json',
]);
const ARCHIVE_EXTENSIONS = new Set(['.zip', '.rar', '.7z', '.tar', '.gz']);

// Allowed file extensions for upload validation
export const ALLOWED_EXTENSIONS = new Set([
  ...IMAGE_EXTENSIONS,
  ...DOCUMENT_EXTENSIONS,
  ...ARCHIVE_EXTENSIONS,
]);

// Allowed MIME types (covers common OS/browser variations)
export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-rar-compressed',
  'application/vnd.rar',
  'application/x-7z-compressed',
  'application/x-tar',
  'application/gzip',
  'application/octet-stream', // Some browsers send this for .zip/.docx/.md; extension check guards safety
]);

// Remove dangerous path characters so users cannot perform path traversal
export const sanitizeFilename = (originalName) => {
  const baseName = path.basename(originalName || 'untitled');
  const cleaned = baseName
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 120);
  return cleaned || 'file';
};

// Classify uploaded file into a dashboard category
export const categorizeFile = (mimeType = '', filename = '') => {
  const ext = path.extname(filename).toLowerCase();

  if (mimeType.startsWith('image/') || IMAGE_EXTENSIONS.has(ext)) {
    return 'image';
  }
  if (ARCHIVE_EXTENSIONS.has(ext) || mimeType.includes('zip') || mimeType.includes('tar') || mimeType.includes('rar')) {
    return 'archive';
  }
  if (
    DOCUMENT_EXTENSIONS.has(ext) ||
    mimeType === 'application/pdf' ||
    mimeType.startsWith('text/') ||
    mimeType.includes('word') ||
    mimeType.includes('excel') ||
    mimeType.includes('powerpoint') ||
    mimeType.includes('officedocument')
  ) {
    return 'document';
  }
  return 'other';
};
