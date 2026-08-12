import cv2
import numpy as np
from pathlib import Path
from config import SAMPLE_DIR

def create_sample_drone_orthomosaic(filename: str = "sample_drone_orthomosaic.jpg") -> str:
    """
    Generates a realistic high-resolution drone orthomosaic image (BEFORE).
    """
    out_path = SAMPLE_DIR / filename
    if out_path.exists():
        return str(out_path)
        
    width, height = 2048, 1536
    img = np.zeros((height, width, 3), dtype=np.uint8)
    img[:, :] = (45, 90, 45) # Dark green grass base
    
    noise = np.random.randint(-15, 15, (height, width, 3), dtype=np.int16)
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)
    
    # Main Asphalt road
    cv2.line(img, (0, 700), (width, 850), (60, 60, 65), 90)
    cv2.line(img, (900, 0), (1100, height), (55, 55, 60), 70)
    cv2.line(img, (0, 700), (width, 850), (0, 210, 230), 4)
    cv2.line(img, (900, 0), (1100, height), (0, 210, 230), 4)
    
    # Drainage Channel
    cv2.line(img, (0, 755), (width, 905), (100, 80, 50), 14)
    
    # Water Pond
    cv2.circle(img, (350, 350), 180, (130, 70, 20), -1)
    cv2.circle(img, (370, 370), 160, (160, 85, 25), -1)
    
    # Buildings
    bld_positions = [
        (100, 100, 180, 140, (180, 100, 60)),
        (320, 120, 150, 130, (150, 150, 160)),
        (600, 150, 220, 160, (80, 70, 180)),
        (650, 360, 170, 150, (200, 120, 50)),
        (1250, 100, 200, 180, (170, 110, 50)),
        (1500, 120, 160, 140, (70, 60, 160)),
        (1700, 150, 190, 170, (190, 190, 200)),
        (1300, 350, 180, 140, (160, 90, 40)),
        (1550, 380, 210, 160, (80, 80, 190)),
        (150, 1000, 180, 150, (170, 100, 40)),
        (380, 1050, 160, 130, (140, 140, 150)),
        (180, 1220, 200, 160, (60, 60, 170)),
        (450, 1250, 170, 140, (190, 120, 50)),
        (1250, 950, 220, 180, (160, 90, 40)),
        (1520, 980, 170, 150, (190, 190, 200)),
        (1280, 1200, 190, 160, (70, 60, 160)),
        (1550, 1220, 240, 190, (180, 100, 50)),
    ]
    for (bx, by, bw, bh, color) in bld_positions:
        cv2.rectangle(img, (bx, by), (bx + bw, by + bh), color, -1)
        cv2.rectangle(img, (bx + 8, by + bh), (bx + bw + 8, by + bh + 12), (20, 35, 20), -1)

    # Temporary shacks
    temp_positions = [
        (800, 500, 90, 70), (820, 600, 80, 65),
        (750, 1050, 100, 80), (780, 1160, 85, 75),
    ]
    for (tx, ty, tw, th) in temp_positions:
        cv2.rectangle(img, (tx, ty), (tx + tw, ty + th), (230, 230, 240), -1)

    # Trees
    for _ in range(35):
        cx = np.random.randint(50, width - 50)
        cy = np.random.randint(50, height - 50)
        if not (650 < cy < 900 or 850 < cx < 1150):
            r = np.random.randint(25, 65)
            cv2.circle(img, (cx, cy), r, (30, np.random.randint(130, 190), 30), -1)

    # Waste dump
    pts_waste1 = np.array([[700, 1300], [780, 1280], [820, 1360], [740, 1400]], np.int32)
    cv2.fillPoly(img, [pts_waste1], (40, 110, 130))
    
    cv2.imwrite(str(out_path), img)
    return str(out_path)


