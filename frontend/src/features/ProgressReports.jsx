// src/features/ProgressReports.jsx
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "../styles/ProgressReports.css";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Legend, Cell
} from "recharts";

const SUBTABS = [
  { key: "weekly", label: "📅 Weekly Summary" },
  { key: "goals", label: "📈 Goal vs. Actual" },
  { key: "achievements", label: "🏆 Achievements" },
  { key: "bodystats", label: "⚖️ Body Stats" },
];

const COLORS = ["#4CAF50", "#FF5722", "#2196F3", "#FFC107"];

export default function ProgressReports() {
  const token = localStorage.getItem("token");
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const [tab, setTab] = useState("weekly");

  const [weekly, setWeekly] = useState(null);
  const [goals, setGoals] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [stats, setStats] = useState([]);

  const [goalForm, setGoalForm] = useState({ weeklyDistanceKm:"", weeklyBurnKcal:"", weeklyMeals:"", dailyCaloriesTarget:"" });
  const [statForm, setStatForm] = useState({ dateISO: new Date().toISOString().slice(0,10), weightKg: "", bodyFatPct: "", notes: "" });

  const loadAll = async () => {
    try {
      const w = await axios.get("/api/progress/weekly-summary", { headers }).then(r=>r.data);
      setWeekly(w);
      const g = await axios.get("/api/progress/goals", { headers }).then(r=>r.data.goal);
      setGoals(g);
      setGoalForm({
        weeklyDistanceKm: g.weeklyDistanceKm,
        weeklyBurnKcal: g.weeklyBurnKcal,
        weeklyMeals: g.weeklyMeals,
        dailyCaloriesTarget: g.dailyCaloriesTarget,
      });
      const a = await axios.get("/api/progress/achievements", { headers }).then(r=>r.data.achievements || []);
      setAchievements(a);
      const s = await axios.get("/api/progress/body-stats", { headers }).then(r=>r.data.stats || []);
      setStats(s);
    } catch (e) {
      alert("Failed to load progress");
    }
  };

  useEffect(() => {
    loadAll().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveGoals = async () => {
    try{
      const { data } = await axios.put("/api/progress/goals", {
        weeklyDistanceKm: Number(goalForm.weeklyDistanceKm),
        weeklyBurnKcal: Number(goalForm.weeklyBurnKcal),
        weeklyMeals: Number(goalForm.weeklyMeals),
        dailyCaloriesTarget: Number(goalForm.dailyCaloriesTarget),
      }, { headers });
      setGoals(data.goal);
      alert("Goals saved ✅");
    }catch(e){
      alert(e.response?.data?.message || "Failed to save goals");
    }
  };

  const addStat = async () => {
    if (!statForm.weightKg) return alert("Weight required");
    const dateISO = new Date(statForm.dateISO).toISOString();
    try{
      const { data } = await axios.post("/api/progress/body-stats", {
        dateISO,
        weightKg: Number(statForm.weightKg),
        bodyFatPct: statForm.bodyFatPct ? Number(statForm.bodyFatPct) : null,
        notes: statForm.notes || ""
      }, { headers });
      setStats(prev => [...prev, data.stat]);
      setStatForm({ dateISO: new Date().toISOString().slice(0,10), weightKg: "", bodyFatPct: "", notes: "" });
    }catch(e){
      alert(e.response?.data?.message || "Failed to add stat");
    }
  };

  const caloriesPie = useMemo(()=>{
    if (!weekly) return [];
    const total = weekly.totals;
    return [
      { name: "Consumed", value: Math.round(total.consumedKcal || 0) },
      { name: "Burned", value: Math.round(total.burnedKcal || 0) },
    ];
  },[weekly]);

  return (
    <div className="pr-container">
      <h2 className="pr-title">📊 Progress Reports</h2>

      <div className="pr-tabs">
        {SUBTABS.map(t=>(
          <button key={t.key} className={`pr-tab ${tab===t.key?"active":""}`} onClick={()=>setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {/* WEEKLY SUMMARY */}
      {tab==="weekly" && (
        <div className="pr-grid">
          <div className="pr-cards">
            <div className="pr-card"><div className="pr-label">Distance (km)</div><div className="pr-value">{(weekly?.totals?.distanceKm||0).toFixed(2)}</div></div>
            <div className="pr-card"><div className="pr-label">Burned (kcal)</div><div className="pr-value">{Math.round(weekly?.totals?.burnedKcal||0)}</div></div>
            <div className="pr-card"><div className="pr-label">Consumed (kcal)</div><div className="pr-value">{Math.round(weekly?.totals?.consumedKcal||0)}</div></div>
            <div className="pr-card"><div className="pr-label">Workouts Done</div><div className="pr-value">{weekly?.totals?.workoutsDone||0}</div></div>
          </div>

          <div className="pr-panel">
            <div className="pr-head">Distance (Line)</div>
            <div className="pr-chart">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={weekly?.days || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="distanceKm" name="km" stroke="#2196F3" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pr-panel">
            <div className="pr-head">Calories (Bar)</div>
            <div className="pr-chart">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={weekly?.days || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="burnedKcal" name="Burned" fill="#FF5722" />
                  <Bar dataKey="consumedKcal" name="Consumed" fill="#4CAF50" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pr-panel">
            <div className="pr-head">Consumed vs Burned (Pie)</div>
            <div className="pr-chart">
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={caloriesPie} dataKey="value" nameKey="name" outerRadius={90} label>
                    {caloriesPie.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* GOALS */}
      {tab==="goals" && (
        <div className="pr-grid">
          <div className="pr-panel">
            <div className="pr-head">Set Weekly Goals</div>
            <div className="pr-form">
              <label>Weekly Distance (km)</label>
              <input type="number" value={goalForm.weeklyDistanceKm} onChange={e=>setGoalForm(f=>({...f, weeklyDistanceKm:e.target.value}))} />
              <label>Weekly Burn (kcal)</label>
              <input type="number" value={goalForm.weeklyBurnKcal} onChange={e=>setGoalForm(f=>({...f, weeklyBurnKcal:e.target.value}))} />
              <label>Weekly Meals (count)</label>
              <input type="number" value={goalForm.weeklyMeals} onChange={e=>setGoalForm(f=>({...f, weeklyMeals:e.target.value}))} />
              <label>Daily Calories Target</label>
              <input type="number" value={goalForm.dailyCaloriesTarget} onChange={e=>setGoalForm(f=>({...f, dailyCaloriesTarget:e.target.value}))} />
              <button className="btn-primary" onClick={saveGoals}>Save Goals</button>
            </div>
          </div>

          <div className="pr-panel">
            <div className="pr-head">Goal vs Actual (Bars)</div>
            <div className="pr-chart">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={[
                  {
                    name: "Distance (km)",
                    goal: Number(goals?.weeklyDistanceKm||0),
                    actual: Number(weekly?.totals?.distanceKm||0),
                  },
                  {
                    name: "Burn (kcal)",
                    goal: Number(goals?.weeklyBurnKcal||0),
                    actual: Number(weekly?.totals?.burnedKcal||0),
                  },
                  {
                    name: "Meals",
                    goal: Number(goals?.weeklyMeals||0),
                    actual: Number(weekly?.totals?.mealsLogged||0),
                  },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="goal" name="Goal" fill="#2196F3" />
                  <Bar dataKey="actual" name="Actual" fill="#FFC107" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ACHIEVEMENTS */}
      {tab==="achievements" && (
        <div className="pr-panel">
          <div className="pr-head">Badges Earned</div>
          <div className="pr-badges">
            {achievements.length ? achievements.map(a=>(
              <div key={a.code} className="pr-badge">
                <div className="pr-badge-icon">🏅</div>
                <div className="pr-badge-info">
                  <div className="pr-badge-title">{a.title}</div>
                  <div className="pr-badge-desc">{a.desc}</div>
                </div>
              </div>
            )) : <div className="pr-empty">No achievements yet — keep going! 💪</div>}
          </div>
        </div>
      )}

      {/* BODY STATS */}
      {tab==="bodystats" && (
        <div className="pr-grid">
          <div className="pr-panel">
            <div className="pr-head">Add Body Stat</div>
            <div className="pr-form">
              <label>Date</label>
              <input type="date" value={statForm.dateISO} onChange={e=>setStatForm(f=>({...f, dateISO:e.target.value}))} />
              <label>Weight (kg)</label>
              <input type="number" value={statForm.weightKg} onChange={e=>setStatForm(f=>({...f, weightKg:e.target.value}))} />
              <label>Body Fat (%)</label>
              <input type="number" step="0.1" value={statForm.bodyFatPct} onChange={e=>setStatForm(f=>({...f, bodyFatPct:e.target.value}))} />
              <label>Notes</label>
              <input value={statForm.notes} onChange={e=>setStatForm(f=>({...f, notes:e.target.value}))} placeholder="Optional..." />
              <button className="btn-primary" onClick={addStat}>Add</button>
            </div>
          </div>

          <div className="pr-panel">
            <div className="pr-head">Weight Trend</div>
            <div className="pr-chart">
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={(stats||[]).map(s=>({ label: new Date(s.dateISO).toISOString().slice(0,10), weightKg: s.weightKg }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="weightKg" name="kg" stroke="#4CAF50" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
