const mongoose = require("mongoose");

const UserProfileSchema = new mongoose.Schema(
  {
    // 👤 Basic User Info
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    age: {
      type: Number,
      default: null,
    },

    // ✅ Fix 1 & 2: height → heightCm, weight → weightKg
    heightCm: {
      type: Number, // cm
      default: null,
    },

    weightKg: {
      type: Number, // kg
      default: null,
    },

    photoUrl: {
      type: String,
      default: "",
    },

    // 🎯 Goals
    goals: {
      // ✅ Fix 5: lowercase enums
      fitnessGoal: {
        type: String,
        enum: ["maintain", "muscle gain", "weight loss"],
        default: "maintain",
      },
      dailyCaloriesTarget: { type: Number, default: 2000 },
      preferredWorkout: {
        type: String,
        enum: ["cardio", "strength", "yoga", "mix"],
        default: "mix",
      },
    },

    // 🔔 Reminders
    // ✅ Fix 4: booleans instead of strings
    reminders: {
      water: { type: Boolean, default: true },
      workout: { type: Boolean, default: false },
      meal: { type: Boolean, default: true },
    },

    // 🎨 Theme
    theme: {
      mode: { type: String, enum: ["light", "dark"], default: "light" },
      // ✅ Fix 3: color → accent
      accent: { type: String, default: "#3b82f6" },
    },

    // 🔐 Security
    security: {
      twoFactorEnabled: { type: Boolean, default: false },
    },

    // 📊 History
    diet: {
      type: Array,
      default: [],
    },
    workouts: {
      type: Array,
      default: [],
    },
    progress: {
      type: Array,
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("UserProfile", UserProfileSchema);
