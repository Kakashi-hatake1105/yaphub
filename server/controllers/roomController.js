const Room = require('../models/Room');
const Message = require('../models/Message');

// @desc    Create a new room
// @route   POST /api/rooms
const createRoom = async (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Room name is required' });
  }
  try {
    const room = await Room.create({
      name: name.trim(),
      createdBy: req.user._id,
      members: [req.user._id],
    });
    await room.populate('createdBy', 'username avatarColor');
    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get room by code
// @route   GET /api/rooms/:code
const getRoomByCode = async (req, res) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() })
      .populate('createdBy', 'username avatarColor')
      .populate('members', 'username avatarColor avatar');

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    res.json(room);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Join a room
// @route   POST /api/rooms/:code/join
const joinRoom = async (req, res) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() });
    if (!room) {
      return res.status(404).json({ message: 'Room not found. Check your code.' });
    }

    // Add user to members if not already
    if (!room.members.includes(req.user._id)) {
      room.members.push(req.user._id);
      await room.save();
    }

    await room.populate('createdBy', 'username avatarColor');
    await room.populate('members', 'username avatarColor avatar');
    res.json(room);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get message history for a room
// @route   GET /api/rooms/:code/messages
const getRoomMessages = async (req, res) => {
  try {
    const room = await Room.findOne({ code: req.params.code.toUpperCase() });
    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }
    const messages = await Message.find({ room: room._id })
      .populate('sender', 'username avatarColor avatar')
      .sort({ createdAt: 1 })
      .limit(100);
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createRoom, getRoomByCode, joinRoom, getRoomMessages };
