from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class BoundingBox(BaseModel):
    x: float
    y: float
    width: float
    height: float

class NeighborInfo(BaseModel):
    id: str
    category: str
    distance: float

class SpatialObject(BaseModel):
    id: str
    category: str  # building, road, drainage, vegetation, waste, water, temporary_structure, vehicle, pole, street_light, school, hospital, public_building
    confidence: float
    polygon: List[List[float]]  # [[x1, y1], [x2, y2], ...]
    bbox: BoundingBox
    area: float
    perimeter: float
    width: float
    height: float
    centroid: List[float]  # [cx, cy]
    gps_coordinates: Optional[List[float]] = None  # [lat, lon] if available
    orientation: float  # Angle in degrees
    compactness: float  # Shape compactness metric
    neighbors: List[NeighborInfo] = []

class ValidationResult(BaseModel):
    valid: bool
    filename: str
    width: int
    height: int
    resolution_mp: float
    brightness: float
    contrast: float
    blur_score: float
    is_blurry: bool
    image_quality: str  # "Excellent", "Good", "Moderate", "Poor"
    gps_metadata: Optional[Dict[str, Any]] = None
    file_size_mb: float

class DynamicStatistics(BaseModel):
    building_count: int
    road_count: int
    drain_count: int
    vegetation_area: float
    open_space_area: float
    water_area: float
    built_up_area: float
    total_analyzed_area: float
    building_density: float
    road_density: float
    drainage_density: float
    vegetation_percentage: float
    open_space_percentage: float
    built_up_percentage: float
    water_percentage: float
    average_building_area: float
    largest_building: float
    smallest_building: float
    average_distance_between_buildings: float
    nearest_road_distance: float
    building_clusters: int
    road_connectivity: float
    object_distribution: Dict[str, int]

class AnalysisStage(BaseModel):
    stage: str
    name: str
    status: str  # "pending", "in_progress", "completed", "failed"
    duration_ms: float = 0.0
    details: str = ""

class SpatialAnalysisResult(BaseModel):
    analysis_id: str
    filename: str
    image_dimensions: List[int]  # [width, height]
    validation: ValidationResult
    objects: List[SpatialObject]
    statistics: DynamicStatistics
    stages: List[AnalysisStage]
    processed_at: str
    image_url: str
    enhanced_image_url: Optional[str] = None

class AgentDispatchPayload(BaseModel):
    sender: str = "Spatial Analysis Agent"
    analysis_id: str
    target_agents: List[str]  # ["Infrastructure Agent", "Risk Assessment Agent", "Planning Agent"]
    spatial_summary: Dict[str, Any]
    dispatched_at: str
    status: str = "DELIVERED"
