// backend/controllers/analysisController.js
const Dataset = require('../models/Dataset');
const { generateAnalysis } = require('../utils/analysis');
const { runHybridInference } = require('../utils/inferenceEngine');

exports.getAnalysis = async (req, res) => {
  try {
    const dataset = await Dataset.findById(req.params.datasetId);
    if (!dataset) {
      return res.status(404).json({ success: false, message: 'Dataset not found' });
    }

    const analysis = await generateAnalysis(req.params.datasetId);
    const em = analysis?.engagementMetrics || {};

    const totalEvents = Number(analysis?.totalEvents ?? dataset.rowCount ?? 0);
    const uniqueUsers = Number(
      analysis?.uniqueUsers ?? (totalEvents > 0 ? Math.max(1, Math.round(totalEvents / 2.5)) : 0)
    );
    const uniqueSessions = Number(analysis?.uniqueSessions ?? 0);

    const avgSessionDurationSec = Number(
      em.averageSessionDurationSeconds ??
        (em.averageSessionDurationMs ? +(em.averageSessionDurationMs / 1000).toFixed(2) : 0)
    );

    const avgDormantDurationHours =
      em.averageDormantDurationHours !== undefined
        ? Number(em.averageDormantDurationHours)
        : null;

    const eventsPerUser = Number(
      em.averageEventsPerUser ?? (uniqueUsers > 0 ? +(totalEvents / uniqueUsers).toFixed(2) : 0)
    );

    const purchaseConversion = Number(em.purchaseConversionRate ?? 0);
    const hasTimestamps = Boolean(analysis?.timeRange);
    const targetScore = Number(req.query?.targetScore ?? req.body?.targetScore ?? 70) || 70;

    const inference = runHybridInference(
      {
        totalEvents,
        uniqueUsers,
        uniqueSessions,
        avgSessionDurationSec,
        avgDormantDurationHours,
        eventsPerUser,
        purchaseConversion,
        hasTimestamps,
        dormantGapCount: em.dormantGapCount ?? 0,
      },
      targetScore
    );

    res.json({
      success: true,
      dataset: {
        id: dataset._id,
        name: dataset.name,
        rowCount: dataset.rowCount,
        cleaningReport: dataset.cleaningReport,
      },
      analysis,
      inference,
    });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};