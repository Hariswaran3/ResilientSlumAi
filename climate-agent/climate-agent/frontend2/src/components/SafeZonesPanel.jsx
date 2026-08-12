export default function SafeZonesPanel({ safeZones, floodedAreas }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      <div style={{ background: "#1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ color: "#22c55e", fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
          ✅ Safe Zones ({safeZones?.length ?? 0})
        </div>
        <div style={{ maxHeight: 200, overflowY: "auto" }}>
          {safeZones?.map((z, i) => (
            <div key={i} style={{
              display: "flex", justifyContent: "space-between",
              padding: "6px 0", borderBottom: "1px solid #334155",
              color: "#cbd5e1", fontSize: 12
            }}>
              <span>Zone {i + 1} ({z.lat.toFixed(3)}, {z.lon.toFixed(3)})</span>
              <span style={{ color: "#22c55e" }}>Risk: {(z.risk_score * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: "#1e293b", borderRadius: 10, padding: 16 }}>
        <div style={{ color: "#ef4444", fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
          🌊 Flooded Areas ({floodedAreas?.length ?? 0})
        </div>
        <div style={{ maxHeight: 200, overflowY: "auto" }}>
          {floodedAreas?.map((z, i) => (
            <div key={i} style={{
              display: "flex", justifyContent: "space-between",
              padding: "6px 0", borderBottom: "1px solid #334155",
              color: "#cbd5e1", fontSize: 12
            }}>
              <span>({z.lat.toFixed(3)}, {z.lon.toFixed(3)})</span>
              <span style={{ color: "#ef4444" }}>Risk: {(z.risk_score * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
