import { useCallback, useEffect, useState } from 'react';
import { HardDrive, Layers, Loader2, Shield, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { StorageDistributionChart } from '../components/StorageDistributionChart';
import { FileIcon } from '../components/FileIcon';
import { apiService } from '../services/api';
import { useToast } from '../context/ToastContext';
import { CATEGORY_META, formatBytes, formatDate } from '../utils/formatters';

export const AnalyticsPage = () => {
  const [stats, setStats] = useState(null);
  const [allFiles, setAllFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, filesRes] = await Promise.all([
        apiService.getStats(),
        apiService.listFiles({ sort: 'largest' }),
      ]);
      setStats(statsRes.stats);
      setAllFiles(filesRes.files || []);
    } catch (err) {
      showToast(err.message || 'Failed to fetch storage analytics.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const usedBytes = stats?.totalStorageBytes || 0;
  const maxBytes = stats?.maxStorageBytes || 100 * 1024 * 1024;
  const remainingBytes = Math.max(0, maxBytes - usedBytes);
  const largestFiles = allFiles.slice(0, 5);

  return (
    <DashboardLayout
      stats={stats}
      title="Storage Analytics"
      subtitle="Detailed breakdown of cloud storage consumption and file metrics"
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400 mb-3" />
          <p className="text-sm">Computing real-time storage analytics...</p>
        </div>
      ) : (
        <>
          {/* Top Summary Cards */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Used Cloud Quota</span>
                <HardDrive className="h-5 w-5 text-indigo-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">{formatBytes(usedBytes)}</p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                  style={{ width: `${Math.max(stats?.usagePercentage || 0, usedBytes > 0 ? 3 : 0)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {stats?.usagePercentage || 0}% of {formatBytes(maxBytes)} limit
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Available Space</span>
                <TrendingUp className="h-5 w-5 text-emerald-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">{formatBytes(remainingBytes)}</p>
              <p className="mt-2 text-xs text-slate-400">
                Ready for new uploads across {stats?.totalFiles || 0} active objects
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">Storage Engine</span>
                <Shield className="h-5 w-5 text-violet-400" />
              </div>
              <p className="mt-3 text-xl font-bold text-white">Supabase Storage</p>
              <p className="mt-2 text-xs text-slate-400">
                Private bucket (<code className="text-indigo-300">cloudvault-files</code>) with 60s signed URLs
              </p>
            </div>
          </section>

          {/* Chart + Largest Files */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6">
              <StorageDistributionChart breakdown={stats?.breakdown} totalBytes={usedBytes} />
            </div>

            <div className="lg:col-span-6 rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold text-white">Largest Files</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Top space consumers in your vault</p>
                </div>
                <Layers className="h-4.5 w-4.5 text-slate-400" />
              </div>

              {!largestFiles.length ? (
                <p className="text-sm text-slate-400 py-10 text-center">
                  No files uploaded yet to rank by size.
                </p>
              ) : (
                <div className="space-y-3">
                  {largestFiles.map((file) => {
                    const cat = CATEGORY_META[file.category] || CATEGORY_META.other;
                    const share = usedBytes > 0 ? Math.round((file.file_size / usedBytes) * 100) : 0;
                    return (
                      <div
                        key={file.id}
                        className="rounded-xl border border-slate-800/80 bg-[#090f1d] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileIcon category={file.category} fileName={file.file_name} className="h-4 w-4 shrink-0" />
                            <span className="text-sm font-medium text-slate-100 truncate">
                              {file.file_name}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-indigo-300 shrink-0">
                            {formatBytes(file.file_size)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>
                            {cat.label} • Uploaded {formatDate(file.created_at)}
                          </span>
                          <span>{share}% of total</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </DashboardLayout>
  );
};
