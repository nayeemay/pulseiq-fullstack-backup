// frontend/src/pages/DatasetDetail.jsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  MessageSquare,
  GitBranch,
  Sliders,
  Trash2,
  Database,
} from 'lucide-react';
import { getDataset, deleteDataset } from '../services/api';

export default function DatasetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [dataset, setDataset] = useState(null);
  const [sampleEvents, setSampleEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    getDataset(id)
      .then((res) => {
        const payload = res.data || {};
        setDataset(payload.dataset || payload.data || null);
        setSampleEvents(payload.sampleEvents || payload.events || []);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load dataset details');
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    try {
      await deleteDataset(id);
      navigate('/');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete dataset');
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-400 text-sm">Loading dataset details...</div>;
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="p-4 rounded-xl bg-red-950/50 border border-red-800 text-sm text-red-300">
          {error}
        </div>
      </div>
    );
  }

  if (!dataset) {
    return <div className="p-8 text-slate-400 text-sm">Dataset not found.</div>;
  }

  const report = dataset.cleaningReport || {};

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-slate-800 rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-400" />
              {dataset.name}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {(dataset.rowCount ?? 0).toLocaleString()} retained rows
              {dataset.uploadedAt &&
                ` · Uploaded ${new Date(dataset.uploadedAt).toLocaleString()}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/analysis/${dataset._id}`}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-medium text-white"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Analysis
          </Link>
          <Link
            to={`/analysis/${dataset._id}?tab=rules`}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200"
          >
            <GitBranch className="w-3.5 h-3.5 text-sky-400" />
            Rules Sim
          </Link>
          <Link
            to="/analysis?tab=estimator"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            Estimator
          </Link>
          <Link
            to={`/chat?dataset=${dataset._id}`}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
            Ask Gemini
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg"
            title="Delete dataset"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Cleaning Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-base font-semibold text-white mb-4">Data Cleaning Summary</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatBox label="Raw Rows" value={report.rawRows} />
          <StatBox label="Retained Rows" value={report.retainedRows} />
          <StatBox label="Duplicates Removed" value={report.duplicatesRemoved} />
          <StatBox label="Bad Timestamps" value={report.droppedBadTimestamp} />
          <StatBox label="Missing IDs Dropped" value={report.droppedMissingId} />
          <StatBox label="Numeric Imputed" value={report.imputedNumeric} />
          <StatBox label="Negatives Clamped" value={report.clampedNegatives} />
          <StatBox label="Categoricals Imputed" value={report.imputedCategoricals} />
        </div>
      </div>

      {/* Sample Events Preview */}
      {sampleEvents.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-white">
            Sample Cleaned Events ({sampleEvents.length})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3">User ID</th>
                  <th className="py-2 px-3">Event Type</th>
                  <th className="py-2 px-3">Device</th>
                  <th className="py-2 px-3">Country</th>
                  <th className="py-2 pl-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                {sampleEvents.slice(0, 10).map((ev, idx) => (
                  <tr key={ev._id || idx}>
                    <td className="py-2 pr-3 font-mono text-sky-300">
                      {ev.userId || ev.user_id || '—'}
                    </td>
                    <td className="py-2 px-3">{ev.eventType || ev.event_type || '—'}</td>
                    <td className="py-2 px-3">{ev.device || '—'}</td>
                    <td className="py-2 px-3">{ev.country || '—'}</td>
                    <td className="py-2 pl-3 text-slate-400">
                      {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value }) {
  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-lg p-3.5 text-center">
      <div className="text-lg font-semibold text-white">{value ?? 0}</div>
      <div className="text-xs text-slate-400 mt-0.5">{label}</div>
    </div>
  );
}