const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    weekNumber: { type: Number, required: true },
    title: { type: String, required: true },
    deadline: { type: Date, required: true },
    domain: {
      type: String,
      enum: ["MERN Stack", "MEAN Stack", "Python Developer"],
      required: true,
    },
    description: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Assignment", assignmentSchema);
