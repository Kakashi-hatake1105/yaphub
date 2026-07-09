const express = require('express');
const router = express.Router();
const { createRoom, getRoomByCode, joinRoom, getRoomMessages } = require('../controllers/roomController');
const { protect } = require('../middleware/auth');

router.post('/', protect, createRoom);
router.get('/:code', protect, getRoomByCode);
router.post('/:code/join', protect, joinRoom);
router.get('/:code/messages', protect, getRoomMessages);

module.exports = router;
