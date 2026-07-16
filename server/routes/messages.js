const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const Message = require("../models/Message");
const User = require("../models/User");

// POST /api/messages — Send a message
router.post("/", authMiddleware(), async (req, res) => {
  try {
    const { receiverId, content, type, roomId } = req.body;
    if (!content || !receiverId || !roomId) {
      return res.status(400).json({ message: "All fields required" });
    }

    const message = await Message.create({
      senderId: req.user.id,
      receiverId,
      content,
      type,
      roomId,
    });

    const populated = await message.populate("senderId", "name role");
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// GET /api/messages/:internId — Fetch thread between intern and their admin
router.get("/:internId", authMiddleware(), async (req, res) => {
  try {
    const internId = req.params.internId;
    const intern = await User.findById(internId);
    if (!intern) return res.status(404).json({ message: "Intern not found" });

    // Find admin for this domain
    const admin = await User.findOne({ role: "admin", domain: intern.domain });
    if (!admin) return res.json([]);

    const roomId = `${internId}_${admin._id}`;

    const messages = await Message.find({ roomId })
      .populate("senderId", "name role")
      .sort({ createdAt: 1 });

    res.json({ messages, roomId, adminId: admin._id });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
