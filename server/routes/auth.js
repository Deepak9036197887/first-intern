// server/routes/auth.js
// CHANGE: Added domain + employeeId to intern JWT payload (signup + signin)
// Everything else unchanged

const express  = require('express')
const jwt      = require('jsonwebtoken')
const bcrypt   = require('bcryptjs')
const crypto   = require('crypto')
const router   = express.Router()
const Admin    = require('../models/Admin')
const Intern   = require('../models/Intern')
const OtpVerification = require('../models/OtpVerification')
const { sendOtpEmail } = require('../utils/mailer')
const { protect } = require('../middleware/auth')

// ─── OTP helpers ───────────────────────────────────────────────────
const OTP_EXPIRY_MS   = (Number(process.env.OTP_EXPIRY_MINUTES) || 10) * 60 * 1000
const OTP_RESEND_COOLDOWN_MS = 60 * 1000        // min gap between sends
const OTP_MAX_SENDS_PER_WINDOW = 5              // rate limit per 15 min window
const OTP_SEND_WINDOW_MS = 15 * 60 * 1000
const OTP_MAX_VERIFY_ATTEMPTS = 5

// Protocol is optional — mirrors the relaxed check on the client, since a
// URL pasted straight from LinkedIn's own profile box omits "https://".
const LINKEDIN_URL_REGEX = /^(https?:\/\/)?(www\.)?linkedin\.com\/(in|pub|company)\/[a-zA-Z0-9\-_%]+\/?$/i

function generateOtp() {
  return String(crypto.randomInt(100000, 999999)) // 6-digit numeric OTP
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(otp).digest('hex')
}

// ─── Send / Resend OTP ──────────────────────────────────────────────
// Triggered as soon as the user enters a valid, not-already-registered email,
// and again whenever they click "Resend OTP".
async function sendOtpHandler(req, res) {
  try {
    const { email } = req.body
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'A valid email is required' })
    }

    const existingIntern = await Intern.findOne({ email })
    if (existingIntern) {
      return res.status(400).json({ message: 'Email already registered' })
    }

    let record = await OtpVerification.findOne({ email })
    const now = Date.now()

    if (record) {
      // Resend cooldown
      if (now - new Date(record.lastSentAt).getTime() < OTP_RESEND_COOLDOWN_MS) {
        const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - new Date(record.lastSentAt).getTime())) / 1000)
        return res.status(429).json({ message: `Please wait ${waitSec}s before requesting another OTP` })
      }
      // Rate limit within a rolling window
      const withinWindow = now - new Date(record.createdAt).getTime() < OTP_SEND_WINDOW_MS
      if (withinWindow && record.sendCount >= OTP_MAX_SENDS_PER_WINDOW) {
        return res.status(429).json({ message: 'Too many OTP requests. Please try again later.' })
      }
    }

    const otp = generateOtp()
    const otpExpiry = new Date(now + OTP_EXPIRY_MS)

    if (record) {
      record.otp = hashOtp(otp)
      record.otpExpiry = otpExpiry
      record.verified = false
      record.attempts = 0
      record.lastSentAt = new Date(now)
      record.sendCount = (now - new Date(record.createdAt).getTime() < OTP_SEND_WINDOW_MS) ? record.sendCount + 1 : 1
      await record.save()
    } else {
      record = await OtpVerification.create({
        email,
        otp: hashOtp(otp),
        otpExpiry,
        lastSentAt: new Date(now),
      })
    }

    await sendOtpEmail(email, otp)
    res.json({ message: 'OTP sent to your email', expiresInMinutes: OTP_EXPIRY_MS / 60000 })
  } catch (err) {
    console.error('Send OTP error:', err)
    res.status(500).json({ message: 'Failed to send OTP' })
  }
}

router.post('/send-otp', sendOtpHandler)
router.post('/resend-otp', sendOtpHandler)

// ─── Verify OTP ─────────────────────────────────────────────────────
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required' })

    const record = await OtpVerification.findOne({ email })
    if (!record) return res.status(400).json({ message: 'No OTP request found for this email. Please request a new OTP.' })

    if (record.attempts >= OTP_MAX_VERIFY_ATTEMPTS) {
      return res.status(429).json({ message: 'Too many incorrect attempts. Please request a new OTP.' })
    }

    if (new Date(record.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({ message: 'OTP has expired. Please request a new one.' })
    }

    if (record.otp !== hashOtp(String(otp))) {
      record.attempts += 1
      await record.save()
      return res.status(400).json({ message: 'Incorrect OTP. Please try again.' })
    }

    record.verified = true
    record.attempts = 0
    await record.save()

    res.json({ message: 'Email verified successfully', verified: true })
  } catch (err) {
    console.error('Verify OTP error:', err)
    res.status(500).json({ message: 'Failed to verify OTP' })
  }
})

// ─── Intern Signup ────────────────────────────────────────────────
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, domain, employeeId, linkedinUrl } = req.body
    if (!name || !email || !password || !domain || !employeeId || !linkedinUrl) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    const cleanedLinkedinUrl = linkedinUrl.replace(/\s+/g, '')
    if (!LINKEDIN_URL_REGEX.test(cleanedLinkedinUrl)) {
      return res.status(400).json({ message: 'Please enter a valid LinkedIn profile URL' })
    }

    // Email must have been verified via OTP before an account can be created
    const otpRecord = await OtpVerification.findOne({ email })
    if (!otpRecord || !otpRecord.verified) {
      return res.status(400).json({ message: 'Please verify your email with the OTP before signing up' })
    }

    const existing = await Intern.findOne({ email })
    if (existing) return res.status(400).json({ message: 'Email already registered' })

    const hashed = await bcrypt.hash(password, 10)
    const intern = await Intern.create({
      name, email, domain, employeeId,
      password: hashed,
      linkedinUrl: cleanedLinkedinUrl,
      isEmailVerified: true,
      aggregate: 'Not Completed',
    })

    // OTP record no longer needed once the account exists
    await OtpVerification.deleteOne({ email })

    const token = jwt.sign(
      // FIX: added domain and employeeId so timeline route can read req.user.domain
      { id: intern._id, role: 'intern', email: intern.email, name: intern.name, domain: intern.domain, employeeId: intern.employeeId },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    )
    res.status(201).json({ token, user: { id: intern._id, name: intern.name, email: intern.email, role: 'intern', domain: intern.domain, linkedinUrl: intern.linkedinUrl, isEmailVerified: intern.isEmailVerified } })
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