const express = require("express");
const Topic = require("../models/Topic");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

const SECTIONS = ["QA", "VARC", "DILR"];

// A reasonable default topic list per section — seeded once per user,
// not hardcoded forever: users can still add their own on top of this.
const DEFAULT_TOPICS = {
  QA: ["Number Systems", "Algebra", "Arithmetic", "Geometry & Mensuration", "Modern Math (P&C, Probability)"],
  VARC: ["Reading Comprehension", "Para-jumbles & Summary", "Vocabulary & Verbal Reasoning"],
  DILR: ["Data Interpretation (Tables & Charts)", "Logical Reasoning (Games & Tournaments)", "Data Sufficiency", "Puzzles & Arrangements"],
};

// SEED — idempotent. Only inserts topics the user doesn't already have.
router.post("/seed", auth, async (req, res) => {
  try {
    const existing = await Topic.find({ userId: req.user.id });
    const existingKeys = new Set(existing.map((t) => `${t.section}::${t.name}`));

    const toInsert = [];
    for (const section of SECTIONS) {
      for (const name of DEFAULT_TOPICS[section]) {
        const key = `${section}::${name}`;
        if (!existingKeys.has(key)) {
          toInsert.push({ userId: req.user.id, section, name });
        }
      }
    }

    if (toInsert.length > 0) {
      await Topic.insertMany(toInsert);
    }

    const topics = await Topic.find({ userId: req.user.id }).sort({ section: 1, name: 1 });
    res.json(topics);
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

// LIST
router.get("/", auth, async (req, res) => {
  try {
    const topics = await Topic.find({ userId: req.user.id }).sort({ section: 1, name: 1 });
    res.json(topics);
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

// ADD a custom topic
router.post("/", auth, async (req, res) => {
  const { section, name } = req.body;

  if (!SECTIONS.includes(section)) {
    return res.status(400).json({ msg: "Section must be QA, VARC, or DILR" });
  }
  if (!name || !name.trim()) {
    return res.status(400).json({ msg: "Topic name is required" });
  }

  try {
    const topic = new Topic({ userId: req.user.id, section, name: name.trim() });
    await topic.save();
    res.status(201).json(topic);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ msg: "You already have a topic with this name in this section" });
    }
    res.status(500).json({ msg: "Server error" });
  }
});

// UPDATE mastery level
router.put("/:id", auth, async (req, res) => {
  const { mastery } = req.body;

  if (!["not_started", "learning", "mastered"].includes(mastery)) {
    return res.status(400).json({ msg: "Invalid mastery level" });
  }

  try {
    const topic = await Topic.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { mastery },
      { new: true }
    );
    if (!topic) return res.status(404).json({ msg: "Topic not found" });
    res.json(topic);
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

// DELETE
router.delete("/:id", auth, async (req, res) => {
  try {
    const result = await Topic.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!result) return res.status(404).json({ msg: "Topic not found" });
    res.json({ msg: "Topic deleted" });
  } catch (err) {
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
