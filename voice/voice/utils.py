"""
utils.py - Shared helpers: FFmpeg check, transcript saving, model descriptions.
"""

import os
import shutil
import subprocess
from datetime import datetime

OUTPUTS_DIR = os.path.join(os.path.dirname(__file__), "outputs")

MODEL_INFO: dict[str, str] = {
    "tiny":   "Fastest, lowest accuracy (~1 GB VRAM)",
    "base":   "Fast, decent accuracy (~1 GB VRAM)",
    "small":  "Balanced speed and accuracy (~2 GB VRAM)",
    "medium": "High accuracy, slower (~5 GB VRAM)",
    "large":  "Best accuracy, slowest (~10 GB VRAM)",
}


def check_ffmpeg() -> bool:
    """Return True if FFmpeg is available on PATH."""
    return shutil.which("ffmpeg") is not None


def verify_ffmpeg() -> None:
    """Raise RuntimeError if FFmpeg is missing."""
    if not check_ffmpeg():
        raise RuntimeError(
            "FFmpeg not found. Install it and ensure it is on your PATH.\n"
            "Windows: https://ffmpeg.org/download.html\n"
            "macOS:   brew install ffmpeg\n"
            "Linux:   sudo apt install ffmpeg"
        )


def save_transcript(text: str) -> str:
    """Save transcript to outputs/ with a timestamped filename. Returns the path."""
    os.makedirs(OUTPUTS_DIR, exist_ok=True)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    path = os.path.join(OUTPUTS_DIR, f"transcript_{timestamp}.txt")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)
    return path
