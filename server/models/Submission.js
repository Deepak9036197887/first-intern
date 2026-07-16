const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
  {
    internId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Assignment",
      required: true,
    },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    submittedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["On Time", "Late", "Pending Review"],
      default: "Pending Review",
    },
    adminFeedback: { type: String, default: "" },
    weekNumber: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Submission", submissionSchema);
