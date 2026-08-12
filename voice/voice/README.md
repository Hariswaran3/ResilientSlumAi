# Voice-to-Text — Powered by OpenAI Whisper

A local, privacy-first desktop application that converts microphone audio and audio files into text using OpenAI Whisper. No cloud APIs, no internet required after model download.

---

## Features

- **Live microphone recording** — start/stop recording and transcribe instantly
- **Audio file transcription** — supports WAV, MP3, M4A, FLAC
- **5 Whisper models** — choose between tiny → large based on speed/accuracy needs
- **GPU acceleration** — automatically uses CUDA if available, falls back to CPU
- **Save transcripts** — timestamped `.txt` files saved to `outputs/`
- **Copy to clipboard** — one-click copy of the full transcript

---

## Project Structure

```
voice_to_text/
├── app.py            # Entry point
├── recorder.py       # Microphone recording (SoundDevice)
├── transcriber.py    # Whisper model loading & transcription
├── gui.py            # Tkinter desktop UI
├── utils.py          # FFmpeg check, file saving, model info
├── requirements.txt
├── README.md
├── outputs/          # Saved transcripts (auto-created)
└── models/           # Downloaded Whisper models (auto-created)
```

---

## Installation

### 1. Prerequisites

- **Python 3.11+** — https://www.python.org/downloads/
- **FFmpeg** (required for MP3/M4A/FLAC decoding)

#### Install FFmpeg

| OS      | Command |
|---------|---------|
| Windows | Download from https://ffmpeg.org/download.html, extract, and add the `bin/` folder to your system PATH |
| macOS   | `brew install ffmpeg` |
| Linux   | `sudo apt install ffmpeg` |

Verify: `ffmpeg -version`

### 2. Create a Virtual Environment

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate
```

### 3. Install Python Dependencies

```bash
pip install -r requirements.txt
```

> **GPU users (NVIDIA):** Install the CUDA-enabled PyTorch build first:
> ```bash
> pip install torch --index-url https://download.pytorch.org/whl/cu121
> ```
> Then run `pip install -r requirements.txt`.

---

## Running the Application

```bash
python app.py
```

The first run will download the selected Whisper model into the `models/` directory.

---

## Usage

### Microphone Transcription
1. Select a Whisper model.
2. Click **▶ Start Recording**.
3. Speak into your microphone.
4. Click **⏹ Stop & Transcribe** — the transcript appears automatically.

### File Transcription
1. Select a Whisper model.
2. Click **📂 Upload Audio File** and choose a WAV/MP3/M4A/FLAC file.
3. Click **🔍 Transcribe File**.

### Transcript Actions
| Button | Action |
|--------|--------|
| 📋 Copy | Copy transcript to clipboard |
| 💾 Save | Save as timestamped `.txt` in `outputs/` |
| 🗑 Clear | Clear the transcript area |

---

## Whisper Model Guide

| Model  | Speed   | Accuracy | VRAM  |
|--------|---------|----------|-------|
| tiny   | Fastest | Lowest   | ~1 GB |
| base   | Fast    | Decent   | ~1 GB |
| small  | Medium  | Good     | ~2 GB |
| medium | Slow    | High     | ~5 GB |
| large  | Slowest | Best     | ~10 GB|

**Recommendation:** Start with `base` for everyday use. Use `small` or `medium` for better accuracy on noisy audio.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `FFmpeg not found` | Install FFmpeg and add it to PATH, then restart your terminal |
| `Microphone error` | Check that a microphone is connected and not in use by another app |
| `Model download fails` | Check your internet connection; models are downloaded once to `models/` |
| `Unsupported format` | Convert your file to WAV/MP3/M4A/FLAC |
| `CUDA not available` | Ensure NVIDIA drivers and the CUDA-enabled PyTorch build are installed |
| Slow transcription | Switch to a smaller model (tiny/base) or ensure GPU is being used |

---

## Future Improvements

- Real-time streaming transcription
- Language selection and translation mode
- Speaker diarization
- Export to SRT/VTT subtitle formats
- System tray / background mode
