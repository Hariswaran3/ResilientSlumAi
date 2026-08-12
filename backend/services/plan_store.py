"""
Plan Store — In-memory storage for urban AI plan history.
Keyed by plan_id (UUID). Stores last 50 plans with metadata.
"""
from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from collections import OrderedDict

_MAX_PLANS = 50

# OrderedDict preserves insertion order (oldest first)
PLAN_STORE: OrderedDict[str, Dict[str, Any]] = OrderedDict()


def save_plan(
    plan_data: Dict[str, Any],
    upload_id: Optional[str] = None,
    budget_limit: float = 6_500_000.0,
) -> str:
    """Save a plan result and return its plan_id."""
    plan_id = str(uuid.uuid4())

    if len(PLAN_STORE) >= _MAX_PLANS:
        # Evict oldest entry
        PLAN_STORE.popitem(last=False)

    PLAN_STORE[plan_id] = {
        "plan_id":      plan_id,
        "upload_id":    upload_id,
        "budget_limit": budget_limit,
        "created_at":   datetime.utcnow().isoformat() + "Z",
        "summary":      plan_data.get("summary", {}),
        "plan_data":    plan_data,
    }
    return plan_id


def get_plan(plan_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve a stored plan by plan_id."""
    return PLAN_STORE.get(plan_id)


def get_history(limit: int = 20) -> List[Dict[str, Any]]:
    """Return the last `limit` plans (newest first), without full plan_data."""
    items = list(PLAN_STORE.values())[-limit:]
    items.reverse()
    return [
        {
            "plan_id":    p["plan_id"],
            "upload_id":  p["upload_id"],
            "created_at": p["created_at"],
            "budget_limit": p["budget_limit"],
            "summary":    p["summary"],
        }
        for p in items
    ]
