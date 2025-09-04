// src/App.js
import React, { useState } from "react";
import AuthToggle from "./components/AuthToggle";
import Dashboard from "./components/Dashboard"; // ✅ path correct karo (aapne galti se components likha tha)
import axios from "axios";

axios.defaults.baseURL = "http://localhost:5000";

function App() {
  const [user, setUser] = useState(null);

  const handleLogout = () => {
    localStorage.removeItem("token"); // ✅ agar token use ho raha hai
    setUser(null); // user ko logout kar do
  };

  return (
    <div>
      {user ? (
        <Dashboard user={user} onLogout={handleLogout} />
      ) : (
        <AuthToggle onLoginSuccess={setUser} />
      )}
    </div>
  );
}

export default App;
