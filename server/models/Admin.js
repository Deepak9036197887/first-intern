const mongoose = require('mongoose');

// Admin = Employee who manages a domain
// Login credentials: employeeId + domain (from database — no separate secret)
const AdminSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true },
  domain:     { type: String, required: true, unique: true },
  name:       { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Admin', AdminSchema);