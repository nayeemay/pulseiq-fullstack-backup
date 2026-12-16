const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema(
  {
    datasetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dataset',
      required: true,
      index: true,
    },
    event_id: {
      type: String,
      index: true,
    },
    timestamp: {
      type: Date,
      index: true,
    },
    event_type: {
      type: String,
      index: true,
    },
    user_id: String,
    session_id: String,
    device: String,
    country: String,
    city: String,
    value: Number,
    duration_ms: Number,
    metadata: mongoose.Schema.Types.Mixed,
    // Keep all original fields flexibly
    raw: mongoose.Schema.Types.Mixed,
  },
  { timestamps: true }
);

// Compound index for common queries
EventSchema.index({ datasetId: 1, timestamp: -1 });
EventSchema.index({ datasetId: 1, event_type: 1 });

module.exports = mongoose.model('Event', EventSchema);
