"""
urban_optimizer.py — Compatibility shim
Delegates all calls to the new urban_ai_engine for backward compatibility.
"""
from services.urban_ai_engine import run_urban_ai_pipeline
from typing import Dict, Any, List


def optimize_urban_layout(
    objects: List[Dict[str, Any]],
    flood_risk_data: Dict[str, Any] = None,
    budget_limit: float = 6_500_000.0,
) -> Dict[str, Any]:
    """Backward-compatible wrapper around the new AI engine."""
    flood_risk = 0.60
    if flood_risk_data:
        flood_risk = float(flood_risk_data.get("flood_probability", 0.60))

    return run_urban_ai_pipeline(
        objects=objects,
        flood_risk=flood_risk,
        community_priority=0.70,
        budget_limit=budget_limit,
    )
