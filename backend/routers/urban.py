"""
Urban Layout Optimisation Agent — Router (Production Upgrade)
=============================================================
Extends existing /api/urban endpoints with real AI planning engine.
All original endpoints preserved for backward compatibility.
"""

from fastapi import APIRouter, HTTPException, Response, BackgroundTasks
from pydantic import BaseModel, Field
from typing import Any, Dict, List, Optional
import logging

from services.urban_ai_engine import run_urban_ai_pipeline
from services.plan_store import save_plan, get_plan, get_history
from services.pdf_generator import generate_urban_plan_pdf
from routers.spatial import ANALYSIS_STORE

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/urban", tags=["Urban Layout Optimisation Agent (Agent 4)"])


# ── Request models ─────────────────────────────────────────────────────────

class UrbanRequest(BaseModel):
    upload_id:         Optional[str]   = None
    budget_limit:      Optional[float] = Field(default=6_500_000.0, description="Total budget in INR")
    flood_risk:        Optional[float] = Field(default=0.60, ge=0, le=1, description="Flood risk 0-1")
    community_priority: Optional[float] = Field(default=0.70, ge=0, le=1, description="Community urgency 0-1")


class BudgetRequest(BaseModel):
    upload_id:    Optional[str]   = None
    budget_limit: Optional[float] = 6_500_000.0


class SolarRequest(BaseModel):
    upload_id:    Optional[str]   = None
    budget_limit: Optional[float] = 975_000.0  # 15% of 65L default


class RelocationRequest(BaseModel):
    upload_id:       Optional[str]   = None
    flood_risk:      Optional[float] = 0.60
    community_priority: Optional[float] = 0.70


# ── Helper: extract objects from store ────────────────────────────────────

def _get_objects(upload_id: Optional[str]) -> List[Dict]:
    if upload_id and upload_id in ANALYSIS_STORE:
        rec = ANALYSIS_STORE[upload_id]
        return rec.get("result", rec).get("objects", rec.get("objects", []))
    if ANALYSIS_STORE:
        rec = list(ANALYSIS_STORE.values())[-1]
        return rec.get("result", rec).get("objects", rec.get("objects", []))
    return []


def _run_pipeline(upload_id, budget_limit, flood_risk, community_priority):
    objects = _get_objects(upload_id)
    return run_urban_ai_pipeline(
        objects=objects,
        flood_risk=flood_risk,
        community_priority=community_priority,
        budget_limit=budget_limit,
    )


# ── Endpoints ──────────────────────────────────────────────────────────────

@router.post("/recommendations")
def get_urban_recommendations(req: UrbanRequest):
    """Full AI planning pipeline (backward-compatible endpoint)."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 6_500_000.0,
        flood_risk=req.flood_risk or 0.60,
        community_priority=req.community_priority or 0.70,
    )
    plan_id = save_plan(plan, upload_id=req.upload_id, budget_limit=req.budget_limit or 6_500_000.0)
    plan["plan_id"] = plan_id
    return plan


@router.post("/master-plan")
def get_master_plan(req: UrbanRequest):
    """
    Full AI Urban Master Plan — runs all 7 optimisation algorithms via LangGraph.
    Returns comprehensive plan with AI reasoning log.
    """
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 6_500_000.0,
        flood_risk=req.flood_risk or 0.60,
        community_priority=req.community_priority or 0.70,
    )
    plan_id = save_plan(plan, upload_id=req.upload_id, budget_limit=req.budget_limit or 6_500_000.0)
    plan["plan_id"] = plan_id
    return plan


@router.post("/budget")
def get_budget_plan(req: BudgetRequest):
    """Budget optimisation sub-plan (SciPy linprog)."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 6_500_000.0,
        flood_risk=0.60,
        community_priority=0.70,
    )
    return {
        "budget_breakdown":  plan["budget_breakdown"],
        "summary_budget":    plan["summary"]["estimated_budget_inr"],
        "optimiser_metrics": plan["optimiser_metrics"],
        "ai_reasoning":      [r for r in plan["ai_reasoning"] if r["step"] == "budget_optimiser"],
    }


