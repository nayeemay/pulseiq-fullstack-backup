// frontend/src/components/DashboardSummaryStrip.jsx
import React from "react";

export default function DashboardSummaryStrip({
  datasets = [],
  targetScore = 70,
  onTargetScoreChange,
  onQuickAnalyze,
}) {
  const getRows = (d) => Number(d?.rowCount ?? d?.rows ?? d?.totalEvents ?? 0);
  const getCols = (d) => Number(d?.columnCount ?? d?.columns ?? d?.colCount ?? 1);
  const getName = (d) => d?.name || d?.fileName || d?.title || "Untitled Dataset";
  const getDateStr = (d) =>
    String(d?.uploadedAt || d?.createdAt || d?.updatedAt || d?.date || "");

  const validDatasets = (Array.isArray(datasets) ? datasets : []).filter(
    (d) => getRows(d) > 0
  );

  const totalRows = validDatasets.reduce((sum, d) => sum + getRows(d), 0);

  const topDataset = [...validDatasets].sort((a, b) => getRows(b) - getRows(a))[0];

  const highConfidenceCount = validDatasets.filter((d) => getRows(d) >= 100).length;

  const hasInvalidEntries = (Array.isArray(datasets) ? datasets : []).some((d) => {
    const rows = getRows(d);
    const cols = getCols(d);
    const dateStr = getDateStr(d).toLowerCase();
    return rows === 0 || cols === 0 || dateStr.includes("invalid");
  });

  return (
    <div className="mb-6 space-y-3 text-slate-100">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Analyzed Rows */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Total Analyzed Rows</div>
          <div className="mt-1.5 text-2xl font-bold text-white">
            {totalRows.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across {validDatasets.length} active dataset
            {validDatasets.length === 1 ? "" : "s"}
          </div>
        </div>

        {/* Heuristic / ML Readiness */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Heuristic / ML Readiness</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-400">
            {highConfidenceCount} / {validDatasets.length || 0}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Datasets with 100+ rows for stronger patterns
          </div>
        </div>

        {/* Largest Dataset Shortcut */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Largest Dataset</div>
          <div className="mt-1 truncate text-sm font-semibold text-indigo-300">
            {topDataset ? getName(topDataset) : "No active datasets"}
          </div>
          {topDataset && onQuickAnalyze ? (
            <button
              type="button"
              onClick={() => onQuickAnalyze(topDataset)}
              className="mt-2 rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/30"
            >
              Run Inference Analysis →
            </button>
          ) : (
            <div className="mt-1 text-xs text-slate-500">Upload a CSV to analyze</div>
          )}
        </div>

        {/* Backward Chaining Target Goal */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Backward Goal Target</div>
          <div className="mt-2 flex items-center gap-2">
            <select
              value={targetScore}
              onChange={(e) => onTargetScoreChange?.(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-sm font-semibold text-amber-300 focus:border-indigo-500 focus:outline-none"
            >
              <option value={50}>Score ≥ 50</option>
              <option value={70}>Score ≥ 70</option>
              <option value={85}>Score ≥ 85</option>
            </select>
            <span className="text-xs text-slate-400">goal threshold</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Drives root-cause diagnostics & ROI rank
          </div>
        </div>
      </div>

      {hasInvalidEntries && (
        <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          <span>
            <strong>Data Hygiene Notice:</strong> At least one dataset has 0 rows/columns or an
            invalid upload date—review or clean it before running comparisons.
          </span>
        </div>
      )}
    </div>
  );
}