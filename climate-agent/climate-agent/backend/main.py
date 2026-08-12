from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
import pandas as pd
import joblib, json, os
from typing import Optional

app = FastAPI(title="Climate Simulation Agent", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)

# ── Load artefacts ──────────────────────────────────────────────────────────
def load(path):
    return joblib.load(path) if os.path.exists(path) else None

rf      = load("models/rf_flood.pkl")
xgb     = load("models/xgb_flood.pkl")
depth_m = load("models/rf_depth.pkl")
scaler  = load("models/scaler.pkl")

with open("data/heatmap_grid.json")  as f: HEATMAP   = json.load(f)
with open("data/safe_zones.json")    as f: SAFE_ZONES = json.load(f)
weather_df = pd.read_csv("data/weather_series.csv")

FEATURES = ["rainfall", "temperature", "humidity", "elevation", "water_body", "drainage_cap"]

# ── Schemas ─────────────────────────────────────────────────────────────────
class ClimateInput(BaseModel):
    rainfall:     float
    temperature:  float
    humidity:     float
    elevation:    float
    water_body:   int   = 0
    drainage_cap: float = 0.5
    lat:          Optional[float] = 23.8
    lon:          Optional[float] = 90.4

# ── Helpers ──────────────────────────────────────────────────────────────────
def _scale(inp: ClimateInput):
    row = [[inp.rainfall, inp.temperature, inp.humidity,
            inp.elevation, inp.water_body, inp.drainage_cap]]
    return scaler.transform(row) if scaler else np.array(row)

def _risk_label(score: float) -> str:
    if score >= 0.75: return "Critical"
    if score >= 0.55: return "High"
    if score >= 0.35: return "Moderate"
    return "Low"

def _affected(depth: float):
    houses   = int(max(0, depth * 120 + np.random.randint(0, 20)))
    families = int(houses * 4.2)
    return houses, families

# ── Routes ───────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"status": "Climate Simulation Agent running"}

# 1. Weather API
@app.get("/api/weather")
def get_weather(days: int = 30):
    records = weather_df.head(days).to_dict(orient="records")
    latest  = records[-1] if records else {}
    return {
        "current": latest,
        "series":  records,
        "summary": {
            "avg_rainfall":    round(weather_df["rainfall"].mean(), 1),
            "avg_temperature": round(weather_df["temperature"].mean(), 1),
            "avg_humidity":    round(weather_df["humidity"].mean(), 1),
        }
    }

# 2. Flood Prediction
@app.post("/api/flood-prediction")
def flood_prediction(inp: ClimateInput):
    if not rf or not xgb:
        raise HTTPException(503, "Models not loaded. Run train_models.py first.")
    X = _scale(inp)
    rf_prob  = float(rf.predict_proba(X)[0][1])
    xgb_prob = float(xgb.predict_proba(X)[0][1])
    ensemble = round((rf_prob + xgb_prob) / 2, 3)
    depth    = float(depth_m.predict(X)[0]) if ensemble > 0.45 else 0.0
    depth    = round(max(0, depth), 2)
    houses, families = _affected(depth)
    return {
        "flood_probability": round(ensemble * 100, 1),
        "flood_risk":        int(ensemble > 0.45),
        "flood_depth_m":     depth,
        "affected_houses":   houses,
        "affected_families": families,
        "risk_level":        _risk_label(ensemble),
        "model_scores":      {"random_forest": round(rf_prob, 3), "xgboost": round(xgb_prob, 3)}
    }

# 3. Climate Analysis
@app.post("/api/climate-analysis")
def climate_analysis(inp: ClimateInput):
    heat_island = round(max(0, (inp.temperature - 30) * 1.8 + (100 - inp.humidity) * 0.1), 2)
    drainage_ok = inp.drainage_cap > 0.5
    water_flow  = round(inp.rainfall * (1 - inp.drainage_cap) * (1 + inp.water_body * 0.3), 2)
    return {
        "heat_island_index":   heat_island,
        "heat_island_level":   "High" if heat_island > 5 else "Moderate" if heat_island > 2 else "Low",
        "water_flow_mm":       water_flow,
        "drainage_status":     "Adequate" if drainage_ok else "Insufficient",
        "drainage_path_score": round(inp.drainage_cap * 100, 1),
        "evaporation_rate":    round(0.0023 * (inp.temperature + 17.8) * inp.humidity * 0.01, 3),
    }

# 4. Risk Score
@app.post("/api/risk-score")
def risk_score(inp: ClimateInput):
    if not rf:
        raise HTTPException(503, "Models not loaded.")
    X = _scale(inp)
    flood_p = float(rf.predict_proba(X)[0][1])
    heat    = max(0, (inp.temperature - 30) * 0.05)
    drought = max(0, (60 - inp.humidity) * 0.01)
    composite = round(min(1.0, flood_p * 0.6 + heat * 0.25 + drought * 0.15), 3)
    return {
        "composite_risk_score": round(composite * 100, 1),
        "risk_level":           _risk_label(composite),
        "breakdown": {
            "flood_risk":   round(flood_p * 100, 1),
            "heat_risk":    round(heat * 100, 1),
            "drought_risk": round(drought * 100, 1),
        },
        "recommendation": (
            "Evacuate immediately" if composite > 0.75 else
            "Issue flood warning"  if composite > 0.55 else
            "Monitor closely"      if composite > 0.35 else
            "No immediate action"
        )
    }

# 5. Heatmap API
@app.get("/api/heatmap")
def heatmap(limit: int = 500):
    return {"cells": HEATMAP[:limit], "total": len(HEATMAP)}

# 6. Safe Zones
@app.get("/api/safe-zones")
def safe_zones():
    return {"safe_zones": SAFE_ZONES, "count": len(SAFE_ZONES)}

# 7. Flooded Areas
@app.get("/api/flooded-areas")
def flooded_areas():
    flooded = [c for c in HEATMAP if c["flood_risk"] == 1]
    return {"flooded_areas": flooded[:50], "total_flooded": len(flooded)}
