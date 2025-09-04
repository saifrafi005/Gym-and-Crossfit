// src/features/Settings.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import axios from "axios";
import "../styles/Settings.css";

// ✅ Axios ka baseURL set kar diya
const api = axios.create({
  baseURL: "http://localhost:5000/api/settings",
});

const TABS = [
  { key: "account", label: "👤 Account" },
  { key: "goals", label: "🎯 Goals & Preferences" },
  { key: "reminders", label: "🔔 Reminders" },
  { key: "theme", label: "🎨 Theme & Display" },
  { key: "security", label: "🔐 Security & Privacy" },
];

export default function Settings() {
  const token = localStorage.getItem("token");
  const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

  const [tab, setTab] = useState("account");

  // Forms
  const [profile, setProfile] = useState({ name:"", email:"", age:"", heightCm:"", weightKg:"", photoUrl:"" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword:"", newPassword:"" });

  const [goals, setGoals] = useState({ fitnessGoal:"", dailyCaloriesTarget:"", preferredWorkout:"" });
  const [reminders, setReminders] = useState({ water:false, workout:false, meal:false });
  const [theme, setTheme] = useState({ mode:"light", accent:"#3b82f6" });
  const [twoFA, setTwoFA] = useState(false);

  // ✅ useCallback me wrap kiya so dependency stable rahe
  const load = useCallback(async () => {
    const { data } = await api.get("/", { headers });
    const s = data.settings || {};
    setProfile({
      name: s.profile?.name || "",
      email: s.profile?.email || "",
      age: s.profile?.age ?? "",
      heightCm: s.profile?.heightCm ?? "",
      weightKg: s.profile?.weightKg ?? "",
      photoUrl: s.profile?.photoUrl || "",
    });
    setGoals({
      fitnessGoal: s.goals?.fitnessGoal || "",
      dailyCaloriesTarget: s.goals?.dailyCaloriesTarget ?? "",
      preferredWorkout: s.goals?.preferredWorkout || "",
    });
    setReminders({
      water: !!s.reminders?.water,
      workout: !!s.reminders?.workout,
      meal: !!s.reminders?.meal,
    });
    setTheme({
      mode: s.theme?.mode || "light",
      accent: s.theme?.accent || "#3b82f6",
    });
    setTwoFA(!!s.security?.twoFactorEnabled);
  }, [headers]);

  useEffect(() => {
    load().catch(() => alert("Failed to load settings"));
  }, [load]);

  // Actions
  const saveProfile = async () => {
    await api.put("/profile", {
      name: profile.name,
      email: profile.email,
      age: Number(profile.age) || null,
      heightCm: Number(profile.heightCm) || null,
      weightKg: Number(profile.weightKg) || null,
      photoUrl: profile.photoUrl,
    }, { headers });
    alert("Profile saved");
    load();
  };

  const changePassword = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      return alert("Both current and new password required");
    }
    await api.put("/password", passwordForm, { headers });
    alert("Password changed");
    setPasswordForm({ currentPassword:"", newPassword:"" });
  };

  const saveGoals = async () => {
    await api.put("/goals", {
      fitnessGoal: goals.fitnessGoal,
      dailyCaloriesTarget: Number(goals.dailyCaloriesTarget) || 0,
      preferredWorkout: goals.preferredWorkout,
    }, { headers });
    alert("Goals saved");
    load();
  };

  const saveReminders = async () => {
    await api.put("/reminders", reminders, { headers });
    alert("Reminders saved");
    load();
  };

  const saveTheme = async () => {
    await api.put("/theme", theme, { headers });
    alert("Theme saved");
    document.documentElement.setAttribute("data-theme", theme.mode);
    document.documentElement.style.setProperty("--accent", theme.accent);
  };

  const toggle2FA = async (enabled) => {
    await api.post("/twofactor", { enabled }, { headers });
    setTwoFA(enabled);
    alert(`Two-factor ${enabled ? "enabled" : "disabled"}`);
  };

  const downloadData = () => {
    window.location.href = "http://localhost:5000/api/settings/download-data";
  };

  const clearHistory = async () => {
    if (!window.confirm("This will delete your workout/diet/progress history. Continue?")) return;
    await api.delete("/clear-history", { headers });
    alert("History cleared");
  };

  return (
    <div className="st-container">
      <h2 className="st-title">⚙️ Settings</h2>

      <div className="st-tabs">
        {TABS.map(t=>(
          <button key={t.key} className={`st-tab ${tab===t.key?"active":""}`} onClick={()=>setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {/* 👤 Account */}
      {tab==="account" && (
        <div className="st-grid">
          <div className="st-panel">
            <div className="st-head">Edit Profile</div>
            <div className="st-form">
              <label>Name</label>
              <input value={profile.name} onChange={e=>setProfile(p=>({...p, name:e.target.value}))} />
              <label>Email</label>
              <input value={profile.email} onChange={e=>setProfile(p=>({...p, email:e.target.value}))} />
              <div className="st-row2">
                <div>
                  <label>Age</label>
                  <input type="number" value={profile.age} onChange={e=>setProfile(p=>({...p, age:e.target.value}))} />
                </div>
                <div>
                  <label>Height (cm)</label>
                  <input type="number" value={profile.heightCm} onChange={e=>setProfile(p=>({...p, heightCm:e.target.value}))} />
                </div>
                <div>
                  <label>Weight (kg)</label>
                  <input type="number" value={profile.weightKg} onChange={e=>setProfile(p=>({...p, weightKg:e.target.value}))} />
                </div>
              </div>
              <label>Profile Photo URL</label>
              <input value={profile.photoUrl} onChange={e=>setProfile(p=>({...p, photoUrl:e.target.value}))} placeholder="https://..." />
              {profile.photoUrl ? <img src={profile.photoUrl} alt="profile" className="st-avatar" /> : null}
              <button className="btn-primary" onClick={saveProfile}>Save Profile</button>
            </div>
          </div>

          <div className="st-panel">
            <div className="st-head">Change Password</div>
            <div className="st-form">
              <label>Current Password</label>
              <input type="password" value={passwordForm.currentPassword} onChange={e=>setPasswordForm(f=>({...f, currentPassword:e.target.value}))} />
              <label>New Password</label>
              <input type="password" value={passwordForm.newPassword} onChange={e=>setPasswordForm(f=>({...f, newPassword:e.target.value}))} />
              <button className="btn" onClick={changePassword}>Update Password</button>
            </div>
          </div>
        </div>
      )}

      {/* 🎯 Goals */}
      {tab==="goals" && (
        <div className="st-panel">
          <div className="st-head">Goals & Preferences</div>
          <div className="st-form">
            <label>Fitness Goal</label>
            <select value={goals.fitnessGoal} onChange={e=>setGoals(g=>({...g, fitnessGoal:e.target.value}))}>
              <option value="">Select…</option>
              <option value="loss">Weight Loss</option>
              <option value="gain">Muscle Gain</option>
              <option value="maintain">Maintain</option>
            </select>
            <label>Daily Calories Target</label>
            <input type="number" value={goals.dailyCaloriesTarget} onChange={e=>setGoals(g=>({...g, dailyCaloriesTarget:e.target.value}))} />
            <label>Preferred Workout</label>
            <select value={goals.preferredWorkout} onChange={e=>setGoals(g=>({...g, preferredWorkout:e.target.value}))}>
              <option value="">Select…</option>
              <option value="cardio">Cardio</option>
              <option value="strength">Strength</option>
              <option value="yoga">Yoga</option>
              <option value="mix">Mix</option>
            </select>
            <button className="btn-primary" onClick={saveGoals}>Save Goals</button>
          </div>
        </div>
      )}

      {/* 🔔 Reminders */}
      {tab==="reminders" && (
        <div className="st-panel">
          <div className="st-head">Reminders</div>
          <div className="st-toggles">
            <label className="st-toggle">
              <input type="checkbox" checked={reminders.water} onChange={e=>setReminders(r=>({...r, water:e.target.checked}))} />
              <span>Water Intake Reminder</span>
            </label>
            <label className="st-toggle">
              <input type="checkbox" checked={reminders.workout} onChange={e=>setReminders(r=>({...r, workout:e.target.checked}))} />
              <span>Workout Reminder</span>
            </label>
            <label className="st-toggle">
              <input type="checkbox" checked={reminders.meal} onChange={e=>setReminders(r=>({...r, meal:e.target.checked}))} />
              <span>Meal Reminder</span>
            </label>
          </div>
          <button className="btn-primary" onClick={saveReminders}>Save Reminders</button>
        </div>
      )}

      {/* 🎨 Theme */}
      {tab==="theme" && (
        <div className="st-panel">
          <div className="st-head">Theme & Display</div>
          <div className="st-form">
            <label>Mode</label>
            <div className="st-row">
              <label className="st-radio">
                <input type="radio" checked={theme.mode==="light"} onChange={()=>setTheme(t=>({...t, mode:"light"}))} />
                <span>Light</span>
              </label>
              <label className="st-radio">
                <input type="radio" checked={theme.mode==="dark"} onChange={()=>setTheme(t=>({...t, mode:"dark"}))} />
                <span>Dark</span>
              </label>
            </div>
            <label>Accent Color</label>
            <input type="color" value={theme.accent} onChange={e=>setTheme(t=>({...t, accent:e.target.value}))} />
            <button className="btn" onClick={saveTheme}>Apply Theme</button>
          </div>
        </div>
      )}

      {/* 🔐 Security */}
      {tab==="security" && (
        <div className="st-grid">
          <div className="st-panel">
            <div className="st-head">Two-Factor Authentication</div>
            <div className="st-form">
              <div className="st-row">
                <span>Status: <b>{twoFA ? "Enabled" : "Disabled"}</b></span>
              </div>
              <div className="st-row">
                {!twoFA ? (
                  <button className="btn-primary" onClick={()=>toggle2FA(true)}>Enable 2FA</button>
                ) : (
                  <button className="btn-outline" onClick={()=>toggle2FA(false)}>Disable 2FA</button>
                )}
              </div>
            </div>
          </div>

          <div className="st-panel">
            <div className="st-head">Data Controls</div>
            <div className="st-form">
              <button className="btn" onClick={downloadData}>Download My Data (JSON)</button>
              <button className="btn-danger" onClick={clearHistory}>Clear History / Reset Progress</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
