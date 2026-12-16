// frontend/src/components/AnalysisInferencePanel.jsx
import React, { useState } from "react";

export default function AnalysisInferencePanel({
  analysis,
  inference,
  targetScore = 70,
  onTargetScoreChange,
}) {
  const [showRuleTrace, setShowRuleTrace] = useState(false);

  if (!inference) return null;

  const em = analysis?.engagementMetrics || {};
  const { enrichedMetrics, forwardChaining, backwardChaining } = inference;

  const activeDurationSec =
    em.averageSessionDurationSeconds || enrichedMetrics?.inferredActiveDurationSec || 0;

  const dormantHours =
    em.averageDormantDurationHours !== undefined && em.averageDormantDurationHours !== null
      ? em.averageDormantDurationHours
      : enrichedMetrics?.inferredDormantHours ?? 0;

  const engagementScore =
    enrichedMetrics?.engagementScore ?? em.engagementScore ?? 0;

  const confidence = enrichedMetrics?.confidence || "Heuristic";
  const firedRules = forwardChaining?.firedRules || [];
  const insights = forwardChaining?.insights || [];
  const bottlenecks = backwardChaining?.rankedBottlenecks || [];

  return (
    <div className="mt-6 space-y-6 text-slate-100">
      {/* Top KPI Row: Active Session, Dormant Duration, Score, Target Simulator */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Avg. Active Session</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-400">
            {activeDurationSec}s
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Sessions: {enrichedMetrics?.inferredSessions ?? analysis?.uniqueSessions ?? 0}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Avg. Dormant Duration</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-400">
            {dormantHours}h
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {em.dormantGapCount ?? 0} inactivity gap(s) detected
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Heuristic Engagement Score</div>
          <div className="mt-1.5 text-2xl font-bold text-indigo-400">
            {engagementScore} / 100
          </div>
          <div className="mt-1 text-xs text-slate-500">Confidence: {confidence}</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <div className="text-xs font-medium text-slate-400">Backward Goal Target</div>
          <div className="mt-2 flex items-center gap-2">
            <select
              value={targetScore}
              onChange={(e) => onTargetScoreChange?.(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-sm font-semibold text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value={50}>Score ≥ 50</option>
              <option value={70}>Score ≥ 70</option>
              <option value={85}>Score ≥ 85</option>
            </select>
            <span className="text-xs text-slate-400">
              Gap: {backwardChaining?.gapToGoal ?? 0} pts
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {backwardChaining?.achieved ? "Goal achieved" : "Goal not yet reached"}
          </div>
        </div>
      </div>

      {/* Forward Chaining & Backward Chaining Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Forward Chaining */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                Forward Chaining Insights
              </h3>
              <p className="text-xs text-slate-400">
                Observed & heuristic facts → IF-THEN rules → alerts
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRuleTrace((prev) => !prev)}
              className="shrink-0 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              {showRuleTrace ? "Hide Trace" : `Rule Trace (${firedRules.length})`}
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {insights.length === 0 ? (
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-400">
                No risk alerts triggered for this dataset.
              </div>
            ) : (
              insights.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-amber-300">
                      {item.title}
                    </span>
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] uppercase text-amber-300">
                      {item.severity || "alert"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {item.recommendation}
                  </p>
                </div>
              ))
            )}
          </div>

          {showRuleTrace && (
            <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Fired Rule Chain
              </div>
              {firedRules.length === 0 ? (
                <div className="text-xs text-slate-500">No rules fired.</div>
              ) : (
                firedRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-lg border border-slate-800/80 bg-slate-950 p-2.5 text-xs text-slate-300"
                  >
                    <span className="font-semibold text-indigo-400">
                      [{rule.id}] {rule.name}:
                    </span>{" "}
                    {rule.trace}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Backward Chaining */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-5">
          <h3 className="text-base font-semibold text-white">
            Backward Chaining Root-Cause Diagnostics
          </h3>
          <p className="text-xs text-slate-400">
            {backwardChaining?.goal || `Achieve Engagement Score >= ${targetScore}`} · Ranked by
            heuristic priority (lift ÷ effort)
          </p>

          <div className="mt-4 space-y-3">
            {bottlenecks.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                All sub-goals for this target score are satisfied.
              </div>
            ) : (
              bottlenecks.map((gap, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">
                      #{idx + 1} {gap.metric}
                    </span>
                    <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-300">
                      ROI {gap.priorityScore}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Current: <span className="font-medium text-rose-400">{gap.current}</span> →
                    Target: <span className="font-medium text-emerald-400">{gap.target}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{gap.fix}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}