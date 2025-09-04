// src/pages/Dashboard.jsx
import React, { useState } from "react";
import "../styles/Dashboard.css";

import Attendance from "../features/Attendance";
import RunningTracker from "../features/RunningTracker"; 
import WorkoutPlans from "../features/WorkoutPlans";
import DietPlans from "../features/DietPlans";
import ProgressReports from "../features/ProgressReports";
import Settings from "../features/Settings";

const Dashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState("attendance"); // default tab

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <h2>Gym & CrossFit</h2>
        <ul>
          <li onClick={() => setActiveTab("attendance")}>📅 Attendance</li>
          <li onClick={() => setActiveTab("running")}>🏃 Running Tracker</li>
          <li onClick={() => setActiveTab("workout")}>💪 Workout Plans</li>
          <li onClick={() => setActiveTab("diet")}>🥗 Diet Plans</li>
          <li onClick={() => setActiveTab("progress")}>📊 Progress Reports</li>
          <li onClick={() => setActiveTab("settings")}>⚙️ Settings</li>
        </ul>

        {/* 🚀 Logout Button */}
        <button className="logout-btn" onClick={onLogout}>
           Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        <h1>Welcome, {user?.name}!</h1>
        {activeTab === "attendance" && <Attendance />}
        {activeTab === "running" && <RunningTracker />}
        {activeTab === "workout" && <WorkoutPlans />}
        {activeTab === "diet" && <DietPlans />}
        {activeTab === "progress" && <ProgressReports />}
        {activeTab === "settings" && <Settings />}
      </main>
    </div>
  );
};

export default Dashboard;
