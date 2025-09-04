  import React, { useEffect, useMemo, useState, useCallback } from "react";
  import axios from "axios";
  import "../styles/DietPlans.css";

  import {
    LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
    ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, Legend
  } from "recharts";

  const MEALS = ["breakfast", "lunch", "dinner", "snacks"];

  export default function DietPlans() {
    const token = localStorage.getItem("token");
    const headers = useMemo(() => ({ Authorization: `Bearer ${token}` }), [token]);

    const todayISO = new Date().toISOString().slice(0, 10);
    const [date, setDate] = useState(todayISO);

    // foods
    const [query, setQuery] = useState("");
    const [foods, setFoods] = useState([]);

    // day log
    const [log, setLog] = useState(null);
    const [selectedMeal, setSelectedMeal] = useState("breakfast");
    const [customQty, setCustomQty] = useState(1);

    // summary
    const [rangeDays, setRangeDays] = useState(7);
    const [series, setSeries] = useState([]);

    // generator
    const [genInput, setGenInput] = useState({
      goal: "maintain",
      weightKg: 70,
      heightCm: 170,
      age: 25,
      sex: "m",
      activity: "moderate"
    });
    const [genResult, setGenResult] = useState(null);

    // load foods
    const searchFoods = useCallback(async () => {
      const { data } = await axios.get(
        `/api/diet/foods?q=${encodeURIComponent(query)}`, { headers }
      );
      setFoods(data.foods || []);
    }, [query, headers]);

    // load day
    const loadDay = useCallback(async () => {
      const { data } = await axios.get(`/api/diet/day?date=${date}`, { headers });
      setLog(data.log);
    }, [date, headers]);

    // load summary
    const loadSummary = useCallback(async () => {
      const { data } = await axios.get(`/api/diet/summary?days=${rangeDays}`, { headers });
      setSeries(data.series || []);
    }, [rangeDays, headers]);

    useEffect(() => { searchFoods().catch(() => {}); }, [searchFoods]); 
    useEffect(() => { loadDay().catch(() => {}); }, [loadDay]);      
    useEffect(() => { loadSummary().catch(() => {}); }, [loadSummary]);

    const addFood = async (f) => {
      const item = {
        name: f.name, serving: f.serving, calories: f.calories,
        protein: f.protein, carbs: f.carbs, fat: f.fat,
        quantity: Number(customQty || 1)
      };
      const { data } = await axios.post(
        "/api/diet/meal/add", { date, meal: selectedMeal, item }, { headers }
      );
      setLog(data.log);
      setCustomQty(1);
    };

    const removeFood = async (meal, index) => {
      const { data } = await axios.post(
        "/api/diet/meal/remove", { date, meal, index }, { headers }
      );
      setLog(data.log);
    };

    const addWater = async (ml) => {
      const { data } = await axios.patch("/api/diet/water", { date, amountMl: ml }, { headers });
      setLog(data.log);
    };

    const toggleCheat = async (value) => {
      const { data } = await axios.patch("/api/diet/cheat", { date, cheat: value }, { headers });
      setLog(data.log);
    };

    const generatePlan = async () => {
      const { data } = await axios.post("/api/diet/generate", genInput, { headers });
      setGenResult(data);
    };

    const pieData = [
      { name: "Protein (g)", value: log?.totals?.protein || 0 },
      { name: "Carbs (g)",   value: log?.totals?.carbs   || 0 },
      { name: "Fat (g)",     value: log?.totals?.fat     || 0 },
    ];
    const colors = ["#8884d8", "#82ca9d", "#ffc658"];

    return (
      <div className="diet-wrap">
        <h2 className="diet-title">🥗 Diet Plans</h2>

        {/* Quick header row */}
        <div className="diet-row">
          <div className="diet-card">
            <div className="diet-label">Date</div>
            <input className="diet-date" type="date" value={date} onChange={(e)=>setDate(e.target.value)} />
          </div>
          <div className="diet-card">
            <div className="diet-label">Calories (today)</div>
            <div className="diet-value">{log?.totals?.calories || 0}</div>
          </div>
          <div className="diet-card">
            <div className="diet-label">Water (ml)</div>
            <div className="diet-value">{log?.waterMl || 0}</div>
          </div>
          <div className="diet-card">
            <div className="diet-label">Cheat Day</div>
            <div className="diet-value">{log?.cheatDay ? "🍕 Yes" : "—"}</div>
          </div>
        </div>

        {/* Water + Cheat */}
        <div className="diet-row">
          <div className="diet-panel">
            <div className="diet-head">Hydration</div>
            <div className="diet-actions">
              <button className="btn" onClick={()=>addWater(250)}>+250 ml</button>
              <button className="btn" onClick={()=>addWater(500)}>+500 ml</button>
              <button className="btn" onClick={()=>addWater(750)}>+750 ml</button>
            </div>
          </div>
          <div className="diet-panel">
            <div className="diet-head">Cheat Day</div>
            <div className="diet-actions">
              <button className={`btn ${log?.cheatDay ? "btn-active" : ""}`} onClick={()=>toggleCheat(!log?.cheatDay)}>
                {log?.cheatDay ? "Disable" : "Enable"}
              </button>
            </div>
          </div>
        </div>

        {/* Food DB + Add */}
        <div className="diet-grid">
          <div className="diet-panel">
            <div className="diet-head">📚 Food Calaries</div>
            <div className="diet-search">
              <input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search food (e.g. Chicken, Roti, Apple)"/>
            </div>
            <div className="diet-meal-picker">
              <label>Meal:</label>
              <select value={selectedMeal} onChange={(e)=>setSelectedMeal(e.target.value)}>
                {MEALS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <label>Qty:</label>
              <input type="number" min="1" value={customQty} onChange={(e)=>setCustomQty(e.target.value)} style={{width:80}}/>
            </div>
            <div className="diet-food-list">
              {(foods||[]).map((f,i)=>(
                <div className="diet-food" key={i}>
                  <div className="diet-food-name">{f.name} <span className="muted">({f.serving})</span></div>
                  <div className="diet-food-kcal">{f.calories} kcal</div>
                  <button className="btn" onClick={()=>addFood(f)}>Add</button>
                </div>
              ))}
            </div>
          </div>

          <div className="diet-panel">
            <div className="diet-head">🍽️ My Daily Meals</div>
            {MEALS.map(meal => (
              <div key={meal} className="diet-meal">
                <div className="diet-meal-title">{meal.toUpperCase()}</div>
                <table className="diet-table">
                  <thead>
                    <tr>
                      <th>Item</th><th>Qty</th><th>kcal</th><th>P</th><th>C</th><th>F</th><th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(log?.meals?.[meal]||[]).map((it,idx)=>(
                      <tr key={idx}>
                        <td>{it.name} <span className="muted">({it.serving})</span></td>
                        <td>{it.quantity}</td>
                        <td>{Math.round(it.calories * it.quantity)}</td>
                        <td>{Math.round(it.protein * it.quantity)}</td>
                        <td>{Math.round(it.carbs * it.quantity)}</td>
                        <td>{Math.round(it.fat * it.quantity)}</td>
                        <td><button className="btn-outline" onClick={()=>removeFood(meal, idx)}>Remove</button></td>
                      </tr>
                    ))}
                    {!(log?.meals?.[meal]||[]).length && (
                      <tr><td colSpan="7" style={{textAlign:"center"}}>No items</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            ))}

            <div className="diet-totals">
              <div>Total: <b>{log?.totals?.calories || 0} kcal</b></div>
              <div>Protein: <b>{log?.totals?.protein || 0} g</b></div>
              <div>Carbs: <b>{log?.totals?.carbs || 0} g</b></div>
              <div>Fat: <b>{log?.totals?.fat || 0} g</b></div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="diet-panel">
          <div className="diet-head">📈 Calories Progress</div>
          <div className="diet-range">
            <span>Range:</span>
            <button className={`btn ${rangeDays===7?"btn-active":""}`} onClick={()=>setRangeDays(7)}>7D</button>
            <button className={`btn ${rangeDays===30?"btn-active":""}`} onClick={()=>setRangeDays(30)}>30D</button>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="calories" stroke="#8884d8" dot={false}/>
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={series}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="protein" />
                <Bar dataKey="carbs" />
                <Bar dataKey="fat" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" outerRadius={90} label>
                  {pieData.map((entry, index) => (
                    <Cell key={`c-${index}`} fill={colors[index % colors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Smart Generator */}
        <div className="diet-panel">
          <div className="diet-head">📊 Smart Diet Generator</div>
          <div className="gen-grid">
            <div>
              <label>Goal</label>
              <select value={genInput.goal} onChange={e=>setGenInput({...genInput, goal: e.target.value})}>
                <option value="loss">Weight Loss</option>
                <option value="maintain">Maintain</option>
                <option value="gain">Muscle Gain</option>
              </select>
            </div>
            <div><label>Weight (kg)</label><input type="number" value={genInput.weightKg} onChange={e=>setGenInput({...genInput, weightKg: Number(e.target.value)})}/></div>
            <div><label>Height (cm)</label><input type="number" value={genInput.heightCm} onChange={e=>setGenInput({...genInput, heightCm: Number(e.target.value)})}/></div>
            <div><label>Age</label><input type="number" value={genInput.age} onChange={e=>setGenInput({...genInput, age: Number(e.target.value)})}/></div>
            <div>
              <label>Sex</label>
              <select value={genInput.sex} onChange={e=>setGenInput({...genInput, sex: e.target.value})}>
                <option value="m">Male</option>
                <option value="f">Female</option>
              </select>
            </div>
            <div>
              <label>Activity</label>
              <select value={genInput.activity} onChange={e=>setGenInput({...genInput, activity: e.target.value})}>
                <option value="sedentary">Sedentary</option>
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="active">Active</option>
              </select>
            </div>
            <div className="gen-actions">
              <button className="btn" onClick={generatePlan}>Generate</button>
            </div>
          </div>

          {genResult && (
            <div className="gen-result">
              <div className="gen-targets">
                <div>Target: <b>{genResult.target.calories}</b> kcal</div>
                <div>P: <b>{genResult.target.protein}</b> g</div>
                <div>C: <b>{genResult.target.carbs}</b> g</div>
                <div>F: <b>{genResult.target.fat}</b> g</div>
              </div>
              <div className="gen-meals">
                {genResult.suggestion.map((m,i)=>(
                  <div key={i} className="gen-meal">
                    <div className="gen-meal-title">{m.meal.toUpperCase()}</div>
                    <ul>{m.items.map((x,xi)=><li key={xi}>• {x}</li>)}</ul>
                  </div>
                ))}
              </div>
              <div className="muted">{genResult.tip}</div>
            </div>
          )}
        </div>
      </div>
    );
  }
