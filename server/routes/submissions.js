const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Submission = require("../models/Submission");
const Assignment = require("../models/Assignment");
const authMiddleware = require("../middleware/authMiddleware");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, "../uploads");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    const allowed = [".zip", ".rar", ".tar", ".gz", ".pdf", ".js", ".ts", ".json"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error("Only zip/project files are allowed"));
  },
});

// POST /api/submissions — Upload project
router.post("/", authMiddleware("intern"), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const { assignmentId, weekNumber } = req.body;
    const assignment = await Assignment.findById(assignmentId);

    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }

    const submittedAt = new Date();
    const status =
      submittedAt <= new Date(assignment.deadline) ? "On Time" : "Late";

    // Check for existing submission this week
    const existing = await Submission.findOne({
      internId: req.user.id,
      assignmentId,
    });

    if (existing) {
      // Update existing
      existing.fileUrl = `/uploads/${req.file.filename}`;
      existing.fileName = req.file.originalname;
      existing.submittedAt = submittedAt;
      existing.status = status;
      await existing.save();
      return res.json({ message: "Submission updated", submission: existing });
    }

    const submission = await Submission.create({
      internId: req.user.id,
      assignmentId,
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      submittedAt,
      status,
      weekNumber: parseInt(weekNumber),
    });

    res.status(201).json({ message: "Submitted successfully", submission });
  } catch (err) {
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
});

// GET /api/submissions/:internId — All submissions for an intern
router.get("/:internId", authMiddleware(), async (req, res) => {
  try {
    const submissions = await Submission.find({ internId: req.params.internId })
      .populate("assignmentId")
      .sort({ weekNumber: 1 });
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
