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

// Track online users per room: Map<roomCode, Map<socketId, { userId, username, avatarColor }>>
const roomUsers = new Map();

// Middleware: authenticate socket via JWT
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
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
      const room = await Room.findOne({ code: roomCode.toUpperCase() });
      if (!room) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      socket.join(roomCode);

      // Track user in room
      if (!roomUsers.has(roomCode)) roomUsers.set(roomCode, new Map());
      roomUsers.get(roomCode).set(socket.id, {
        userId: socket.user._id.toString(),
        username: socket.user.username,
        avatarColor: socket.user.avatarColor,
        avatar: socket.user.avatar,
      });

      // Broadcast updated member list
      const members = Array.from(roomUsers.get(roomCode).values());
      io.to(roomCode).emit('room-members', members);

      // Notify others
      socket.to(roomCode).emit('user-joined', {
        username: socket.user.username,
        message: `${socket.user.username} joined the room`,
      });

      console.log(`👤 ${socket.user.username} joined room ${roomCode}`);
    } catch (err) {
      console.error('join-room error:', err);
    }
  });

  // ── Send Message ───────────────────────────────────────────────────────────
  socket.on('send-message', async ({ roomCode, content, attachment }) => {
    try {
      const room = await Room.findOne({ code: roomCode.toUpperCase() });
      if (!room) return;

      const message = await Message.create({
        room: room._id,
        sender: socket.user._id,
        content: content || '',
        attachment: attachment || { url: '', type: '', name: '' },
      });

      await message.populate('sender', 'username avatarColor avatar');

      io.to(roomCode).emit('receive-message', message);
    } catch (err) {
      console.error('send-message error:', err);
    }
  });

  // ── Typing Indicators ──────────────────────────────────────────────────────
  socket.on('typing', ({ roomCode }) => {
    socket.to(roomCode).emit('typing', { username: socket.user.username });
  });

  socket.on('stop-typing', ({ roomCode }) => {
    socket.to(roomCode).emit('stop-typing', { username: socket.user.username });
  });

  // ── Leave Room ─────────────────────────────────────────────────────────────
  socket.on('leave-room', ({ roomCode }) => {
    handleLeaveRoom(socket, roomCode);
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
  socket.leave(roomCode);
  if (roomUsers.has(roomCode)) {
    roomUsers.get(roomCode).delete(socket.id);
    const members = Array.from(roomUsers.get(roomCode).values());
    io.to(roomCode).emit('room-members', members);
    socket.to(roomCode).emit('user-left', {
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
