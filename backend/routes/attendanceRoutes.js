const express = require("express");
const router = express.Router();
const Attendance = require("../models/Attendance");
const auth = require("../middleware/auth"); // ✅ JWT middleware

// 👉 Mark attendance (Present/Absent)
router.post("/", auth, async (req, res) => {
  try {
    const userId = req.user.id; // ✅ Token se aa raha hai
    const { status } = req.body;
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    // Check if already marked
    let existing = await Attendance.findOne({ userId, date: today });
    if (existing) {
      return res.status(400).json({ message: "Attendance already marked today" });
    }

    // Save record
    const record = new Attendance({ userId, date: today, status });
    await record.save();

    // Summary calculate
    const total = await Attendance.countDocuments({ userId });
    const present = await Attendance.countDocuments({ userId, status: "Present" });
    const absent = await Attendance.countDocuments({ userId, status: "Absent" });

    res.json({ record, summary: { total, present, absent } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to mark attendance" });
  }
});

// 👉 Get all attendance + summary
router.get("/", auth, async (req, res) => {
  try {
    const userId = req.user.id; // ✅ Token se aa raha hai
    const records = await Attendance.find({ userId }).sort({ date: -1 });

    const total = await Attendance.countDocuments({ userId });
    const present = await Attendance.countDocuments({ userId, status: "Present" });
    const absent = await Attendance.countDocuments({ userId, status: "Absent" });

    res.json({ records, summary: { total, present, absent } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch attendance" });
  }
});

module.exports = router;
