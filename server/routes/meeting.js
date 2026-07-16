// server/routes/meeting.js
// REST endpoints for the video-call feature. Real-time signaling (WebRTC
// offer/answer/ICE relay) happens over Socket.IO in index.js — these routes
// only manage meeting lifecycle (create / end / lookup) and enforce
// domain-based authorization so only interns of the invited domain can join.

const express  = require('express')
const crypto   = require('crypto')
const router   = express.Router()
const Meeting  = require('../models/Meeting')
const { protect, adminOnly } = require('../middleware/auth')

// ─── POST /api/meeting/create — Admin starts a meeting for their domain ───
router.post('/create', protect, adminOnly, async (req, res) => {
  try {
    const domain = req.user.domain
    if (!domain) return res.status(400).json({ message: 'Admin domain not found on token' })

    const title = (req.body?.title || '').trim() || `${domain} Team Meeting`

    // End any previous active meeting for this domain before starting a new one
    await Meeting.updateMany(
      { domain, status: 'active' },
      { status: 'ended', endedAt: new Date() }
    )

    const roomId = crypto.randomUUID()
    const meeting = await Meeting.create({
      roomId,
      domain,
      title,
      hostId: req.user.id,
      hostName: req.user.name || 'Admin',
      hostEmployeeId: req.user.employeeId,
      status: 'active',
    })

    // Notify every connected intern in this domain that a meeting has started
    const io = req.app.get('io')
    if (io) {
      io.to(`domain:${domain}`).emit('meeting:invite', {
        roomId: meeting.roomId,
        domain: meeting.domain,
        title: meeting.title,
        hostName: meeting.hostName,
        startedAt: meeting.startedAt,
      })
    }

    res.status(201).json({ meeting })
  } catch (err) {
    console.error('Create meeting error:', err)
    res.status(500).json({ message: 'Failed to create meeting' })
  }
})

// ─── POST /api/meeting/:roomId/end — Admin (host) ends the meeting ────────
router.post('/:roomId/end', protect, adminOnly, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId })
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' })
    if (meeting.hostEmployeeId !== req.user.employeeId) {
      return res.status(403).json({ message: 'Only the host can end this meeting' })
    }

    meeting.status = 'ended'
    meeting.endedAt = new Date()
    await meeting.save()

    const io = req.app.get('io')
    if (io) {
      io.to(`video:${meeting.roomId}`).emit('meeting:ended', { roomId: meeting.roomId })
      io.to(`domain:${meeting.domain}`).emit('meeting:cancelled', { roomId: meeting.roomId })
    }

    res.json({ message: 'Meeting ended', meeting })
  } catch (err) {
    console.error('End meeting error:', err)
    res.status(500).json({ message: 'Failed to end meeting' })
  }
})

// ─── GET /api/meeting/active — current active meeting relevant to this user ─
router.get('/active', protect, async (req, res) => {
  try {
    let meeting = null
    if (req.user.role === 'admin') {
      meeting = await Meeting.findOne({ hostEmployeeId: req.user.employeeId, status: 'active' })
    } else {
      if (!req.user.domain) return res.json({ meeting: null })
      meeting = await Meeting.findOne({ domain: req.user.domain, status: 'active' })
    }
    res.json({ meeting })
  } catch (err) {
    console.error('Get active meeting error:', err)
    res.status(500).json({ message: 'Failed to fetch active meeting' })
  }
})

// ─── GET /api/meeting/:roomId — details, with domain/host authorization ───
router.get('/:roomId', protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId })
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' })

    const isHost   = req.user.role === 'admin' && meeting.hostEmployeeId === req.user.employeeId
    const isInvited = req.user.role === 'intern' && meeting.domain === req.user.domain
    if (!isHost && !isInvited) {
      return res.status(403).json({ message: 'You are not invited to this meeting' })
    }

    res.json({ meeting })
  } catch (err) {
    console.error('Get meeting error:', err)
    res.status(500).json({ message: 'Failed to fetch meeting' })
  }
})

module.exports = router
