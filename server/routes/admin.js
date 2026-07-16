// server/routes/admin.js  ← REPLACE your existing file

const express  = require('express')
const path     = require('path')
const fs       = require('fs')
const router   = express.Router()
const Intern   = require('../models/Intern')
const { protect, adminOnly } = require('../middleware/auth')

// ─── GET /api/admin/interns  — all interns for this admin's domain ─
router.get('/interns', protect, adminOnly, async (req, res) => {
  try {
    const interns = await Intern.find({ employeeId: req.user.employeeId })
      .select('-password')
      .sort({ createdAt: -1 })
    res.json(interns)
  } catch (err) {
    console.error('Get interns error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── GET /api/admin/intern/:id  — single intern full detail ───────
router.get('/intern/:id', protect, adminOnly, async (req, res) => {
  try {
    const intern = await Intern.findOne({
      _id:        req.params.id,
      employeeId: req.user.employeeId,   // security: can only see own interns
    }).select('-password')

    if (!intern) return res.status(404).json({ message: 'Intern not found' })
    res.json(intern)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── GET /api/admin/intern/:id/messages  — get Q&A + feedback ─────
router.get('/intern/:id/messages', protect, adminOnly, async (req, res) => {
  try {
    const intern = await Intern.findOne({
      _id: req.params.id, employeeId: req.user.employeeId,
    }).select('name questionFromIntern answerFromAdmin feedback')

    if (!intern) return res.status(404).json({ message: 'Intern not found' })

    // Merge Q&A into one thread
    const qaThread = [
      ...intern.questionFromIntern.map(m => ({ ...m.toObject(), type: 'qa' })),
      ...intern.answerFromAdmin.map(m    => ({ ...m.toObject(), type: 'qa' })),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    const feedbackThread = intern.feedback
      .map(m => ({ ...m.toObject(), type: 'feedback' }))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    res.json({ internName: intern.name, qaThread, feedbackThread })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── POST /api/admin/intern/:id/answer  — admin replies to question
router.post('/intern/:id/answer', protect, adminOnly, async (req, res) => {
  try {
    const { text, questionId, questionText } = req.body
    if (!text?.trim()) return res.status(400).json({ message: 'Answer text is required' })

    const intern = await Intern.findOne({ _id: req.params.id, employeeId: req.user.employeeId })
    if (!intern) return res.status(404).json({ message: 'Intern not found' })

    intern.answerFromAdmin.push({
      text: text.trim(),
      sender: 'admin',
      questionId:   questionId || null,
      questionText: questionText || '',
    })

    // Mark the linked question as answered, if one was selected
    if (questionId) {
      const q = intern.questionFromIntern.id(questionId)
      if (q) q.isAnswered = true
    }

    await intern.save()

    // Re-merge for fresh thread
    const qaThread = [
      ...intern.questionFromIntern.map(m => ({ ...m.toObject(), type: 'qa' })),
      ...intern.answerFromAdmin.map(m    => ({ ...m.toObject(), type: 'qa' })),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    res.json({ message: 'Answer sent', qaThread })
  } catch (err) {
    console.error('Answer error:', err)
    res.status(500).json({ message: 'Failed to send answer' })
  }
})

// ─── POST /api/admin/intern/:id/feedback  — admin sends feedback ──
router.post('/intern/:id/feedback', protect, adminOnly, async (req, res) => {
  try {
    const { text } = req.body
    if (!text?.trim()) return res.status(400).json({ message: 'Feedback text is required' })

    const intern = await Intern.findOneAndUpdate(
      { _id: req.params.id, employeeId: req.user.employeeId },
      { $push: { feedback: { text: text.trim(), sender: 'admin' } } },
      { new: true }
    ).select('-password')

    if (!intern) return res.status(404).json({ message: 'Intern not found' })

    const feedbackThread = intern.feedback
      .map(m => ({ ...m.toObject(), type: 'feedback' }))
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    res.json({ message: 'Feedback sent', feedbackThread })
  } catch (err) {
    console.error('Admin feedback error:', err)
    res.status(500).json({ message: 'Failed to send feedback' })
  }
})

// ─── GET /api/admin/intern/:id/download  — download uploaded file ─
router.get('/intern/:id/download', protect, adminOnly, async (req, res) => {
  try {
    const intern = await Intern.findOne({
      _id: req.params.id, employeeId: req.user.employeeId,
    })
    if (!intern || !intern.uploadFile) {
      return res.status(404).json({ message: 'No file uploaded by this intern' })
    }
    const filePath = path.join(__dirname, '../uploads', intern.uploadFile)
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found on server' })
    }
    res.download(filePath, intern.uploadFile)
  } catch (err) {
    res.status(500).json({ message: 'Download failed' })
  }
})

// ─── GET /api/admin/stats  — dashboard stats ─────────────────────
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const interns = await Intern.find({ employeeId: req.user.employeeId }).select('-password')
    const total     = interns.length
    const completed = interns.filter(i => i.aggregate === 'Completed').length
    const pending   = total - completed

    // Count pending questions (questions with no admin answer yet)
    let pendingQuestions = 0
    interns.forEach(intern => {
      if (intern.questionFromIntern.length > intern.answerFromAdmin.length) {
        pendingQuestions++
      }
    })

    res.json({ total, completed, pending, pendingQuestions, domain: req.user.domain })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router