import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const riskColor = (score) => {
  if (score >= 0.75) return "#ef4444";
  if (score >= 0.55) return "#f97316";
  if (score >= 0.35) return "#eab308";
  return "#22c55e";
};

export default function FloodMap({ heatmap, safeZones, floodedAreas }) {
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: 16 }}>
      <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 10 }}>
        Flood Risk Heatmap
        <span style={{ marginLeft: 16, fontSize: 11 }}>
          {["#22c55e","#eab308","#f97316","#ef4444"].map((c,i) => (
            <span key={i} style={{ marginRight: 8 }}>
              <span style={{ display:"inline-block", width:10, height:10, background:c, borderRadius:2, marginRight:3 }}/>
              {["Low","Moderate","High","Critical"][i]}
            </span>
          ))}
        </span>
      </div>
      <MapContainer center={[24.0, 90.5]} zoom={9}
        style={{ height: 420, borderRadius: 8 }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="© OpenStreetMap"
        />
        {heatmap?.map((cell, i) => (
          <CircleMarker key={i}
            center={[cell.lat, cell.lon]}
            radius={6}
            pathOptions={{
              color: riskColor(cell.risk_score),
              fillColor: riskColor(cell.risk_score),
              fillOpacity: 0.65, weight: 0
            }}>
            <Tooltip>
              Risk: {(cell.risk_score * 100).toFixed(0)}% | Rain: {cell.rainfall}mm | Elev: {cell.elevation}m
            </Tooltip>
          </CircleMarker>
        ))}
        {safeZones?.map((z, i) => (
          <CircleMarker key={`sz-${i}`}
            center={[z.lat, z.lon]}
            radius={10}
            pathOptions={{ color: "#00ff88", fillColor: "#00ff88", fillOpacity: 0.9, weight: 2 }}>
            <Tooltip>✅ Safe Zone #{i + 1}</Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
