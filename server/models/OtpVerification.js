// server/models/OtpVerification.js
// Holds a short-lived OTP for an email address during signup. A signup only
// becomes an Intern document once the record here has `verified: true`.
// Kept separate from the Intern model because the OTP step happens BEFORE
// the account is created (email may not even map to a full signup yet).

const mongoose = require('mongoose')

const otpVerificationSchema = new mongoose.Schema(
  {
    email:      { type: String, required: true, unique: true, lowercase: true, trim: true },
    otp:        { type: String, required: true }, // hashed, never stored in plain text
    otpExpiry:  { type: Date, required: true },
    verified:   { type: Boolean, default: false },
    attempts:   { type: Number, default: 0 },   // failed verify attempts (rate limiting)
    lastSentAt: { type: Date, default: Date.now }, // for resend cooldown
    sendCount:  { type: Number, default: 1 },   // sends within the current window (rate limiting)
  },
  { timestamps: true }
)

module.exports = mongoose.model('OtpVerification', otpVerificationSchema)