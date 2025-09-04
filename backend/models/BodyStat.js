const mongoose = require("mongoose");

const BodyStatSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, required: true },
  dateISO: { type: String, required: true }, // e.g., 2025-08-20T00:00:00.000Z
  weightKg: { type: Number, required: true },
  bodyFatPct: { type: Number, default: null },
  notes: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("BodyStat", BodyStatSchema);
