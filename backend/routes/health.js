const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'PulseIQ Backend is healthy',
    port: process.env.PORT || 5002,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
