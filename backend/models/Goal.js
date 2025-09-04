const mongoose = require("mongoose");

const GoalSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
  weekStartISO: { type: String, index: true, required: true }, // Monday 00:00Z
  weeklyDistanceKm: { type: Number, default: 0 },
  weeklyBurnKcal: { type: Number, default: 0 },
  weeklyMeals: { type: Number, default: 0 },
  dailyCaloriesTarget: { type: Number, default: 2000 },
}, { timestamps: true });

module.exports = mongoose.model("Goal", GoalSchema);
