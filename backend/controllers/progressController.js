const Goal = require("../models/Goal");
const BodyStat = require("../models/BodyStat");

// Adjust these paths if your filenames differ:
const RunningSession = require("../models/RunningSession");
const DietLog = require("../models/DietLog");
const WorkoutPlan = require("../models/WorkoutPlan");

// ===== helpers =====
const startOfWeekMonday = (d = new Date()) => {
  const dt = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = dt.getUTCDay();               // 0=Sun, 1=Mon ...
  const diff = (day === 0 ? -6 : 1 - day);  // bring to Monday
  dt.setUTCDate(dt.getUTCDate() + diff);
  dt.setUTCHours(0,0,0,0);
  return dt;
};
const dayKey = (d) => new Date(d).toISOString().slice(0,10); // YYYY-MM-DD
const make7Days = (weekStart) => {
  const arr = [];
  for (let i=0;i<7;i++){
    const d = new Date(weekStart);
    d.setUTCDate(d.getUTCDate()+i);
    arr.push(d);
  }
  return arr;
};
const weekDayNames = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

// ===== controllers =====
exports.getWeeklySummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const weekStart = startOfWeekMonday(new Date());
    const weekEnd = new Date(weekStart); weekEnd.setUTCDate(weekEnd.getUTCDate()+7);

    const [runs, diets, plans] = await Promise.all([
      RunningSession.find({
        userId,
        endedAt: { $gte: weekStart.toISOString(), $lt: weekEnd.toISOString() },
      }),
      DietLog.find({
        userId,
        dateISO: { $gte: weekStart.toISOString(), $lt: weekEnd.toISOString() },
      }),
      WorkoutPlan.find({ userId, week: { $in: [1,2,3] } }),
    ]);

    const days = make7Days(weekStart);
    const byDay = {};
    days.forEach((d,i) => {
      byDay[dayKey(d)] = {
        dateISO: d.toISOString(),
        label: weekDayNames[i],
        distanceKm: 0,
        burnedKcal: 0,
        consumedKcal: 0,
        workoutsDone: 0,
        mealsLogged: 0,
        waterMl: 0,
      };
    });

    // Running aggregation
    for (const r of runs) {
      const k = dayKey(r.endedAt || r.startedAt);
      if (!byDay[k]) continue;
      byDay[k].distanceKm += Number(r.distanceKm || 0);
      byDay[k].burnedKcal += Number(r.calories || 0);
      byDay[k].waterMl += Number(r.waterMl || 0);
    }

    // Diet aggregation
    for (const d of diets) {
      const k = dayKey(d.dateISO);
      if (!byDay[k]) continue;
      const total = (d.items || []).reduce((a, it) => a + Number(it.calories || 0), 0);
      byDay[k].consumedKcal += total;
      byDay[k].mealsLogged += (d.items || []).length ? 1 : 0;
    }

    // Workouts done → map dayNumber 1..7 to current week Mon..Sun
    for (const p of plans) {
      for (const d of (p.days || [])) {
        if (d.status === "done") {
          const slot = days[d.dayNumber - 1];
          if (slot) {
            const k = dayKey(slot);
            if (byDay[k]) byDay[k].workoutsDone += 1;
          }
        }
      }
    }

    const series = days.map(d => byDay[dayKey(d)]);
    const totals = series.reduce((acc,cur)=>({
      distanceKm: acc.distanceKm + cur.distanceKm,
      burnedKcal: acc.burnedKcal + cur.burnedKcal,
      consumedKcal: acc.consumedKcal + cur.consumedKcal,
      workoutsDone: acc.workoutsDone + cur.workoutsDone,
      mealsLogged: acc.mealsLogged + cur.mealsLogged,
      waterMl: acc.waterMl + cur.waterMl,
    }), { distanceKm:0, burnedKcal:0, consumedKcal:0, workoutsDone:0, mealsLogged:0, waterMl:0 });

    res.json({
      weekStartISO: weekStart.toISOString(),
      days: series,
      totals,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Failed to load weekly summary" });
  }
};

