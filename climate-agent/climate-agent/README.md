# Climate Simulation Agent

AI-powered flood risk and climate hazard prediction system.

## Architecture

```
climate-agent/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── generate_data.py     # Dummy dataset generator
│   ├── train_models.py      # ML model training (RF + XGBoost)
│   ├── requirements.txt
│   ├── data/
│   │   ├── climate_dataset.csv   # 500-row training data
│   │   ├── heatmap_grid.json     # 500-cell geo grid
│   │   ├── weather_series.csv    # 30-day weather series
│   │   └── safe_zones.json       # Low-risk zones
│   └── models/
│       ├── rf_flood.pkl     # Random Forest classifier
│       ├── xgb_flood.pkl    # XGBoost classifier
│       ├── rf_depth.pkl     # Flood depth regressor
│       └── scaler.pkl       # Feature scaler
└── frontend2/
    └── src/
        ├── App.jsx
        ├── api/client.js
        └── components/
            ├── RiskCards.jsx
            ├── WeatherCharts.jsx
            ├── FloodMap.jsx
            ├── InputPanel.jsx
            └── SafeZonesPanel.jsx
```

## Quick Start

### Backend
```bash
start_backend.bat
# OR manually:
cd backend
pip install -r requirements.txt
python generate_data.py
python train_models.py
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
start_frontend.bat
# OR manually:
cd frontend2
npm install
npm run dev
```

- Backend: http://localhost:8000
- Frontend: http://localhost:5173
- API Docs: http://localhost:8000/docs

## API Endpoints

| Method | Endpoint               | Description                        |
|--------|------------------------|------------------------------------|
| GET    | /api/weather           | 30-day weather series + current    |
| POST   | /api/flood-prediction  | Flood probability + depth          |
| POST   | /api/climate-analysis  | Heat island, drainage, water flow  |
| POST   | /api/risk-score        | Composite climate risk score       |
| GET    | /api/heatmap           | Geo grid risk cells (500 cells)    |
| GET    | /api/safe-zones        | Low-risk safe zone coordinates     |
| GET    | /api/flooded-areas     | High-risk flooded cell coordinates |

## POST Request Body (flood-prediction, risk-score, climate-analysis)

```json
{
  "rainfall":     120.0,
  "temperature":  34.0,
  "humidity":     85.0,
  "elevation":    5.0,
  "water_body":   1,
  "drainage_cap": 0.3,
  "lat":          23.8,
  "lon":          90.4
}
```

## Sample Response — /api/flood-prediction

```json
{
  "flood_probability": 92.0,
  "flood_risk": 1,
  "flood_depth_m": 1.2,
  "affected_houses": 146,
  "affected_families": 620,
  "risk_level": "High",
  "model_scores": {
    "random_forest": 0.91,
    "xgboost": 0.93
  }
}
```

## ML Models

| Model              | Task                    | Features                                              |
|--------------------|-------------------------|-------------------------------------------------------|
| Random Forest      | Flood classification    | rainfall, temperature, humidity, elevation, water_body, drainage_cap |
| XGBoost            | Flood classification    | Same features                                         |
| Random Forest Reg. | Flood depth (metres)    | Same features                                         |

Ensemble: average of RF + XGBoost probabilities.

## Dashboard Tabs

- **Dashboard** — Input sliders + 4 weather charts (rainfall, temperature, humidity, wind)
- **Results**   — Risk cards, breakdown scores, climate analysis metrics
- **Map**       — Interactive Leaflet heatmap with safe zones overlay
- **Zones**     — Safe zones list + flooded areas list

## Input Parameters

| Parameter    | Unit    | Range     | Description                  |
|--------------|---------|-----------|------------------------------|
| rainfall     | mm/day  | 0–300     | Daily precipitation          |
| temperature  | °C      | 15–50     | Ambient temperature          |
| humidity     | %       | 0–100     | Relative humidity            |
| elevation    | metres  | 0–100     | Terrain elevation            |
| water_body   | binary  | 0 or 1    | Proximity to water body      |
| drainage_cap | score   | 0.0–1.0   | Drainage system capacity     |
