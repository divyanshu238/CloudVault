import { CATEGORY_META, formatBytes } from '../utils/formatters';

export const StorageDistributionChart = ({ breakdown, totalBytes }) => {
  const categories = ['document', 'image', 'archive', 'other'];

  const segments = categories.map((key) => {
    const item = breakdown?.[key] || { count: 0, bytes: 0 };
    const percent = totalBytes > 0 ? Math.round((item.bytes / totalBytes) * 100) : 0;
    return {
      key,
      ...CATEGORY_META[key],
      count: item.count,
      bytes: item.bytes,
      percent,
    };
  });

  // Build SVG donut chart arcs
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0d1424]/90 p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Storage Distribution</h3>
          <p className="text-xs text-slate-400 mt-0.5">Breakdown by file category</p>
        </div>
        <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300">
          {formatBytes(totalBytes)} total
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
          <svg className="h-36 w-36 -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="transparent"
              stroke="#1e293b"
              strokeWidth="16"
            />
            {totalBytes > 0 &&
              segments.map((seg) => {
                if (seg.bytes <= 0) return null;
                const fraction = seg.bytes / totalBytes;
                const dashLength = fraction * circumference;
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;

                return (
                  <circle
                    key={seg.key}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="transparent"
                    stroke={seg.hex}
                    strokeWidth="16"
                    strokeDasharray={`${dashLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-bold text-slate-100">{formatBytes(totalBytes)}</span>
            <span className="text-[11px] text-slate-400">Used</span>
          </div>
        </div>

        <div className="w-full space-y-3">
          {segments.map((seg) => (
            <div key={seg.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: seg.hex }}
                  />
                  <span className="font-medium text-slate-200">{seg.label}</span>
                  <span className="text-slate-500">({seg.count})</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <span>{formatBytes(seg.bytes)}</span>
                  <span className="text-slate-500 w-9 text-right">{seg.percent}%</span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${seg.percent}%`,
                    backgroundColor: seg.hex,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
