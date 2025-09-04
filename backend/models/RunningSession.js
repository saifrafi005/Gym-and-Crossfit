// backend/models/RunningSession.js
const mongoose = require("mongoose");

const RunningSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["Run", "Cycling", "Jump Rope", "HIIT"],
      default: "Run",
    },
    distanceKm: { type: Number, default: 0 },   // e.g. for Run/Cycling
    durationMin: { type: Number, required: true },
    pace: { type: String },                      // auto (min/km) if distance present
    calories: { type: Number, default: 0 },      // auto
    waterMl: { type: Number, default: 0 },       // water during this session
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    notes: { type: String },
    // derived helper to show per-session rest suggestion
    restRecommendedSec: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RunningSession", RunningSessionSchema);
