import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { FileDropzone } from '../components/FileDropzone';
import { FileListTable } from '../components/FileListTable';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { useDebounce } from '../hooks/useDebounce';
import { apiService } from '../services/api';
import { useToast } from '../context/ToastContext';

const CATEGORY_TABS = [
  { id: 'all', label: 'All Files' },
  { id: 'document', label: 'Documents' },
  { id: 'image', label: 'Images' },
  { id: 'archive', label: 'Archives' },
  { id: 'other', label: 'Other' },
];

export const MyFilesPage = () => {
  const [files, setFiles] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingFile, setDeletingFile] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 300);
  const { showToast } = useToast();

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [filesRes, statsRes] = await Promise.all([
        apiService.listFiles({ search: debouncedSearch, category, sort }),
        apiService.getStats(),
      ]);
      setFiles(filesRes.files || []);
      setStats(statsRes.stats || null);
    } catch (err) {
      showToast(err.message || 'Failed to load files.', 'error');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, sort, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDownload = async (file) => {
    setDownloadingId(file.id);
    try {
      const { signedUrl } = await apiService.getDownloadUrl(file.id);
      const link = document.createElement('a');
      link.href = signedUrl;
      link.download = file.file_name;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast(`Secure download started for "${file.file_name}".`, 'success');
    } catch (err) {
      showToast(err.message || 'Could not download file.', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmDelete = async (file) => {
    setIsDeleting(true);
    try {
      await apiService.deleteFile(file.id);
      showToast(`"${file.file_name}" deleted permanently.`, 'success');
      setDeletingFile(null);
      await fetchData();
    } catch (err) {
      showToast(err.message || 'Failed to delete file.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <DashboardLayout
      stats={stats}
      title="My Files"
      subtitle="Upload, search, filter, download, and manage your cloud files"
    >
      <FileDropzone onUploadComplete={fetchData} />

      <section className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 overflow-hidden">
        {/* Toolbar */}
        <div className="border-b border-slate-800/80 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search files by name..."
                className="w-full rounded-xl border border-slate-800 bg-[#090f1d] pl-10 pr-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Sort + Refresh */}
            <div className="flex items-center gap-2.5">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort files"
                className="rounded-xl border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="largest">Largest size</option>
                <option value="smallest">Smallest size</option>
                <option value="name">Name (A–Z)</option>
              </select>

              <button
                type="button"
                onClick={fetchData}
                title="Refresh file list"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#090f1d] px-3 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  category === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-800/70 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <FileListTable
          files={files}
          loading={loading}
          downloadingId={downloadingId}
          deletingId={isDeleting ? deletingFile?.id : null}
          onDownload={handleDownload}
          onDelete={(file) => setDeletingFile(file)}
          emptyTitle={search || category !== 'all' ? 'No matching files found' : 'No files uploaded yet'}
          emptyDescription={
            search || category !== 'all'
              ? 'Try clearing your search query or switching the category filter.'
              : 'Drop files into the upload zone above to store them in CloudVault.'
          }
        />
      </section>

      <ConfirmDeleteModal
        file={deletingFile}
        isOpen={Boolean(deletingFile)}
        isDeleting={isDeleting}
        onClose={() => setDeletingFile(null)}
        onConfirm={handleConfirmDelete}
      />
    </DashboardLayout>
  );
};
