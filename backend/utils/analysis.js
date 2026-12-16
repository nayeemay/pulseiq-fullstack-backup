const Event = require('../models/Event');

/**
 * Generate comprehensive analysis for a dataset
 */
async function generateAnalysis(datasetId) {
  const events = await Event.find({ datasetId }).lean();

  if (!events || events.length === 0) {
    return {
      totalEvents: 0,
      message: 'No events found for this dataset',
    };
  }

  // Basic counts
  const totalEvents = events.length;

  // Event type distribution
  const eventTypeCounts = {};
  events.forEach((e) => {
    const t = e.event_type || 'unknown';
    eventTypeCounts[t] = (eventTypeCounts[t] || 0) + 1;
  });

  // Device distribution
  const deviceCounts = {};
  events.forEach((e) => {
    const d = e.device || 'unknown';
    deviceCounts[d] = (deviceCounts[d] || 0) + 1;
  });

  // Country distribution (top 10)
  const countryCounts = {};
  events.forEach((e) => {
    const c = e.country || 'unknown';
    countryCounts[c] = (countryCounts[c] || 0) + 1;
  });
  const topCountries = Object.entries(countryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([country, count]) => ({ country, count }));

  // Time-based analysis
  const timestamps = events
    .map((e) => e.timestamp)
    .filter((t) => t)
    .map((t) => new Date(t))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => a - b);

  let timeRange = null;
  let eventsPerDay = {};
  if (timestamps.length > 0) {
    timeRange = {
      start: timestamps[0],
      end: timestamps[timestamps.length - 1],
    };

    timestamps.forEach((t) => {
      const day = t.toISOString().slice(0, 10);
      eventsPerDay[day] = (eventsPerDay[day] || 0) + 1;
    });
  }

  // Numeric stats for value & duration
  const values = events.map((e) => e.value).filter((v) => v != null && !isNaN(v));
  const durations = events.map((e) => e.duration_ms).filter((v) => v != null && !isNaN(v));

  function stats(arr) {
    if (arr.length === 0) return null;
    const sorted = [...arr].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    return {
      count: sorted.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      mean: +(sum / sorted.length).toFixed(2),
      median: sorted[Math.floor(sorted.length / 2)],
      sum: +sum.toFixed(2),
    };
  }

  // Unique users & sessions
  const uniqueUsers = new Set(events.map((e) => e.user_id).filter(Boolean)).size;
  const uniqueSessions = new Set(events.map((e) => e.session_id).filter(Boolean)).size;

  // Engagement metrics. Retention is calculated against each user's first active day.
  const userEvents = new Map();
  const sessionEvents = new Map();
  const userFirstDay = new Map();
  const userActiveDays = new Map();
  const purchaseTypes = /^(purchase|purchased|order_complete|order_completed|checkout_success|payment_success)$/i;
  const purchaserIds = new Set();

  events.forEach((event) => {
    const userId = event.user_id ? String(event.user_id) : null;
    const sessionId = event.session_id ? String(event.session_id) : null;
    const timestamp = event.timestamp ? new Date(event.timestamp) : null;
    const day =
      timestamp && !Number.isNaN(timestamp.getTime())
        ? timestamp.toISOString().slice(0, 10)
        : null;

    if (userId) {
      if (!userEvents.has(userId)) userEvents.set(userId, []);
      userEvents.get(userId).push(event);
      if (day) {
        if (!userFirstDay.has(userId) || day < userFirstDay.get(userId)) {
          userFirstDay.set(userId, day);
        }
        if (!userActiveDays.has(userId)) userActiveDays.set(userId, new Set());
        userActiveDays.get(userId).add(day);
      }
      if (purchaseTypes.test(String(event.event_type || ''))) purchaserIds.add(userId);
    }
    if (sessionId) {
      if (!sessionEvents.has(sessionId)) sessionEvents.set(sessionId, []);
      sessionEvents.get(sessionId).push(event);
    }
  });

  const averageEventsPerUser = uniqueUsers
    ? +(events.filter((e) => e.user_id).length / uniqueUsers).toFixed(2)
    : 0;

  const sessionDurations = [...sessionEvents.values()].map((items) => {
    const times = items
      .map((e) => (e.timestamp ? new Date(e.timestamp).getTime() : NaN))
      .filter(Number.isFinite);
    return times.length > 1 ? Math.max(...times) - Math.min(...times) : 0;
  });

  const averageSessionDurationMs = sessionDurations.length
    ? Math.round(
        sessionDurations.reduce((sum, duration) => sum + duration, 0) / sessionDurations.length
      )
    : 0;

  // Dormant session duration: gaps between consecutive sessions per user (or gaps > 30m between user events)
  const dormantGapsMs = [];
  const SESSION_GAP_MS = 30 * 60 * 1000;

  for (const [, items] of userEvents.entries()) {
    const sortedTimes = items
      .map((e) => (e.timestamp ? new Date(e.timestamp).getTime() : NaN))
      .filter(Number.isFinite)
      .sort((a, b) => a - b);

    for (let i = 1; i < sortedTimes.length; i++) {
      const gap = sortedTimes[i] - sortedTimes[i - 1];
      if (gap > SESSION_GAP_MS) {
        dormantGapsMs.push(gap);
      }
    }
  }

  const averageDormantDurationMs = dormantGapsMs.length
    ? Math.round(dormantGapsMs.reduce((sum, gap) => sum + gap, 0) / dormantGapsMs.length)
    : 0;
  const averageDormantDurationSeconds = +(averageDormantDurationMs / 1000).toFixed(2);
  const averageDormantDurationHours = +(averageDormantDurationMs / (1000 * 60 * 60)).toFixed(2);

  const retentionForDay = (dayOffset) => {
    const eligible = [...userFirstDay.entries()].filter(([, firstDay]) => {
      const target = new Date(`${firstDay}T00:00:00.000Z`);
      target.setUTCDate(target.getUTCDate() + dayOffset);
      return target.getTime() <= Date.now();
    });
    if (!eligible.length) return { eligibleUsers: 0, retainedUsers: 0, rate: null };
    const retainedUsers = eligible.filter(([userId, firstDay]) => {
      const target = new Date(`${firstDay}T00:00:00.000Z`);
      target.setUTCDate(target.getUTCDate() + dayOffset);
      return userActiveDays.get(userId)?.has(target.toISOString().slice(0, 10));
    }).length;
    return {
      eligibleUsers: eligible.length,
      retainedUsers,
      rate: +((retainedUsers / eligible.length) * 100).toFixed(2),
    };
  };

  const engagementScore = uniqueUsers
    ? +(
        [...userEvents.values()].reduce((total, items) => {
          const sessions = new Set(items.map((e) => e.session_id).filter(Boolean)).size;
          const days = new Set(
            items
              .map((e) => (e.timestamp ? new Date(e.timestamp).toISOString().slice(0, 10) : null))
              .filter(Boolean)
          ).size;
          const eventComponent = Math.min(items.length / 20, 1) * 40;
          const sessionComponent = Math.min(sessions / 5, 1) * 30;
          const activityComponent = Math.min(days / 7, 1) * 30;
          return total + eventComponent + sessionComponent + activityComponent;
        }, 0) / uniqueUsers
      ).toFixed(1)
    : 0;

  const purchaseConversion = uniqueUsers
    ? +((purchaserIds.size / uniqueUsers) * 100).toFixed(2)
    : 0;

  const engagementMetrics = {
    averageSessionDurationMs,
    averageSessionDurationSeconds: +(averageSessionDurationMs / 1000).toFixed(2),
    averageDormantDurationMs,
    averageDormantDurationSeconds,
    averageDormantDurationHours,
    dormantGapCount: dormantGapsMs.length,
    averageEventsPerUser,
    retentionDay1: retentionForDay(1),
    retentionDay7: retentionForDay(7),
    purchaseConversionRate: purchaseConversion,
    purchasingUsers: purchaserIds.size,
    engagementScore,
    engagementScoreMethod:
      'Average user score: 40% event activity (up to 20 events), 30% sessions (up to 5 sessions), and 30% active days (up to 7 days).',
  };

  return {
    totalEvents,
    uniqueUsers,
    uniqueSessions,
    engagementMetrics,
    eventTypeDistribution: eventTypeCounts,
    deviceDistribution: deviceCounts,
    topCountries,
    timeRange,
    eventsPerDay,
    valueStats: stats(values),
    durationStats: stats(durations),
    sampleEvents: events.slice(0, 5), // first 5 for preview
  };
}

