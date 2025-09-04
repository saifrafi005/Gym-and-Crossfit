// src/features/RunningTracker.jsx
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import "../styles/RunningTracker.css";


const TYPES = ["Run", "Cycling", "Jump Rope", "HIIT"];

const restHint = (type, durationMin) => {
  const sec = (() => {
    switch (type) {
      case "Run":       return Math.round((durationMin / 10) * 90);
      case "Cycling":   return Math.round((durationMin / 10) * 60);
      case "Jump Rope": return Math.round((durationMin / 5) * 45);
      case "HIIT":      return Math.round(durationMin * 60);
      default:          return 60;
    }
  })();
  return `${Math.floor(sec/60)}m ${sec%60}s rest recommended`;
};

const calcCaloriesLocal = (type, durationMin, distanceKm) => {
  if (type === "Run" && distanceKm > 0) return Math.round(distanceKm * 62);
  const perMin = { Run: 10, Cycling: 8, "Jump Rope": 12, HIIT: 13 };
  return Math.round((perMin[type] || 9) * durationMin);
};

const paceStr = (durationMin, distanceKm) => {
  if (!distanceKm || distanceKm <= 0) return "—";
  const minPerKm = durationMin / distanceKm;
  const m = Math.floor(minPerKm);
  const s = Math.round((minPerKm - m) * 60);
  return `${m}:${s.toString().padStart(2, "0")} min/km`;
};

