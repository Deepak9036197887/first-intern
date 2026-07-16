// server/index.js — main server entry point (this is what `npm start` / `npm run dev` runs)
//
// CONSOLIDATION NOTE: this project previously had two competing entry files
// (index.js and server.js) with different route sets and different Socket.IO
// event names, but only index.js was ever actually started (see package.json).
// That meant Socket.IO was never initialized in the file that really runs,
// so no real-time feature (chat or the new video calling feature) could work.
// server.js has been removed and everything it did — Socket.IO server, CORS,
// static /uploads — is folded into this single file. No existing HTTP route
// or behavior has been changed, only added to.

require('dotenv').config()
const express  = require('express')
const cors     = require('cors')
const path     = require('path')
const mongoose = require('mongoose')
const http     = require('http')
const { Server } = require('socket.io')
const jwt      = require('jsonwebtoken')

const authRoutes    = require('./routes/auth')
const internRoutes  = require('./routes/intern')
const adminRoutes   = require('./routes/admin')
const timelineRoutes = require('./routes/timeline')
const meetingRoutes = require('./routes/meeting')

const app  = express()
const PORT = process.env.PORT || 5000

const ALLOWED_ORIGINS = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175']

// ─── Middleware ───────────────────────────────────────────────────
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// ─── Routes ──────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes)
app.use('/api/intern',   internRoutes)
app.use('/api/admin',    adminRoutes)
app.use('/api/timeline', timelineRoutes)
app.use('/api/meeting',  meetingRoutes)

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }))

// ─── HTTP + Socket.IO server ───────────────────────────────────────
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true,
  },
})
app.set('io', io) // so REST routes (e.g. meeting.js) can emit socket events

// ─── Socket authentication ─────────────────────────────────────────
// Every socket connection must present a valid JWT (same token used for the
// REST API). Anonymous sockets are rejected outright.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('Authentication required'))
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    socket.user = {
      id:         decoded.id || decoded._id,
      role:       decoded.role || 'intern',
      employeeId: decoded.employeeId || null,
      domain:     decoded.domain || null,
      name:       decoded.name || 'User',
    }
    next()
  } catch (err) {
    next(new Error('Invalid or expired token'))
  }
})

// In-memory registry of who is currently inside each video call room.
// Map<roomId, Map<socketId, { id, name, role, camOn, micOn }>>
const videoRooms = new Map()

function getRoomMap(roomId) {
  if (!videoRooms.has(roomId)) videoRooms.set(roomId, new Map())
  return videoRooms.get(roomId)
}

function leaveVideoRoom(socket, roomId) {
  const room = videoRooms.get(roomId)
  if (!room) return
  room.delete(socket.id)
  socket.leave(`video:${roomId}`)
  socket.to(`video:${roomId}`).emit('video:participant-left', { socketId: socket.id })
  if (room.size === 0) videoRooms.delete(roomId)
}

io.on('connection', (socket) => {
  // Every intern automatically listens for meeting invites for their own
  // domain; admins don't need this since they create the invites.
  if (socket.user.role === 'intern' && socket.user.domain) {
    socket.join(`domain:${socket.user.domain}`)
  }

  // ── Existing Question Box chat (per-intern room) ─────────────────
  socket.on('join-room', (roomId) => {
    if (roomId) socket.join(roomId)
  })
  socket.on('send-message', (data) => {
    if (data?.internId) io.to(data.internId).emit('receive-message', data)
  })

  // ── WebRTC video-call signaling ───────────────────────────────────
  socket.on('video:join', ({ roomId }) => {
    if (!roomId) return
    const room = getRoomMap(roomId)

    // Send the newly-joined socket the list of people already in the room
    const existing = Array.from(room.entries()).map(([socketId, info]) => ({ socketId, ...info }))
    socket.emit('video:existing-participants', existing)

    room.set(socket.id, {
      id: socket.user.id,
      name: socket.user.name,
      role: socket.user.role,
      camOn: true,
      micOn: true,
    })
    socket.join(`video:${roomId}`)

    socket.to(`video:${roomId}`).emit('video:participant-joined', {
      socketId: socket.id,
      id: socket.user.id,
      name: socket.user.name,
      role: socket.user.role,
      camOn: true,
      micOn: true,
    })
  })

  // Relay WebRTC SDP offers/answers and ICE candidates directly to the
  // intended peer only (mesh topology — each pair negotiates its own link).
  socket.on('video:signal', ({ to, description, candidate }) => {
    if (!to) return
    io.to(to).emit('video:signal', {
      fromSocketId: socket.id,
      description,
      candidate,
    })
  })

  socket.on('video:media-state', ({ roomId, camOn, micOn }) => {
    const room = videoRooms.get(roomId)
    if (!room || !room.has(socket.id)) return
    const info = room.get(socket.id)
    if (typeof camOn === 'boolean') info.camOn = camOn
    if (typeof micOn === 'boolean') info.micOn = micOn
    room.set(socket.id, info)
    socket.to(`video:${roomId}`).emit('video:participant-media', { socketId: socket.id, camOn: info.camOn, micOn: info.micOn })
  })

  socket.on('video:leave', ({ roomId }) => {
    if (roomId) leaveVideoRoom(socket, roomId)
  })

  socket.on('disconnect', () => {
    for (const roomId of videoRooms.keys()) {
      if (videoRooms.get(roomId)?.has(socket.id)) leaveVideoRoom(socket, roomId)
    }
  })
})

// ─── MongoDB + Start ─────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB')
    server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`))
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message)
    process.exit(1)
  })
