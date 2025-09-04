// backend/routes/runningRoutes.js
const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const RunningSession = require("../models/RunningSession");
const WaterLog = require("../models/WaterLog");

// --- helpers ---
const calcCalories = (type, durationMin, distanceKm = 0) => {
  // VERY simple approximations, good enough for a tracker
  const perMin = { Run: 10, Cycling: 8, "Jump Rope": 12, HIIT: 13 };
  if (type === "Run" && distanceKm > 0) {
    // ~60–70 kcal per km; pick 62
    return Math.round(distanceKm * 62);
  }
  const base = perMin[type] || 9;
  return Math.round(base * durationMin);
};

const calcPace = (durationMin, distanceKm) => {
  if (!distanceKm || distanceKm <= 0) return null;
  const minPerKm = durationMin / distanceKm;
  const m = Math.floor(minPerKm);
  const s = Math.round((minPerKm - m) * 60);
  return `${m}:${s.toString().padStart(2, "0")} min/km`;
};

const restSuggestionSec = (type, durationMin) => {
  switch (type) {
    case "Run":       return Math.round((durationMin / 10) * 90);  // 60–120s per 10 min → ~90 avg
    case "Cycling":   return Math.round((durationMin / 10) * 60);  // ~45–90s per 10 min
    case "Jump Rope": return Math.round((durationMin / 5) * 45);   // ~30–60s per 5 min → 45 avg
    case "HIIT":      return Math.round(durationMin * 60);         // 1:1 work:rest (rough)
    default:          return 60;
  }
};

// --- POST create a cardio session ---
router.post("/", auth, async (req, res) => {
  try {
    const userId = req.user.id; // ✅ from JWT
    const {
      type = "Run",
      distanceKm = 0,
      durationMin,
      waterMl = 0,
      startedAt,
      endedAt,
      notes,
    } = req.body;

    if (!durationMin || !startedAt || !endedAt) {
      return res.status(400).json({ message: "durationMin, startedAt, endedAt are required" });
    }

    const calories = calcCalories(type, Number(durationMin), Number(distanceKm));
    const pace = calcPace(Number(durationMin), Number(distanceKm));
    const restRecommendedSec = restSuggestionSec(type, Number(durationMin));

    const session = await RunningSession.create({
      userId,
      type,
      distanceKm,
      durationMin,
      pace,
      calories,
      waterMl,
      startedAt: new Date(startedAt),
      endedAt: new Date(endedAt),
      notes,
      restRecommendedSec,
    });

    // also record water separately if any
    if (waterMl && waterMl > 0) {
      await WaterLog.create({ userId, amountMl: waterMl, at: new Date(endedAt) });
    }

    // summary
    const sessions = await RunningSession.find({ userId }).sort({ createdAt: -1 });
    const totalDistance = sessions.reduce((s, x) => s + (x.distanceKm || 0), 0);
    const totalDuration = sessions.reduce((s, x) => s + (x.durationMin || 0), 0);
    const totalCalories = sessions.reduce((s, x) => s + (x.calories || 0), 0);

    // today's water
    const start = new Date(); start.setHours(0,0,0,0);
    const end = new Date(); end.setHours(23,59,59,999);
    const todaysWater = await WaterLog.aggregate([
      { $match: { userId: session.userId, at: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: "$amountMl" } } },
    ]);

    res.json({
      session,
      summary: {
        totalSessions: sessions.length,
        totalDistanceKm: Number(totalDistance.toFixed(2)),
        totalDurationMin: Math.round(totalDuration),
        totalCalories,
        todaysWaterMl: todaysWater[0]?.total || 0,
      },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to save session" });
  }
});

// --- GET all sessions + summary ---
router.get("/", auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const sessions = await RunningSession.find({ userId }).sort({ createdAt: -1 });

    const totalDistance = sessions.reduce((s, x) => s + (x.distanceKm || 0), 0);
    const totalDuration = sessions.reduce((s, x) => s + (x.durationMin || 0), 0);
    const totalCalories = sessions.reduce((s, x) => s + (x.calories || 0), 0);

    const start = new Date(); start.setHours(0,0,0,0);
    const end = new Date(); end.setHours(23,59,59,999);
    const todaysWater = await WaterLog.aggregate([
      { $match: { userId: new (require("mongoose").Types.ObjectId)(userId), at: { $gte: start, $lte: end } } },
      { $group: { _id: null, total: { $sum: "$amountMl" } } },
    ]);

    res.json({
      sessions,
      summary: {
        totalSessions: sessions.length,
        totalDistanceKm: Number(totalDistance.toFixed(2)),
        totalDurationMin: Math.round(totalDuration),
        totalCalories,
        todaysWaterMl: todaysWater[0]?.total || 0,
      },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to load sessions" });
  }
});

// --- POST quick water (no session) ---
router.post("/water", auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { amountMl } = req.body;
    if (!amountMl) return res.status(400).json({ message: "amountMl is required" });

    await WaterLog.create({ userId, amountMl });
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to log water" });
  }
});

module.exports = router;
