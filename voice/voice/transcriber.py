"""
transcriber.py - Loads a Whisper model and transcribes audio.
"""

import os
import numpy as np
import torch
import whisper

MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")
SUPPORTED_FORMATS = {".wav", ".mp3", ".m4a", ".flac"}


class Transcriber:
    """Wraps OpenAI Whisper for local transcription."""

    def __init__(self, model_name: str = "base"):
        self._model_name = model_name
        self._model: whisper.Whisper | None = None
        self.device = "cuda" if torch.cuda.is_available() else "cpu"

    @property
    def model_name(self) -> str:
        return self._model_name

    def load_model(self, model_name: str | None = None) -> None:
        """Download (if needed) and load the Whisper model."""
        if model_name:
            self._model_name = model_name
        try:
            self._model = whisper.load_model(
                self._model_name,
                device=self.device,
                download_root=MODELS_DIR,
            )
        except Exception as exc:
            raise RuntimeError(f"Failed to load Whisper model '{self._model_name}': {exc}") from exc

    def transcribe_array(self, audio: np.ndarray) -> str:
        """Transcribe a float32 NumPy array (16 kHz mono)."""
        self._ensure_loaded()
        audio = audio.astype(np.float32)
        result = self._model.transcribe(audio, fp16=self.device == "cuda")
        return result["text"].strip()

    def transcribe_file(self, path: str) -> str:
        """Transcribe an audio file from disk."""
        self._ensure_loaded()
        ext = os.path.splitext(path)[1].lower()
        if ext not in SUPPORTED_FORMATS:
            raise ValueError(f"Unsupported format '{ext}'. Supported: {', '.join(SUPPORTED_FORMATS)}")
        if not os.path.isfile(path):
            raise FileNotFoundError(f"Audio file not found: {path}")
        try:
            result = self._model.transcribe(path, fp16=self.device == "cuda")
        except Exception as exc:
            raise RuntimeError(f"Transcription failed: {exc}") from exc
        return result["text"].strip()

    def _ensure_loaded(self) -> None:
        if self._model is None:
            self.load_model()
