import { useEffect, useState } from "react";
import {
  getWeather, getHeatmap, getSafeZones, getFlooded,
  postFloodPred, postRiskScore, postClimate
} from "./api/client";
import RiskCards      from "./components/RiskCards";
import WeatherCharts  from "./components/WeatherCharts";
import FloodMap       from "./components/FloodMap";
import InputPanel     from "./components/InputPanel";
import SafeZonesPanel from "./components/SafeZonesPanel";

export default function App() {
  const [weather,      setWeather]      = useState(null);
  const [heatmap,      setHeatmap]      = useState([]);
  const [safeZones,    setSafeZones]    = useState([]);
  const [floodedAreas, setFloodedAreas] = useState([]);
  const [flood,        setFlood]        = useState(null);
  const [risk,         setRisk]         = useState(null);
  const [climate,      setClimate]      = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [tab,          setTab]          = useState("dashboard");

  useEffect(() => {
    Promise.all([getWeather(), getHeatmap(), getSafeZones(), getFlooded()])
      .then(([w, h, s, f]) => {
        setWeather(w.data);
        setHeatmap(h.data.cells);
        setSafeZones(s.data.safe_zones);
        setFloodedAreas(f.data.flooded_areas);
      })
      .catch(() => {});
  }, []);

  const handleAnalyze = async (vals) => {
    setLoading(true);
    try {
      const [f, r, c] = await Promise.all([
        postFloodPred(vals), postRiskScore(vals), postClimate(vals)
      ]);
      setFlood(f.data); setRisk(r.data); setClimate(c.data);
      setTab("results");
    } finally {
      setLoading(false);
    }
  };

  const TABS = ["dashboard", "results", "map", "zones"];

  return (
    <div style={{ minHeight: "100vh", background: "#0f172a", color: "#f1f5f9", fontFamily: "system-ui,sans-serif" }}>
      {/* Header */}
      <div style={{ background: "#1e293b", padding: "14px 24px", display: "flex", alignItems: "center", gap: 16, borderBottom: "1px solid #334155" }}>
        <span style={{ fontSize: 22 }}>🌊</span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>Climate Simulation Agent</div>
          <div style={{ color: "#64748b", fontSize: 12 }}>Flood Risk & Climate Hazard Prediction</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{
                padding: "6px 14px", borderRadius: 6, border: "none", cursor: "pointer",
                background: tab === t ? "#3b82f6" : "#334155",
                color: tab === t ? "#fff" : "#94a3b8", fontSize: 13, fontWeight: 600,
                textTransform: "capitalize"
              }}>{t}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: 20, maxWidth: 1400, margin: "0 auto" }}>

        {/* Weather summary bar */}
        {weather?.current && (
          <div style={{
            display: "flex", gap: 20, background: "#1e293b", borderRadius: 10,
            padding: "12px 20px", marginBottom: 16, flexWrap: "wrap"
          }}>
            {[
              { icon: "🌧", label: "Rainfall",    val: `${weather.current.rainfall} mm`  },
              { icon: "🌡", label: "Temperature", val: `${weather.current.temperature}°C` },
              { icon: "💧", label: "Humidity",    val: `${weather.current.humidity}%`     },
              { icon: "💨", label: "Wind",        val: `${weather.current.wind_speed} km/h`},
            ].map(({ icon, label, val }) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>{icon}</span>
                <div>
                  <div style={{ color: "#64748b", fontSize: 11 }}>{label}</div>
                  <div style={{ color: "#f1f5f9", fontWeight: 600, fontSize: 14 }}>{val}</div>
                </div>
              </div>
            ))}
            <div style={{ marginLeft: "auto", color: "#64748b", fontSize: 12, alignSelf: "center" }}>
              Safe Zones: <span style={{ color: "#22c55e", fontWeight: 700 }}>{safeZones.length}</span>
              &nbsp;|&nbsp; Flooded Cells: <span style={{ color: "#ef4444", fontWeight: 700 }}>{floodedAreas.length}</span>
            </div>
          </div>
        )}

        {/* Dashboard tab */}
        {tab === "dashboard" && (
          <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 16 }}>
            <InputPanel onAnalyze={handleAnalyze} loading={loading} />
            <WeatherCharts series={weather?.series} />
          </div>
        )}

        {/* Results tab */}
        {tab === "results" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {flood && risk
              ? <RiskCards flood={flood} risk={risk} climate={climate} />
              : <div style={{ color: "#64748b", textAlign: "center", padding: 40 }}>
                  Run an analysis from the Dashboard tab first.
                </div>
            }
            {risk && (
              <div style={{ background: "#1e293b", borderRadius: 10, padding: 16 }}>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>Risk Breakdown</div>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                  {Object.entries(risk.breakdown ?? {}).map(([k, v]) => (
                    <div key={k}>
                      <div style={{ color: "#64748b", fontSize: 11, textTransform: "capitalize" }}>{k.replace("_", " ")}</div>
                      <div style={{ color: "#38bdf8", fontSize: 20, fontWeight: 700 }}>{v}%</div>
                    </div>
                  ))}
                  <div style={{ marginLeft: "auto", alignSelf: "center" }}>
                    <div style={{ color: "#64748b", fontSize: 11 }}>Recommendation</div>
                    <div style={{ color: "#fbbf24", fontWeight: 600 }}>{risk.recommendation}</div>
                  </div>
                </div>
              </div>
            )}
            {climate && (
              <div style={{ background: "#1e293b", borderRadius: 10, padding: 16 }}>
                <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>Climate Analysis</div>
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                  {[
                    { label: "Heat Island Index", val: climate.heat_island_index },
                    { label: "Heat Island Level", val: climate.heat_island_level },
                    { label: "Water Flow (mm)",   val: climate.water_flow_mm     },
                    { label: "Drainage Status",   val: climate.drainage_status   },
                    { label: "Drainage Score",    val: `${climate.drainage_path_score}%` },
                  ].map(({ label, val }) => (
                    <div key={label}>
                      <div style={{ color: "#64748b", fontSize: 11 }}>{label}</div>
                      <div style={{ color: "#f1f5f9", fontWeight: 600, fontSize: 15 }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Map tab */}
        {tab === "map" && (
          <FloodMap heatmap={heatmap} safeZones={safeZones} floodedAreas={floodedAreas} />
        )}

        {/* Zones tab */}
        {tab === "zones" && (
          <SafeZonesPanel safeZones={safeZones} floodedAreas={floodedAreas} />
        )}
      </div>
    </div>
  );
}
