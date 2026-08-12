"""
gui.py - Tkinter GUI for the Voice-to-Text application.
"""

import threading
import tkinter as tk
from tkinter import filedialog, messagebox, scrolledtext, ttk

from recorder import AudioRecorder
from transcriber import Transcriber, SUPPORTED_FORMATS
from utils import MODEL_INFO, save_transcript, verify_ffmpeg


class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("Voice-to-Text — Whisper")
        self.resizable(False, False)

        self._recorder = AudioRecorder()
        self._transcriber = Transcriber()
        self._audio_path: str | None = None

        self._build_ui()
        self._set_status("Ready")

    # ------------------------------------------------------------------ UI build

    def _build_ui(self) -> None:
        pad = {"padx": 10, "pady": 5}

        # ── Model selection ──────────────────────────────────────────────
        model_frame = ttk.LabelFrame(self, text="Whisper Model")
        model_frame.grid(row=0, column=0, columnspan=2, sticky="ew", **pad)

        self._model_var = tk.StringVar(value="base")
        for col, name in enumerate(MODEL_INFO):
            ttk.Radiobutton(model_frame, text=name, variable=self._model_var, value=name).grid(
                row=0, column=col, padx=6, pady=4
            )

        self._model_info_lbl = ttk.Label(model_frame, text=MODEL_INFO["base"], foreground="gray")
        self._model_info_lbl.grid(row=1, column=0, columnspan=5, pady=(0, 4))
        self._model_var.trace_add("write", self._on_model_change)

        # ── Microphone controls ──────────────────────────────────────────
        mic_frame = ttk.LabelFrame(self, text="Microphone")
        mic_frame.grid(row=1, column=0, sticky="nsew", **pad)

        self._start_btn = ttk.Button(mic_frame, text="Start Recording", command=self._start_recording)
        self._start_btn.pack(fill="x", padx=8, pady=4)

        self._stop_btn = ttk.Button(mic_frame, text="Stop & Transcribe", command=self._stop_recording, state="disabled")
        self._stop_btn.pack(fill="x", padx=8, pady=4)

        # ── File controls ────────────────────────────────────────────────
        file_frame = ttk.LabelFrame(self, text="Audio File")
        file_frame.grid(row=1, column=1, sticky="nsew", **pad)

        ttk.Button(file_frame, text="Upload Audio File", command=self._upload_file).pack(fill="x", padx=8, pady=4)
        self._file_lbl = ttk.Label(file_frame, text="No file selected", foreground="gray", wraplength=220)
        self._file_lbl.pack(padx=8)
        self._transcribe_btn = ttk.Button(file_frame, text="Transcribe File", command=self._transcribe_file, state="disabled")
        self._transcribe_btn.pack(fill="x", padx=8, pady=4)

        # ── Transcript area ──────────────────────────────────────────────
        trans_frame = ttk.LabelFrame(self, text="Transcript")
        trans_frame.grid(row=2, column=0, columnspan=2, sticky="nsew", **pad)

        self._transcript = scrolledtext.ScrolledText(trans_frame, width=70, height=14, wrap="word", state="disabled")
        self._transcript.pack(padx=8, pady=6)

        btn_row = ttk.Frame(trans_frame)
        btn_row.pack(pady=(0, 6))
        ttk.Button(btn_row, text="Copy", command=self._copy).pack(side="left", padx=4)
        ttk.Button(btn_row, text="Save", command=self._save).pack(side="left", padx=4)
        ttk.Button(btn_row, text="Clear", command=self._clear).pack(side="left", padx=4)

        # ── Status bar ───────────────────────────────────────────────────
        self._status_var = tk.StringVar()
        ttk.Label(self, textvariable=self._status_var, relief="sunken", anchor="w").grid(
            row=3, column=0, columnspan=2, sticky="ew", padx=10, pady=(0, 8)
        )

    # ------------------------------------------------------------------ callbacks

    def _on_model_change(self, *_) -> None:
        name = self._model_var.get()
        self._model_info_lbl.config(text=MODEL_INFO.get(name, ""))

    def _start_recording(self) -> None:
        try:
            verify_ffmpeg()
            self._recorder.start()
        except RuntimeError as exc:
            messagebox.showerror("Error", str(exc))
            return
        self._start_btn.config(state="disabled")
        self._stop_btn.config(state="normal")
        self._set_status("Recording...")

    def _stop_recording(self) -> None:
        self._stop_btn.config(state="disabled")
        self._set_status("Processing…")
        threading.Thread(target=self._run_mic_transcription, daemon=True).start()

    def _run_mic_transcription(self) -> None:
        try:
            audio = self._recorder.stop()
            if audio.size == 0:
                raise ValueError("No audio captured. Check your microphone.")
            self._transcriber.load_model(self._model_var.get())
            text = self._transcriber.transcribe_array(audio)
            self.after(0, self._show_transcript, text)
        except Exception as exc:
            self.after(0, messagebox.showerror, "Transcription Error", str(exc))
            self.after(0, self._set_status, "Error during transcription.")
        finally:
            self.after(0, self._start_btn.config, {"state": "normal"})

    def _upload_file(self) -> None:
        exts = " ".join(f"*{e}" for e in SUPPORTED_FORMATS)
        path = filedialog.askopenfilename(
            title="Select Audio File",
            filetypes=[("Audio Files", exts), ("All Files", "*.*")],
        )
        if path:
            self._audio_path = path
            self._file_lbl.config(text=path.split("/")[-1].split("\\")[-1], foreground="black")
            self._transcribe_btn.config(state="normal")

    def _transcribe_file(self) -> None:
        if not self._audio_path:
            return
        self._transcribe_btn.config(state="disabled")
        self._set_status("Processing file…")
        threading.Thread(target=self._run_file_transcription, daemon=True).start()

    def _run_file_transcription(self) -> None:
        try:
            verify_ffmpeg()
            self._transcriber.load_model(self._model_var.get())
            text = self._transcriber.transcribe_file(self._audio_path)
            self.after(0, self._show_transcript, text)
        except Exception as exc:
            self.after(0, messagebox.showerror, "Transcription Error", str(exc))
            self.after(0, self._set_status, "Error during transcription.")
        finally:
            self.after(0, self._transcribe_btn.config, {"state": "normal"})

    # ------------------------------------------------------------------ transcript helpers

    def _show_transcript(self, text: str) -> None:
        self._transcript.config(state="normal")
        self._transcript.delete("1.0", "end")
        self._transcript.insert("end", text)
        self._transcript.config(state="disabled")
        self._set_status("Transcription complete.")

    def _copy(self) -> None:
        text = self._transcript.get("1.0", "end").strip()
        if text:
            self.clipboard_clear()
            self.clipboard_append(text)
            self._set_status("Transcript copied to clipboard.")

    def _save(self) -> None:
        text = self._transcript.get("1.0", "end").strip()
        if not text:
            messagebox.showinfo("Nothing to save", "Transcript is empty.")
            return
        try:
            path = save_transcript(text)
            self._set_status(f"Saved → {path}")
        except OSError as exc:
            messagebox.showerror("Save Error", str(exc))

    def _clear(self) -> None:
        self._transcript.config(state="normal")
        self._transcript.delete("1.0", "end")
        self._transcript.config(state="disabled")
        self._set_status("Transcript cleared.")

    def _set_status(self, msg: str) -> None:
        self._status_var.set(f"  {msg}")
