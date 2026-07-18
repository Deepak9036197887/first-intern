// server/models/Intern.js

const mongoose = require('mongoose')

const messageSchema = new mongoose.Schema({
  text:      { type: String, required: true },
  sender:    { type: String, enum: ['intern', 'admin'], required: true },
  createdAt: { type: Date, default: Date.now },
  // Used on questionFromIntern entries — marks whether admin has replied yet
  isAnswered:   { type: Boolean, default: false },
  // Used on answerFromAdmin entries — links the answer back to its question
  questionId:   { type: mongoose.Schema.Types.ObjectId, default: null },
  questionText: { type: String, default: '' },
})

const submissionSchema = new mongoose.Schema({
  week:         { type: Number, required: true },
  fileName:     { type: String },
  originalName: { type: String },
  fileUrl:      { type: String },
  submittedAt:  { type: Date, default: Date.now },
  status:       { type: String, default: 'Submitted' },
  hoursSpent:   { type: Number, default: 0 },
  deadline:     { type: Date },
})

const internSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  email:       { type: String, required: true, unique: true },
  password:    { type: String, required: true },
  domain:      { type: String, required: true },
  employeeId:  { type: String, required: true },
  username:    { type: String },
  // LinkedIn Profile URL — mandatory at signup, validated on both client & server
  linkedinUrl: { type: String, required: true },
  // Email is verified via OTP before the account is ever created, so this is
  // always true for accounts created through the new signup flow.
  isEmailVerified: { type: Boolean, default: false },
  aggregate:   { type: String, default: 'Not Completed' },
  uploadFile:  { type: String, default: '' },
  uploadedAt:  { type: Date },
  week:        { type: Number, default: 1 },
  currentWeek: { type: Number, default: 1 },

  // Per-week submissions — updated on each file upload
  submissions: { type: [submissionSchema], default: [] },

  // Q&A + Feedback
  questionFromIntern: { type: [messageSchema], default: [] },
  answerFromAdmin:    { type: [messageSchema], default: [] },
  feedback:           { type: [messageSchema], default: [] },
}, { timestamps: true })

module.exports = mongoose.model('Intern', internSchema)