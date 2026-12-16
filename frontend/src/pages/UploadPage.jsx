import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { uploadDataset } from '../services/api';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef();
  const navigate = useNavigate();

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (f) {
      setFile(f);
      if (!name) setName(f.name.replace(/\.csv$/i, ''));
      setResult(null);
      setError(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f && (f.type === 'text/csv' || f.name.endsWith('.csv'))) {
      setFile(f);
      if (!name) setName(f.name.replace(/\.csv$/i, ''));
      setResult(null);
      setError(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setError(null);
    setResult(null);

    try {
      const res = await uploadDataset(file, name, description);
      setResult(res.data);
      setFile(null);
      setName('');
      setDescription('');
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold text-white mb-2">Upload CSV Dataset</h2>
      <p className="text-slate-400 mb-8">
        Upload an events CSV. The system will automatically clean missing values, remove
        duplicates, and generate a cleaning report.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Drop zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            file
              ? 'border-sky-500 bg-sky-900/20'
              : 'border-slate-700 hover:border-slate-500 bg-slate-900/50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
          {file ? (
            <div className="flex flex-col items-center gap-2">
              <FileText className="w-12 h-12 text-sky-400" />
              <p className="text-white font-medium">{file.name}</p>
              <p className="text-sm text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="w-12 h-12 text-slate-500" />
              <p className="text-slate-300">Drag & drop a CSV file here, or click to browse</p>
              <p className="text-xs text-slate-500">Max 20 MB · Sample file available in sample-data/</p>
            </div>
          )}
        </div>

        <div className="grid gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Dataset Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. November Events"
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Short description of this dataset..."
              className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 resize-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!file || uploading}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 rounded-lg font-medium transition-colors"
        >
          {uploading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Cleaning & Uploading...
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              Upload & Clean Dataset
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-6 p-4 bg-red-900/30 border border-red-700 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <p className="text-red-300">{error}</p>
        </div>
      )}

      {result && (
        <div className="mt-6 p-5 bg-emerald-900/20 border border-emerald-700/50 rounded-xl">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="w-6 h-6 text-emerald-400" />
            <h3 className="text-lg font-semibold text-emerald-300">Upload Successful!</h3>
          </div>

          <p className="text-slate-300 mb-3">
            Dataset <strong>{result.data.dataset.name}</strong> is ready with{' '}
            <strong>{result.data.dataset.rowCount}</strong> cleaned rows.
          </p>

          {result.data.cleaningReport && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <Stat label="Raw Rows" value={result.data.cleaningReport.rawRows} />
              <Stat label="Retained" value={result.data.cleaningReport.retainedRows} />
              <Stat label="Duplicates Removed" value={result.data.cleaningReport.duplicatesRemoved} />
              <Stat label="Numeric Imputed" value={result.data.cleaningReport.imputedNumeric} />
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/analysis/${result.data.dataset._id}`)}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 rounded-lg text-sm font-medium"
            >
              View Analysis
            </button>
            <button
              onClick={() => navigate(`/chat?dataset=${result.data.dataset._id}`)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium"
            >
              Chat with Grok
            </button>
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-slate-900/60 rounded-lg p-3 text-center">
      <div className="text-xl font-bold text-white">{value ?? 0}</div>
      <div className="text-xs text-slate-400 mt-0.5">{label}</div>
    </div>
  );
}
