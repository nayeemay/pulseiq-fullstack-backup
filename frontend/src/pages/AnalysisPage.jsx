// frontend/src/pages/AnalysisPage.jsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import {
  ArrowLeft,
  MessageSquare,
  Sparkles,
  Target,
  AlertTriangle,
  BarChart3,
  GitBranch,
  Sliders,
} from 'lucide-react';
import { getDatasets, getAnalysis } from '../services/api';
import RulesExplorerPanel from '../components/RulesExplorerPanel';
import FeatureEstimatorPanel from '../components/FeatureEstimatorPanel';

const COLORS = [
  '#0ea5e9',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#6366f1',
  '#14b8a6',
];

export default function AnalysisPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [datasets, setDatasets] = useState([]);
  const [selectedId, setSelectedId] = useState(id || '');
  const [targetScore, setTargetScore] = useState(
    Number(searchParams.get('targetScore')) || 70
  );
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview');
  const [showRuleTrace, setShowRuleTrace] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (id) {
      setSelectedId(id);
    }
  }, [id]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['overview', 'rules', 'estimator'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    getDatasets()
      .then((res) => {
        const list = res.data.data || [];
        setDatasets(list);
        if (!selectedId && list.length) {
          setSelectedId(list[0]._id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    loadAnalysis(selectedId, targetScore);
  }, [selectedId, targetScore]);

  const loadAnalysis = async (datasetId, goalScore = 70) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getAnalysis(datasetId, { params: { targetScore: goalScore } });
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load analysis');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', nextTab);
    setSearchParams(nextParams, { replace: true });
  };

  const eventTypeData = data?.analysis?.eventTypeDistribution
    ? Object.entries(data.analysis.eventTypeDistribution).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  const deviceData = data?.analysis?.deviceDistribution
    ? Object.entries(data.analysis.deviceDistribution).map(([name, value]) => ({
        name,
        value,
      }))
    : [];

  const dailyData = data?.analysis?.eventsPerDay
    ? Object.entries(data.analysis.eventsPerDay)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, count]) => ({ date: date.slice(5), count }))
    : [];

  const inference = data?.inference;
  const enrichedMetrics = inference?.enrichedMetrics;
  const forwardChaining = inference?.forwardChaining;
  const backwardChaining = inference?.backwardChaining;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-slate-800 rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-white">
              Engagement Intelligence &amp; Analysis
            </h2>
            <p className="text-slate-400 text-sm">
              Explore analytics, session dormancy, explainable rules, and feature scoring
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedId}
            onChange={(e) => {
              setSelectedId(e.target.value);
              if (e.target.value) {
                navigate(`/analysis/${e.target.value}?tab=${activeTab}`, { replace: true });
              }
            }}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white"
          >
            <option value="">Select dataset...</option>
            {datasets.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.rowCount} rows)
              </option>
            ))}
          </select>

          <select
            value={targetScore}
            onChange={(e) => setTargetScore(Number(e.target.value))}
            className="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-amber-300"
            title="Backward chaining target engagement score"
          >
            <option value={50}>Goal: ≥ 50</option>
            <option value={70}>Goal: ≥ 70</option>
            <option value={85}>Goal: ≥ 85</option>
          </select>

          {selectedId && (
            <Link
              to={`/chat?dataset=${selectedId}`}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium text-white"
            >
              <MessageSquare className="w-4 h-4" />
              Ask Gemini
            </Link>
          )}
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-4 mb-6">
        <button
          type="button"
          onClick={() => handleTabChange('overview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Overview &amp; Analytics
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('rules')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'rules'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          Rules Explorer &amp; Simulator
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('estimator')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'estimator'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Feature Estimator
        </button>
      </div>

      {!selectedId && activeTab !== 'estimator' && (
        <div className="text-center py-20 text-slate-500">
          Select a dataset above to view analysis.
        </div>
      )}

      {loading && activeTab !== 'estimator' && (
        <div className="text-center py-20 text-slate-500">Loading analysis...</div>
      )}

      {error && activeTab !== 'estimator' && (
        <div className="p-4 bg-red-900/30 border border-red-700 rounded-lg text-red-300">
          {error}
        </div>
      )}

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {activeTab === 'overview' && data && !loading && (
        <div className="space-y-6">
          {/* KPI cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Kpi title="Total Events" value={data.analysis.totalEvents?.toLocaleString()} />
            <Kpi title="Unique Users" value={data.analysis.uniqueUsers?.toLocaleString()} />
            <Kpi
              title="Unique Sessions"
              value={data.analysis.uniqueSessions?.toLocaleString()}
            />
            <Kpi
              title="Time Span"
              value={
                data.analysis.timeRange
                  ? `${Math.max(
                      1,
                      Math.ceil(
                        (new Date(data.analysis.timeRange.end) -
                          new Date(data.analysis.timeRange.start)) /
                          (1000 * 60 * 60 * 24)
                      )
                    )} days`
                  : '—'
              }
            />
          </div>

          {/* Engagement metrics */}
          {data.analysis.engagementMetrics &&
            (() => {
              const m = data.analysis.engagementMetrics;
              const retentionLabel = (metric) =>
                metric.rate == null
                  ? 'Not enough data yet'
                  : `${metric.rate}% (${metric.retainedUsers}/${metric.eligibleUsers})`;
              const dormantLabel =
                m.averageDormantDurationHours !== undefined &&
                m.averageDormantDurationHours !== null
                  ? `${m.averageDormantDurationHours}h`
                  : enrichedMetrics?.inferredDormantHours != null
                  ? `${enrichedMetrics.inferredDormantHours}h (est.)`
                  : '—';

              return (
                <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        User Engagement Metrics
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Retention uses each user&apos;s first active day as the cohort start.
                        Dormant duration measures inactivity gaps between sessions.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {enrichedMetrics?.confidence && (
                        <span className="text-xs text-indigo-300 bg-indigo-950/70 border border-indigo-800/60 px-3 py-1 rounded-full">
                          {enrichedMetrics.confidence}
                        </span>
                      )}
                      <span className="text-xs text-sky-300 bg-sky-900/30 px-3 py-1 rounded-full">
                        Score: {enrichedMetrics?.engagementScore ?? m.engagementScore}/100
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <Metric
                      label="Avg. Session Duration"
                      value={`${m.averageSessionDurationSeconds}s`}
                    />
                    <Metric label="Avg. Dormant Duration" value={dormantLabel} />
                    <Metric label="Events per User" value={m.averageEventsPerUser} />
                    <Metric
                      label="Purchase Conversion"
                      value={`${m.purchaseConversionRate}%`}
                    />
                    <Metric label="Day 1 Retention" value={retentionLabel(m.retentionDay1)} />
                    <Metric label="Day 7 Retention" value={retentionLabel(m.retentionDay7)} />
                    <Metric label="Purchasing Users" value={m.purchasingUsers} />
                    <Metric label="Dormant Gaps Found" value={m.dormantGapCount ?? 0} />
                  </div>
                  <p className="text-xs text-slate-500 mt-4">
                    {m.engagementScoreMethod} Purchase events are recognized by common event
                    names such as purchase, order_completed, and payment_success.
                  </p>
                </section>
              );
            })()}

          {/* Heuristics + Forward Chaining + Backward Chaining Summary */}
          {inference && (
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    Explainable Decision Engine Summary
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Forward chaining derives alerts from dataset facts; backward chaining ranks
                    bottlenecks to hit your target score.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleTabChange('rules')}
                    className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 rounded-lg text-xs font-medium text-indigo-300"
                  >
                    Open Interactive Rules Explorer →
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRuleTrace((prev) => !prev)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200"
                  >
                    {showRuleTrace
                      ? 'Hide Rule Trace'
                      : `Fired Rules (${forwardChaining?.firedRules?.length || 0})`}
                  </button>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-5">
                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                    <AlertTriangle className="w-4 h-4" />
                    Forward Chaining Insights
                  </div>

                  {forwardChaining?.insights?.length ? (
                    forwardChaining.insights.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-900 border border-slate-800 rounded-lg"
                      >
                        <div className="text-sm font-medium text-white">{item.title}</div>
                        <p className="text-xs text-slate-300 mt-1">{item.recommendation}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400">
                      No high-risk rules fired for the current dataset state.
                    </p>
                  )}

                  {showRuleTrace && (
                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400">
                        Rule Execution Trace
                      </div>
                      {(forwardChaining?.firedRules || []).map((rule) => (
                        <div
                          key={rule.id}
                          className="p-2 bg-slate-900/90 rounded text-xs text-slate-300"
                        >
                          <span className="font-semibold text-indigo-400">
                            [{rule.id}] {rule.name}:
                          </span>{' '}
                          {rule.trace}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold text-indigo-300">
                      <Target className="w-4 h-4" />
                      Backward Chaining Goal Diagnostics
                    </span>
                    <span className="text-xs text-slate-400">
                      Gap: {backwardChaining?.gapToGoal ?? 0} pts
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {backwardChaining?.goal} · Ranked by heuristic lift ÷ effort
                  </p>

                  {backwardChaining?.rankedBottlenecks?.length ? (
                    backwardChaining.rankedBottlenecks.map((gap, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-900 border border-slate-800 rounded-lg"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-white">
                            #{idx + 1} {gap.metric}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded bg-indigo-950 text-indigo-300">
                            Priority {gap.priorityScore}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          Current: <span className="text-rose-400">{gap.current}</span> →
                          Target: <span className="text-emerald-400">{gap.target}</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{gap.fix}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-emerald-300">
                      Target engagement goal achieved!
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Cleaning report */}
          {data.dataset.cleaningReport && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-white mb-3">Cleaning Report</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MiniStat label="Raw Rows" value={data.dataset.cleaningReport.rawRows} />
                <MiniStat label="Retained" value={data.dataset.cleaningReport.retainedRows} />
                <MiniStat
                  label="Duplicates Removed"
                  value={data.dataset.cleaningReport.duplicatesRemoved}
                />
                <MiniStat
                  label="Bad Timestamps Dropped"
                  value={data.dataset.cleaningReport.droppedBadTimestamp}
                />
                <MiniStat
                  label="Missing IDs Dropped"
                  value={data.dataset.cleaningReport.droppedMissingId}
                />
                <MiniStat
                  label="Numeric Imputed"
                  value={data.dataset.cleaningReport.imputedNumeric}
                />
                <MiniStat
                  label="Negatives Clamped"
                  value={data.dataset.cleaningReport.clampedNegatives}
                />
                <MiniStat
                  label="Categoricals Imputed"
                  value={data.dataset.cleaningReport.imputedCategoricals}
                />
              </div>
            </div>
          )}

          {/* Charts row */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Event types */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-white mb-4">
                Event Type Distribution
              </h3>
              {eventTypeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={eventTypeData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                      contentStyle={{
                        background: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: 8,
                      }}
                    />
                    <Bar dataKey="value" maxBarSize={64} radius={[6, 6, 0, 0]}>
                      {eventTypeData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-slate-500 text-center py-10">No data</p>
              )}
            </div>

            {/* Devices */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-white mb-4">Device Distribution</h3>
              {deviceData.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={deviceData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ name, percent }) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                    >
                      {deviceData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: 8,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-slate-500 text-center py-10">No data</p>
              )}
            </div>
          </div>

          {/* Daily trend */}
          {dailyData.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-white mb-4">Events Over Time</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      background: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: 8,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top countries & numeric stats */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-white mb-4">Top Countries</h3>
              {data.analysis.topCountries?.length ? (
                <div className="space-y-2">
                  {data.analysis.topCountries.map(({ country, count }) => (
                    <div key={country} className="flex items-center justify-between">
                      <span className="text-slate-300">{country}</span>
                      <span className="text-sky-400 font-medium">{count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">No country data</p>
              )}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-white mb-4">Numeric Stats</h3>
              {data.analysis.valueStats && (
                <div className="mb-4">
                  <p className="text-sm text-slate-400 mb-2">Value</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-slate-400">Mean</span>
                    <span className="text-white text-right">
                      {data.analysis.valueStats.mean}
                    </span>
                    <span className="text-slate-400">Median</span>
                    <span className="text-white text-right">
                      {data.analysis.valueStats.median}
                    </span>
                    <span className="text-slate-400">Min / Max</span>
                    <span className="text-white text-right">
                      {data.analysis.valueStats.min} / {data.analysis.valueStats.max}
                    </span>
                  </div>
                </div>
              )}
              {data.analysis.durationStats && (
                <div>
                  <p className="text-sm text-slate-400 mb-2">Duration (ms)</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <span className="text-slate-400">Mean</span>
                    <span className="text-white text-right">
                      {data.analysis.durationStats.mean}
                    </span>
                    <span className="text-slate-400">Median</span>
                    <span className="text-white text-right">
                      {data.analysis.durationStats.median}
                    </span>
                  </div>
                </div>
              )}
              {!data.analysis.valueStats && !data.analysis.durationStats && (
                <p className="text-slate-500">No numeric columns found</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RULES EXPLORER & SIMULATOR */}
      {activeTab === 'rules' && data && !loading && (
        <RulesExplorerPanel
          analysis={data.analysis}
          inference={data.inference}
          targetScore={targetScore}
        />
      )}

      {/* TAB 3: FEATURE ESTIMATOR */}
      {activeTab === 'estimator' && <FeatureEstimatorPanel />}
    </div>
  );
}

function Kpi({ title, value }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <p className="text-sm text-slate-400">{title}</p>
      <p className="text-2xl font-bold text-white mt-1">{value ?? '—'}</p>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="bg-slate-800/50 rounded-lg p-3 text-center">
      <div className="text-lg font-semibold text-white">{value ?? 0}</div>
      <div className="text-xs text-slate-400">{label}</div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="bg-slate-800/70 rounded-lg p-4">
      <p className="text-xs text-slate-400 mb-2">{label}</p>
      <p className="text-xl font-semibold text-white">{value}</p>
    </div>
  );
}