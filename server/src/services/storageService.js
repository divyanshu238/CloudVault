import crypto from 'crypto';
import { env } from '../config/env.js';
import { requireSupabaseConfigured } from '../config/supabase.js';
import { categorizeFile, sanitizeFilename } from '../utils/fileHelpers.js';

/**
 * Calculates total storage bytes currently used by a specific user.
 */
export const getUserStorageUsageBytes = async (userId) => {
  const supabase = requireSupabaseConfigured();
  const { data, error } = await supabase
    .from('files')
    .select('file_size')
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to check storage quota: ${error.message}`);
  }

  return (data || []).reduce((sum, item) => sum + Number(item.file_size || 0), 0);
};

/**
 * Uploads a validated file buffer into the private Supabase Storage bucket
 * under a user-isolated path (<userId>/<uuid>-<sanitizedFilename>) and
 * records its metadata in the PostgreSQL 'files' table.
 */
export const uploadFileToCloud = async (userId, file) => {
  const supabase = requireSupabaseConfigured();

  // 1. Enforce per-user storage quota before uploading
  const currentUsage = await getUserStorageUsageBytes(userId);
  if (currentUsage + file.size > env.maxUserStorageBytes) {
    const quotaMb = Math.round(env.maxUserStorageBytes / (1024 * 1024));
    const err = new Error(`Storage quota exceeded (${quotaMb} MB limit). Delete unused files to free up space.`);
    err.statusCode = 400;
    throw err;
  }

  // 2. Build a unique, user-isolated storage path
  const safeName = sanitizeFilename(file.originalname);
  const uniqueId = crypto.randomUUID();
  const storagePath = `${userId}/${uniqueId}-${safeName}`;
  const category = categorizeFile(file.mimetype, safeName);

  // 3. Upload file binary to private Supabase Storage bucket
  const { error: uploadError } = await supabase.storage
    .from(env.supabaseBucket)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Cloud storage upload failed: ${uploadError.message}`);
  }

  // 4. Save file metadata in PostgreSQL; roll back storage upload if DB insert fails
  const { data: record, error: dbError } = await supabase
    .from('files')
    .insert({
      user_id: userId,
      file_name: file.originalname,
      storage_path: storagePath,
      file_size: file.size,
      mime_type: file.mimetype,
      category,
    })
    .select()
    .single();

  if (dbError) {
    await supabase.storage.from(env.supabaseBucket).remove([storagePath]);
    throw new Error(`Failed to save file metadata: ${dbError.message}`);
  }

  return record;
};

/**
 * Lists files belonging strictly to the authenticated user, with optional search,
 * category filtering, and sorting.
 */
export const listUserFiles = async (userId, { search = '', category = 'all', sort = 'newest' } = {}) => {
  const supabase = requireSupabaseConfigured();

  let query = supabase
    .from('files')
    .select('id, user_id, file_name, file_size, mime_type, category, created_at')
    .eq('user_id', userId);

  if (search && search.trim()) {
    query = query.ilike('file_name', `%${search.trim()}%`);
  }

  if (category && category !== 'all') {
    query = query.eq('category', category);
  }

  switch (sort) {
    case 'oldest':
      query = query.order('created_at', { ascending: true });
      break;
    case 'largest':
      query = query.order('file_size', { ascending: false });
      break;
    case 'smallest':
      query = query.order('file_size', { ascending: true });
      break;
    case 'name':
      query = query.order('file_name', { ascending: true });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to retrieve files: ${error.message}`);
  }

  return data || [];
};

/**
 * Verifies file ownership and generates a temporary 60-second signed download URL
 * from the private Supabase Storage bucket.
 */
export const createSignedDownloadUrl = async (userId, fileId) => {
  const supabase = requireSupabaseConfigured();

  // Ownership check: both id AND user_id must match
  const { data: file, error: fetchError } = await supabase
    .from('files')
    .select('id, file_name, storage_path, mime_type')
    .eq('id', fileId)
    .eq('user_id', userId)
    .single();

  if (fetchError || !file) {
    const err = new Error('File not found or you do not have permission to access it.');
    err.statusCode = 404;
    throw err;
  }

  const expiresInSeconds = 60;
  const { data: signedData, error: signError } = await supabase.storage
    .from(env.supabaseBucket)
    .createSignedUrl(file.storage_path, expiresInSeconds, {
      download: file.file_name,
    });

  if (signError || !signedData?.signedUrl) {
    throw new Error(`Could not generate secure download URL: ${signError?.message || 'Unknown error'}`);
  }

  return {
    signedUrl: signedData.signedUrl,
    fileName: file.file_name,
    expiresIn: expiresInSeconds,
  };
};

/**
 * Verifies ownership and deletes both the cloud object and its PostgreSQL metadata row.
 */
export const deleteUserFile = async (userId, fileId) => {
  const supabase = requireSupabaseConfigured();

  const { data: file, error: fetchError } = await supabase
    .from('files')
    .select('id, file_name, storage_path')
    .eq('id', fileId)
    .eq('user_id', userId)
    .single();

  if (fetchError || !file) {
    const err = new Error('File not found or you do not have permission to delete it.');
    err.statusCode = 404;
    throw err;
  }

  // Delete actual object from private cloud storage first
  const { error: storageError } = await supabase.storage
    .from(env.supabaseBucket)
    .remove([file.storage_path]);

  if (storageError) {
    throw new Error(`Failed to remove file from cloud storage: ${storageError.message}`);
  }

  // Delete metadata record from PostgreSQL
  const { error: dbError } = await supabase
    .from('files')
    .delete()
    .eq('id', fileId)
    .eq('user_id', userId);

  if (dbError) {
    throw new Error(`Failed to remove file metadata: ${dbError.message}`);
  }

  return { id: file.id, fileName: file.file_name };
};

/**
 * Computes real-time storage analytics for the authenticated user.
 */
export const getUserStorageStats = async (userId) => {
  const supabase = requireSupabaseConfigured();

  const { data: files, error } = await supabase
    .from('files')
    .select('id, file_name, file_size, mime_type, category, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to calculate storage statistics: ${error.message}`);
  }

  const allFiles = files || [];
  const breakdown = {
    image: { count: 0, bytes: 0 },
    document: { count: 0, bytes: 0 },
    archive: { count: 0, bytes: 0 },
    other: { count: 0, bytes: 0 },
  };

  let totalStorageBytes = 0;

  for (const file of allFiles) {
    const size = Number(file.file_size || 0);
    totalStorageBytes += size;
    const cat = breakdown[file.category] ? file.category : 'other';
    breakdown[cat].count += 1;
    breakdown[cat].bytes += size;
  }

  const maxStorageBytes = env.maxUserStorageBytes;
  const usagePercentage = maxStorageBytes > 0
    ? Math.min(100, Number(((totalStorageBytes / maxStorageBytes) * 100).toFixed(2)))
    : 0;

  return {
    totalFiles: allFiles.length,
    totalStorageBytes,
    maxStorageBytes,
    usagePercentage,
    breakdown,
    recentFiles: allFiles.slice(0, 5),
  };
};
