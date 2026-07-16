const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["intern", "admin"], default: "intern" },
    domain: {
      type: String,
      enum: ["MERN Stack", "MEAN Stack", "Python Developer"],
      default: "MERN Stack",
    },
    employeeId: { type: String, default: null },
    secretCode: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
