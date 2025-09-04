const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const ctrl = require("../controllers/dietController");

// Food DB
router.get("/foods", auth, ctrl.searchFoods);

// Day log
router.get("/day", auth, ctrl.getDay);
router.post("/meal/add", auth, ctrl.addMealItem);
router.post("/meal/remove", auth, ctrl.removeMealItem);

// Water & Cheat
router.patch("/water", auth, ctrl.addWater);
router.patch("/cheat", auth, ctrl.toggleCheat);

// Summary (charts)
router.get("/summary", auth, ctrl.summary);

// Smart Generator
router.post("/generate", auth, ctrl.generatePlan);

module.exports = router;
