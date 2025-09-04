// backend/models/UserSettings.js
const mongoose = require("mongoose");

const ProfileSchema = new mongoose.Schema({
  name: { type: String, default: "" },
  email: { type: String, default: "" }, // optional mirror; source of truth can stay in User
  age: { type: Number, default: null },
  heightCm: { type: Number, default: null },
  weightKg: { type: Number, default: null },
  photoUrl: { type: String, default: "" },
}, { _id: false });

const GoalsSchema = new mongoose.Schema({
  fitnessGoal: { type: String, enum: ["loss","gain","maintain",""], default: "" },
  dailyCaloriesTarget: { type: Number, default: 2000 },
  preferredWorkout: { type: String, enum: ["cardio","strength","yoga","mix",""], default: "" },
}, { _id: false });

const RemindersSchema = new mongoose.Schema({
  water: { type: Boolean, default: false },
  workout: { type: Boolean, default: false },
  meal: { type: Boolean, default: false },
}, { _id: false });

const ThemeSchema = new mongoose.Schema({
  mode: { type: String, enum: ["light","dark"], default: "light" },
  accent: { type: String, default: "#3b82f6" }, // Tailwind blue-500
}, { _id: false });

const SecuritySchema = new mongoose.Schema({
  twoFactorEnabled: { type: Boolean, default: false },
}, { _id: false });

const UserSettingsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true, unique: true, required: true },
  profile: { type: ProfileSchema, default: () => ({}) },
  goals:   { type: GoalsSchema, default: () => ({}) },
  reminders: { type: RemindersSchema, default: () => ({}) },
  theme: { type: ThemeSchema, default: () => ({}) },
  security: { type: SecuritySchema, default: () => ({}) },
}, { timestamps: true });

module.exports = mongoose.model("UserSettings", UserSettingsSchema);
