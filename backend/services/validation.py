import cv2
import numpy as np
from PIL import Image, ExifTags
from typing import Dict, Any, Tuple
from pathlib import Path

def parse_exif_gps(image_path: str) -> Dict[str, Any]:
    metadata = {}
    try:
        with Image.open(image_path) as img:
            exif = img._getexif()
            if not exif:
                return metadata
            
            exif_data = {}
            for tag_id, value in exif.items():
                tag = ExifTags.TAGS.get(tag_id, tag_id)
                exif_data[tag] = value
            
            if "GPSInfo" in exif_data:
                gps_info = exif_data["GPSInfo"]
                # Helper to convert GPS rational coords to degrees
                def _convert_to_degrees(value):
                    d = float(value[0])
                    m = float(value[1])
                    s = float(value[2])
                    return d + (m / 60.0) + (s / 3600.0)
                
                lat = None
                lon = None
                if 2 in gps_info and 1 in gps_info: # 2: Lat, 1: LatRef
                    lat = _convert_to_degrees(gps_info[2])
                    if gps_info[1] == 'S':
                        lat = -lat
                if 4 in gps_info and 3 in gps_info: # 4: Lon, 3: LonRef
                    lon = _convert_to_degrees(gps_info[4])
                    if gps_info[3] == 'W':
                        lon = -lon
                
                if lat is not None and lon is not None:
                    metadata["latitude"] = round(lat, 6)
                    metadata["longitude"] = round(lon, 6)
                
                if 6 in gps_info: # Altitude
                    metadata["altitude"] = float(gps_info[6])
            
            if "Make" in exif_data:
                metadata["camera_make"] = str(exif_data["Make"])
            if "Model" in exif_data:
                metadata["camera_model"] = str(exif_data["Model"])
    except Exception as e:
        pass
    return metadata

def validate_drone_image(image_path: str) -> Dict[str, Any]:
    file_path = Path(image_path)
    file_size_mb = file_path.stat().st_size / (1024 * 1024)
    
    # Read image using OpenCV
    img = cv2.imread(image_path)
    if img is None:
        return {
            "valid": False,
            "filename": file_path.name,
            "width": 0,
            "height": 0,
            "resolution_mp": 0.0,
            "brightness": 0.0,
            "contrast": 0.0,
            "blur_score": 0.0,
            "is_blurry": True,
            "image_quality": "Corrupted or Invalid Image",
            "gps_metadata": None,
            "file_size_mb": round(file_size_mb, 2)
        }
    
    height, width = img.shape[:2]
    resolution_mp = (width * height) / 1_000_000.0
    
    # Convert to grayscale for analysis
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Brightness (mean pixel intensity)
    brightness = float(np.mean(gray))
    
    # Contrast (standard deviation of grayscale values)
    contrast = float(np.std(gray))
    
    # Blur Detection using Laplacian Variance
    laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
    blur_score = float(laplacian_var)
    is_blurry = blur_score < 100.0
    
    # Quality classification
    if blur_score > 300 and 50 <= brightness <= 205 and contrast > 40:
        quality = "Excellent"
    elif blur_score > 150 and 30 <= brightness <= 230:
        quality = "Good"
    elif blur_score > 70:
        quality = "Moderate"
    else:
        quality = "Poor"
        
    gps_metadata = parse_exif_gps(image_path)
    
    return {
        "valid": True,
        "filename": file_path.name,
        "width": width,
        "height": height,
        "resolution_mp": round(resolution_mp, 2),
        "brightness": round(brightness, 2),
        "contrast": round(contrast, 2),
        "blur_score": round(blur_score, 2),
        "is_blurry": is_blurry,
        "image_quality": quality,
        "gps_metadata": gps_metadata if gps_metadata else None,
        "file_size_mb": round(file_size_mb, 2)
    }
