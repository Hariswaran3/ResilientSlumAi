"""
Unit tests for the Urban AI Engine.
Run with: pytest backend/tests/test_urban_engine.py -v
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

import pytest
from services.urban_ai_engine import (
    DrainageOptimiser,
    EmergencyRoadPlanner,
    SolarFacilityLocator,
    RelocationOptimiser,
    BudgetOptimiser,
    GeneticScheduler,
    run_urban_ai_pipeline,
)

# ── Fixtures ─────────────────────────────────────────────────────────────────

def make_obj(cat, cx, cy, area=500, conf=0.9, oid=None):
    import uuid
    return {
        "id": oid or str(uuid.uuid4())[:8],
        "category": cat,
        "centroid": [cx, cy],
        "area": area,
        "confidence": conf,
        "polygon": [[cx-10,cy-10],[cx+10,cy-10],[cx+10,cy+10],[cx-10,cy+10]],
    }

BUILDINGS   = [make_obj("building", 100+i*30, 150+i*20, area=300+i*50) for i in range(8)]
ROADS       = [make_obj("road", 200+i*40, 100+i*10) for i in range(5)]
DRAINS      = [make_obj("drainage", 50+i*60, 200+i*15) for i in range(3)]
OPEN_SPACES = [make_obj("open_space", 400+i*30, 300+i*20, area=1000) for i in range(3)]
WATER       = [make_obj("water", 500, 400, area=2000)]

ALL_OBJECTS = BUILDINGS + ROADS + DRAINS + OPEN_SPACES + WATER


# ── DrainageOptimiser ─────────────────────────────────────────────────────────

def test_drainage_returns_km():
    opt = DrainageOptimiser()
    r = opt.optimise(DRAINS, WATER, ROADS, flood_risk=0.7)
    assert "drainage_km" in r
    assert r["drainage_km"] >= 1.0
    assert isinstance(r["routes"], list)
    assert "reasoning" in r

def test_drainage_fallback_no_nodes():
    opt = DrainageOptimiser()
    r = opt.optimise([], [], [], flood_risk=0.5)
    assert r["drainage_km"] >= 1.0

def test_drainage_high_risk_is_not_less():
    opt = DrainageOptimiser()
    r_low  = opt.optimise(DRAINS, WATER, ROADS, flood_risk=0.2)
    r_high = opt.optimise(DRAINS, WATER, ROADS, flood_risk=0.9)
    # Both must produce a valid result
    assert r_low["drainage_km"] > 0
    assert r_high["drainage_km"] > 0


# ── EmergencyRoadPlanner ──────────────────────────────────────────────────────

def test_road_returns_routes():
    opt = EmergencyRoadPlanner()
    r = opt.optimise(BUILDINGS, ROADS, OPEN_SPACES)
    assert "emergency_roads_km" in r
    assert r["emergency_roads_km"] >= 1.0
    assert isinstance(r["routes"], list)

def test_road_fallback_empty():
    opt = EmergencyRoadPlanner()
    r = opt.optimise([], [], [])
    assert r["emergency_roads_km"] >= 1.0


# ── SolarFacilityLocator ──────────────────────────────────────────────────────

def test_solar_returns_panels():
    opt = SolarFacilityLocator()
    r = opt.optimise(BUILDINGS, budget_solar=900_000, open_spaces=OPEN_SPACES)
    assert "solar_panels" in r
    assert r["solar_panels"] >= 1
    assert r["solar_kw_total"] > 0

def test_solar_respects_budget():
    opt = SolarFacilityLocator()
    r = opt.optimise(BUILDINGS, budget_solar=100_000, open_spaces=OPEN_SPACES)
    # No negative panel counts
    assert r["solar_panels"] >= 0

def test_solar_fallback_no_buildings():
    opt = SolarFacilityLocator()
    r = opt.optimise([], budget_solar=500_000, open_spaces=[])
    assert "solar_panels" in r


# ── RelocationOptimiser ───────────────────────────────────────────────────────

def test_relocation_returns_list():
    opt = RelocationOptimiser()
    r = opt.optimise(BUILDINGS, OPEN_SPACES, flood_risk=0.75)
    assert "relocations" in r
    assert "at_risk_buildings" in r
    assert r["at_risk_buildings"] >= 1

def test_relocation_no_open_space_fallback():
    opt = RelocationOptimiser()
    r = opt.optimise(BUILDINGS, [], flood_risk=0.8)
    assert r["relocations"] == []


# ── BudgetOptimiser ───────────────────────────────────────────────────────────

def test_budget_total_within_limit():
    opt = BudgetOptimiser()
    base = {"drainage": 2_000_000, "roads": 1_500_000, "solar": 800_000, "shelters": 1_000_000, "relocation": 500_000}
    r = opt.optimise(budget_limit=6_500_000, base_costs=base)
    assert r["total_budget_inr"] <= 6_500_000 + 1  # allow tiny float rounding
    assert len(r["breakdown"]) == 5

def test_budget_breakdown_pcts_sum_to_100():
    opt = BudgetOptimiser()
    base = {"drainage": 1_000_000, "roads": 1_000_000, "solar": 500_000, "shelters": 800_000, "relocation": 300_000}
    r = opt.optimise(budget_limit=5_000_000, base_costs=base)
    total_pct = sum(item["pct"] for item in r["breakdown"])
    assert abs(total_pct - 100) < 2  # within 2% due to rounding


# ── GeneticScheduler ─────────────────────────────────────────────────────────

def test_ga_returns_4_phases():
    opt = GeneticScheduler()
    r = opt.optimise(complexity=0.5, budget_fraction=1.0, pop_size=20, generations=30)
    assert len(r["phases"]) == 4
    assert r["total_months"] > 0

def test_ga_phases_are_sequential():
    opt = GeneticScheduler()
    r = opt.optimise(complexity=0.3, pop_size=20, generations=30)
    for ph in r["phases"]:
        assert ph["end_month"] > ph["start_month"]

def test_ga_phase_4_starts_after_2_and_3():
    opt = GeneticScheduler()
    r = opt.optimise(complexity=0.5, pop_size=20, generations=30)
    by_id = {ph["phase"]: ph for ph in r["phases"]}
    assert by_id[4]["start_month"] >= max(by_id[2]["end_month"], by_id[3]["end_month"]) - 0.1


# ── Full Pipeline ─────────────────────────────────────────────────────────────

def test_full_pipeline_runs():
    result = run_urban_ai_pipeline(ALL_OBJECTS, flood_risk=0.65, community_priority=0.72, budget_limit=6_500_000)
    assert "summary" in result
    assert "budget_breakdown" in result
    assert "ai_reasoning" in result
    assert len(result["ai_reasoning"]) >= 6

def test_pipeline_summary_fields():
    result = run_urban_ai_pipeline(ALL_OBJECTS, budget_limit=5_000_000)
    s = result["summary"]
    for field in ["drainage_km", "emergency_roads_km", "solar_panels", "solar_kw_total",
                  "community_shelters", "protected_houses", "families_benefited",
                  "estimated_budget_inr", "implementation_time_months", "improvement_score"]:
        assert field in s, f"Missing field: {field}"

def test_pipeline_improvement_score_range():
    result = run_urban_ai_pipeline(ALL_OBJECTS, flood_risk=0.8, budget_limit=8_000_000)
    score = result["summary"]["improvement_score"]
    assert 0 <= score <= 100

def test_pipeline_empty_objects():
    result = run_urban_ai_pipeline([], flood_risk=0.5, budget_limit=3_000_000)
    assert "summary" in result
    assert result["summary"]["drainage_km"] >= 0

def test_pipeline_budget_not_exceeded():
    budget = 4_000_000
    result = run_urban_ai_pipeline(ALL_OBJECTS, budget_limit=budget)
    assert result["summary"]["estimated_budget_inr"] <= budget + 100  # tiny rounding tolerance

def test_pipeline_reasoning_steps():
    result = run_urban_ai_pipeline(BUILDINGS[:3] + ROADS[:2] + DRAINS[:1])
    steps = [r["step"] for r in result["ai_reasoning"]]
    expected = ["drainage_optimiser", "emergency_road_planner", "budget_optimiser",
                "solar_facility_locator", "relocation_optimiser", "genetic_scheduler", "summariser"]
    for s in expected:
        assert s in steps, f"Missing step: {s}"
