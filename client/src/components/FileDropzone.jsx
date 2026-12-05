import { useRef, useState } from 'react';
import { CloudUpload, FileCheck2, Loader2 } from 'lucide-react';
import { apiService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatBytes } from '../utils/formatters';

const ACCEPTED_LABEL = 'PDF, DOCX, TXT, CSV, MD, JPG, PNG, WEBP, GIF, ZIP, RAR, 7Z (Max 25 MB)';

export const FileDropzone = ({ onUploadComplete }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef(null);
  const { showToast } = useToast();

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    for (const file of files) {
      setUploadingFile({ name: file.name, size: file.size });
      setProgress(0);
      try {
        await apiService.uploadFile(file, (pct) => setProgress(pct));
        showToast(`Uploaded "${file.name}" to cloud storage.`, 'success');
        if (typeof onUploadComplete === 'function') {
          await onUploadComplete();
        }
      } catch (err) {
        showToast(err.message || `Failed to upload "${file.name}"`, 'error');
      }
    }

    setUploadingFile(null);
    setProgress(0);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!uploadingFile) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (uploadingFile) return;
    processFiles(e.dataTransfer?.files);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !uploadingFile && inputRef.current?.click()}
      className={`group relative overflow-hidden rounded-2xl border-2 border-dashed p-7 text-center transition-all duration-200 cursor-pointer ${
        isDragging
          ? 'border-indigo-400 bg-indigo-500/10 shadow-glow scale-[1.01]'
          : 'border-slate-700/80 bg-[#0d1424]/80 hover:border-indigo-500/60 hover:bg-[#10192d]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        onChange={(e) => processFiles(e.target.files)}
        className="hidden"
        disabled={Boolean(uploadingFile)}
      />

      {uploadingFile ? (
        <div className="mx-auto max-w-md space-y-3 py-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
            {progress === 100 ? (
              <FileCheck2 className="h-6 w-6 text-emerald-400" />
            ) : (
              <Loader2 className="h-6 w-6 animate-spin" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100 truncate">
              {progress === 100 ? 'Securing in Supabase Storage...' : `Uploading ${uploadingFile.name}`}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {formatBytes(uploadingFile.size)} • {progress}%
            </p>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-violet-500/20 border border-indigo-500/30 text-indigo-400 group-hover:scale-105 transition-transform">
            <CloudUpload className="h-7 w-7" />
          </div>
          <div>
            <p className="text-base font-semibold text-slate-100">
              Drag & drop files here, or{' '}
              <span className="text-indigo-400 underline decoration-indigo-400/40 underline-offset-4">
                browse computer
              </span>
            </p>
            <p className="mt-1.5 text-xs text-slate-400">{ACCEPTED_LABEL}</p>
          </div>
        </div>
      )}
    </div>
  );
};
