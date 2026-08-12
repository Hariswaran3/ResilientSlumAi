"""
Real OpenWeatherMap API integration service.
Uses the free-tier Current Weather + 5-day/3-hour Forecast endpoints.
"""
import httpx
from typing import Dict, Any, Optional

OWM_CURRENT  = "https://api.openweathermap.org/data/2.5/weather"
OWM_FORECAST = "https://api.openweathermap.org/data/2.5/forecast"
OWM_GEOCODE  = "http://api.openweathermap.org/geo/1.0/direct"

WEATHER_ICON = "https://openweathermap.org/img/wn/{code}@2x.png"


def _celsius(k: float) -> float:
    return round(k - 273.15, 1)


def _parse_current(raw: dict) -> Dict[str, Any]:
    """Flatten raw OWM current-weather JSON into our schema."""
    main   = raw.get("main", {})
    wind   = raw.get("wind", {})
    rain   = raw.get("rain", {})
    snow   = raw.get("snow", {})
    clouds = raw.get("clouds", {})
    sys    = raw.get("sys", {})
    wlist  = raw.get("weather", [{}])
    w      = wlist[0] if wlist else {}

    rain_1h = rain.get("1h", 0.0)   # mm/h
    snow_1h = snow.get("1h", 0.0)   # mm/h

    temp      = main.get("temp", 0.0)       # already °C when units=metric
    feels     = main.get("feels_like", 0.0)
    humidity  = main.get("humidity", 0.0)
    pressure  = main.get("pressure", 1013)
    vis       = raw.get("visibility", 0) / 1000   # metres → km
    wind_spd  = wind.get("speed", 0.0)            # m/s
    wind_deg  = wind.get("deg", 0)
    cloudpct  = clouds.get("all", 0)
    icon_code = w.get("icon", "01d")

    return {
        "city":              raw.get("name", "Unknown"),
        "country":           sys.get("country", ""),
        "lat":               raw.get("coord", {}).get("lat", 0.0),
        "lon":               raw.get("coord", {}).get("lon", 0.0),
        "condition":         w.get("main", "Clear"),
        "description":       w.get("description", "").title(),
        "icon_code":         icon_code,
        "icon_url":          WEATHER_ICON.format(code=icon_code),
        "temperature_c":     round(float(temp), 1),
        "feels_like_c":      round(float(feels), 1),
        "humidity_pct":      float(humidity),
        "pressure_hpa":      float(pressure),
        "visibility_km":     round(float(vis), 1),
        "wind_speed_ms":     round(float(wind_spd), 1),
        "wind_speed_kmh":    round(float(wind_spd) * 3.6, 1),
        "wind_deg":          int(wind_deg),
        "cloud_cover_pct":   float(cloudpct),
        "rain_1h_mm":        round(float(rain_1h), 2),
        "snow_1h_mm":        round(float(snow_1h), 2),
        # Derived daily rainfall estimate (1-h × 24)
        "rainfall_daily_mm": round(float(rain_1h) * 24, 1),
    }


def _parse_forecast(raw: dict) -> list:
    """Extract a simplified 5-day daily summary from 3-hour forecast list."""
    seen_days: Dict[str, dict] = {}
    for item in raw.get("list", []):
        dt_txt = item["dt_txt"][:10]  # YYYY-MM-DD
        if dt_txt not in seen_days:
            seen_days[dt_txt] = {
                "date":         dt_txt,
                "temp_max":     item["main"]["temp_max"],
                "temp_min":     item["main"]["temp_min"],
                "humidity":     item["main"]["humidity"],
                "rain_mm":      item.get("rain", {}).get("3h", 0.0),
                "description":  item["weather"][0]["description"].title() if item.get("weather") else "",
                "icon_code":    item["weather"][0]["icon"] if item.get("weather") else "01d",
            }
        else:
            day = seen_days[dt_txt]
            day["temp_max"] = max(day["temp_max"], item["main"]["temp_max"])
            day["temp_min"] = min(day["temp_min"], item["main"]["temp_min"])
            day["rain_mm"]  = round(day["rain_mm"] + item.get("rain", {}).get("3h", 0.0), 2)

    forecast = []
    for d in list(seen_days.values())[:5]:
        d["temp_max"] = round(float(d["temp_max"]), 1)
        d["temp_min"] = round(float(d["temp_min"]), 1)
        d["icon_url"] = WEATHER_ICON.format(code=d["icon_code"])
        forecast.append(d)
    return forecast


def fetch_real_weather(
    api_key: str,
    city: Optional[str] = None,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Fetches live weather + 5-day forecast from OpenWeatherMap.

    Priority: lat/lon > city name
    Returns a unified dict with current conditions and forecast.
    Raises ValueError on bad API key or city not found.
    """
    if not api_key or len(api_key) < 10:
        raise ValueError("A valid OpenWeatherMap API key is required.")

    params_base: dict = {"appid": api_key, "units": "metric"}

    if lat is not None and lon is not None:
        location_params = {"lat": lat, "lon": lon}
    elif city:
        location_params = {"q": city}
    else:
        raise ValueError("Provide either city name or lat/lon coordinates.")

    with httpx.Client(timeout=10.0) as client:
        # Current weather
        cur_r = client.get(OWM_CURRENT, params={**params_base, **location_params})
        if cur_r.status_code == 401:
            raise ValueError("Invalid OpenWeatherMap API key.")
        if cur_r.status_code == 404:
            raise ValueError(f"City '{city}' not found on OpenWeatherMap.")
        cur_r.raise_for_status()
        current_raw = cur_r.json()

        # 5-day / 3-hour forecast
        # Use resolved lat/lon from current response for accuracy
        resolved_lat = current_raw["coord"]["lat"]
        resolved_lon = current_raw["coord"]["lon"]
        fcast_r = client.get(OWM_FORECAST, params={
            **params_base,
            "lat": resolved_lat,
            "lon": resolved_lon,
        })
        fcast_r.raise_for_status()
        forecast_raw = fcast_r.json()

    current  = _parse_current(current_raw)
    forecast = _parse_forecast(forecast_raw)

    return {
        "source":   "OpenWeatherMap Live API",
        "current":  current,
        "forecast": forecast,
        "summary": {
            "avg_rainfall":    round(sum(d["rain_mm"] for d in forecast) / max(len(forecast), 1), 1),
            "avg_temperature": round(sum(d["temp_max"] for d in forecast) / max(len(forecast), 1), 1),
            "avg_humidity":    float(current["humidity_pct"]),
        }
    }
