// frontend/src/components/FeatureEstimatorPanel.jsx
import { useMemo, useState } from 'react';
import { Sliders, Sparkles } from 'lucide-react';

const USAGE_VALUES = {
  Daily: 90,
  Weekly: 70,
  Monthly: 45,
  Occasional: 25,
};

const GOAL_DEFAULTS = {
  'Improve discovery': { adoption: 45, usage: 'Weekly', effort: 35 },
  'Reduce churn & dormancy': { adoption: 55, usage: 'Daily', effort: 40 },
  'Boost conversions': { adoption: 40, usage: 'Weekly', effort: 30 },
  'Speed up workflows': { adoption: 65, usage: 'Daily', effort: 25 },
};

export default function FeatureEstimatorPanel() {
  const [featureName, setFeatureName] = useState('Smart recommendations');
  const [expectedAdoption, setExpectedAdoption] = useState(40);
  const [expectedUsage, setExpectedUsage] = useState('Weekly');
  const [primaryGoal, setPrimaryGoal] = useState('Improve discovery');
  const [effort, setEffort] = useState(35);

  const handleGoalChange = (nextGoal) => {
    setPrimaryGoal(nextGoal);
    const preset = GOAL_DEFAULTS[nextGoal];
    if (preset) {
      setExpectedAdoption(preset.adoption);
      setExpectedUsage(preset.usage);
      setEffort(preset.effort);
    }
  };

  const scoreData = useMemo(() => {
    const adoptionScore = Math.max(0, Math.min(100, expectedAdoption));
    const engagementScore = USAGE_VALUES[expectedUsage] ?? 50;
    const easeScore = Math.max(0, Math.min(100, 100 - effort));

    const adoptionWeighted = +(adoptionScore * 0.4).toFixed(1);
    const engagementWeighted = +(engagementScore * 0.4).toFixed(1);
    const easeWeighted = +(easeScore * 0.2).toFixed(1);

    const totalScore = Math.round(adoptionWeighted + engagementWeighted + easeWeighted);

    const tier =
      totalScore >= 75
        ? 'High potential'
        : totalScore >= 50
        ? 'Moderate potential'
        : 'Low priority';

    return {
      totalScore,
      tier,
      adoptionWeighted,
      engagementWeighted,
      easeWeighted,
    };
  }, [expectedAdoption, expectedUsage, effort]);

  return (
    <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-100">
      <div className="mb-5">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <Sliders className="w-5 h-5 text-indigo-400" />
          Feature estimator
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Score a feature idea before building it, based on expected adoption, usage, and effort.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Assumptions */}
        <div className="lg:col-span-7 bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <div className="text-sm font-semibold text-white">Assumptions</div>
            <div className="text-xs text-slate-400">Your best estimate for the proposed feature</div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Feature name</label>
            <input
              type="text"
              value={featureName}
              onChange={(e) => setFeatureName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-300">Expected adoption</span>
              <span className="font-semibold text-sky-300">{expectedAdoption}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={expectedAdoption}
              onChange={(e) => setExpectedAdoption(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div className="text-[11px] text-slate-500 mt-0.5">
              Share of active users likely to try it
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Expected usage</label>
              <select
                value={expectedUsage}
                onChange={(e) => setExpectedUsage(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Occasional">Occasional</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Primary goal</label>
              <select
                value={primaryGoal}
                onChange={(e) => handleGoalChange(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                <option value="Improve discovery">Improve discovery</option>
                <option value="Reduce churn & dormancy">Reduce churn &amp; dormancy</option>
                <option value="Boost conversions">Boost conversions</option>
                <option value="Speed up workflows">Speed up workflows</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-slate-300">Implementation effort</span>
              <span className="font-semibold text-amber-300">{effort}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={95}
              value={effort}
              onChange={(e) => setEffort(Number(e.target.value))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
            <div className="text-[11px] text-slate-500 mt-0.5">
              Defaults to a typical value for the selected goal
            </div>
          </div>
        </div>

        {/* Right: Score & Formula Breakdown */}
        <div className="lg:col-span-5 bg-slate-950/60 border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-5">
          <div>
            <div className="text-xs font-medium text-slate-400">
              Smart recommendation · <span className="text-white">{featureName || 'Feature'}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-white">{scoreData.totalScore}</span>
              <span className="text-sm text-slate-400">/ 100</span>
            </div>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
              <Sparkles className="w-3 h-3" />
              {scoreData.tier}
            </span>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-4">
            <div className="text-xs font-semibold text-white">How the score is built</div>
            <div className="text-[11px] text-slate-400">
              Weighted sum of your assumptions ({primaryGoal})
            </div>

            <WeightBar label="Adoption × 0.4" value={scoreData.adoptionWeighted} max={40} color="bg-sky-400" />
            <WeightBar label="Engagement × 0.4" value={scoreData.engagementWeighted} max={40} color="bg-indigo-400" />
            <WeightBar label="Ease of delivery × 0.2" value={scoreData.easeWeighted} max={20} color="bg-emerald-400" />

            <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
              Transparent weighted heuristic—not a trained ML forecast—designed to compare feature ideas consistently.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function WeightBar({ label, value, max, color }) {
  const pct = Math.max(4, Math.min(100, Math.round((value / max) * 100)));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-semibold text-white">{value} pts</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}