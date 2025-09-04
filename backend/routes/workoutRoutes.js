// backend/routes/workoutRoutes.js
const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const WorkoutPlan = require("../models/WorkoutPlan");

// ---- Helpers: default plans ----
const defaultPlanForWeek = (week) => {
  if (week === 1) {
    return {
      level: "Beginner",
      days: [
        { dayNumber: 1, title: "Pushups + Squats + Light Jog (1 km)", exercises: ["Pushups", "Squats", "Light Jog (1 km)"], caloriesEstimate: 200 },
        { dayNumber: 2, title: "Rest", exercises: ["Rest"], caloriesEstimate: 50 },
        { dayNumber: 3, title: "Plank + Lunges + Jumping Jacks", exercises: ["Plank", "Lunges", "Jumping Jacks"], caloriesEstimate: 180 },
        { dayNumber: 4, title: "Rest", exercises: ["Rest"], caloriesEstimate: 50 },
        { dayNumber: 5, title: "Light Cardio (Cycling/Skipping 10 min)", exercises: ["Cycling/Skipping 10 min"], caloriesEstimate: 150 },
        { dayNumber: 6, title: "Core (Crunches, Leg Raises)", exercises: ["Crunches", "Leg Raises"], caloriesEstimate: 160 },
        { dayNumber: 7, title: "Rest", exercises: ["Rest"], caloriesEstimate: 50 },
      ],
    };
  }
  if (week === 2) {
    return {
      level: "Intermediate",
      days: [
        { dayNumber: 1, title: "Upper Body (Pushups, Pullups, Dumbbells)", exercises: ["Pushups", "Pullups", "Dumbbells"], caloriesEstimate: 280 },
        { dayNumber: 2, title: "Lower Body (Squats, Deadlifts, Lunges)", exercises: ["Squats", "Deadlifts", "Lunges"], caloriesEstimate: 300 },
        { dayNumber: 3, title: "Cardio (3–5 km run / HIIT)", exercises: ["Run 3–5 km or HIIT"], caloriesEstimate: 350 },
        { dayNumber: 4, title: "Rest", exercises: ["Rest"], caloriesEstimate: 60 },
        { dayNumber: 5, title: "Core & Stability", exercises: ["Plank Variations", "Russian Twists"], caloriesEstimate: 200 },
        { dayNumber: 6, title: "Full Body Circuit", exercises: ["Burpees", "Mountain Climbers", "Jump Squats"], caloriesEstimate: 320 },
        { dayNumber: 7, title: "Rest / Yoga / Stretching", exercises: ["Rest/Yoga/Stretch"], caloriesEstimate: 80 },
      ],
    };
  }
  // week === 3
  return {
    level: "Advanced",
    days: [
      { dayNumber: 1, title: "Heavy Strength (Chest + Arms)", exercises: ["Bench Press", "Dips", "Curls"], caloriesEstimate: 350 },
      { dayNumber: 2, title: "HIIT Cardio (Sprint Intervals ~5 km)", exercises: ["Sprint Intervals"], caloriesEstimate: 420 },
      { dayNumber: 3, title: "Legs (Weighted Squats, Box Jumps)", exercises: ["Weighted Squats", "Box Jumps"], caloriesEstimate: 380 },
      { dayNumber: 4, title: "Active Recovery (Light jog + Stretching)", exercises: ["Light Jog", "Stretching"], caloriesEstimate: 150 },
      { dayNumber: 5, title: "Full Body (CrossFit-style circuits)", exercises: ["Mixed Circuits"], caloriesEstimate: 450 },
      { dayNumber: 6, title: "Core Burnout (Dragon Flags, Hanging Leg Raises)", exercises: ["Dragon Flags", "Hanging Leg Raises"], caloriesEstimate: 300 },
      { dayNumber: 7, title: "Rest", exercises: ["Rest"], caloriesEstimate: 60 },
    ],
  };
};

// ---- GET plan (auto-create if missing) ----
router.get("/plan", auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const week = Number(req.query.week || 1);
    if (![1, 2, 3].includes(week)) return res.status(400).json({ message: "week must be 1-3" });

    let plan = await WorkoutPlan.findOne({ userId, week });
    if (!plan) {
      const tpl = defaultPlanForWeek(week);
      plan = await WorkoutPlan.create({
        userId,
        week,
        level: tpl.level,
        days: tpl.days,
      });
    }
    // compute progress
    const done = plan.days.filter(d => d.status === "done").length;
    const skipped = plan.days.filter(d => d.status === "skipped").length;
    const total = plan.days.length;

    res.json({ plan, progress: { done, skipped, total } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to load plan" });
  }
});

// ---- PATCH day status (done/skip/pending) ----
router.patch("/plan/day/:dayNumber", auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const week = Number(req.body.week || 1);
    const dayNumber = Number(req.params.dayNumber);
    const { status, notes } = req.body; // "done" | "skipped" | "pending"

    if (![1, 2, 3].includes(week)) return res.status(400).json({ message: "week must be 1-3" });
    if (![1,2,3,4,5,6,7].includes(dayNumber)) return res.status(400).json({ message: "dayNumber must be 1-7" });
    if (status && !["pending", "done", "skipped"].includes(status)) return res.status(400).json({ message: "invalid status" });

    const plan = await WorkoutPlan.findOne({ userId, week });
    if (!plan) return res.status(404).json({ message: "Plan not found for this week" });

    const day = plan.days.find(d => d.dayNumber === dayNumber);
    if (!day) return res.status(404).json({ message: "Day not found" });

    if (status) day.status = status;
    if (typeof notes === "string") day.notes = notes;

    await plan.save();

    const done = plan.days.filter(d => d.status === "done").length;
    const skipped = plan.days.filter(d => d.status === "skipped").length;
    const total = plan.days.length;

    res.json({ plan, progress: { done, skipped, total } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to update day" });
  }
});

// ---- POST create/replace with custom plan (optional) ----
router.post("/plan/custom", auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { week = 1, level = "Custom", days = [] } = req.body;

    if (![1,2,3].includes(Number(week))) return res.status(400).json({ message: "week must be 1-3" });
    if (!Array.isArray(days) || days.length !== 7) {
      return res.status(400).json({ message: "days must be an array of 7 items" });
    }

    const normalized = days.map((d, i) => ({
      dayNumber: i+1,
      title: d.title || `Day ${i+1}`,
      exercises: Array.isArray(d.exercises) ? d.exercises : [],
      caloriesEstimate: Number(d.caloriesEstimate || 0),
      status: ["pending", "done", "skipped"].includes(d.status) ? d.status : "pending",
      notes: d.notes || "",
    }));

    const plan = await WorkoutPlan.findOneAndUpdate(
      { userId, week },
      { userId, week, level, days: normalized },
      { new: true, upsert: true }
    );

    const done = plan.days.filter(d => d.status === "done").length;
    const skipped = plan.days.filter(d => d.status === "skipped").length;
    const total = plan.days.length;

    res.json({ plan, progress: { done, skipped, total } });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to save custom plan" });
  }
});

// ---- Tips (static) ----
router.get("/tips", auth, (req, res) => {
  res.json({
    tips: [
      "Hydrate: Aim 250–500 ml water per 30–45 min workout.",
      "Warm-up 5–10 min and cool-down 5 min.",
      "Protein after workout helps recovery.",
      "Sleep 7–8 hours for better gains.",
    ],
  });
});

module.exports = router;
