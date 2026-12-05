-- ============================================================
-- CloudVault Database & Storage Setup Script
-- Run this entire script in your Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Create the 'files' metadata table in PostgreSQL
CREATE TABLE IF NOT EXISTS public.files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  file_size BIGINT NOT NULL CHECK (file_size >= 0),
  mime_type TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('image', 'document', 'archive', 'other')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast user-specific queries and sorting
CREATE INDEX IF NOT EXISTS idx_files_user_created ON public.files (user_id, created_at DESC);

-- Grant table privileges to Supabase API roles (RLS policies below still restrict 'authenticated' to own rows)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.files TO service_role;
GRANT SELECT, INSERT, DELETE ON TABLE public.files TO authenticated;

-- 2. Enable Row Level Security (RLS) on the 'files' table
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only view their own file records
DROP POLICY IF EXISTS "Users can view own files" ON public.files;
CREATE POLICY "Users can view own files"
  ON public.files
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy: Users can only insert file records for themselves
DROP POLICY IF EXISTS "Users can insert own files" ON public.files;
CREATE POLICY "Users can insert own files"
  ON public.files
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can only delete their own file records
DROP POLICY IF EXISTS "Users can delete own files" ON public.files;
CREATE POLICY "Users can delete own files"
  ON public.files
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Create the private 'cloudvault-files' Storage bucket (safe if already created via UI)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('cloudvault-files', 'cloudvault-files', false, 26214400)
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = 26214400;

-- 4. Storage Object RLS Policies (enforce per-user folder isolation: <user_id>/<filename>)
-- Wrapped in a privilege-safe block in case your Supabase project restricts DDL on storage.objects
DO $$
BEGIN
  DROP POLICY IF EXISTS "Users can upload to own folder" ON storage.objects;
  CREATE POLICY "Users can upload to own folder"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'cloudvault-files'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "Users can read own folder" ON storage.objects;
  CREATE POLICY "Users can read own folder"
    ON storage.objects
    FOR SELECT
    TO authenticated
    USING (
      bucket_id = 'cloudvault-files'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "Users can delete from own folder" ON storage.objects;
  CREATE POLICY "Users can delete from own folder"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
      bucket_id = 'cloudvault-files'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipped storage.objects policies due to table ownership. Add them via Storage -> Policies in Supabase Dashboard if needed.';
END $$;
