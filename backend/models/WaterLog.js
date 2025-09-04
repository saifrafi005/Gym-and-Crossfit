// backend/models/WaterLog.js
const mongoose = require("mongoose");

const WaterLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amountMl: { type: Number, required: true },
    at: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("WaterLog", WaterLogSchema);
