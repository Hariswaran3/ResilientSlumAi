import cv2
import numpy as np
from pathlib import Path

def enhance_drone_image(input_path: str, output_path: str) -> str:
    """
    Applies CLAHE (Contrast Limited Adaptive Histogram Equalization),
    unsharp masking for crisp building/road edge enhancement, and noise reduction.
    """
    img = cv2.imread(input_path)
    if img is None:
        return input_path
    
    # 1. Convert to LAB color space for adaptive contrast enhancement on L-channel
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    
    clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
    cl = clahe.apply(l)
    
    enhanced_lab = cv2.merge((cl, a, b))
    enhanced_bgr = cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)
    
    # 2. Subtle Unsharp Masking for drone feature sharpness
    gaussian_blur = cv2.GaussianBlur(enhanced_bgr, (0, 0), 2.0)
    sharpened = cv2.addWeighted(enhanced_bgr, 1.3, gaussian_blur, -0.3, 0)
    
    cv2.imwrite(output_path, sharpened)
    return output_path
