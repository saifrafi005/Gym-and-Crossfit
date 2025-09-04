// src/features/WorkoutPlans.jsx
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "../styles/WorkoutPlans.css";
const WEEK_TABS = [
  { week: 1, label: "Week 1 — Beginner" },
  { week: 2, label: "Week 2 — Intermediate" },
  { week: 3, label: "Week 3 — Advanced" },
];

const Timer = ({ workSec = 45, restSec = 15 }) => {
  const [phase, setPhase] = useState("work"); // work | rest
  const [remaining, setRemaining] = useState(workSec);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemaining((r) => {
        if (r > 1) return r - 1;
        // switch phase
        if (phase === "work") {
          setPhase("rest");
          return restSec;
        } else {
          setPhase("work");
          return workSec;
        }
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, phase, workSec, restSec]);

  const reset = () => { setPhase("work"); setRemaining(workSec); setRunning(false); };

  return (
    <div className="timer">
      <div className="timer-phase">{phase === "work" ? "🏋️ Work" : "🛌 Rest"}</div>
      <div className="timer-time">
        {String(Math.floor(remaining / 60)).padStart(2, "0")}:
        {String(remaining % 60).padStart(2, "0")}
      </div>
      <div className="timer-actions">
        <button className="btn" onClick={() => setRunning((v) => !v)}>{running ? "Pause" : "Start"}</button>
        <button className="btn-outline" onClick={reset}>Reset</button>
      </div>
    </div>
  );
};

export default function WorkoutPlans() {
  const token = localStorage.getItem("token");
  const [activeWeek, setActiveWeek] = useState(1);
  const [plan, setPlan] = useState(null);
  const [progress, setProgress] = useState({ done: 0, skipped: 0, total: 0 });
  const [tips, setTips] = useState([]);

  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const loadPlan = async (week) => {
    const { data } = await axios.get(`/api/workouts/plan?week=${week}`, { headers });
    setPlan(data.plan);
    setProgress(data.progress);
  };

  useEffect(() => {
    loadPlan(activeWeek).catch(() => alert("Failed to load plan"));
    axios.get("/api/workouts/tips", { headers })
      .then(r => setTips(r.data.tips || []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWeek]);

  const markDay = async (dayNumber, status) => {
    try {
      const { data } = await axios.patch(`/api/workouts/plan/day/${dayNumber}`, { week: activeWeek, status }, { headers });
      setPlan(data.plan);
      setProgress(data.progress);
    } catch (e) {
      alert(e.response?.data?.message || "Failed to update day");
    }
  };

  return (
    <div className="wk-container">
      <h2 className="wk-title">💪 Workout Plans</h2>

      {/* Tabs */}
      <div className="wk-tabs">
        {WEEK_TABS.map(t => (
          <button
            key={t.week}
            className={`wk-tab ${activeWeek === t.week ? "active" : ""}`}
            onClick={() => setActiveWeek(t.week)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="wk-summary">
        <div className="wk-card"><div className="wk-label">Level</div><div className="wk-value">{plan?.level || "—"}</div></div>
        <div className="wk-card"><div className="wk-label">Days</div><div className="wk-value">{progress.total}</div></div>
        <div className="wk-card"><div className="wk-label">Done</div><div className="wk-value">{progress.done}</div></div>
        <div className="wk-card"><div className="wk-label">Skipped</div><div className="wk-value">{progress.skipped}</div></div>
      </div>

      {/* Timer */}
      <Timer workSec={45} restSec={15} />

      {/* Plan Table */}
      <div className="wk-panel">
        <div className="wk-head">This Week Plan</div>
        <table className="wk-table">
          <thead>
            <tr>
              <th>Day</th>
              <th>Title</th>
              <th>Exercises</th>
              <th>Calories (est.)</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(plan?.days || []).map(d => (
              <tr key={d.dayNumber}>
                <td>Day {d.dayNumber}</td>
                <td>{d.title}</td>
                <td>{(d.exercises || []).join(", ")}</td>
                <td>{d.caloriesEstimate}</td>
                <td>
                  {d.status === "done" ? "✅ Done"
                    : d.status === "skipped" ? "❌ Skipped"
                    : "⏳ Pending"}
                </td>
                <td className="wk-actions">
                  <button className="btn" onClick={() => markDay(d.dayNumber, "done")}>Mark Done</button>
                  <button className="btn-outline" onClick={() => markDay(d.dayNumber, "skipped")}>Skip</button>
                  <button className="btn-text" onClick={() => markDay(d.dayNumber, "pending")}>Reset</button>
                </td>
              </tr>
            ))}
            {!plan?.days?.length && (
              <tr><td colSpan="6" style={{ textAlign: "center", padding: 12 }}>No plan</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Tips */}
      <div className="wk-panel" style={{ marginTop: 16 }}>
        <div className="wk-head">Tips</div>
        <ul className="wk-tips">
          {tips.map((t, i) => <li key={i}>• {t}</li>)}
        </ul>
      </div>
    </div>
  );
}
