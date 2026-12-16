// frontend/src/App.jsx
import { Routes, Route, NavLink } from 'react-router-dom';
import {
  Activity,
  LayoutDashboard,
  Upload,
  BarChart3,
  MessageSquare,
  GitBranch,
  Sliders,
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import UploadPage from './pages/UploadPage';
import DatasetDetail from './pages/DatasetDetail';
import AnalysisPage from './pages/AnalysisPage';
import ChatPage from './pages/ChatPage';

export default function App() {
  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
    }`;

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-slate-900 border-r border-slate-800 flex flex-col justify-between p-4">
        <div className="space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center text-white shadow-lg shadow-sky-500/20">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">PulseIQ</h1>
              <p className="text-xs text-slate-400">Event Analytics</p>
            </div>
          </div>

          {/* Workspace */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </div>
            <NavLink to="/" end className={navClass}>
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </NavLink>
            <NavLink to="/upload" className={navClass}>
              <Upload className="w-4 h-4" />
              Upload CSV
            </NavLink>
            <NavLink to="/analysis" className={navClass}>
              <BarChart3 className="w-4 h-4" />
              Analysis
            </NavLink>
            <NavLink to="/chat" className={navClass}>
              <MessageSquare className="w-4 h-4" />
              Gemini Chat
            </NavLink>
          </div>

          {/* Intelligence */}
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Intelligence
            </div>
            <NavLink to="/analysis?tab=rules" className={navClass}>
              <GitBranch className="w-4 h-4" />
              Rules Explorer &amp; Sim
            </NavLink>
            <NavLink to="/analysis?tab=estimator" className={navClass}>
              <Sliders className="w-4 h-4" />
              Feature Estimator
            </NavLink>
          </div>
        </div>

        {/* Footer status */}
        <div className="border-t border-slate-800 pt-3 px-2 text-xs text-slate-500 space-y-0.5">
          <div>MongoDB + Node.js :5002</div>
          <div>Powered by Gemini</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/datasets/:id" element={<DatasetDetail />} />
          <Route path="/analysis" element={<AnalysisPage />} />
          <Route path="/analysis/:id" element={<AnalysisPage />} />
          <Route path="/chat" element={<ChatPage />} />
        </Routes>
      </main>
    </div>
  );
}