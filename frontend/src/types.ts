export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface NeighborInfo {
  id: string;
  category: string;
  distance: number;
}

export interface SpatialObject {
  id: string;
  category: 'building' | 'road' | 'footpath' | 'drainage' | 'vegetation' | 'open_space' | 'waste' | 'water' | 'temporary_structure' | 'vehicle' | 'electric_pole' | 'street_light' | 'school' | 'hospital' | 'community_centre' | 'public_building';
  confidence: number;
  polygon: number[][]; // [[x, y], ...]
  bbox: BoundingBox;
  area: number;
  perimeter: number;
  width: number;
  height: number;
  centroid: [number, number];
  gps_coordinates?: [number, number];
  orientation: number;
  compactness: number;
  neighbors: NeighborInfo[];
}

export interface ValidationResult {
  valid: boolean;
  filename: string;
  width: number;
  height: number;
  resolution_mp: number;
  brightness: number;
  contrast: number;
  blur_score: number;
  is_blurry: boolean;
  image_quality: string;
  gps_metadata?: {
    latitude?: number;
    longitude?: number;
    altitude?: number;
    camera_make?: string;
    camera_model?: string;
  };
  file_size_mb: number;
}

export interface DynamicStatistics {
  building_count: number;
  road_count: number;
  drain_count: number;
  vegetation_area: number;
  open_space_area: number;
  water_area: number;
  built_up_area: number;
  total_analyzed_area: number;
  building_density: number;
  road_density: number;
  drainage_density: number;
  vegetation_percentage: number;
  open_space_percentage: number;
  built_up_percentage: number;
  water_percentage: number;
  average_building_area: number;
  largest_building: number;
  smallest_building: number;
  average_distance_between_buildings: number;
  nearest_road_distance: number;
  building_clusters: number;
  road_connectivity: number;
  object_distribution: Record<string, number>;
}

export interface AnalysisStage {
  stage: string;
  name: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  duration_ms: number;
  details: string;
}

export interface AgentDispatchLog {
  agent_name: string;
  analysis_id: string;
  status: string;
  timestamp: string;
  payload_bytes: number;
}

export interface SpatialAnalysisResult {
  analysis_id: string;
  filename: string;
  image_dimensions: [number, number];
  validation: ValidationResult;
  objects: SpatialObject[];
  statistics: DynamicStatistics;
  stages: AnalysisStage[];
  processed_at: string;
  image_url: string;
  enhanced_image_url?: string;
  agent_dispatch_logs?: AgentDispatchLog[];
}
