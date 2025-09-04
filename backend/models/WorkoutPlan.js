// backend/models/WorkoutPlan.js
const mongoose = require("mongoose");

const DaySchema = new mongoose.Schema({
  dayNumber: { type: Number, required: true }, // 1..7
  title: { type: String, required: true },
  exercises: [{ type: String }],
  caloriesEstimate: { type: Number, default: 0 },
  status: { type: String, enum: ["pending", "done", "skipped"], default: "pending" },
  notes: { type: String, default: "" },
});

const WorkoutPlanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    week: { type: Number, enum: [1, 2, 3], required: true }, // 1=Beginner, 2=Intermediate, 3=Advanced
    level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], required: true },
    days: [DaySchema],
  },
  { timestamps: true }
);

WorkoutPlanSchema.index({ userId: 1, week: 1 }, { unique: true });

module.exports = mongoose.model("WorkoutPlan", WorkoutPlanSchema);
