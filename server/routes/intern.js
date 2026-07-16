// server/routes/intern.js

const express  = require('express')
const multer   = require('multer')
const path     = require('path')
const fs       = require('fs')
const router   = express.Router()
const Intern   = require('../models/Intern')
const { protect, internOnly } = require('../middleware/auth')

// ─── Multer setup ────────────────────────────────────────────────
const uploadDir = path.join(__dirname, '../uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename:    (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9)
    cb(null, unique + path.extname(file.originalname))
  },
})
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } })

// ─── GET  /api/intern/me  — intern's own full data ───────────────
router.get('/me', protect, internOnly, async (req, res) => {
  try {
    const intern = await Intern.findById(req.user.id).select('-password')
    if (!intern) return res.status(404).json({ message: 'Intern not found' })
    res.json(intern)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── POST /api/intern/upload  — file upload (per-week tracking) ──
router.post('/upload', protect, internOnly, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' })

    const intern = await Intern.findById(req.user.id)
    if (!intern) return res.status(404).json({ message: 'Intern not found' })

    // Determine which week this submission belongs to
    // Use the next incomplete week (1→2→3→4)
    const completedWeeks = (intern.submissions || []).map(s => s.week)
    let nextWeek = 1
    for (let w = 1; w <= 4; w++) {
      if (!completedWeeks.includes(w)) { nextWeek = w; break }
    }
    // If all 4 done, still allow re-upload for week 4
    if (completedWeeks.length >= 4) nextWeek = 4

    const newSubmission = {
      week:         nextWeek,
      fileName:     req.file.filename,
      originalName: req.file.originalname,
      fileUrl:      `/uploads/${req.file.filename}`,
      submittedAt:  new Date(),
      status:       'Submitted',
    }

    // Remove any existing submission for this week and add new one
    const updatedSubmissions = (intern.submissions || []).filter(s => s.week !== nextWeek)
    updatedSubmissions.push(newSubmission)

    // Determine aggregate status
    const completedAfter = updatedSubmissions.map(s => s.week)
    const allDone = [1,2,3,4].every(w => completedAfter.includes(w))

    intern.submissions  = updatedSubmissions
    intern.uploadFile   = req.file.filename
    intern.uploadedAt   = new Date()
    intern.currentWeek  = Math.min(nextWeek + 1, 4)
    intern.aggregate    = allDone ? 'Completed' : 'In Progress'
    await intern.save()

    res.json({ message: 'File uploaded successfully', intern, fileName: req.file.filename, week: nextWeek })
  } catch (err) {
    console.error('Upload error:', err)
    res.status(500).json({ message: 'Upload failed. Please try again.' })
  }
})

// ─── POST /api/intern/question  — intern sends question to admin ─
router.post('/question', protect, internOnly, async (req, res) => {
  try {
    const { text } = req.body
    if (!text?.trim()) return res.status(400).json({ message: 'Question text is required' })

    const intern = await Intern.findByIdAndUpdate(
      req.user.id,
      { $push: { questionFromIntern: { text: text.trim(), sender: 'intern' } } },
      { new: true }
    ).select('-password')

    res.json({ message: 'Question sent', questions: intern.questionFromIntern })
  } catch (err) {
    console.error('Question error:', err)
    res.status(500).json({ message: 'Failed to send question' })
  }
})

// ─── GET  /api/intern/messages  — get all messages for intern ────
router.get('/messages', protect, internOnly, async (req, res) => {
  try {
    const intern = await Intern.findById(req.user.id)
      .select('questionFromIntern answerFromAdmin feedback')
    if (!intern) return res.status(404).json({ message: 'Intern not found' })

    const thread = [
      ...intern.questionFromIntern.map(m => ({ ...m.toObject(), type: 'qa' })),
      ...intern.answerFromAdmin.map(m   => ({ ...m.toObject(), type: 'qa' })),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    const feedbackThread = [
      ...intern.feedback.map(m => ({ ...m.toObject(), type: 'feedback' })),
    ].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))

    res.json({ thread, feedbackThread })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── POST /api/intern/feedback  — intern sends feedback ──────────
router.post('/feedback', protect, internOnly, async (req, res) => {
  try {
    const { text } = req.body
    if (!text?.trim()) return res.status(400).json({ message: 'Feedback text is required' })

    const intern = await Intern.findByIdAndUpdate(
      req.user.id,
      { $push: { feedback: { text: text.trim(), sender: 'intern' } } },
      { new: true }
    ).select('-password')

    res.json({ message: 'Feedback sent', feedback: intern.feedback })
  } catch (err) {
    console.error('Feedback error:', err)
    res.status(500).json({ message: 'Failed to send feedback' })
  }
})

module.exports = router