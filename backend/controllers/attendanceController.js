// backend/controllers/attendanceController.js
const Attendance = require("../models/Attendance");

const startOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const endOfDay = (d = new Date()) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};

// ✅ POST /api/attendance/mark
exports.markAttendance = async (req, res) => {
  try {
    const userId = req.user.id; // auth middleware se aata hai
    const { status } = req.body; // frontend se Present / Absent aayega

    // check if already marked today
    const already = await Attendance.findOne({
      userId,
      date: { $gte: startOfDay(), $lte: endOfDay() },
    });

    if (already) {
      return res.status(400).json({ message: "⚠️ Attendance already marked today!" });
    }

    const now = new Date();
    const today = now.toISOString().split("T")[0]; // YYYY-MM-DD

    const record = await Attendance.create({
      userId,
      date: today,
      status,
    });

    return res.status(201).json({ message: "✅ Attendance marked successfully!", record });
  } catch (err) {
    console.error("markAttendance error:", err);
    return res.status(500).json({ message: "❌ Server error" });
  }
};

// ✅ GET /api/attendance
exports.getAttendance = async (req, res) => {
  try {
    const userId = req.user.id;
    const records = await Attendance.find({ userId }).sort({ date: -1 });
    return res.json(records);
  } catch (err) {
    console.error("getAttendance error:", err);
    return res.status(500).json({ message: "❌ Server error" });
  }
};

// ✅ GET /api/attendance/summary?month=YYYY-MM
exports.getSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    let from = startOfDay(new Date());
    from.setDate(1); // first of current month
    let to = endOfDay(new Date());

    // optional month filter: YYYY-MM
    if (req.query.month) {
      const [y, m] = req.query.month.split("-").map(Number);
      from = startOfDay(new Date(y, m - 1, 1));
      to = endOfDay(new Date(y, m, 0));
    }

    const records = await Attendance.find({
      userId,
      date: { $gte: from.toISOString().split("T")[0], $lte: to.toISOString().split("T")[0] },
    });

    const present = records.filter(r => r.status === "Present").length;
    const total = records.length;
    const absent = total - present;

    return res.json({ total, present, absent });
  } catch (err) {
    console.error("getSummary error:", err);
    return res.status(500).json({ message: "❌ Server error" });
  }
};
