const express = require("express");
const User = require("../models/User");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/profile", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.json({
      name: user.name,
      totalHours: user.totalHours,
      streak: user.streak,
      xp: user.xp,
      level: user.level,
      examDate: user.examDate
    });

  } catch (err) {
    res.status(500).send("Server error");
  }
});

// SET EXAM DATE (for the countdown widget)
router.put("/exam-date", auth, async (req, res) => {
  const { examDate } = req.body;

  if (!examDate || Number.isNaN(new Date(examDate).getTime())) {
    return res.status(400).json({ msg: "A valid exam date is required" });
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { examDate: new Date(examDate) },
      { new: true }
    );
    res.json({ examDate: user.examDate });
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;