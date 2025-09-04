const DietLog = require("../models/DietLog");
const FoodItem = require("../models/FoodItem");

// seed few foods (only if empty)
async function ensureSeed() {
  const count = await FoodItem.countDocuments();
  if (count > 0) return;
  await FoodItem.insertMany([
    { name: "Egg (boiled)", serving: "1 egg (50 g)", calories: 78, protein: 6, carbs: 0.6, fat: 5 },
    { name: "Chicken Breast (grilled)", serving: "100 g", calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    { name: "Roti (whole wheat)", serving: "1 piece (40 g)", calories: 70, protein: 3, carbs: 15, fat: 0.4 },
    { name: "Apple", serving: "1 medium (182 g)", calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
    { name: "Banana", serving: "1 medium (118 g)", calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
    { name: "Oats (dry)", serving: "40 g", calories: 150, protein: 5, carbs: 27, fat: 3 },
    { name: "Rice (cooked)", serving: "1 cup (158 g)", calories: 205, protein: 4.2, carbs: 45, fat: 0.4 },
    { name: "Daal (lentils cooked)", serving: "1 cup (198 g)", calories: 230, protein: 18, carbs: 40, fat: 0.8 },
    { name: "Milk (low-fat)", serving: "250 ml", calories: 102, protein: 8, carbs: 12, fat: 2.4 },
    { name: "Peanut Butter", serving: "1 tbsp (16 g)", calories: 94, protein: 4, carbs: 3.2, fat: 8 },
  ]);
}

// utils
function calcTotals(meals) {
  const agg = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  ["breakfast","lunch","dinner","snacks"].forEach(m => {
    (meals[m] || []).forEach(it => {
      const q = it.quantity || 1;
      agg.calories += (it.calories || 0) * q;
      agg.protein  += (it.protein  || 0) * q;
      agg.carbs    += (it.carbs    || 0) * q;
      agg.fat      += (it.fat      || 0) * q;
    });
  });
  // round
  ["calories","protein","carbs","fat"].forEach(k => agg[k] = Math.round(agg[k]));
  return agg;
}

exports.searchFoods = async (req, res) => {
  try {
    await ensureSeed();
    const q = (req.query.q || "").trim();
    const foods = q
      ? await FoodItem.find({ name: new RegExp(q, "i") }).limit(25)
      : await FoodItem.find().limit(25);
    res.json({ foods });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Food search failed" });
  }
};

exports.getDay = async (req, res) => {
  try {
    const userId = req.user.id;
    const date = req.query.date; // YYYY-MM-DD
    if (!date) return res.status(400).json({ message: "date (YYYY-MM-DD) required" });

    let log = await DietLog.findOne({ userId, date });
    if (!log) log = await DietLog.create({ userId, date, meals: {} });

    res.json({ log });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to load day" });
  }
};

exports.addMealItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { date, meal, item } = req.body; // meal: breakfast|lunch|dinner|snacks
    if (!date || !meal || !item) return res.status(400).json({ message: "date, meal, item required" });

    let log = await DietLog.findOne({ userId, date });
    if (!log) log = await DietLog.create({ userId, date, meals: {} });

    log.meals[meal] = log.meals[meal] || [];
    log.meals[meal].push({
      name: item.name,
      serving: item.serving || "1 serving",
      calories: Number(item.calories || 0),
      protein: Number(item.protein || 0),
      carbs: Number(item.carbs || 0),
      fat: Number(item.fat || 0),
      quantity: Number(item.quantity || 1),
    });

    log.totals = calcTotals(log.meals);
    await log.save();
    res.json({ log });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to add meal item" });
  }
};

exports.removeMealItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { date, meal, index } = req.body;
    let log = await DietLog.findOne({ userId, date });
    if (!log) return res.status(404).json({ message: "Day not found" });
    if (!log.meals[meal] || index < 0 || index >= log.meals[meal].length) {
      return res.status(400).json({ message: "Invalid meal/index" });
    }
    log.meals[meal].splice(index, 1);
    log.totals = calcTotals(log.meals);
    await log.save();
    res.json({ log });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to remove item" });
  }
};

exports.addWater = async (req, res) => {
  try {
    const userId = req.user.id;
    const { date, amountMl } = req.body;
    let log = await DietLog.findOne({ userId, date });
    if (!log) log = await DietLog.create({ userId, date, meals: {}, waterMl: 0 });
    log.waterMl += Number(amountMl || 0);
    await log.save();
    res.json({ log });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to add water" });
  }
};

exports.toggleCheat = async (req, res) => {
  try {
    const userId = req.user.id;
    const { date, cheat } = req.body;
    let log = await DietLog.findOne({ userId, date });
    if (!log) log = await DietLog.create({ userId, date, meals: {} });
    log.cheatDay = !!cheat;
    await log.save();
    res.json({ log });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to toggle cheat day" });
  }
};

exports.summary = async (req, res) => {
  try {
    const userId = req.user.id;
    const days = Number(req.query.days || 7); // 7 or 30
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - (days - 1));
    const iso = (d) => d.toISOString().slice(0,10);

    const logs = await DietLog.find({
      userId,
      date: { $gte: iso(fromDate) }
    }).sort({ date: 1 });

    // build series
    const series = [];
    const byDate = new Map(logs.map(l => [l.date, l]));
    for (let i = 0; i < days; i++) {
      const d = new Date(fromDate);
      d.setDate(d.getDate() + i);
      const key = iso(d);
      const doc = byDate.get(key);
      series.push({
        date: key,
        calories: doc?.totals?.calories || 0,
        protein: doc?.totals?.protein || 0,
        carbs: doc?.totals?.carbs || 0,
        fat: doc?.totals?.fat || 0,
        waterMl: doc?.waterMl || 0,
        cheatDay: !!doc?.cheatDay,
      });
    }
    res.json({ series });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to load summary" });
  }
};

// very simple generator for demo
exports.generatePlan = async (req, res) => {
  try {
    const { goal = "maintain", weightKg = 70, heightCm = 170, age = 25, sex = "m", activity = "moderate" } = req.body;
    // Mifflin-St Jeor
    const s = sex === "f" ? -161 : 5;
    const bmr = 10*weightKg + 6.25*heightCm - 5*age + s;
    const mult = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 }[activity] || 1.55;
    let tdee = bmr * mult;
    if (goal === "loss") tdee -= 400;
    if (goal === "gain") tdee += 300;

    // macros split
    const calories = Math.round(tdee);
    const protein = Math.round(weightKg * (goal === "gain" ? 2.0 : 1.6)); // g
    const fat = Math.round((0.25 * calories) / 9);
    const carbs = Math.round((calories - (protein*4 + fat*9)) / 4);

    const sampleMeals = [
      { meal: "breakfast", items: ["Oats (40 g) + Milk", "1 Banana", "2 Eggs"] },
      { meal: "lunch",     items: ["Chicken Breast 150 g", "Roti x2 / Rice 1 cup", "Salad"] },
      { meal: "dinner",    items: ["Daal 1 cup", "Roti x2", "Yogurt"] },
      { meal: "snacks",    items: ["Apple", "Peanut Butter 1 tbsp"] },
    ];

    res.json({
      target: { calories, protein, carbs, fat },
      suggestion: sampleMeals,
      tip: "Hydrate well, add veggies to each meal, and keep sodium moderate."
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to generate plan" });
  }
};
