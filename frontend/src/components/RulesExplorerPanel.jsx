import { useMemo, useState } from 'react';
import { Sparkles, GitBranch, SearchCheck, RotateCcw, Play } from 'lucide-react';

export default function RulesExplorerPanel({ analysis, inference, targetScore = 70 }) {
  const [daysInactive, setDaysInactive] = useState(1);
  const [featuresUsed, setFeaturesUsed] = useState(3);
  const [sessions30d, setSessions30d] = useState(1);
  const [avgSessionSec, setAvgSessionSec] = useState(10);
  const [supportTickets, setSupportTickets] = useState(1);

  const [hypothesis, setHypothesis] = useState('At-Risk');
  const [runs, setRuns] = useState(0);

  const handleReset = () => {
    setDaysInactive(1);
    setFeaturesUsed(3);
    setSessions30d(1);
    setAvgSessionSec(10);
    setSupportTickets(1);
    setRuns((r) => r + 1);
  };

  const riskScore = useMemo(() => {
    let s = 15;
    s += Math.min(35, Number(daysInactive) * 1.5);
    s += Number(featuresUsed) < 3 ? 18 : Number(featuresUsed) < 6 ? 8 : 0;
    s += Number(sessions30d) < 4 ? 16 : Number(sessions30d) < 10 ? 7 : 0;
    s += Number(avgSessionSec) < 45 ? 12 : Number(avgSessionSec) < 90 ? 5 : 0;
    s += Math.min(15, Number(supportTickets) * 4);
    return Math.max(0, Math.min(100, Math.round(s)));
  }, [daysInactive, featuresUsed, sessions30d, avgSessionSec, supportTickets]);

  const rules = useMemo(
    () => [
      {
        id: '#1',
        name: 'Long-term inactivity',
        cond: 'Days inactive >= 21',
        fired: daysInactive >= 21,
        out: 'Churned',
        act: 'Trigger win-back campaign',
        type: 'Classification',
      },
      {
        id: '#2',
        name: 'Dormant user',
        cond: 'Days inactive >= 7',
        fired: daysInactive >= 7 && daysInactive < 21,
        out: 'At-Risk',
        act: 'Send re-engagement nudge',
        type: 'Classification',
      },
      {
        id: '#3',
        name: 'Low session cadence',
        cond: 'Sessions (30d) < 3',
        fired: sessions30d < 3,
        out: 'At-Risk',
        act: 'Prompt repeat visits with weekly digest',
        type: 'Classification',
      },
      {
        id: '#4',
        name: 'Support friction',
        cond: 'Support tickets >= 3',
        fired: supportTickets >= 3,
        out: 'At-Risk',
        act: 'Route to customer success',
        type: 'Action',
      },
      {
        id: '#5',
        name: 'Healthy habit',
        cond: 'Days inactive <= 3 & Sessions >= 6',
        fired: daysInactive <= 3 && sessions30d >= 6,
        out: 'Engaged',
        act: 'Keep monitoring activity',
        type: 'Classification',
      },
    ],
    [daysInactive, sessions30d, supportTickets]
  );

  const topRule = rules.find((r) => r.fired && r.type === 'Classification') || {
    name: 'Baseline activity',
    out: riskScore >= 60 ? 'At-Risk' : riskScore >= 35 ? 'Moderate' : 'Engaged',
    act: 'Monitor session cadence and feature depth',
  };

  const firedCount = rules.filter((r) => r.fired).length;
  const threshold = hypothesis === 'Churned' ? 75 : hypothesis === 'At-Risk' ? 60 : 35;
  const supported = hypothesis === 'Engaged' ? riskScore < threshold : riskScore >= threshold;

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            Rules Explorer &amp; Simulator
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Goal Target: {targetScore} · Dataset: {analysis?.totalEvents ?? 0} events · Confidence:{' '}
            {inference?.enrichedMetrics?.confidence ?? 'Standard'}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRuns((r) => r + 1)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-medium text-white"
          >
            <Play className="w-3.5 h-3.5" /> Run {runs > 0 ? `(#${runs})` : ''}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">Known Facts</h4>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-amber-300 font-semibold">
              Risk: {riskScore}/100
            </span>
          </div>

          <Slider
            label="Days inactive"
            val={`${daysInactive}d`}
            min={0}
            max={45}
            v={daysInactive}
            onChange={setDaysInactive}
          />
          <Slider
            label="Features used"
            val={`${featuresUsed}`}
            min={1}
            max={12}
            v={featuresUsed}
            onChange={setFeaturesUsed}
          />
          <Slider
            label="Sessions (30d)"
            val={`${sessions30d}`}
            min={1}
            max={40}
            v={sessions30d}
            onChange={setSessions30d}
          />
          <Slider
            label="Avg session"
            val={`${avgSessionSec}s`}
            min={10}
            max={300}
            step={5}
            v={avgSessionSec}
            onChange={setAvgSessionSec}
          />
          <Slider
            label="Support tickets"
            val={`${supportTickets}`}
            min={0}
            max={10}
            v={supportTickets}
            onChange={setSupportTickets}
          />
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-sky-400" /> Forward chaining
              </h4>
              <span className="text-xs text-slate-400">
                Rules fired: <strong className="text-white">{firedCount}</strong>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
                <div className="text-[11px] uppercase text-slate-400">Conclusion</div>
                <div className="mt-1 text-lg font-bold text-emerald-400">{topRule.out}</div>
                <div className="text-xs text-slate-400 mt-1">Decided by {topRule.name}</div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
                <div className="text-[11px] uppercase text-slate-400">Recommended action</div>
                <div className="mt-1 text-xs text-slate-200">{topRule.act}</div>
              </div>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <SearchCheck className="w-4 h-4 text-indigo-400" /> Backward chaining
            </h4>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-slate-400">Hypothesis: User is</span>
              <select
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white"
              >
                <option value="Engaged">Engaged</option>
                <option value="At-Risk">At-Risk</option>
                <option value="Churned">Churned</option>
              </select>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  supported
                    ? 'bg-emerald-950 text-emerald-300'
                    : 'bg-amber-950 text-amber-300'
                }`}
              >
                {supported
                  ? `Supported (Risk ${riskScore})`
                  : `Needs risk >= ${threshold} (now ${riskScore})`}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-2">
        <h4 className="text-sm font-semibold text-white mb-2">Rule base</h4>
        {rules.map((r) => (
          <div
            key={r.id}
            className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-xs ${
              r.fired
                ? 'border-indigo-500/40 bg-indigo-950/20'
                : 'border-slate-800 bg-slate-900/60'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className={r.fired ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
                {r.fired ? '● Yes' : '○ No'}
              </span>
              <span className="font-semibold text-white">
                {r.id} {r.name}
              </span>
              <span className="text-slate-400">IF {r.cond}</span>
            </div>
            <div className="text-slate-200">
              THEN <strong className="text-sky-300">{r.out}</strong> · {r.act}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Slider({ label, val, min, max, step = 1, v, onChange }) {
  const update = (e) => onChange(Number(e.target.value));
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-300">{label}</span>
        <span className="font-semibold text-sky-300">{val}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={update}
        onInput={update}
        className="w-full accent-indigo-500 cursor-pointer"
      />
    </div>
  );
}