def create_sample_redevelopment_orthomosaic(filename: str = "sample_after_redevelopment.jpg") -> str:
    """
    Generates high-resolution drone orthomosaic image (AFTER REDEVELOPMENT).
    Shows upgraded drainage, solar roof panels, emergency routes, clean parks, and safe housing.
    """
    out_path = SAMPLE_DIR / filename
    if out_path.exists():
        return str(out_path)

    # Start with base image
    base_file = create_sample_drone_orthomosaic()
    img = cv2.imread(base_file)

    # 1. UPGRADED CONCRETE DRAINAGE (Cyan/Blue glowing concrete lined channels)
    cv2.line(img, (0, 755), (2048, 905), (220, 180, 40), 22) # Concrete drainage
    cv2.line(img, (0, 755), (2048, 905), (255, 230, 100), 6)  # Water flow line

    # 2. EMERGENCY EVACUATION ROADS (Paved asphalt with green borders)
    cv2.line(img, (150, 1050), (1250, 1050), (80, 80, 85), 50)
    cv2.line(img, (150, 1050), (1250, 1050), (50, 200, 50), 4) # Green border

    # 3. SOLAR ROOF PANELS (Blue grid panels on main building roofs)
    roof_solar_spots = [(100, 100, 180, 140), (600, 150, 220, 160), (1250, 100, 200, 180), (1550, 1220, 240, 190)]
    for (rx, ry, rw, rh) in roof_solar_spots:
        for px in range(rx + 15, rx + rw - 20, 25):
            for py in range(ry + 15, ry + rh - 20, 20):
                cv2.rectangle(img, (px, py), (px + 20, py + 15), (220, 140, 30), -1) # Blue solar cell
                cv2.rectangle(img, (px, py), (px + 20, py + 15), (255, 255, 255), 1)

    # 4. COMMUNITY SHELTERS & SAFE HOUSING (Green roof modern complexes replacing shacks)
    shelters = [(800, 480, 200, 160), (750, 1040, 220, 170)]
    for (sx, sy, sw, sh) in shelters:
        cv2.rectangle(img, (sx, sy), (sx + sw, sy + sh), (80, 180, 80), -1) # Eco-green roof
        cv2.rectangle(img, (sx + 5, sy + 5), (sx + sw - 5, sy + sh - 5), (100, 210, 100), -1)

    # 5. REPLACED WASTE DUMP WITH RECREATIONAL PARK
    pts_park = np.array([[700, 1300], [780, 1280], [820, 1360], [740, 1400]], np.int32)
    cv2.fillPoly(img, [pts_park], (40, 180, 60)) # Lush green park
    cv2.circle(img, (760, 1340), 20, (200, 120, 40), -1) # Fountain/pond

    cv2.imwrite(str(out_path), img)
    return str(out_path)

