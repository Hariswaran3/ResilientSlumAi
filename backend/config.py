import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
SAMPLE_DIR = BASE_DIR / "samples"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
SAMPLE_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".tiff", ".tif", ".geotiff", ".jpg", ".jpeg", ".png"}
MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024 * 1024  # 2 GB limit

# Downstream agent endpoint simulation URLs
AGENT_ENDPOINTS = {
    "infrastructure_agent": "http://localhost:8000/api/internal/agent-dispatch",
    "risk_assessment_agent": "http://localhost:8000/api/internal/agent-dispatch",
    "planning_agent": "http://localhost:8000/api/internal/agent-dispatch",
}
