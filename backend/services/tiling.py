import cv2
import numpy as np
from typing import List, Dict, Any, Tuple

def generate_tiles(image_width: int, image_height: int, tile_size: int = 1024, overlap: int = 128) -> List[Dict[str, int]]:
    """
    Generates tile bounding boxes (x_min, y_min, width, height) covering the full drone image with overlap.
    """
    tiles = []
    step = tile_size - overlap
    
    for y in range(0, image_height, step):
        for x in range(0, image_width, step):
            w = min(tile_size, image_width - x)
            h = min(tile_size, image_height - y)
            tiles.append({
                "x": x,
                "y": y,
                "w": w,
                "h": h
            })
            if x + w >= image_width:
                break
        if y + h >= image_height:
            break
            
    return tiles

def offset_polygon(polygon: List[List[float]], tile_x: float, tile_y: float) -> List[List[float]]:
    """Translates polygon coordinates from tile-space to global image-space."""
    return [[round(pt[0] + tile_x, 1), round(pt[1] + tile_y, 1)] for pt in polygon]