exports.getGoals = async (req, res) => {
  try{
    const userId = req.user.id;
    const ws = startOfWeekMonday();
    const weekStartISO = ws.toISOString();

    let goal = await Goal.findOne({ userId, weekStartISO });
    if (!goal) {
      goal = await Goal.create({
        userId, weekStartISO,
        weeklyDistanceKm: 15,
        weeklyBurnKcal: 2000,
        weeklyMeals: 14,
        dailyCaloriesTarget: 2000,
      });
    }
    res.json({ goal });
  }catch(e){
    console.error(e);
    res.status(500).json({ message: "Failed to load goals" });
  }
};

exports.updateGoals = async (req, res) => {
  try{
    const userId = req.user.id;
    const ws = startOfWeekMonday();
    const weekStartISO = ws.toISOString();
    const { weeklyDistanceKm, weeklyBurnKcal, weeklyMeals, dailyCaloriesTarget } = req.body;

    const goal = await Goal.findOneAndUpdate(
      { userId, weekStartISO },
      {
        userId, weekStartISO,
        ...(weeklyDistanceKm!=null ? { weeklyDistanceKm } : {}),
        ...(weeklyBurnKcal!=null ? { weeklyBurnKcal } : {}),
        ...(weeklyMeals!=null ? { weeklyMeals } : {}),
        ...(dailyCaloriesTarget!=null ? { dailyCaloriesTarget } : {}),
      },
      { new: true, upsert: true }
    );

    res.json({ goal });
  }catch(e){
    console.error(e);
    res.status(500).json({ message: "Failed to save goals" });
  }
};

exports.getAchievements = async (req, res) => {
  try{
    const userId = req.user.id;
    const ws = startOfWeekMonday();
    const we = new Date(ws); we.setUTCDate(we.getUTCDate()+7);

    const [runs, plans] = await Promise.all([
      RunningSession.find({ userId, endedAt: { $gte: ws.toISOString(), $lt: we.toISOString() } }),
      WorkoutPlan.find({ userId, week: { $in: [1,2,3] } }),
    ]);

    const kmByDate = {};
    for (const r of runs) {
      const k = dayKey(r.endedAt || r.startedAt);
      kmByDate[k] = (kmByDate[k] || 0) + Number(r.distanceKm || 0);
    }

    const achievements = [];
    if (Object.values(kmByDate).some(v => v >= 10)) {
      achievements.push({ code: "10k_runner", title: "10K Runner", desc: "10 km in a day!" });
    }

    const flags = new Array(7).fill(false);
    for (const p of plans) {
      for (const d of (p.days || [])) if (d.status === "done") flags[d.dayNumber - 1] = true;
    }
    if (flags.every(Boolean)) {
      achievements.push({ code: "7day_streak", title: "Consistency Badge", desc: "Completed all 7 days this week." });
    }

    const burned = runs.reduce((a,c)=> a + Number(c.calories || 0), 0);
    if (burned >= 1000) {
      achievements.push({ code: "1kkcal_burn", title: "1,000 kcal Burned", desc: "Great burn this week!" });
    }

    res.json({ achievements });
  }catch(e){
    console.error(e);
    res.status(500).json({ message: "Failed to load achievements" });
  }
};

exports.getBodyStats = async (req, res) => {
  try{
    const userId = req.user.id;
    const stats = await BodyStat.find({ userId }).sort({ dateISO: 1 });
    res.json({ stats });
  }catch(e){
    console.error(e);
    res.status(500).json({ message: "Failed to load body stats" });
  }
};

exports.addBodyStat = async (req, res) => {
  try{
    const userId = req.user.id;
    const { dateISO, weightKg, bodyFatPct, notes } = req.body;
    if (!dateISO || !weightKg) return res.status(400).json({ message: "dateISO and weightKg are required" });

    const stat = await BodyStat.create({
      userId,
      dateISO: new Date(dateISO).toISOString(),
      weightKg: Number(weightKg),
      bodyFatPct: bodyFatPct!=null && bodyFatPct!=="" ? Number(bodyFatPct) : null,
      notes: notes || "",
    });

    res.json({ stat });
  }catch(e){
    console.error(e);
    res.status(500).json({ message: "Failed to save body stat" });
  }
};
