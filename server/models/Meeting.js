// server/models/Meeting.js
// Represents a live/ended video-call session started by an Admin for a specific
// intern domain. Interns only ever see meetings that match their own domain.

const mongoose = require('mongoose')

const meetingSchema = new mongoose.Schema(
  {
    roomId:         { type: String, required: true, unique: true },
    domain:         { type: String, required: true },   // which intern domain is invited
    title:          { type: String, default: 'Live Meeting' },
    hostId:         { type: String, required: true },   // admin _id
    hostName:       { type: String, default: 'Admin' },
    hostEmployeeId: { type: String, required: true },
    status:         { type: String, enum: ['active', 'ended'], default: 'active' },
    startedAt:      { type: Date, default: Date.now },
    endedAt:        { type: Date, default: null },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Meeting', meetingSchema)
