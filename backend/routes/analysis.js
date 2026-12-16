const express = require('express');
const router = express.Router();
const { getAnalysis } = require('../controllers/analysisController');

router.get('/:datasetId', getAnalysis);

module.exports = router;
