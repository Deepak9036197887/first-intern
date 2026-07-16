// server/models/Timeline.js
// CHANGE: added deadline field only

const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
  week:       { type: Number, required: true, min: 1, max: 4 },
  task:       { type: String, required: true, trim: true },
  question:   { type: String, trim: true, default: '' },
  deadline:   { type: Date, default: null },          // ← NEW: deadline field
  domain:     { type: String, required: true, trim: true },
  employeeId: { type: String, required: true, trim: true },
  createdAt:  { type: Date, default: Date.now },
  updatedAt:  { type: Date, default: Date.now },
});

timelineSchema.index({ week: 1, domain: 1 }, { unique: true });

module.exports = mongoose.model('Timeline', timelineSchema);