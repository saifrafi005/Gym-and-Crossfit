const mongoose = require("mongoose");

const FoodItemSchema = new mongoose.Schema({
  name: { type: String, required: true, index: true },
  serving: { type: String, default: "1 serving" },        // e.g. "100 g", "1 cup", "1 piece"
  calories: { type: Number, required: true },
  protein: { type: Number, default: 0 }, // grams
  carbs:   { type: Number, default: 0 }, // grams
  fat:     { type: Number, default: 0 }, // grams
}, { timestamps: true });

module.exports = mongoose.model("FoodItem", FoodItemSchema);
