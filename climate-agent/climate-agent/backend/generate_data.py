import numpy as np
import pandas as pd
import json, os

np.random.seed(42)
N = 500

# Grid: 20x25 lat/lon cells over a sample region (e.g., Bangladesh delta)
lats = np.linspace(23.5, 24.5, 20)
lons = np.linspace(90.0, 91.0, 25)
grid_lats, grid_lons = np.meshgrid(lats, lons)

def make_climate_df(n=N):
    rainfall      = np.random.gamma(shape=3, scale=40, size=n)          # mm/day
    temperature   = np.random.normal(32, 5, n)                           # °C
    humidity      = np.random.uniform(60, 100, n)                        # %
    elevation     = np.random.exponential(scale=15, size=n)              # metres
    water_body    = np.random.choice([0, 1], n, p=[0.7, 0.3])           # binary
    drainage_cap  = np.random.uniform(0.1, 1.0, n)                      # 0-1 score
    lat           = np.random.uniform(23.5, 24.5, n)
    lon           = np.random.uniform(90.0, 91.0, n)

    # Flood risk label: heuristic
    risk_score = (
        0.35 * (rainfall / rainfall.max()) +
        0.25 * (1 - elevation / elevation.max()) +
        0.20 * water_body +
        0.20 * (1 - drainage_cap)
    )
    flood_risk = (risk_score > 0.45).astype(int)
    flood_depth = np.where(flood_risk, np.random.uniform(0.3, 3.0, n), 0.0)

    return pd.DataFrame({
        "lat": lat, "lon": lon,
        "rainfall": rainfall, "temperature": temperature,
        "humidity": humidity, "elevation": elevation,
        "water_body": water_body, "drainage_cap": drainage_cap,
        "risk_score": risk_score, "flood_risk": flood_risk,
        "flood_depth": flood_depth
    })

def make_heatmap_grid():
    rows = []
    for la in lats:
        for lo in lons:
            rainfall   = np.random.gamma(3, 40)
            elevation  = np.random.exponential(15)
            water_body = int(np.random.random() < 0.3)
            drain      = np.random.uniform(0.1, 1.0)
            rs = 0.35*(rainfall/200) + 0.25*(1-min(elevation,100)/100) + 0.20*water_body + 0.20*(1-drain)
            rows.append({"lat": round(la,4), "lon": round(lo,4),
                         "risk_score": round(min(rs,1),3),
                         "flood_risk": int(rs > 0.45),
                         "rainfall": round(rainfall,1),
                         "elevation": round(elevation,1)})
    return rows

def make_weather_series(days=30):
    dates = pd.date_range("2024-06-01", periods=days)
    return pd.DataFrame({
        "date": dates.strftime("%Y-%m-%d"),
        "rainfall": np.random.gamma(3, 35, days).round(1),
        "temperature": np.random.normal(32, 3, days).round(1),
        "humidity": np.random.uniform(65, 98, days).round(1),
        "wind_speed": np.random.uniform(5, 40, days).round(1)
    })

os.makedirs("data", exist_ok=True)
df = make_climate_df()
df.to_csv("data/climate_dataset.csv", index=False)

heatmap = make_heatmap_grid()
with open("data/heatmap_grid.json", "w") as f:
    json.dump(heatmap, f)

weather = make_weather_series()
weather.to_csv("data/weather_series.csv", index=False)

# Safe zones: low risk cells
safe = [h for h in heatmap if h["risk_score"] < 0.25][:10]
with open("data/safe_zones.json", "w") as f:
    json.dump(safe, f)

print(f"Dataset: {len(df)} rows | Heatmap: {len(heatmap)} cells | Safe zones: {len(safe)}")
