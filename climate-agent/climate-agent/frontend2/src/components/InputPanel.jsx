import { useState } from "react";

const defaults = {
  rainfall: 120, temperature: 34, humidity: 85,
  elevation: 5, water_body: 1, drainage_cap: 0.3,
  lat: 23.8, lon: 90.4
};

const fields = [
  { key: "rainfall",     label: "Rainfall (mm)",    min: 0,   max: 300, step: 1  },
  { key: "temperature",  label: "Temperature (°C)", min: 15,  max: 50,  step: 0.5},
  { key: "humidity",     label: "Humidity (%)",     min: 0,   max: 100, step: 1  },
  { key: "elevation",    label: "Elevation (m)",    min: 0,   max: 100, step: 0.5},
  { key: "drainage_cap", label: "Drainage Cap",     min: 0,   max: 1,   step: 0.05},
];

export default function InputPanel({ onAnalyze, loading }) {
  const [vals, setVals] = useState(defaults);

  const set = (k, v) => setVals(p => ({ ...p, [k]: parseFloat(v) }));

  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: 16 }}>
      <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 12 }}>Climate Parameters</div>
      {fields.map(({ key, label, min, max, step }) => (
        <div key={key} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#cbd5e1", fontSize: 12, marginBottom: 3 }}>
            <span>{label}</span><span style={{ color: "#38bdf8" }}>{vals[key]}</span>
          </div>
          <input type="range" min={min} max={max} step={step} value={vals[key]}
            onChange={e => set(key, e.target.value)}
            style={{ width: "100%", accentColor: "#3b82f6" }} />
        </div>
      ))}
      <div style={{ marginBottom: 10 }}>
        <label style={{ color: "#cbd5e1", fontSize: 12 }}>
          <input type="checkbox" checked={vals.water_body === 1}
            onChange={e => set("water_body", e.target.checked ? 1 : 0)}
            style={{ marginRight: 6, accentColor: "#3b82f6" }} />
          Near Water Body
        </label>
      </div>
      <button onClick={() => onAnalyze(vals)} disabled={loading}
        style={{
          width: "100%", padding: "10px 0", borderRadius: 8, border: "none",
          background: loading ? "#334155" : "#3b82f6", color: "#fff",
          fontWeight: 700, fontSize: 14, cursor: loading ? "not-allowed" : "pointer"
        }}>
        {loading ? "Analyzing…" : "Run Analysis"}
      </button>
    </div>
  );
}
