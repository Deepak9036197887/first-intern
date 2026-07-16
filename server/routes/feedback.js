const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const Feedback = require("../models/Feedback");

// POST /api/feedback — Submit feedback
router.post("/", authMiddleware(), async (req, res) => {
  try {
    const { content, receiverId, isGlobal } = req.body;
    if (!content) return res.status(400).json({ message: "Content is required" });

    const feedback = await Feedback.create({
      senderId: req.user.id,
      receiverId: receiverId || null,
      content,
      type: req.user.role,
      isGlobal: isGlobal || false,
    });

    res.status(201).json(feedback);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET /api/feedback/intern/:id — Get feedback for a specific intern
router.get("/intern/:id", authMiddleware(), async (req, res) => {
  try {
    const feedback = await Feedback.find({
      $or: [
        { senderId: req.params.id },
        { receiverId: req.params.id },
        { isGlobal: true },
      ],
    })
      .populate("senderId", "name role")
      .sort({ createdAt: -1 });

    res.json(feedback);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// PUT /api/feedback/:id/response — Admin adds response
router.put("/:id/response", authMiddleware("admin"), async (req, res) => {
  try {
    const { response } = req.body;
    const feedback = await Feedback.findByIdAndUpdate(
      req.params.id,
      { response },
      { new: true }
    );
    res.json(feedback);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
