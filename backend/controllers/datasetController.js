const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const Dataset = require('../models/Dataset');
const Event = require('../models/Event');
const { cleanDatasetRows } = require('../utils/cleaning');

/**
 * Upload & process a CSV file
 */
exports.uploadDataset = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No CSV file uploaded' });
    }

    const { name, description } = req.body;
    const filePath = req.file.path;

    // Parse CSV
    const rows = [];
    await new Promise((resolve, reject) => {
      fs.createReadStream(filePath)
        .pipe(csv())
        .on('data', (data) => rows.push(data))
        .on('end', resolve)
        .on('error', reject);
    });

    if (rows.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ success: false, message: 'CSV file is empty' });
    }

    // Clean the data
    const { cleanedRows, cleaningReport, columns } = cleanDatasetRows(rows);

    // Create dataset document
    const dataset = await Dataset.create({
      name: name || req.file.originalname.replace(/\.csv$/i, ''),
      originalFilename: req.file.originalname,
      description: description || '',
      rowCount: cleanedRows.length,
      columnCount: columns.length,
      columns,
      cleaningReport,
      status: 'ready',
    });

    // Insert events in batches
    const batchSize = 500;
    for (let i = 0; i < cleanedRows.length; i += batchSize) {
      const batch = cleanedRows.slice(i, i + batchSize).map((row) => ({
        datasetId: dataset._id,
        event_id: row.event_id || row.id || null,
        timestamp: row.timestamp || row.time || row.datetime || null,
        event_type: row.event_type || row.type || null,
        user_id: row.user_id || row.userid || null,
        session_id: row.session_id || row.sessionid || null,
        device: row.device || null,
        country: row.country || null,
        city: row.city || null,
        value: row.value != null ? Number(row.value) : null,
        duration_ms: row.duration_ms != null ? Number(row.duration_ms) : null,
        metadata: row,
        raw: row,
      }));
      await Event.insertMany(batch);
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.status(201).json({
      success: true,
      message: 'Dataset uploaded and cleaned successfully',
      data: {
        dataset,
        cleaningReport,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * List all datasets
 */
exports.getDatasets = async (req, res) => {
  try {
    const datasets = await Dataset.find().sort({ createdAt: -1 }).select('-__v');
    res.json({ success: true, count: datasets.length, data: datasets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get single dataset by ID
 */
exports.getDatasetById = async (req, res) => {
  try {
    const dataset = await Dataset.findById(req.params.id);
    if (!dataset) {
      return res.status(404).json({ success: false, message: 'Dataset not found' });
    }
    res.json({ success: true, data: dataset });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get events for a dataset (paginated)
 */
exports.getDatasetEvents = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const total = await Event.countDocuments({ datasetId: req.params.id });
    const events = await Event.find({ datasetId: req.params.id })
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    res.json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: events,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Delete a dataset and its events
 */
exports.deleteDataset = async (req, res) => {
  try {
    const dataset = await Dataset.findById(req.params.id);
    if (!dataset) {
      return res.status(404).json({ success: false, message: 'Dataset not found' });
    }

    await Event.deleteMany({ datasetId: dataset._id });
    await dataset.deleteOne();

    res.json({ success: true, message: 'Dataset and all related events deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
