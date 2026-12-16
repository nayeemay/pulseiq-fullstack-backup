/**
 * Clean and normalize event dataset rows
 * Returns both cleaned rows and a detailed cleaning report
 */

function detectType(value) {
  if (value === null || value === undefined || value === '') return 'empty';
  if (!isNaN(value) && value !== '') return 'number';
  if (!isNaN(Date.parse(value)) && isNaN(value)) return 'date';
  if (typeof value === 'boolean' || value === 'true' || value === 'false') return 'boolean';
  return 'string';
}

function cleanDatasetRows(rows) {
  const report = {
    rawRows: rows.length,
    retainedRows: 0,
    droppedMissingId: 0,
    droppedBadTimestamp: 0,
    duplicatesRemoved: 0,
    imputedNumeric: 0,
    clampedNegatives: 0,
    imputedCategoricals: 0,
    perColumnMissing: {},
  };

  if (!rows || rows.length === 0) {
    return { cleanedRows: [], cleaningReport: report, columns: [] };
  }

  // Detect columns from first row
  const allKeys = new Set();
  rows.forEach((r) => Object.keys(r).forEach((k) => allKeys.add(k)));
  const columns = Array.from(allKeys);

  // Initialize missing counts
  columns.forEach((col) => {
    report.perColumnMissing[col] = 0;
  });

  // Normalize column names (lowercase + snake_case-ish)
  const normalizeKey = (k) =>
    k
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '');

  // First pass: normalize keys and count missing
  let normalized = rows.map((row) => {
    const newRow = {};
    columns.forEach((col) => {
      const nKey = normalizeKey(col);
      let val = row[col];
      if (val === null || val === undefined || String(val).trim() === '') {
        report.perColumnMissing[col]++;
        newRow[nKey] = null;
      } else {
        newRow[nKey] = typeof val === 'string' ? val.trim() : val;
      }
    });
    return newRow;
  });

  const normalizedColumns = columns.map(normalizeKey);

  // Drop rows without any kind of ID
  const idCandidates = ['event_id', 'id', 'eventid', 'uuid', 'user_id'];
  const hasIdCol = normalizedColumns.some((c) => idCandidates.includes(c));

  if (hasIdCol) {
    const before = normalized.length;
    normalized = normalized.filter((row) => {
      const hasId = idCandidates.some((c) => row[c] != null && String(row[c]).trim() !== '');
      if (!hasId) report.droppedMissingId++;
      return hasId;
    });
  }

  // Handle timestamps
  const tsCandidates = ['timestamp', 'time', 'datetime', 'date', 'event_time', 'created_at'];
  const tsCol = normalizedColumns.find((c) => tsCandidates.includes(c));

  if (tsCol) {
    const before = normalized.length;
    normalized = normalized.filter((row) => {
      if (row[tsCol] == null) {
        report.droppedBadTimestamp++;
        return false;
      }
      const d = new Date(row[tsCol]);
      if (isNaN(d.getTime())) {
        report.droppedBadTimestamp++;
        return false;
      }
      row[tsCol] = d;
      return true;
    });
  }

  // Remove exact duplicates (based on event_id or full row)
  const seen = new Set();
  const unique = [];
  for (const row of normalized) {
    const key = row.event_id || row.id || JSON.stringify(row);
    if (seen.has(key)) {
      report.duplicatesRemoved++;
      continue;
    }
    seen.add(key);
    unique.push(row);
  }
  normalized = unique;

  // Impute / clean numeric columns
  const numericCandidates = ['value', 'duration_ms', 'amount', 'price', 'quantity', 'score', 'count'];
  numericCandidates.forEach((col) => {
    if (!normalizedColumns.includes(col)) return;

    // Calculate median for imputation
    const nums = normalized
      .map((r) => (r[col] != null ? Number(r[col]) : null))
      .filter((n) => n != null && !isNaN(n));

    if (nums.length === 0) return;
    nums.sort((a, b) => a - b);
    const median = nums[Math.floor(nums.length / 2)];

    normalized.forEach((row) => {
      if (row[col] == null || isNaN(Number(row[col]))) {
        row[col] = median;
        report.imputedNumeric++;
      } else {
        row[col] = Number(row[col]);
        if (row[col] < 0) {
          row[col] = 0;
          report.clampedNegatives++;
        }
      }
    });
  });

  // Impute common categorical columns with mode
  const catCandidates = ['event_type', 'device', 'country', 'city', 'browser', 'os'];
  catCandidates.forEach((col) => {
    if (!normalizedColumns.includes(col)) return;

    const freq = {};
    normalized.forEach((r) => {
      if (r[col] != null) {
        freq[r[col]] = (freq[r[col]] || 0) + 1;
      }
    });
    const mode = Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || 'unknown';

    normalized.forEach((row) => {
      if (row[col] == null || String(row[col]).trim() === '') {
        row[col] = mode;
        report.imputedCategoricals++;
      }
    });
  });

  report.retainedRows = normalized.length;

  // Build column metadata
  const columnMeta = normalizedColumns.map((col) => {
    const values = normalized.map((r) => r[col]).filter((v) => v != null);
    const unique = new Set(values.map(String)).size;
    let type = 'string';
    if (values.length > 0) {
      const sample = values[0];
      if (sample instanceof Date) type = 'date';
      else if (typeof sample === 'number') type = 'number';
      else if (typeof sample === 'boolean') type = 'boolean';
    }
    return {
      name: col,
      type,
      missingCount: report.perColumnMissing[columns.find((c) => normalizeKey(c) === col)] || 0,
      uniqueCount: unique,
    };
  });

  return {
    cleanedRows: normalized,
    cleaningReport: report,
    columns: columnMeta,
  };
}

module.exports = { cleanDatasetRows, detectType };