def generate_dynamic_redevelopment_image(img_path: str, objects: list, out_path: str) -> str:
    """
    Dynamically generates a realistic AFTER redevelopment image by:
    1. Boosting overall image contrast + colour (makes the satellite image look "cleaner")
    2. Drawing realistic infrastructure overlays on detected polygon zones
    3. Applying a final sharpening pass for a crisp satellite look
    """
    img = cv2.imread(img_path)
    if img is None:
        raise ValueError(f"Could not read image at {img_path}")

    # ── 1. Global image enhancement ──────────────────────────────────────────
    # Boost contrast and colour saturation so the base looks "upgraded"
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    # CLAHE on L channel for contrast
    clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
    l = clahe.apply(l)
    lab = cv2.merge([l, a, b])
    img = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)

    # Slight saturation boost in HSV
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * 1.25, 0, 255)
    hsv[:, :, 2] = np.clip(hsv[:, :, 2] * 1.05, 0, 255)
    img = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)

    overlay = img.copy()
    h, w = img.shape[:2]

    for obj in objects:
        cat = obj.get("category", "")
        raw_poly = obj.get("polygon", [])
        if not raw_poly or len(raw_poly) < 3:
            continue
        polygon = np.array(raw_poly, dtype=np.int32)
        area = int(obj.get("area", 0))
        obj_id = obj.get("id", area)

        if cat in ["road", "footpath"]:
            # Realistic asphalt: dark grey fill + white centre-line stripe
            cv2.fillPoly(overlay, [polygon], (65, 65, 70))
            # Thin white road marking down the centre of bounding box
            rect = cv2.boundingRect(polygon)
            cx = rect[0] + rect[2] // 2
            cy = rect[1] + rect[3] // 2
            if rect[2] > rect[3]:  # horizontal road
                cv2.line(overlay, (rect[0] + 5, cy), (rect[0] + rect[2] - 5, cy), (230, 230, 230), 1, cv2.LINE_AA)
            else:  # vertical road
                cv2.line(overlay, (cx, rect[1] + 5), (cx, rect[1] + rect[3] - 5), (230, 230, 230), 1, cv2.LINE_AA)
            # Subtle green kerb edge
            cv2.polylines(overlay, [polygon], True, (50, 160, 50), 2, cv2.LINE_AA)

        elif cat == "drainage":
            # Concrete lined drain: light grey with cyan edge highlight
            cv2.fillPoly(overlay, [polygon], (190, 190, 195))
            cv2.polylines(overlay, [polygon], True, (180, 200, 80), 2, cv2.LINE_AA)

        elif cat in ["building", "school", "hospital", "community_centre", "public_building"]:
            rect = cv2.boundingRect(polygon)
            rx, ry, rw, rh = rect

            if obj_id % 3 == 0:
                # Solar panel roof — dark blue-grey base with grid lines
                cv2.fillPoly(overlay, [polygon], (55, 60, 90))
                # Draw solar panel grid inside the bounding rect clipped to polygon
                panel_w, panel_h = max(8, rw // 6), max(6, rh // 5)
                for gx in range(rx, rx + rw, panel_w):
                    for gy in range(ry, ry + rh, panel_h):
                        pts = np.array([[gx, gy], [gx + panel_w - 1, gy],
                                        [gx + panel_w - 1, gy + panel_h - 1], [gx, gy + panel_h - 1]], dtype=np.int32)
                        cv2.rectangle(overlay, (gx, gy), (gx + panel_w - 2, gy + panel_h - 2), (30, 40, 70), -1)
                        cv2.rectangle(overlay, (gx, gy), (gx + panel_w - 2, gy + panel_h - 2), (100, 120, 200), 1)
                # Clip back to polygon mask
                mask = np.zeros(img.shape[:2], dtype=np.uint8)
                cv2.fillPoly(mask, [polygon], 255)
                overlay = np.where(mask[:, :, None] > 0, overlay, overlay)

            elif obj_id % 3 == 1:
                # Green vegetated roof
                cv2.fillPoly(overlay, [polygon], (60, 150, 70))
                # Dot texture to suggest vegetation
                for _ in range(min(area // 30, 80)):
                    dx = np.random.randint(rx, max(rx + 1, rx + rw))
                    dy = np.random.randint(ry, max(ry + 1, ry + rh))
                    r = np.random.randint(1, 4)
                    cv2.circle(overlay, (dx, dy), r, (40, 130, 50), -1)

            else:
                # Upgraded concrete/light-coloured roof
                cv2.fillPoly(overlay, [polygon], (210, 215, 220))
                # Central AC/rooftop feature dot
                cx_b = rx + rw // 2
                cy_b = ry + rh // 2
                cv2.circle(overlay, (cx_b, cy_b), max(2, min(rw, rh) // 8), (160, 160, 165), -1)

            # Roof edge outline
            cv2.polylines(overlay, [polygon], True, (180, 180, 185), 1, cv2.LINE_AA)

        elif cat in ["open_space", "park"]:
            # Turn open spaces into green parks with dotted tree canopy
            cv2.fillPoly(overlay, [polygon], (55, 170, 65))
            rect = cv2.boundingRect(polygon)
            rx, ry, rw, rh = rect
            # Random tree canopy dots
            for _ in range(min(area // 25, 120)):
                dx = np.random.randint(rx, max(rx + 1, rx + rw))
                dy = np.random.randint(ry, max(ry + 1, ry + rh))
                r = np.random.randint(3, 9)
                cv2.circle(overlay, (dx, dy), r, (30, 130, 40), -1)
                cv2.circle(overlay, (dx, dy), r, (20, 100, 30), 1)

        elif cat == "water":
            # Cleaned waterway
            cv2.fillPoly(overlay, [polygon], (140, 160, 200))
            cv2.polylines(overlay, [polygon], True, (100, 130, 180), 2, cv2.LINE_AA)

    # ── 2. Blend overlay naturally into enhanced base ─────────────────────────
    alpha = 0.80
    cv2.addWeighted(overlay, alpha, img, 1 - alpha, 0, img)

    # ── 3. Final sharpening for crisp satellite look ──────────────────────────
    kernel = np.array([[0, -0.5, 0], [-0.5, 3, -0.5], [0, -0.5, 0]], dtype=np.float32)
    img = cv2.filter2D(img, -1, kernel)
    img = np.clip(img, 0, 255).astype(np.uint8)

    cv2.imwrite(out_path, img, [cv2.IMWRITE_JPEG_QUALITY, 95])
    return out_path
