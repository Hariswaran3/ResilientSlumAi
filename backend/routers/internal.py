from fastapi import APIRouter
from typing import Dict, Any, List

router = APIRouter(prefix="/api/internal", tags=["Inter-Agent Communication"])

DISPATCH_HISTORY: List[Dict[str, Any]] = []

@router.post("/agent-dispatch")
async def receive_agent_dispatch(payload: Dict[str, Any]):
    """
    Internal API endpoint for inter-agent communication.
    Receives structured spatial intelligence from Spatial Analysis Agent
    and forwards it to Infrastructure Agent, Risk Assessment Agent, or Planning Agent.
    """
    DISPATCH_HISTORY.append(payload)
    return {
        "status": "RECEIVED",
        "sender": payload.get("sender", "Spatial Analysis Agent"),
        "target_agent": payload.get("target_agent", "Agent"),
        "analysis_id": payload.get("analysis_id"),
        "message": f"Successfully received spatial intelligence payload from {payload.get('sender')}."
    }

@router.get("/dispatch-history")
async def get_dispatch_history():
    """Returns inter-agent communication dispatch log history."""
    return {
        "count": len(DISPATCH_HISTORY),
        "history": DISPATCH_HISTORY
    }
