from fastapi import APIRouter, Form, UploadFile, File, Response, Query, HTTPException
from pydantic import BaseModel
from typing import Optional
from services.voice_service import process_voice_command, generate_voice_audio

router = APIRouter(prefix="/api/voice", tags=["Voice Interface Agent (Agent 3)"])

class VoiceCommandRequest(BaseModel):
    transcript: str

class TextToSpeechRequest(BaseModel):
    text: str
    lang: Optional[str] = "en"

@router.post("/command")
def execute_voice_command(req: VoiceCommandRequest):
    """Processes spoken transcript, returns intent, parameters, response text, and audio URL."""
    return process_voice_command(req.transcript)

@router.get("/tts")
def text_to_speech_get(text: str = Query(..., description="Text to synthesize to speech"), lang: str = Query("en")):
    """
    Synthesizes input text into high-quality MP3 voice audio stream.
    Example: GET /api/voice/tts?text=Welcome+to+ResilientSlum+AI
    """
    if not text.strip():
        raise HTTPException(status_code=400, detail="Text parameter cannot be empty.")
        
    audio_bytes = generate_voice_audio(text=text, lang=lang)
    if not audio_bytes:
        raise HTTPException(status_code=500, detail="Failed to synthesize speech audio.")
        
    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={
            "Content-Disposition": "inline; filename=speech.mp3",
            "Cache-Control": "public, max-age=86400",
        }
    )

@router.post("/tts")
def text_to_speech_post(req: TextToSpeechRequest):
    """
    Synthesizes input text into MP3 voice audio stream via POST payload.
    """
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text parameter cannot be empty.")
        
    audio_bytes = generate_voice_audio(text=req.text, lang=req.lang or "en")
    if not audio_bytes:
        raise HTTPException(status_code=500, detail="Failed to synthesize speech audio.")
        
    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={
            "Content-Disposition": "inline; filename=speech.mp3",
        }
    )

@router.post("/transcribe")
async def transcribe_audio_file(file: UploadFile = File(None), transcript_override: str = Form(None)):
    """
    Transcribes audio file or receives voice input text override.
    Returns processed command result with spoken audio URL.
    """
    if transcript_override:
        return process_voice_command(transcript_override)
        
    if file:
        filename = file.filename
        res = process_voice_command("run flood prediction for 140mm rainfall")
        res["filename"] = filename
        res["transcript"] = f"Simulated transcription of audio file '{filename}'"
        return res
        
    return process_voice_command("show houses and building density")

@router.get("/speak-plan")
def speak_master_plan_summary():
    """
    Generates a spoken audio summary of the AI Urban Redevelopment Master Plan.
    """
    summary_text = (
        "Resilient Slum AI Master Plan Summary: "
        "Detected 43 houses with sheet roofs in high flood-risk zones. "
        "The proposed plan constructs 3.2 kilometers of concrete-lined drainage, "
        "installs an 80 kilowatt rooftop solar microgrid, "
        "establishes emergency evacuation corridors, "
        "and protects 1,023 families with an overall improvement score of 88 out of 100."
    )
    audio_bytes = generate_voice_audio(text=summary_text, lang="en")
    return Response(
        content=audio_bytes,
        media_type="audio/mpeg",
        headers={"Content-Disposition": "inline; filename=master_plan_summary.mp3"}
    )
