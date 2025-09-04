// src/features/Attendance.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import "../styles/Attendance.css";

const Attendance = () => {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, present: 0, absent: 0 });
  const [loading, setLoading] = useState(false);
  const [todayMarked, setTodayMarked] = useState(false);

  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");

  // ✅ GET records + summary
  useEffect(() => {
    const fetchAll = async () => {
      try {
        if (!userId || !token) {
          alert("Please login again.");
          return;
        }

        // 🔥 FIXED: userId hataya (backend already JWT se userId nikalta hai)
        const { data } = await axios.get("/api/attendance", {
          headers: { Authorization: `Bearer ${token}` },
        });

        setRecords(data.records || []);
        setSummary(data.summary || { total: 0, present: 0, absent: 0 });

        const today = new Date().toISOString().split("T")[0];
        setTodayMarked((data.records || []).some((r) => r.date === today));
      } catch (e) {
        console.error(e);
        alert("Failed to load attendance");
      }
    };
    fetchAll();
  }, [userId, token]);

  // ✅ POST mark attendance
  const markAttendance = async (status) => {
    try {
      setLoading(true);
      const { data } = await axios.post(
        "/api/attendance",
        { userId, status },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRecords((prev) => [data.record, ...(prev || [])]);
      setSummary(data.summary);

      const today = new Date().toISOString().split("T")[0];
      if (data.record?.date === today) setTodayMarked(true);
    } catch (e) {
      alert(e.response?.data?.message || "Failed to mark attendance. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="attendance-container" style={{ maxWidth: 720 }}>
      <h2 style={{ fontWeight: 900, fontSize: 32, marginBottom: 48, marginTop: 30 }}>
        📅 Attendance
      </h2>

      <div
        style={{
          background: "#f3f4f6",
          padding: 12,
          borderRadius: 10,
          marginBottom: 16,
        }}
      >
        ✅ Present: <b>{summary.present}</b> &nbsp;|&nbsp; ❌ Absent:{" "}
        <b>{summary.absent}</b> &nbsp;|&nbsp; 📊 Total: <b>{summary.total}</b>
      </div>

      <div style={{ marginBottom: 16 }}>
        {todayMarked ? (
          <div style={{ color: "#16a34a", fontWeight: 600 }}>
            ✅ You already marked today
          </div>
        ) : (
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => markAttendance("Present")}
              disabled={loading}
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                border: 0,
                background: "#22c55e",
                color: "#fff",
                fontWeight: 600,
              }}
            >
              {loading ? "Saving..." : "Mark Present"}
            </button>
            <button
              onClick={() => markAttendance("Absent")}
              disabled={loading}
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                border: 0,
                background: "#ef4444",
                color: "#fff",
                fontWeight: 600,
              }}
            >
              {loading ? "Saving..." : "Mark Absent"}
            </button>
          </div>
        )}
      </div>

      <h3 style={{ fontWeight: 600, marginBottom: 8 }}>📖 Records</h3>
      {records?.length ? (
        <ul style={{ paddingLeft: 18 }}>
          {records.map((r) => (
            <li key={r._id} style={{ marginBottom: 6 }}>
              <b>{r.date}</b> —{" "}
              {r.status === "Present" ? "Present ✅" : "Absent ❌"}
            </li>
          ))}
        </ul>
      ) : (
        <div>No attendance records yet.</div>
      )}
    </div>
  );
};

export default Attendance;
