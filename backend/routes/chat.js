// backend/routes/chat.js
const express = require('express');
const router = express.Router();
const { chatWithGrok } = require('../controllers/chatController');

router.post('/', chatWithGrok);

module.exports = router;