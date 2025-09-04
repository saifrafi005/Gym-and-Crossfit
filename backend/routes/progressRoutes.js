const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");

const {
  getWeeklySummary,
  getGoals,
  updateGoals,
  getAchievements,
  getBodyStats,
  addBodyStat,
} = require("../controllers/progressController");

// 📅 Weekly Summary
router.get("/weekly-summary", auth, getWeeklySummary);

// 🎯 Goals
router.get("/goals", auth, getGoals);
router.put("/goals", auth, updateGoals);

// 🏆 Achievements
router.get("/achievements", auth, getAchievements);

// ⚖️ Body Stats
router.get("/body-stats", auth, getBodyStats);
router.post("/body-stats", auth, addBodyStat);

module.exports = router;
