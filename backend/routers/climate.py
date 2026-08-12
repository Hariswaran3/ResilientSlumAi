from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, Dict, Any
from services.climate_service import (
    predict_flood_risk,
    analyze_climate_indicators,
    get_weather_series,
    get_heatmap_grid,
    get_safe_zones
)
from services.openweather_service import fetch_real_weather

router = APIRouter(prefix="/api/climate", tags=["Climate Simulation Agent (Agent 2)"])

class ClimateInput(BaseModel):
    rainfall: float = 120.0
    temperature: float = 32.0
    humidity: float = 85.0
    elevation: float = 5.0
    water_body: int = 1
    drainage_cap: float = 0.4
    lat: Optional[float] = 23.8
    lon: Optional[float] = 90.4

@router.get("/weather")
def weather_endpoint(days: int = 30):
    return get_weather_series(days)

@router.post("/flood-prediction")
def flood_prediction_endpoint(inp: ClimateInput):
    return predict_flood_risk(
        rainfall=inp.rainfall,
        temperature=inp.temperature,
        humidity=inp.humidity,
        elevation=inp.elevation,
        water_body=inp.water_body,
        drainage_cap=inp.drainage_cap
    )

@router.post("/climate-analysis")
def climate_analysis_endpoint(inp: ClimateInput):
    return analyze_climate_indicators(
        rainfall=inp.rainfall,
        temperature=inp.temperature,
        humidity=inp.humidity,
        elevation=inp.elevation,
        water_body=inp.water_body,
        drainage_cap=inp.drainage_cap
    )

@router.post("/risk-score")
def risk_score_endpoint(inp: ClimateInput):
    pred = predict_flood_risk(
        rainfall=inp.rainfall,
        temperature=inp.temperature,
        humidity=inp.humidity,
        elevation=inp.elevation,
        water_body=inp.water_body,
        drainage_cap=inp.drainage_cap
    )
    heat = max(0.0, (inp.temperature - 30.0) * 0.05)
    drought = max(0.0, (60.0 - inp.humidity) * 0.01)
    flood_prob = pred["flood_probability"] / 100.0
    
    composite = round(min(1.0, flood_prob * 0.6 + heat * 0.25 + drought * 0.15), 3)
    
    return {
        "composite_risk_score": round(composite * 100.0, 1),
        "risk_level": pred["risk_level"],
        "breakdown": {
            "flood_risk": round(flood_prob * 100.0, 1),
            "heat_risk": round(heat * 100.0, 1),
            "drought_risk": round(drought * 100.0, 1)
        },
        "recommendation": (
            "Evacuate immediately" if composite > 0.75 else
            "Issue flood warning" if composite > 0.55 else
            "Monitor closely" if composite > 0.35 else
            "No immediate action"
        )
    }

@router.get("/heatmap")
def heatmap_endpoint(limit: int = 500):
    return get_heatmap_grid(limit)

@router.get("/safe-zones")
def safe_zones_endpoint():
    return get_safe_zones()

@router.get("/realweather")
def real_weather_endpoint(
    api_key: str = Query(..., description="OpenWeatherMap API key"),
    city: Optional[str] = Query(None, description="City name e.g. 'Mumbai'"),
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
):
    """
    Fetches LIVE real-time weather from OpenWeatherMap API.
    Returns current conditions + 5-day forecast.
    """
    try:
        return fetch_real_weather(api_key=api_key, city=city, lat=lat, lon=lon)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"OpenWeatherMap API error: {str(e)}")
