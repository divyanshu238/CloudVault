import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileArchive, FileText, Files, HardDrive, Image as ImageIcon } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { FileDropzone } from '../components/FileDropzone';
import { FileListTable } from '../components/FileListTable';
import { StorageDistributionChart } from '../components/StorageDistributionChart';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { apiService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatBytes } from '../utils/formatters';

export const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingFile, setDeletingFile] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { showToast } = useToast();

  const fetchDashboardData = useCallback(async () => {
    try {
      const res = await apiService.getStats();
      setStats(res.stats);
    } catch (err) {
      showToast(err.message || 'Could not load dashboard metrics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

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
      showToast(err.message || 'Failed to generate download link.', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmDelete = async (file) => {
    setIsDeleting(true);
    try {
      await apiService.deleteFile(file.id);
      showToast(`Deleted "${file.file_name}" from cloud storage.`, 'success');
      setDeletingFile(null);
      await fetchDashboardData();
    } catch (err) {
      showToast(err.message || 'Failed to delete file.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const statCards = [
    {
      label: 'Total Files',
      value: stats ? stats.totalFiles : '—',
      sub: 'Stored securely',
      icon: Files,
      accent: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
    },
    {
      label: 'Storage Consumed',
      value: stats ? formatBytes(stats.totalStorageBytes) : '—',
      sub: stats ? `${stats.usagePercentage}% of ${formatBytes(stats.maxStorageBytes)}` : 'Calculating...',
      icon: HardDrive,
      accent: 'text-violet-400 bg-violet-500/15 border-violet-500/30',
    },
    {
      label: 'Images',
      value: stats ? stats.breakdown?.image?.count ?? 0 : '—',
      sub: stats ? formatBytes(stats.breakdown?.image?.bytes || 0) : '—',
      icon: ImageIcon,
      accent: 'text-fuchsia-400 bg-fuchsia-500/15 border-fuchsia-500/30',
    },
    {
      label: 'Documents',
      value: stats ? stats.breakdown?.document?.count ?? 0 : '—',
      sub: stats ? formatBytes(stats.breakdown?.document?.bytes || 0) : '—',
      icon: FileText,
      accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30',
    },
    {
      label: 'Archives',
      value: stats ? stats.breakdown?.archive?.count ?? 0 : '—',
      sub: stats ? formatBytes(stats.breakdown?.archive?.bytes || 0) : '—',
      icon: FileArchive,
      accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
    },
  ];

  return (
    <DashboardLayout
      stats={stats}
      title="Dashboard"
      subtitle="Real-time overview of your private cloud storage vault"
    >
      {/* KPI Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-5 hover:border-slate-700/90 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{card.label}</span>
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${card.accent}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-white">{card.value}</p>
              <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Upload Dropzone + Storage Distribution Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Quick Upload</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Files are encrypted in transit and stored in your private Supabase Storage folder.
            </p>
          </div>
          <FileDropzone onUploadComplete={fetchDashboardData} />
        </div>

        <div className="lg:col-span-5">
          <StorageDistributionChart
            breakdown={stats?.breakdown}
            totalBytes={stats?.totalStorageBytes || 0}
          />
        </div>
      </section>

      {/* Recent Files */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-white">Recently Uploaded Files</h2>
            <p className="text-xs text-slate-400 mt-0.5">Your 5 most recent cloud uploads</p>
          </div>
          <Link
            to="/files"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
          >
            View all files
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <FileListTable
          files={stats?.recentFiles || []}
          loading={loading}
          downloadingId={downloadingId}
          deletingId={isDeleting ? deletingFile?.id : null}
          onDownload={handleDownload}
          onDelete={(file) => setDeletingFile(file)}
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
