// server/routes/timeline.js
// CHANGES: 
//   1. GET / — now also tries req.user.domain fallback to fix intern not seeing tasks
//   2. POST / — now saves deadline field
//   3. DELETE unchanged

const express  = require('express');
const router   = express.Router();
const Timeline = require('../models/Timeline');
const jwt      = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer '))
      return res.status(401).json({ message: 'No token provided. Please login.' });
    const token   = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'internhub_secret');
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token. Please login again.' });
  }
};

// ── GET /api/timeline  (Intern: get tasks for their domain) ──────────────────
router.get('/', authMiddleware, async (req, res) => {
  try {
    // FIX: use req.user.domain — make sure intern JWT contains domain
    const domain = req.user.domain;
    if (!domain) return res.status(400).json({ message: 'Domain not found in token. Please re-login.' });

    const weeks = await Timeline.find({ domain }).sort({ week: 1 });
    res.json({ weeks });
  } catch (err) {
    console.error('Timeline fetch error:', err);
    res.status(500).json({ message: 'Failed to fetch timeline' });
  }
});

// ── GET /api/timeline/admin  (Admin: get tasks they set) ─────────────────────
router.get('/admin', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    const weeks = await Timeline.find({ employeeId: req.user.employeeId }).sort({ week: 1 });
    res.json({ weeks });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch timeline' });
  }
});

// ── POST /api/timeline  (Admin: set/update a week task) ──────────────────────
// CHANGE: now saves deadline
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });

    const { week, task, question, deadline } = req.body;
    if (!week || !task) return res.status(400).json({ message: 'Week and task are required' });

    const entry = await Timeline.findOneAndUpdate(
      { week, domain: req.user.domain },
      {
        week,
        task:       task.trim(),
        question:   (question || '').trim(),
        deadline:   deadline ? new Date(deadline) : null,   // ← NEW
        domain:     req.user.domain,
        employeeId: req.user.employeeId,
        updatedAt:  new Date(),
      },
      { upsert: true, new: true }
    );

    res.json({ message: 'Timeline updated', entry });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to save timeline' });
  }
});

// ── DELETE /api/timeline/:week  (Admin: clear a week) — UNCHANGED ─────────
router.delete('/:week', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin only' });
    await Timeline.deleteOne({ week: req.params.week, domain: req.user.domain });
    res.json({ message: 'Week cleared' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete' });
  }
});

module.exports = router;