const COLORS = { Critical: "#ef4444", High: "#f97316", Moderate: "#eab308", Low: "#22c55e" };

export default function RiskCards({ flood, risk, climate }) {
  if (!flood || !risk) return null;
  const lvl = risk.risk_level;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
      {[
        { label: "Flood Risk",        value: `${flood.flood_probability}%`,   color: COLORS[lvl] },
        { label: "Flood Depth",       value: `${flood.flood_depth_m} m`,      color: "#3b82f6" },
        { label: "Affected Houses",   value: flood.affected_houses,           color: "#8b5cf6" },
        { label: "Affected Families", value: flood.affected_families,         color: "#ec4899" },
        { label: "Risk Level",        value: lvl,                             color: COLORS[lvl] },
        { label: "Heat Island",       value: climate?.heat_island_level ?? "—", color: "#f97316" },
      ].map(({ label, value, color }) => (
        <div key={label} style={{
          background: "#1e293b", borderRadius: 10, padding: "16px 20px",
          borderLeft: `4px solid ${color}`
        }}>
          <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>{label}</div>
          <div style={{ color, fontSize: 22, fontWeight: 700 }}>{value}</div>
        </div>
      ))}
    </div>
  );
}
