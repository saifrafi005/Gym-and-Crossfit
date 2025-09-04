const express = require("express"); 
const router = express.Router();
const auth = require("../middleware/auth");
const {
  getProfile,
  updateProfile,
  getGoals,
  updateGoals,
  getReminders,
  updateReminders,
  getTheme,
  updateTheme,
  clearHistory,
  toggleTwoFactor,
  downloadData
} = require("../controllers/settingsController");

// ✅ Default settings route (for frontend load)
router.get("/", auth, (req, res) => {
  res.json({
    settings: {
      profile: {
        name: "Saif",
        email: "Saifrafi@.com",
        age: 23,
        heightCm: 166,
        weightKg: 68,
        photoUrl: ""
      },
      goals: {
        fitnessGoal: "maintain",
        dailyCaloriesTarget: 2000,
        preferredWorkout: "mix"
      },
      reminders: {
        water: true,
        workout: false,
        meal: true
      },
      theme: {
        mode: "light",
        accent: "#3b82f6"
      },
      security: {
        twoFactorEnabled: false
      }
    }
  });
});

// Profile routes
router.get("/profile", auth, getProfile);
router.put("/profile", auth, updateProfile);

// Goals routes
router.get("/goals", auth, getGoals);
router.put("/goals", auth, updateGoals);

// Reminders routes
router.get("/reminders", auth, getReminders);
router.put("/reminders", auth, updateReminders);

// Theme routes
router.get("/theme", auth, getTheme);
router.put("/theme", auth, updateTheme);

// Privacy / History clear
router.delete("/clear-history", auth, clearHistory);

// Security routes
router.put("/security/twofactor", auth, toggleTwoFactor);

// Data download route
router.get("/download", auth, downloadData);

module.exports = router;
