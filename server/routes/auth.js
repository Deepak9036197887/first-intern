// server/routes/auth.js
// CHANGE: Added domain + employeeId to intern JWT payload (signup + signin)
// Everything else unchanged

const express  = require('express')
const jwt      = require('jsonwebtoken')
const bcrypt   = require('bcryptjs')
const router   = express.Router()
const Admin    = require('../models/Admin')
const Intern   = require('../models/Intern')
const { protect } = require('../middleware/auth')

// ─── Intern Signup ────────────────────────────────────────────────
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, domain, employeeId } = req.body
    if (!name || !email || !password || !domain || !employeeId) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    const existing = await Intern.findOne({ email })
    if (existing) return res.status(400).json({ message: 'Email already registered' })

    const hashed = await bcrypt.hash(password, 10)
    const intern = await Intern.create({
      name, email, domain, employeeId,
      password: hashed,
      aggregate: 'Not Completed',
    })

    const token = jwt.sign(
      // FIX: added domain and employeeId so timeline route can read req.user.domain
      { id: intern._id, role: 'intern', email: intern.email, name: intern.name, domain: intern.domain, employeeId: intern.employeeId },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )
    res.status(201).json({ token, user: { id: intern._id, name: intern.name, email: intern.email, role: 'intern', domain: intern.domain } })
  } catch (err) {
    console.error('Signup error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── Intern Signin ────────────────────────────────────────────────
router.post('/signin', async (req, res) => {
  try {
    const { email, password } = req.body
    const intern = await Intern.findOne({ email })
    if (!intern) return res.status(401).json({ message: 'Invalid credentials' })

    const valid = await bcrypt.compare(password, intern.password)
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' })

    const token = jwt.sign(
      // FIX: added domain and employeeId so timeline route can read req.user.domain
      { id: intern._id, role: 'intern', email: intern.email, name: intern.name, domain: intern.domain, employeeId: intern.employeeId },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )
    res.json({ token, user: { id: intern._id, name: intern.name, email: intern.email, role: 'intern', domain: intern.domain } })
  } catch (err) {
    console.error('Signin error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── Admin / Employee Login — UNCHANGED ──────────────────────────
router.post('/admin-login', async (req, res) => {
  try {
    const { employeeId, domain } = req.body
    if (!employeeId || !domain) {
      return res.status(400).json({ message: 'Employee ID and Domain are required' })
    }

    const admin = await Admin.findOne({ employeeId, domain })
    if (!admin) {
      return res.status(401).json({ message: 'Login failed. Check Employee ID and Domain.' })
    }

    const token = jwt.sign(
      { id: admin._id, role: 'admin', employeeId: admin.employeeId, domain: admin.domain, email: admin.email || '', name: admin.name || '' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )

    res.json({
      token,
      user: { id: admin._id, role: 'admin', employeeId: admin.employeeId, domain: admin.domain, email: admin.email || '', name: admin.name || '' },
    })
  } catch (err) {
    console.error('Admin login error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ─── GET /api/auth/me — UNCHANGED ────────────────────────────────
router.get('/me', protect, async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      const admin = await Admin.findById(req.user.id).select('-password')
      return res.json({ ...admin?.toObject(), role: 'admin' })
    } else {
      const intern = await Intern.findById(req.user.id).select('-password')
      return res.json({ ...intern?.toObject(), role: 'intern' })
    }
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router