from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers.spatial import router as spatial_router
from routers.internal import router as internal_router
from routers.climate import router as climate_router
from routers.voice import router as voice_router
from routers.urban import router as urban_router
from services.sample_generator import create_sample_drone_orthomosaic

app = FastAPI(
    title="Multi-Agent AI Ecosystem",
    description="Integrated AI System comprising Spatial Analysis Agent (Agent 1), Climate Simulation Agent (Agent 2), Voice Interface Agent (Agent 3), and Urban Layout Optimisation Agent (Agent 4).",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(spatial_router)
app.include_router(climate_router)
app.include_router(voice_router)
app.include_router(urban_router)
app.include_router(internal_router)

@app.on_event("startup")
def startup_event():
    # Pre-generate sample orthomosaic image for instant testing
    create_sample_drone_orthomosaic()

@app.get("/")
def read_root():
    return {
        "system": "Multi-Agent Spatial, Climate & Urban Layout Intelligence Platform",
        "agents": {
            "agent_1": "Spatial Analysis Agent (Drone CV Feature Extraction)",
            "agent_2": "Climate Simulation Agent (ML Flood Risk & Depth Prediction)",
            "agent_3": "Voice Interface Agent (Speech & Audio Command Processing)",
            "agent_4": "Urban Layout Optimisation Agent (Redevelopment Master Plan & Budget Optimization)"
        },
        "status": "ONLINE",
        "supported_inputs": ["GeoTIFF", "TIFF", "JPEG", "PNG", "Orthomosaic", "Audio/Voice", "Climate Specs", "Urban Parameters"],
        "downstream_recipients": ["Infrastructure Agent", "Risk Assessment Agent", "Planning Agent"]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
