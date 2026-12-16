// frontend/src/pages/Dashboard.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  Upload,
  BarChart3,
  MessageSquare,
  GitBranch,
  Sliders,
  Trash2,
} from 'lucide-react';
import { getDatasets, deleteDataset } from '../services/api';

export default function Dashboard() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getDatasets();
      setDatasets(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load datasets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteDataset(id);
      setDatasets((prev) => prev.filter((d) => d._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete dataset');
    }
  };

  const totalRows = datasets.reduce((sum, d) => sum + (Number(d.rowCount) || 0), 0);
  const latestDataset = datasets[0];

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">PulseIQ Event Intelligence</h2>
          <p className="text-sm text-slate-400 mt-1">
            Upload behavioral event logs, explore engagement rules, estimate features, and chat with Gemini
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/upload"
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium text-white"
          >
            <Upload className="w-4 h-4" />
            Upload CSV
          </Link>
          <Link
            to={latestDataset ? `/chat?dataset=${latestDataset._id}` : '/chat'}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm font-medium text-slate-100"
          >
            <MessageSquare className="w-4 h-4 text-indigo-400" />
            Ask Gemini
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Uploaded Datasets</div>
          <div className="text-2xl font-bold text-white mt-1">{datasets.length}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Total Cleaned Event Rows</div>
          <div className="text-2xl font-bold text-sky-400 mt-1">
            {totalRows.toLocaleString()}
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="text-xs text-slate-400">Intelligence Modules</div>
          <div className="flex flex-wrap gap-2 mt-2">
            <Link
              to={
                latestDataset
                  ? `/analysis/${latestDataset._id}?tab=rules`
                  : '/analysis?tab=rules'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-950/80 border border-indigo-700/50 text-xs text-indigo-300 hover:bg-indigo-900/60"
            >
              <GitBranch className="w-3.5 h-3.5" />
              Rules Explorer
            </Link>
            <Link
              to="/analysis?tab=estimator"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-xs text-slate-200 hover:bg-slate-700"
            >
              <Sliders className="w-3.5 h-3.5" />
              Feature Estimator
            </Link>
          </div>
        </div>
      </div>

      {/* Datasets List */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-400" />
          Your Datasets
        </h3>

        {loading && <p className="text-slate-400 text-sm py-6">Loading datasets...</p>}
        {error && (
          <div className="p-4 bg-red-950/50 border border-red-800 rounded-lg text-sm text-red-300">
            {error}
          </div>
        )}

        {!loading && !error && datasets.length === 0 && (
          <div className="text-center py-12 text-slate-400 space-y-3">
            <p>No datasets uploaded yet.</p>
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium text-white"
            >
              <Upload className="w-4 h-4" />
              Upload your first CSV
            </Link>
          </div>
        )}

        {!loading && datasets.length > 0 && (
          <div className="divide-y divide-slate-800">
            {datasets.map((ds) => (
              <div
                key={ds._id}
                className="py-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <Link
                    to={`/datasets/${ds._id}`}
                    className="text-base font-semibold text-white hover:text-indigo-300"
                  >
                    {ds.name}
                  </Link>
                  <div className="text-xs text-slate-400 mt-1">
                    {(ds.rowCount || 0).toLocaleString()} rows
                    {ds.uploadedAt &&
                      ` · Uploaded ${new Date(ds.uploadedAt).toLocaleDateString()}`}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/analysis/${ds._id}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 rounded-lg text-xs font-medium text-indigo-300"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    Analyze
                  </Link>
                  <Link
                    to={`/chat?dataset=${ds._id}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Gemini Chat
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(ds._id)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg"
                    title="Delete dataset"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}