@router.post("/solar")
def get_solar_plan(req: SolarRequest):
    """Solar micro-grid placement (SciPy SLSQP)."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 975_000.0,
        flood_risk=0.60,
        community_priority=0.70,
    )
    return {
        "solar_panels":   plan["summary"]["solar_panels"],
        "solar_kw_total": plan["summary"]["solar_kw_total"],
        "locations":      plan["solar_locations"],
        "reasoning":      [r for r in plan["ai_reasoning"] if r["step"] == "solar_facility_locator"],
    }


@router.post("/relocation")
def get_relocation_plan(req: RelocationRequest):
    """Relocation plan (multi-objective SciPy minimize)."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=6_500_000.0,
        flood_risk=req.flood_risk or 0.60,
        community_priority=req.community_priority or 0.70,
    )
    return {
        "relocations":     plan["relocations"],
        "shelter_locations": plan["shelter_locations"],
        "reasoning":       [r for r in plan["ai_reasoning"] if r["step"] == "relocation_optimiser"],
    }


@router.post("/emergency-route")
def get_emergency_routes(req: UrbanRequest):
    """Emergency evacuation routes (Dijkstra)."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 6_500_000.0,
        flood_risk=req.flood_risk or 0.60,
        community_priority=req.community_priority or 0.70,
    )
    return {
        "emergency_roads_km": plan["summary"]["emergency_roads_km"],
        "emergency_routes":   plan["emergency_routes"],
    }


@router.post("/cost-estimation")
def get_cost_estimation(req: UrbanRequest):
    """Cost estimation sub-report."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 6_500_000.0,
        flood_risk=req.flood_risk or 0.60,
        community_priority=req.community_priority or 0.70,
    )
    return {
        "estimated_budget_inr":       plan["summary"]["estimated_budget_inr"],
        "implementation_time_months": plan["summary"]["implementation_time_months"],
        "budget_breakdown":           plan["budget_breakdown"],
    }


@router.post("/solar-recommendation")
def get_solar_recommendations(req: UrbanRequest):
    """Solar recommendation (backward-compatible)."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 6_500_000.0,
        flood_risk=req.flood_risk or 0.60,
        community_priority=req.community_priority or 0.70,
    )
    return {
        "solar_panels":   plan["summary"]["solar_panels"],
        "solar_kw_total": plan["summary"]["solar_kw_total"],
        "locations":      plan["solar_locations"],
    }


@router.post("/report")
def generate_report(req: UrbanRequest):
    """Generate and return PDF report URL + plan_id."""
    plan = _run_pipeline(
        upload_id=req.upload_id,
        budget_limit=req.budget_limit or 6_500_000.0,
        flood_risk=req.flood_risk or 0.60,
        community_priority=req.community_priority or 0.70,
    )
    plan_id = save_plan(plan, upload_id=req.upload_id, budget_limit=req.budget_limit or 6_500_000.0)
    return {
        "plan_id":     plan_id,
        "pdf_url":     f"/api/urban/generate-pdf?upload_id={req.upload_id or ''}&plan_id={plan_id}",
        "summary":     plan["summary"],
        "created_at":  __import__("datetime").datetime.utcnow().isoformat() + "Z",
    }


@router.get("/history")
def get_plan_history(limit: int = 20):
    """Return last N urban plans."""
    return {"plans": get_history(limit=limit), "count": len(get_history(limit=limit))}


@router.get("/project/{plan_id}")
def get_project(plan_id: str):
    """Retrieve a specific urban plan by ID."""
    plan = get_plan(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail=f"Plan '{plan_id}' not found.")
    return plan


@router.get("/generate-pdf")
def download_urban_pdf(upload_id: Optional[str] = None, plan_id: Optional[str] = None):
    """Generate and stream the executive PDF report."""
    # Try to load cached plan first
    plan_data = None
    if plan_id:
        stored = get_plan(plan_id)
        if stored:
            plan_data = stored.get("plan_data")

    if plan_data is None:
        req = UrbanRequest(upload_id=upload_id)
        plan_data = _run_pipeline(
            upload_id=upload_id,
            budget_limit=req.budget_limit or 6_500_000.0,
            flood_risk=0.60,
            community_priority=0.70,
        )

    pdf_bytes = generate_urban_plan_pdf(plan_data, upload_id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=Urban_Redevelopment_Master_Plan.pdf"},
    )
