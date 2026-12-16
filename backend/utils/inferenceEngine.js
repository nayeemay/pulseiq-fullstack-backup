// backend/utils/inferenceEngine.js

/**
 * 1. HEURISTIC ESTIMATOR
 * Infers missing session & dormancy durations and assigns confidence scores.
 */
function applyHeuristics(rawStats) {
  const {
    totalEvents = 0,
    uniqueUsers = 1,
    uniqueSessions = 0,
    avgSessionDurationSec = 0,
    avgDormantDurationHours = null,
    eventsPerUser = 0,
    purchaseConversion = 0,
    hasTimestamps = false,
  } = rawStats;

  // Heuristic 1: Estimate sessions & active/dormant duration when timestamps/sessions are sparse
  const inferredSessions =
    uniqueSessions > 0 ? uniqueSessions : Math.max(1, Math.round(totalEvents / 3));

  const inferredActiveDurationSec =
    avgSessionDurationSec > 0
      ? avgSessionDurationSec
      : Math.round((eventsPerUser || totalEvents / uniqueUsers) * 28); // ~28s heuristic per event

  const inferredDormantHours =
    avgDormantDurationHours !== null
      ? avgDormantDurationHours
      : hasTimestamps
      ? 48
      : Math.round(72 / Math.max(1, eventsPerUser)); // Heuristic dormancy estimate

  const confidence = hasTimestamps && totalEvents >= 100 ? "High" : "Heuristic (Low Sample)";

  // Heuristic 2: Composite Engagement Score (0–100)
  const activityScore = Math.min(40, (eventsPerUser / 10) * 40);
  const sessionScore = Math.min(30, (inferredActiveDurationSec / 180) * 30);
  const dormancyScore = Math.max(0, 30 - (inferredDormantHours / 168) * 30);
  const engagementScore = Math.round(activityScore + sessionScore + dormancyScore);

  return {
    ...rawStats,
    inferredSessions,
    inferredActiveDurationSec,
    inferredDormantHours,
    engagementScore,
    confidence,
  };
}

/**
 * 2. FORWARD CHAINING ENGINE
 * Data Facts -> IF-THEN Rules -> Derived Facts & Actionable Insights
 */
function runForwardChaining(facts) {
  const workingMemory = { ...facts };
  const firedRules = [];
  const insights = [];

  const rules = [
    {
      id: "FC_1",
      name: "Single-Burst Usage Detection",
      condition: (f) => f.eventsPerUser < 3 && f.inferredActiveDurationSec < 90,
      action: (f) => {
        f.singleBurstUsage = true;
        return "Detected shallow single-burst sessions (< 90s avg active duration).";
      },
    },
    {
      id: "FC_2",
      name: "High Dormancy Window Alert",
      condition: (f) => f.inferredDormantHours >= 48,
      action: (f) => {
        f.highDormancyRisk = true;
        return `Avg dormant gap is ${f.inferredDormantHours}h, exceeding the 48h healthy re-engagement window.`;
      },
    },
    {
      id: "FC_3",
      name: "Silent Churn Risk",
      condition: (f) => f.singleBurstUsage && f.highDormancyRisk,
      action: (f) => {
        f.churnRisk = "High";
        insights.push({
          severity: "high",
          title: "High Early-Dormancy Churn Risk",
          recommendation:
            "Users try a feature briefly and go dormant before forming a habit. Trigger a 24h re-engagement nudge.",
        });
        return "Combined shallow active sessions + >48h dormant gap -> Flagged High Churn Risk.";
      },
    },
    {
      id: "FC_4",
      name: "Zero Conversion Funnel Leak",
      condition: (f) => f.purchaseConversion === 0 && f.totalEvents > 0,
      action: () => {
        insights.push({
          severity: "medium",
          title: "Monetization / Conversion Drop-Off",
          recommendation:
            "0% purchase conversion detected. Surface core value features earlier in the first session.",
        });
        return "0% conversion with active events -> Flagged Funnel Drop-off.";
      },
    },
  ];

  let changed = true;
  const firedIds = new Set();
  while (changed) {
    changed = false;
    for (const rule of rules) {
      if (!firedIds.has(rule.id) && rule.condition(workingMemory)) {
        const trace = rule.action(workingMemory);
        firedIds.add(rule.id);
        firedRules.push({ id: rule.id, name: rule.name, trace });
        changed = true;
      }
    }
  }

  return { workingMemory, firedRules, insights };
}

/**
 * 3. BACKWARD CHAINING + HEURISTIC RANKING
 * Goal (e.g., Score >= 70) -> Sub-Goals -> Ranked Bottlenecks by (ScoreLift / Effort)
 */
function runBackwardChaining(facts, targetScore = 70) {
  const subGoals = [
    {
      metric: "Avg. Active Session Duration",
      current: `${facts.inferredActiveDurationSec}s`,
      target: ">= 180s",
      passed: facts.inferredActiveDurationSec >= 180,
      potentialLift: 22,
      effortHeuristic: 2, // 1 (easy) to 5 (hard)
      fix: "Guide users to a secondary interactive feature within the first 60 seconds.",
    },
    {
      metric: "Avg. Dormant Session Gap",
      current: `${facts.inferredDormantHours}h`,
      target: "<= 24h",
      passed: facts.inferredDormantHours <= 24,
      potentialLift: 25,
      effortHeuristic: 2,
      fix: "Schedule automated reminder notifications before the 24h dormancy window.",
    },
    {
      metric: "Events per User",
      current: `${facts.eventsPerUser}`,
      target: ">= 6.0",
      passed: facts.eventsPerUser >= 6,
      potentialLift: 20,
      effortHeuristic: 1.5,
      fix: "Add progressive onboarding checklists to boost per-session actions.",
    },
  ];

  const failedGaps = subGoals
    .filter((g) => !g.passed)
    .map((g) => ({
      ...g,
      priorityScore: Number((g.potentialLift / g.effortHeuristic).toFixed(1)),
    }))
    .sort((a, b) => b.priorityScore - a.priorityScore); // Heuristic: highest ROI first

  return {
    goal: `Achieve Engagement Score >= ${targetScore}`,
    achieved: facts.engagementScore >= targetScore,
    currentScore: facts.engagementScore,
    gapToGoal: Math.max(0, targetScore - facts.engagementScore),
    rankedBottlenecks: failedGaps,
  };
}

function runHybridInference(rawStats, targetScore = 70) {
  const enrichedFacts = applyHeisticsSafe(rawStats);
  const forward = runForwardChaining(enrichedFacts);
  const backward = runBackwardChaining(forward.workingMemory, targetScore);

  return {
    enrichedMetrics: enrichedFacts,
    forwardChaining: {
      insights: forward.insights,
      firedRules: forward.firedRules,
    },
    backwardChaining: backward,
  };
}

function applyHeisticsSafe(rawStats) {
  return applyHeuristics(rawStats);
}

module.exports = { runHybridInference };