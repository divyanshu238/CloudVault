import { Download, Trash2, Loader2, FolderOpen } from 'lucide-react';
import { FileIcon } from './FileIcon';
import { CATEGORY_META, formatBytes, formatDate } from '../utils/formatters';

export const FileListTable = ({
  files = [],
  loading = false,
  downloadingId = null,
  deletingId = null,
  onDownload,
  onDelete,
  emptyTitle = 'No files uploaded yet',
  emptyDescription = 'Upload your first file above to store it securely in CloudVault.',
}) => {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-400 mb-3" />
        <p className="text-sm">Loading your cloud files...</p>
      </div>
    );
  }

  if (!files.length) {
    return (
      <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/80 border border-slate-700/70 text-slate-400 mb-3">
          <FolderOpen className="h-7 w-7" />
        </div>
        <h4 className="text-base font-semibold text-slate-200">{emptyTitle}</h4>
        <p className="text-sm text-slate-400 mt-1 max-w-md">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-800/80 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <th className="py-3.5 px-4">File Name</th>
            <th className="py-3.5 px-4 hidden sm:table-cell">Category</th>
            <th className="py-3.5 px-4">Size</th>
            <th className="py-3.5 px-4 hidden md:table-cell">Uploaded</th>
            <th className="py-3.5 px-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60 text-sm">
          {files.map((file) => {
            const cat = CATEGORY_META[file.category] || CATEGORY_META.other;
            const isDownloading = downloadingId === file.id;
            const isDeleting = deletingId === file.id;

            return (
              <tr
                key={file.id}
                className="group hover:bg-slate-800/35 transition-colors"
              >
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${cat.bg} ${cat.border}`}>
                      <FileIcon category={file.category} fileName={file.file_name} className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-100 truncate max-w-[180px] sm:max-w-[260px] lg:max-w-[360px]">
                        {file.file_name}
                      </p>
                      <p className="text-xs text-slate-500 sm:hidden mt-0.5">
                        {cat.label} • {formatDate(file.created_at)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-3.5 px-4 hidden sm:table-cell">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cat.bg} ${cat.color} ${cat.border}`}
                  >
                    {cat.label}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                  {formatBytes(file.file_size)}
                </td>
                <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap hidden md:table-cell">
                  {formatDate(file.created_at)}
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onDownload(file)}
                      disabled={isDownloading || isDeleting}
                      title="Download via secure signed URL"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20 hover:text-indigo-200 disabled:opacity-50 transition-colors"
                    >
                      {isDownloading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">Download</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(file)}
                      disabled={isDownloading || isDeleting}
                      title="Delete file permanently"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 disabled:opacity-50 transition-colors"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span className="sr-only sm:not-sr-only">Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
