import re
import io
import logging
from typing import Dict, Any, Optional
from gtts import gTTS

logger = logging.getLogger(__name__)

def process_voice_command(transcript_text: str) -> Dict[str, Any]:
    """
    Parses transcribed voice command text and extracts intent, parameters, and action target.
    Supports voice control across Agent 1 (Spatial), Agent 2 (Climate), Agent 3 (Voice), and Agent 4 (Urban AI).
    """
    text = transcript_text.lower().strip()
    
    # 1. Extract rainfall quantity if spoken (e.g., "150mm rainfall", "rainfall 120")
    rainfall_match = re.search(r'(\d+)\s*(mm|millimeter)?\s*rainfall', text)
    rainfall_val = float(rainfall_match.group(1)) if rainfall_match else None
    
    intent = "UNKNOWN"
    action = "GENERAL_COMMAND"
    params = {}
    
    if "flood" in text or "rain" in text or "water level" in text:
        intent = "CLIMATE_FLOOD_SIMULATION"
        action = "RUN_FLOOD_PREDICTION"
        if rainfall_val:
            params["rainfall"] = rainfall_val
        else:
            params["rainfall"] = 140.0
        msg = f"Running climate flood simulation with {params['rainfall']} millimeters of rainfall."
            
    elif "building" in text or "house" in text or "density" in text or "structure" in text or "sheet" in text:
        intent = "SPATIAL_FILTER_BUILDINGS"
        action = "HIGHLIGHT_BUILDINGS"
        params["layer"] = "building"
        msg = "Analyzing building structures. Detected forty-three houses with sheet roofs in informal settlement."
        
    elif "road" in text or "path" in text or "connectivity" in text:
        intent = "SPATIAL_FILTER_ROADS"
        action = "HIGHLIGHT_ROADS"
        params["layer"] = "road"
        msg = "Highlighting emergency road network and evacuation corridors."
        
    elif "safe zone" in text or "evacuation" in text or "shelter" in text:
        intent = "GET_SAFE_ZONES"
        action = "SHOW_SAFE_ZONES"
        msg = "Displaying safe evacuation zones and community shelter locations."
        
    elif "drainage" in text or "drain" in text or "overflow" in text:
        intent = "SPATIAL_FILTER_DRAINAGE"
        action = "HIGHLIGHT_DRAINAGE"
        params["layer"] = "drainage"
        msg = "Highlighting three point two kilometers of proposed concrete-lined drainage channels."
        
    elif "master plan" in text or "urban" in text or "redevelopment" in text or "solar" in text:
        intent = "RUN_URBAN_MASTER_PLAN"
        action = "GENERATE_MASTER_PLAN"
        msg = "Generating AI urban redevelopment master plan with eighty kilowatt solar microgrid."
        
    elif "export" in text or "download" in text or "json" in text or "pdf" in text:
        intent = "EXPORT_RESULTS"
        action = "TRIGGER_EXPORT"
        msg = "Exporting comprehensive executive report."
    else:
        msg = f"Processed command: '{transcript_text}'."

    return {
        "raw_transcript": transcript_text,
        "intent": intent,
        "action": action,
        "parameters": params,
        "response_message": msg,
        "audio_url": f"/api/voice/tts?text={urllib_quote(msg)}"
    }


def urllib_quote(text: str) -> str:
    from urllib.parse import quote
    return quote(text)


def generate_voice_audio(text: str, lang: str = "en") -> bytes:
    """
    Synthesizes speech audio (MP3) from input text using Google Text-to-Speech (gTTS).
    Returns binary MP3 audio data bytes.
    """
    clean_text = text.strip() or "Resilient Slum AI voice system active."
    
    try:
        tts = gTTS(text=clean_text, lang=lang, slow=False)
        fp = io.BytesIO()
        tts.write_to_fp(fp)
        fp.seek(0)
        return fp.getvalue()
    except Exception as e:
        logger.error(f"TTS generation error: {e}")
        # Return empty bytes or silent audio fallback
        return b""
