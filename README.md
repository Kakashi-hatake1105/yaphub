# 💬 YapHub — Real-Time Room-Based Chat Platform (React.js + Express.js + Socket.IO)

> A full-stack, low-latency, room-based real-time chat application built with **React.js (Vite + React Router v6)**, **Node.js/Express**, **Socket.IO**, **MongoDB**, and **Cloudinary**. Features room code isolation, live user presence tracking, real-time typing indicators, JWT-authenticated WebSockets, and media file uploads.

---

## 📑 Table of Contents
- [Project Overview](#-project-overview)
- [System Architecture](#-system-architecture)
- [Key Features](#-key-features)
- [Tech Stack & Engineering Decisions](#-tech-stack--engineering-decisions)
- [Data Models & Schema Design](#-data-models--schema-design)
- [Socket.IO & Event Specification](#-socketio--event-specification)
- [REST API Reference](#-rest-api-reference)
- [Engineering Challenges & Technical Solutions](#-engineering-challenges--technical-solutions)
- [Local Setup & Environment Configuration](#-local-setup--environment-configuration)
- [🎤 Interview Master Guide & Talking Points](#-interview-master-guide--talking-points)

---

## 🌟 Project Overview

**YapHub** is designed to provide instant, hassle-free room-based communication. Users can register/login, create private or group rooms with auto-generated 8-character unique room codes (e.g. `ABCD1234`), share the code, and join instant chat sessions with real-time text, emoji pickers, live presence indicators, typing status, and file/image sharing.

### Quick Pitch for Interviews (60-Second Elevator Summary)
> *"YapHub is a full-stack real-time messaging platform built using React.js (Vite) on the frontend and Express.js with Socket.IO and MongoDB on the backend. Key technical highlights include JWT-authenticated WebSocket handshakes, in-memory presence tracking synchronized with MongoDB persistence, React custom hooks (`useSocket`, `useChat`), debounced typing indicators, and stream-based multi-part file uploads to Cloudinary CDN."*

---

## 🏗️ System Architecture

```
                                 ┌─────────────────────────┐
                                 │   Client (ReactJS + Vite)│
                                 │ React Router + Socket.IO│
                                 └────────────┬────────────┘
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      │ HTTP (REST API)        WebSocket (Socket.IO)  │
                      ▼                                               ▼
      ┌─────────────────────────────────────────────────────────────────────┐
      │                         Express Node.js Server                      │
      │  ┌───────────────────────┐               ┌───────────────────────┐  │
      │  │   Auth / Room API     │               │  Socket.IO Gateway    │  │
      │  │  (JWT Middleware)     │               │  (Room Presence Map)  │  │
      │  └───────────┬───────────┘               └───────────┬───────────┘  │
      └──────────────┼───────────────────────────────────────┼──────────────┘
                     │                                       │
                     ▼                                       ▼
      ┌───────────────────────────┐             ┌───────────────────────────┐
      │      Cloudinary CDN       │             │   MongoDB (Mongoose ORM)  │
      │  (Image / File Attachments)│             │ (Users, Rooms, Messages)  │
      └───────────────────────────┘             └───────────────────────────┘
```

---

## ✨ Key Features

1. **Secure Authentication & Identity**:
   - User registration and login using salted password hashing (`bcryptjs`, 10 salt rounds).
   - Stateless **JSON Web Token (JWT)** issued upon auth and attached to all REST headers and WebSocket handshakes.
   - Dynamic avatar initials generator assigning vibrant pastel colors to users (`#00C8D7`, `#845EF7`, etc.).

2. **Room Management**:
   - Create rooms with custom names and auto-generated uppercase 8-character codes (`nanoid`).
   - Join existing rooms seamlessly via room codes.
   - Case-insensitive room code normalization (`ABCD1234` vs `abcd1234`).

3. **Real-Time WebSockets**:
   - Instant bi-directional messaging with sub-millisecond delivery via Socket.IO rooms.
   - Real-time room presence tracking: Live list of online members dynamically updated as users join or leave.
   - Automatic socket disconnect cleanup removing users from room presence maps.

4. **Rich Interactive Chat**:
   - **Typing Indicators**: Live status showing single or multiple typing users with auto-expiry timers (3s debounce).
   - **Emoji Picker**: Integrated native dark-themed emoji picker (`emoji-picker-react`).
   - **File & Media Sharing**: Upload images, PDFs, and documents up to 10MB streamed directly via Multer memory storage into Cloudinary.
   - **Autoscroll & History**: Persistent message loading from MongoDB with smooth autoscrolling to latest messages.

5. **Responsive Dark-Mode Interface**:
   - Sleek glassmorphism dark aesthetic using custom Vanilla CSS Modules.
   - Responsive sidebar drawer for mobile member lists.

---

## 🛠️ Tech Stack & Engineering Decisions

| Layer | Technology | Engineering Rationale |
| :--- | :--- | :--- |
| **Frontend Library** | **React 19 (React.js)** | Built using Vite; fast SPA rendering, state management via React Context & custom hooks (`useSocket`, `useChat`). |
| **Client Routing** | **React Router v6** | Declarative client-side SPA routing (`/`, `/auth/login`, `/auth/register`, `/dashboard`, `/room/:code`). |
| **Frontend Styling** | **Vanilla CSS Modules** | Ensures full control over glassmorphic design system and zero CSS utility overhead or build-time bloat. |
| **Real-Time Engine** | **Socket.IO** | Selected over raw WebSockets (`ws`) for built-in room/channel partitioning, heartbeats, auto-reconnection, and long-polling fallback. |
| **Backend Runtime** | **Node.js & Express** | Event-driven, asynchronous I/O ideal for handling concurrent WebSocket connections and lightweight HTTP routing. |
| **Database** | **MongoDB & Mongoose** | Flexible JSON schema modeling perfect for rapid room creation and un-normalized message payload storage. |
| **Security** | **JWT & BcryptJS** | Stateless authorization token passed across REST and WebSockets; one-way password hashing. |
| **Asset CDN** | **Multer + Cloudinary** | Memory buffer streaming avoids local disk I/O bottlenecks and offloads file delivery to CDN edge servers. |

---

## 🗄️ Data Models & Schema Design

### 1. User Schema (`server/models/User.js`)
```javascript
{
  username: { type: String, required: true, unique: true, minlength: 3, maxlength: 20 },
  password: { type: String, required: true, minlength: 6 }, // Hashed via bcrypt
  avatar: { type: String, default: '' },
  avatarColor: { type: String, default: '#00C8D7' },
  timestamps: true
}
```

### 2. Room Schema (`server/models/Room.js`)
```javascript
{
  name: { type: String, required: true, maxlength: 50 },
  code: { type: String, unique: true, default: () => nanoid(8).toUpperCase() },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  members: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  isPrivate: { type: Boolean, default: false },
  timestamps: true
}
```

### 3. Message Schema (`server/models/Message.js`)
```javascript
{
  room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, default: '' },
  attachment: {
    url: { type: String, default: '' },
    type: { type: String, enum: ['image', 'file', ''], default: '' },
    name: { type: String, default: '' }
  },
  readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  timestamps: true
}
```

---

## ⚡ Socket.IO & Event Specification

### Server Connection Middleware
Authentication is verified on connection handshake via `io.use()`:
```javascript
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  // JWT verification -> attaches socket.user
});
```

### Event Reference Table

| Event Name | Direction | Payload | Description |
| :--- | :--- | :--- | :--- |
| `join-room` | Client ➔ Server | `{ roomCode: string }` | Joins Socket.IO room channel and updates active member map. |
| `leave-room` | Client ➔ Server | `{ roomCode: string }` | Leaves room channel and broadcasts updated member list. |
| `send-message` | Client ➔ Server | `{ roomCode, content, attachment }` | Persists message to MongoDB and broadcasts to room. |
| `typing` | Client ➔ Server | `{ roomCode: string }` | Emits typing notification to other room members. |
| `stop-typing` | Client ➔ Server | `{ roomCode: string }` | Clears typing notification for user. |
| `receive-message` | Server ➔ Client | `Message` object | Delivers new message to all clients in the room. |
| `room-members` | Server ➔ Client | `Member[]` array | Pushes updated list of online members in the room. |
| `user-joined` | Server ➔ Client | `{ username, message }` | System notification when a member joins. |
| `user-left` | Server ➔ Client | `{ username, message }` | System notification when a member leaves. |

---

## 🌐 REST API Reference

### Auth Endpoints
- `POST /api/auth/register` — Register a new account (`username`, `password`) -> Returns User + JWT Token.
- `POST /api/auth/login` — Authenticate user (`username`, `password`) -> Returns User + JWT Token.
- `GET /api/auth/me` — Fetch authenticated user profile (`Bearer <JWT>`).

### Room Endpoints
- `POST /api/rooms` — Create a new chat room (`name`) -> Returns created Room with code.
- `GET /api/rooms/:code` — Fetch room metadata by code.
- `POST /api/rooms/:code/join` — Join a room and add user to room members list.
- `GET /api/rooms/:code/messages` — Fetch recent message history (limit 100).

### Upload Endpoint
- `POST /api/upload` — Upload image/file via `multipart/form-data` (`file`) -> Returns Cloudinary URL & metadata.

---

## 💡 Engineering Challenges & Technical Solutions

### 1. Challenge: Authenticating WebSockets Statelessly
- **Problem**: Traditional HTTP session cookies don't fit decoupled React SPA clients cleanly, and standard Socket.IO requests lack authorization headers by default.
- **Solution**: Implemented socket handshake auth passing `token` inside `socket.handshake.auth`. Built custom `io.use()` async middleware on the server to verify the JWT token before allowing the connection upgrade.

### 2. Challenge: Real-Time Presence & Disconnect Edge Cases
- **Problem**: Users closing tabs or losing connection unexpectedly can leave ghost members in the online member list.
- **Solution**: Maintained an in-memory presence tracking datastructure `Map<roomCode, Map<socketId, UserInfo>>`. Added socket `disconnect` handler to remove the socket ID across all joined room maps and broadcast updated member arrays to remaining clients.

### 3. Challenge: Typing Indicator Spam & Race Conditions
- **Problem**: Triggering socket events on every keystroke causes network flooding.
- **Solution**: Implemented frontend debouncing using React `useRef` timer maps in `useChat`. Typing state auto-expires after 2-3 seconds of inactivity, and explicit `stop-typing` events clear timers immediately when messages are sent.

### 4. Challenge: File Upload Memory Efficiency
- **Problem**: Writing uploaded chat attachments to local disk creates single-point-of-failure disk I/O bottlenecks and doesn't scale across server instances.
- **Solution**: Configured `Multer` to use `memoryStorage()`, keeping buffers in memory temporarily while piping them directly into Cloudinary's `upload_stream`.

---

## 💻 Local Setup & Environment Configuration

### Prerequisites
- **Node.js** v18+ and **npm** v9+
- **MongoDB** (Local instance or MongoDB Atlas cluster)
- *(Optional)* **Cloudinary Account** for file/media storage

### 1. Installation
Clone the repository and install all dependencies:
```bash
# Install root, client, and server dependencies
npm run install:all
```

### 2. Environment Variables

Create `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/yaphub
JWT_SECRET=yaphub_super_secret_jwt_key_2026_dev
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLIENT_URL=http://localhost:3000
```

Create `client/.env.local`:
```env
VITE_API_URL=http://localhost:5000
```

### 3. Running Development Server
Run both client and server concurrently:
```bash
npm run dev
```
- Client (ReactJS / Vite) runs on: `http://localhost:3000`
- Server (ExpressJS) runs on: `http://localhost:5000`

### 4. Production Build & Test
```bash
# Build React frontend
npm run build

# Start Express server
npm start
```

---

## 🎤 Interview Master Guide & Talking Points

Use these curated questions & answers to excel when presenting **YapHub** in technical interviews!

### Q1: How does real-time communication work in YapHub?
> *"YapHub uses Socket.IO for event-driven bi-directional communication between the ReactJS client and Express.js backend. When a user navigates to a room page, the React client establishes a persistent WebSocket connection using a custom `useSocket` hook and emits a `join-room` event with the 8-character room code. The Node.js server subscribes the socket to a Socket.IO room channel (`socket.join(roomCode)`). When a message is sent, the server saves it to MongoDB and broadcasts it to all sockets in that channel via `io.to(roomCode).emit('receive-message', message)` with sub-millisecond latency."*

### Q2: How did you handle authentication for WebSockets?
> *"Because WebSockets bypass standard HTTP middleware, I passed the JWT token inside `socket.handshake.auth.token`. On the server, I attached an `io.use()` connection middleware that decodes the JWT using `jsonwebtoken`. If the token is valid, it retrieves the user from MongoDB and attaches `socket.user`. If invalid, `next(new Error('Authentication required'))` rejects the WebSocket upgrade request immediately."*

### Q3: How would you scale YapHub to handle 100,000 concurrent users across multiple server instances?
> *"Currently, room presence is tracked using an in-memory Node.js `Map`. To scale horizontally across multiple server instances behind a load balancer, I would make three architectural changes:"*
> 1. **Socket.IO Redis Adapter**: Use Redis Pub/Sub so socket events emitted on Server A reach clients connected to Server B.
> 2. **Redis for Live Presence**: Move the active user room map from process memory into Redis Hashes with Key Expiration (TTL) tied to socket heartbeat ping/pongs.
> 3. **Database Sharding**: Partition the MongoDB `Message` collection by `room_id` hash index to distribute write throughput.

### Q4: How do you prevent memory leaks when users navigate between chat rooms in React?
> *"In the `useChat` custom hook, I register socket listeners inside a React `useEffect`. To prevent memory leaks and duplicate message listener registrations when components re-render or unmount, the effect cleanup function explicitly removes handlers using `socket.off('receive-message')` and emits a `leave-room` event so the server removes the user from the room's active presence map."*

### Q5: Why did you choose ReactJS with Vite & ExpressJS over monolithic frameworks?
> *"A decoupled ReactJS (Vite SPA) + ExpressJS architecture provides complete separation of concerns. The React frontend is lightweight, blazingly fast to compile and bundle, and easily hostable on edge CDNs (Vercel/Netlify). The Express backend cleanly handles REST endpoints and Socket.IO WebSocket connections independently, allowing each layer to scale independently."*

---

## 📜 License

Distributed under the MIT License. Built with ❤️ for full-stack engineering excellence.
