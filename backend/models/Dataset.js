const mongoose = require('mongoose');

const DatasetSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    originalFilename: String,
    description: String,
    rowCount: {
      type: Number,
      default: 0,
    },
    columnCount: {
      type: Number,
      default: 0,
    },
    columns: [
      {
        name: String,
        type: { type: String }, // string, number, date, boolean
        missingCount: { type: Number, default: 0 },
        uniqueCount: { type: Number, default: 0 },
      },
    ],
    cleaningReport: {
      rawRows: Number,
      retainedRows: Number,
      droppedMissingId: Number,
      droppedBadTimestamp: Number,
      duplicatesRemoved: Number,
      imputedNumeric: Number,
      clampedNegatives: Number,
      imputedCategoricals: Number,
      perColumnMissing: mongoose.Schema.Types.Mixed,
    },
    status: {
      type: String,
      enum: ['processing', 'ready', 'error'],
      default: 'processing',
    },
    errorMessage: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Dataset', DatasetSchema);
