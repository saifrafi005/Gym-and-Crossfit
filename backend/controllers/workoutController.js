const WorkoutPlan = require("../models/WorkoutPlan");

// 📌 Get workout plan by level (Beginner / Intermediate / Advanced)
exports.getWorkoutPlan = async (req, res) => {
  try {
    const { level } = req.params; // beginner / intermediate / advanced
    const plan = await WorkoutPlan.findOne({ level });

    if (!plan) {
      return res.status(404).json({ message: "Workout plan not found" });
    }

    res.json(plan);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch workout plan" });
  }
};

// 📌 Add new workout plan (Admin only)
exports.addWorkoutPlan = async (req, res) => {
  try {
    const { level, week, activities } = req.body;

    const newPlan = new WorkoutPlan({
      level,
      week,
      activities
    });

    await newPlan.save();
    res.status(201).json({ message: "Workout plan added", newPlan });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to add workout plan" });
  }
};

// 📌 Track user progress (Done ✅ / Skip ❌)
exports.markProgress = async (req, res) => {
  try {
    const userId = req.user.id; // JWT token se aa raha hai
    const { day, status } = req.body; // e.g., Day 1, Done/Skip

    // yahan DB me ek user progress collection bhi bana sakte ho
    res.json({ message: `Progress saved for ${day}`, status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to save progress" });
  }
};
