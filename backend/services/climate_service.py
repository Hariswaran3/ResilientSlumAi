import os
import json
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, List, Optional
from pathlib import Path

# Paths to climate agent resources
CLIMATE_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent / "climate-agent" / "climate-agent" / "backend"
MODELS_DIR = CLIMATE_BACKEND_DIR / "models"
DATA_DIR = CLIMATE_BACKEND_DIR / "data"

# Load ML Models
def _load_model(filename: str):
    p = MODELS_DIR / filename
    if p.exists():
        try:
            return joblib.load(p)
        except Exception:
            return None
    return None

rf_flood = _load_model("rf_flood.pkl")
xgb_flood = _load_model("xgb_flood.pkl")
rf_depth = _load_model("rf_depth.pkl")
scaler = _load_model("scaler.pkl")

# Load Datasets
heatmap_grid = []
safe_zones_list = []
weather_series_df = None

if (DATA_DIR / "heatmap_grid.json").exists():
    try:
        with open(DATA_DIR / "heatmap_grid.json", "r") as f:
            heatmap_grid = json.load(f)
    except Exception:
        pass

if (DATA_DIR / "safe_zones.json").exists():
    try:
        with open(DATA_DIR / "safe_zones.json", "r") as f:
            safe_zones_list = json.load(f)
    except Exception:
        pass

if (DATA_DIR / "weather_series.csv").exists():
    try:
        weather_series_df = pd.read_csv(DATA_DIR / "weather_series.csv")
    except Exception:
        pass

def scale_climate_features(rainfall: float, temperature: float, humidity: float, elevation: float, water_body: int, drainage_cap: float):
    row = [[rainfall, temperature, humidity, elevation, water_body, drainage_cap]]
    if scaler is not None:
        try:
            return scaler.transform(row)
        except Exception:
            return np.array(row)
    return np.array(row)

def get_risk_label(score: float) -> str:
    if score >= 0.75:
        return "Critical"
    if score >= 0.55:
        return "High"
    if score >= 0.35:
        return "Moderate"
    return "Low"

def predict_flood_risk(rainfall: float = 120.0, temperature: float = 32.0, humidity: float = 85.0, elevation: float = 5.0, water_body: int = 1, drainage_cap: float = 0.4) -> Dict[str, Any]:
    X = scale_climate_features(rainfall, temperature, humidity, elevation, water_body, drainage_cap)
    
    if rf_flood is not None and xgb_flood is not None:
        try:
            rf_prob = float(rf_flood.predict_proba(X)[0][1])
            xgb_prob = float(xgb_flood.predict_proba(X)[0][1])
            ensemble = round((rf_prob + xgb_prob) / 2.0, 3)
        except Exception:
            ensemble = 0.65
            rf_prob, xgb_prob = 0.65, 0.65
    else:
        # Heuristic fallback if models not loaded
        base_score = (rainfall / 200.0) * 0.5 + (water_body * 0.25) + ((1.0 - drainage_cap) * 0.25)
        ensemble = round(float(np.clip(base_score, 0.05, 0.98)), 3)
        rf_prob, xgb_prob = ensemble, ensemble

    if rf_depth is not None:
        try:
            depth = float(rf_depth.predict(X)[0]) if ensemble > 0.4 else 0.0
            depth = round(max(0.0, depth), 2)
        except Exception:
            depth = round(ensemble * 2.2, 2)
    else:
        depth = round(ensemble * 2.2, 2)
        
    affected_houses = int(max(0, depth * 110 + int(ensemble * 45)))
    affected_families = int(affected_houses * 4.2)
    
    return {
        "flood_probability": round(ensemble * 100.0, 1),
        "flood_risk": int(ensemble > 0.45),
        "flood_depth_m": depth,
        "affected_houses": affected_houses,
        "affected_families": affected_families,
        "risk_level": get_risk_label(ensemble),
        "model_scores": {
            "random_forest": round(rf_prob, 3),
            "xgboost": round(xgb_prob, 3)
        }
    }

def analyze_climate_indicators(rainfall: float, temperature: float, humidity: float, elevation: float, water_body: int, drainage_cap: float) -> Dict[str, Any]:
    heat_island = round(max(0.0, (temperature - 30.0) * 1.8 + (100.0 - humidity) * 0.1), 2)
    drainage_ok = drainage_cap > 0.5
    water_flow = round(rainfall * (1.0 - drainage_cap) * (1.0 + water_body * 0.3), 2)
    
    return {
        "heat_island_index": heat_island,
        "heat_island_level": "High" if heat_island > 5.0 else "Moderate" if heat_island > 2.0 else "Low",
        "water_flow_mm": water_flow,
        "drainage_status": "Adequate" if drainage_ok else "Insufficient",
        "drainage_path_score": round(drainage_cap * 100.0, 1),
        "evaporation_rate": round(0.0023 * (temperature + 17.8) * humidity * 0.01, 3),
    }

def get_weather_series(days: int = 30) -> Dict[str, Any]:
    if weather_series_df is not None:
        records = weather_series_df.head(days).to_dict(orient="records")
        latest = records[-1] if records else {}
        return {
            "current": latest,
            "series": records,
            "summary": {
                "avg_rainfall": round(float(weather_series_df["rainfall"].mean()), 1),
                "avg_temperature": round(float(weather_series_df["temperature"].mean()), 1),
                "avg_humidity": round(float(weather_series_df["humidity"].mean()), 1),
            }
        }
    return {
        "current": {"day": 1, "rainfall": 120.0, "temperature": 32.0, "humidity": 85.0},
        "series": [],
        "summary": {"avg_rainfall": 115.0, "avg_temperature": 31.5, "avg_humidity": 82.0}
    }

def get_heatmap_grid(limit: int = 500) -> Dict[str, Any]:
    return {"cells": heatmap_grid[:limit], "total": len(heatmap_grid)}

def get_safe_zones() -> Dict[str, Any]:
    return {"safe_zones": safe_zones_list, "count": len(safe_zones_list)}
