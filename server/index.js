require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const connectDB = require('./config/db');
const Message = require('./models/Message');
const Room = require('./models/Room');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

const JWT_SECRET = process.env.JWT_SECRET || 'yaphub_default_jwt_secret_dev_key';

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/rooms', require('./routes/rooms'));
app.use('/api/upload', require('./routes/upload'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', message: 'YapHub server running 🚀' }));

// ─── Socket.IO ───────────────────────────────────────────────────────────────

// Track online users per room: Map<roomCode, Map<socketId, { userId, username, avatarColor, avatar }>>
const roomUsers = new Map();

// Middleware: authenticate socket via JWT
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) return next(new Error('User not found'));
    socket.user = user;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id} (${socket.user.username})`);

  // ── Join Room ──────────────────────────────────────────────────────────────
  socket.on('join-room', async ({ roomCode }) => {
    try {
      if (!roomCode || typeof roomCode !== 'string') return;
      const codeKey = roomCode.toUpperCase();
      const room = await Room.findOne({ code: codeKey });
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      socket.join(codeKey);

      // Track user in room
      if (!roomUsers.has(codeKey)) roomUsers.set(codeKey, new Map());
      roomUsers.get(codeKey).set(socket.id, {
        userId: socket.user._id.toString(),
        username: socket.user.username,
        avatarColor: socket.user.avatarColor,
        avatar: socket.user.avatar,
      });

      // Broadcast updated member list
      const members = Array.from(roomUsers.get(codeKey).values());
      io.to(codeKey).emit('room-members', members);

      // Notify others
      socket.to(codeKey).emit('user-joined', {
        username: socket.user.username,
        message: `${socket.user.username} joined the room`,
      });

      console.log(`👤 ${socket.user.username} joined room ${codeKey}`);
    } catch (err) {
      console.error('join-room error:', err);
    }
  });

  // ── Send Message ───────────────────────────────────────────────────────────
  socket.on('send-message', async ({ roomCode, content, attachment }) => {
    try {
      if (!roomCode || typeof roomCode !== 'string') return;
      const codeKey = roomCode.toUpperCase();
      const room = await Room.findOne({ code: codeKey });
      if (!room) return;

      const message = await Message.create({
        room: room._id,
        sender: socket.user._id,
        content: content || '',
        attachment: attachment || { url: '', type: '', name: '' },
      });

      await message.populate('sender', 'username avatarColor avatar');

      io.to(codeKey).emit('receive-message', message);
    } catch (err) {
      console.error('send-message error:', err);
    }
  });

  // ── Typing Indicators ──────────────────────────────────────────────────────
  socket.on('typing', ({ roomCode }) => {
    if (!roomCode || typeof roomCode !== 'string') return;
    socket.to(roomCode.toUpperCase()).emit('typing', { username: socket.user.username });
  });

  socket.on('stop-typing', ({ roomCode }) => {
    if (!roomCode || typeof roomCode !== 'string') return;
    socket.to(roomCode.toUpperCase()).emit('stop-typing', { username: socket.user.username });
  });

  // ── Leave Room ─────────────────────────────────────────────────────────────
  socket.on('leave-room', ({ roomCode }) => {
    if (!roomCode || typeof roomCode !== 'string') return;
    handleLeaveRoom(socket, roomCode.toUpperCase());
  });

  // ── Disconnect ─────────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`❌ Socket disconnected: ${socket.id} (${socket.user.username})`);
    // Remove from all rooms
    roomUsers.forEach((members, roomCode) => {
      if (members.has(socket.id)) {
        handleLeaveRoom(socket, roomCode);
      }
    });
  });
});

function handleLeaveRoom(socket, roomCode) {
  const codeKey = typeof roomCode === 'string' ? roomCode.toUpperCase() : '';
  if (!codeKey) return;
  socket.leave(codeKey);
  if (roomUsers.has(codeKey)) {
    roomUsers.get(codeKey).delete(socket.id);
    const members = Array.from(roomUsers.get(codeKey).values());
    io.to(codeKey).emit('room-members', members);
    socket.to(codeKey).emit('user-left', {
      username: socket.user.username,
      message: `${socket.user.username} left the room`,
    });
  }
}

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 YapHub server running on http://localhost:${PORT}\n`);
});