export default function RunningTracker() {
  const token = localStorage.getItem("token");

  const [summary, setSummary] = useState({
    totalSessions: 0,
    totalDistanceKm: 0,
    totalDurationMin: 0,
    totalCalories: 0,
    todaysWaterMl: 0,
  });
  const [sessions, setSessions] = useState([]);

  // form
  const [type, setType] = useState("Run");
  const [distanceKm, setDistanceKm] = useState("");
  const [durationMin, setDurationMin] = useState("");
  const [waterMl, setWaterMl] = useState(0);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const nowISO = new Date().toISOString();
  const [startedAt, setStartedAt] = useState(nowISO);
  const [endedAt, setEndedAt] = useState(nowISO);

  const localCalories = useMemo(
    () => calcCaloriesLocal(type, Number(durationMin) || 0, Number(distanceKm) || 0),
    [type, durationMin, distanceKm]
  );
  const localPace = useMemo(
    () => paceStr(Number(durationMin) || 0, Number(distanceKm) || 0),
    [durationMin, distanceKm]
  );

  // load
  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axios.get("/api/running", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSessions(data.sessions || []);
        setSummary(data.summary || summary);
      } catch (e) {
        console.error(e);
        alert("Failed to load running data");
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const quickWater = async (ml) => {
    try {
      await axios.post(
        "/api/running/water",
        { amountMl: ml },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSummary((s) => ({ ...s, todaysWaterMl: (s.todaysWaterMl || 0) + ml }));
    } catch (e) {
      console.error(e);
      alert("Failed to add water");
    }
  };

  const saveSession = async () => {
    if (!durationMin || Number(durationMin) <= 0) {
      return alert("Please enter duration (minutes).");
    }
    if ((type === "Run" || type === "Cycling") && (!distanceKm || Number(distanceKm) <= 0)) {
      // distance is optional but encourage for these types
    }
    setSaving(true);
    try {
      const payload = {
        type,
        distanceKm: distanceKm ? Number(distanceKm) : 0,
        durationMin: Number(durationMin),
        waterMl: waterMl ? Number(waterMl) : 0,
        startedAt,
        endedAt,
        notes,
      };
      const { data } = await axios.post("/api/running", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setSessions((prev) => [data.session, ...(prev || [])]);
      setSummary(data.summary);

      // reset small fields
      setWaterMl(0);
      setNotes("");
    } catch (e) {
      console.error(e);
      alert(e.response?.data?.message || "Failed to save session");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, paddingTop: 70 }}>
      <h2 style={{ fontSize: 35, fontWeight: 900, marginBottom: 50, marginTop: 30 }}>🏃 Running & Cardio Tracker</h2>

      {/* Summary Row */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(5, minmax(0,1fr))",
        gap: 12,
        marginBottom: 20,
        
      }}>
        <div className="card">
          <div className="label">Sessions</div>
          <div className="value">{summary.totalSessions}</div>
        </div>
        <div className="card">
          <div className="label">Distance (km)</div>
          <div className="value">{summary.totalDistanceKm}</div>
        </div>
        <div className="card">
          <div className="label">Duration (min)</div>
          <div className="value">{summary.totalDurationMin}</div>
        </div>
        <div className="card">
          <div className="label">Calories</div>
          <div className="value">{summary.totalCalories}</div>
        </div>
        <div className="card">
          <div className="label">Today’s Water (ml)</div>
          <div className="value">{summary.todaysWaterMl}</div>
        </div>
      </div>

      {/* Quick Water */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
        <span style={{ fontWeight: 600 }}>💧 Quick Water:</span>
        <button className="btn" onClick={() => quickWater(250)}>+250 ml</button>
        <button className="btn" onClick={() => quickWater(500)}>+500 ml</button>
        <button className="btn" onClick={() => quickWater(750)}>+750 ml</button>
      </div>

      {/* Form */}
      <div className="panel">
        <div className="row">
          <div className="field">
            <label>Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="field">
            <label>Distance (km) — optional</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              placeholder="e.g. 3.5"
            />
          </div>

          <div className="field">
            <label>Duration (min)</label>
            <input
              type="number"
              min="1"
              step="1"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              placeholder="e.g. 25"
              required
            />
          </div>

          <div className="field">
            <label>Water in session (ml)</label>
            <input
              type="number"
              min="0"
              step="50"
              value={waterMl}
              onChange={(e) => setWaterMl(e.target.value)}
              placeholder="e.g. 300"
            />
          </div>
        </div>

        <div className="row">
          <div className="field">
            <label>Start time</label>
            <input type="datetime-local"
              value={startedAt.slice(0,16)}
              onChange={(e) => setStartedAt(new Date(e.target.value).toISOString())}
            />
          </div>
          <div className="field">
            <label>End time</label>
            <input type="datetime-local"
              value={endedAt.slice(0,16)}
              onChange={(e) => setEndedAt(new Date(e.target.value).toISOString())}
            />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label>Notes</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes..." />
          </div>
        </div>

        {/* Live helpers */}
        <div className="row">
          <div className="hint">🔥 Est. Calories: <b>{isNaN(localCalories) ? 0 : localCalories}</b></div>
          <div className="hint">⏱ Pace: <b>{localPace}</b></div>
          <div className="hint">🛌 Rest: <b>{restHint(type, Number(durationMin) || 0)}</b></div>
        </div>

        <div style={{ marginTop: 10 }}>
          <button className="btn-primary" onClick={saveSession} disabled={saving}>
            {saving ? "Saving..." : "Save Session"}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="panel" style={{ marginTop: 18 }}>
        <div className="table-head">Recent Sessions</div>
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Type</th>
              <th>Distance</th>
              <th>Duration</th>
              <th>Pace</th>
              <th>Calories</th>
              <th>Water (ml)</th>
              <th>Rest Tip</th>
            </tr>
          </thead>
          <tbody>
            {sessions.length ? sessions.map((s) => (
              <tr key={s._id}>
                <td>{new Date(s.endedAt).toLocaleString()}</td>
                <td>{s.type}</td>
                <td>{s.distanceKm ? s.distanceKm.toFixed(2) : "—"}</td>
                <td>{s.durationMin} min</td>
                <td>{s.pace || "—"}</td>
                <td>{s.calories}</td>
                <td>{s.waterMl || 0}</td>
                <td>{Math.floor((s.restRecommendedSec||0)/60)}m {(s.restRecommendedSec||0)%60}s</td>
              </tr>
            )) : (
              <tr><td colSpan="8" style={{ textAlign: "center", padding: 12 }}>No sessions yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
