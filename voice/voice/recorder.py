"""
recorder.py - Handles microphone audio recording using SoundDevice.
"""

import threading
import numpy as np
import sounddevice as sd


SAMPLE_RATE = 16000  # Whisper expects 16kHz audio


class AudioRecorder:
    """Records audio from the default microphone."""

    def __init__(self):
        self._frames: list[np.ndarray] = []
        self._recording = False
        self._thread: threading.Thread | None = None

    @property
    def is_recording(self) -> bool:
        return self._recording

    def start(self) -> None:
        """Start recording audio in a background thread."""
        if self._recording:
            return
        self._frames = []
        self._recording = True
        self._thread = threading.Thread(target=self._record, daemon=True)
        self._thread.start()

    def stop(self) -> np.ndarray:
        """Stop recording and return the captured audio as a float32 array."""
        self._recording = False
        if self._thread:
            self._thread.join()
        if not self._frames:
            return np.array([], dtype=np.float32)
        return np.concatenate(self._frames, axis=0).flatten()

    def _record(self) -> None:
        """Internal recording loop using a blocking InputStream."""
        try:
            with sd.InputStream(samplerate=SAMPLE_RATE, channels=1, dtype="float32") as stream:
                while self._recording:
                    chunk, _ = stream.read(SAMPLE_RATE // 10)  # 100 ms chunks
                    self._frames.append(chunk.copy())
        except sd.PortAudioError as exc:
            raise RuntimeError(f"Microphone error: {exc}") from exc