/**
 * Get simple summary text for the chatbot context
 */
async function getDatasetSummaryText(datasetId) {
  const analysis = await generateAnalysis(datasetId);
  if (analysis.totalEvents === 0) return 'This dataset has no events.';

  let text = `Dataset Summary:\n`;
  text += `- Total Events: ${analysis.totalEvents}\n`;
  text += `- Unique Users: ${analysis.uniqueUsers}\n`;
  text += `- Unique Sessions: ${analysis.uniqueSessions}\n`;
  if (analysis.engagementMetrics) {
    const m = analysis.engagementMetrics;
    text += `\nEngagement Metrics:\n- Average session duration: ${m.averageSessionDurationSeconds} seconds\n- Average dormant duration: ${m.averageDormantDurationHours} hours (${m.averageDormantDurationSeconds} seconds across ${m.dormantGapCount} gaps)\n- Average events per user: ${m.averageEventsPerUser}\n- Day 1 retention: ${
      m.retentionDay1.rate == null ? 'Not enough elapsed data' : `${m.retentionDay1.rate}%`
    }\n- Day 7 retention: ${
      m.retentionDay7.rate == null ? 'Not enough elapsed data' : `${m.retentionDay7.rate}%`
    }\n- Purchase conversion: ${m.purchaseConversionRate}% (${m.purchasingUsers} purchasing users)\n- Engagement score: ${m.engagementScore}/100\n- Score method: ${m.engagementScoreMethod}\n`;
  }

  if (analysis.timeRange) {
    text += `- Time Range: ${analysis.timeRange.start.toISOString()} → ${analysis.timeRange.end.toISOString()}\n`;
  }

  text += `\nEvent Type Distribution:\n`;
  Object.entries(analysis.eventTypeDistribution)
    .sort((a, b) => b[1] - a[1])
    .forEach(([type, count]) => {
      text += `  - ${type}: ${count}\n`;
    });

  text += `\nDevice Distribution:\n`;
  Object.entries(analysis.deviceDistribution).forEach(([dev, count]) => {
    text += `  - ${dev}: ${count}\n`;
  });

  if (analysis.topCountries.length) {
    text += `\nTop Countries:\n`;
    analysis.topCountries.forEach(({ country, count }) => {
      text += `  - ${country}: ${count}\n`;
    });
  }

  if (analysis.valueStats) {
    text += `\nValue Stats: mean=${analysis.valueStats.mean}, median=${analysis.valueStats.median}, min=${analysis.valueStats.min}, max=${analysis.valueStats.max}\n`;
  }

  return text;
}

module.exports = { generateAnalysis, getDatasetSummaryText };