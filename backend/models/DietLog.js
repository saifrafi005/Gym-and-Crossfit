const mongoose = require("mongoose");

const MealItemSchema = new mongoose.Schema({
  name: String,
  serving: String,
  calories: Number,
  protein: Number,
  carbs: Number,
  fat: Number,
  quantity: { type: Number, default: 1 }
}, { _id: false });

const DayMealsSchema = new mongoose.Schema({
  breakfast: [MealItemSchema],
  lunch:     [MealItemSchema],
  dinner:    [MealItemSchema],
  snacks:    [MealItemSchema],
}, { _id: false });

const DietLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
  date:   { type: String, index: true }, // YYYY-MM-DD
  meals:  { type: DayMealsSchema, default: () => ({}) },
  waterMl: { type: Number, default: 0 },
  cheatDay: { type: Boolean, default: false },

  totals: {
    calories: { type: Number, default: 0 },
    protein:  { type: Number, default: 0 },
    carbs:    { type: Number, default: 0 },
    fat:      { type: Number, default: 0 },
  }
}, { timestamps: true });

module.exports = mongoose.model("DietLog", DietLogSchema);
