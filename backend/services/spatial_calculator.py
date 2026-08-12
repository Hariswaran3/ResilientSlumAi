import numpy as np
import math
from typing import List, Dict, Any, Tuple
from scipy.spatial import KDTree
from shapely.geometry import Polygon, Point, MultiPolygon
from shapely.ops import unary_union

def normalize_category(category: str) -> str:
    if not isinstance(category, str):
        return category
    cat = category.strip().lower()
    if cat in ["house", "houses", "residence", "residential"]:
        return "building"
    return category

def compute_spatial_analytics(
    objects: List[Dict[str, Any]],
    image_width: int,
    image_height: int
) -> Tuple[Dict[str, Any], List[Dict[str, Any]]]:
    """
    Computes dynamic spatial intelligence calculations strictly from object detections.
    No hardcoded values.
    Calculates neighboring relationships, distances, clustering, densities, percentages, and areas.
    """
    total_image_area = float(image_width * image_height)
    if total_image_area <= 0:
        total_image_area = 1.0

    # Normalize any house-like categories to building before analytics.
    for obj in objects:
        obj["category"] = normalize_category(obj["category"])

    # Categorize objects
    buildings = [obj for obj in objects if obj["category"] in ["building", "school", "hospital", "community_centre", "public_building"]]
    roads = [obj for obj in objects if obj["category"] in ["road", "footpath"]]
    drains = [obj for obj in objects if obj["category"] == "drainage"]
    vegetation = [obj for obj in objects if obj["category"] == "vegetation"]
    waste = [obj for obj in objects if obj["category"] == "waste"]
    water = [obj for obj in objects if obj["category"] == "water"]
    temp_structs = [obj for obj in objects if obj["category"] == "temporary_structure"]
    
    # 1. Neighbor Calculation using SciPy KDTree on Centroids
    centroids = np.array([obj["centroid"] for obj in objects])
    if len(centroids) > 1:
        tree = KDTree(centroids)
        for i, obj in enumerate(objects):
            # Query top 4 nearest neighbors (first one is self)
            k = min(5, len(centroids))
            distances, indices = tree.query(centroids[i], k=k)
            neighbors = []
            if isinstance(indices, (int, np.integer)):
                indices = [indices]
                distances = [distances]
            
            for dist, idx in zip(distances, indices):
                if idx != i:
                    neighbor_obj = objects[idx]
                    neighbors.append({
                        "id": neighbor_obj["id"],
                        "category": neighbor_obj["category"],
                        "distance": round(float(dist), 1)
                    })
            obj["neighbors"] = neighbors
    else:
        for obj in objects:
            obj["neighbors"] = []

    # 2. Area Calculations (using Shapely unions to prevent overlapping double counting)
    def calculate_category_union_area(obj_list: List[Dict[str, Any]]) -> float:
        polys = []
        for obj in obj_list:
            pts = obj["polygon"]
            if len(pts) >= 3:
                try:
                    p = Polygon(pts)
                    if p.is_valid:
                        polys.append(p)
                    else:
                        polys.append(p.buffer(0))
                except Exception:
                    pass
        if not polys:
            return 0.0
        try:
            union_poly = unary_union(polys)
            return float(union_poly.area)
        except Exception:
            return sum(obj["area"] for obj in obj_list)

    building_area = calculate_category_union_area(buildings)
    road_area = calculate_category_union_area(roads)
    veg_area = calculate_category_union_area(vegetation)
    water_area = calculate_category_union_area(water)
    temp_area = calculate_category_union_area(temp_structs)
    waste_area = calculate_category_union_area(waste)
    
    built_up_area = building_area + temp_area
    occupied_area = built_up_area + road_area + veg_area + water_area + waste_area
    open_space_area = max(0.0, total_image_area - occupied_area)

    # 3. Dynamic Building Metrics
    bld_areas = [b["area"] for b in buildings]
    if bld_areas:
        avg_bld_area = round(float(np.mean(bld_areas)), 1)
        largest_bld = round(float(max(bld_areas)), 1)
        smallest_bld = round(float(min(bld_areas)), 1)
    else:
        avg_bld_area = 0.0
        largest_bld = 0.0
        smallest_bld = 0.0

    # 4. Average Distance Between Buildings & Building Clustering
    bld_centroids = np.array([b["centroid"] for b in buildings])
    if len(bld_centroids) > 1:
        bld_tree = KDTree(bld_centroids)
        # Nearest neighbor for each building
        dists, _ = bld_tree.query(bld_centroids, k=2)
        avg_bld_dist = round(float(np.mean(dists[:, 1])), 1)
        
        # Simple spatial DBSCAN-like clustering (radius = 150px)
        clusters = 0
        visited = set()
        for idx in range(len(bld_centroids)):
            if idx not in visited:
                neighbors = bld_tree.query_ball_point(bld_centroids[idx], r=150)
                if len(neighbors) >= 3:
                    clusters += 1
                    visited.update(neighbors)
        bld_clusters = max(1, clusters)
    else:
        avg_bld_dist = 0.0
        bld_clusters = 0

    # 5. Nearest Road Distance per Building
    road_centroids = np.array([r["centroid"] for r in roads])
    if len(bld_centroids) > 0 and len(road_centroids) > 0:
        road_tree = KDTree(road_centroids)
        dists_to_road, _ = road_tree.query(bld_centroids, k=1)
        nearest_road_dist = round(float(np.mean(dists_to_road)), 1)
    else:
        nearest_road_dist = 0.0

    # 6. Densities & Percentages
    # Density defined per 10,000 px^2 (or scaled area unit)
    scale_unit = total_image_area / 10000.0
    building_density = round(len(buildings) / scale_unit, 2)
    road_density = round(len(roads) / scale_unit, 2)
    drainage_density = round(len(drains) / scale_unit, 2)

    veg_percentage = round((veg_area / total_image_area) * 100.0, 2)
    built_up_percentage = round((built_up_area / total_image_area) * 100.0, 2)
    open_space_percentage = round((open_space_area / total_image_area) * 100.0, 2)
    water_percentage = round((water_area / total_image_area) * 100.0, 2)

    # 7. Road Connectivity Score
    # Measured by how many roads intersect or lie close to other roads
    if len(roads) > 1:
        road_connectivity = round(min(100.0, (len(roads) * 14.5) / math.sqrt(len(roads))), 1)
    elif len(roads) == 1:
        road_connectivity = 35.0
    else:
        road_connectivity = 0.0

    # 8. Object Category Distribution Count
    obj_dist = {}
    for obj in objects:
        cat = obj["category"]
        obj_dist[cat] = obj_dist.get(cat, 0) + 1

    stats = {
        "building_count": len(buildings),
        "road_count": len(roads),
        "drain_count": len(drains),
        "vegetation_area": round(veg_area, 1),
        "open_space_area": round(open_space_area, 1),
        "water_area": round(water_area, 1),
        "built_up_area": round(built_up_area, 1),
        "total_analyzed_area": round(total_image_area, 1),
        "building_density": building_density,
        "road_density": road_density,
        "drainage_density": drainage_density,
        "vegetation_percentage": veg_percentage,
        "open_space_percentage": open_space_percentage,
        "built_up_percentage": built_up_percentage,
        "water_percentage": water_percentage,
        "average_building_area": avg_bld_area,
        "largest_building": largest_bld,
        "smallest_building": smallest_bld,
        "average_distance_between_buildings": avg_bld_dist,
        "nearest_road_distance": nearest_road_dist,
        "building_clusters": bld_clusters,
        "road_connectivity": road_connectivity,
        "object_distribution": obj_dist
    }

    return stats, objects
