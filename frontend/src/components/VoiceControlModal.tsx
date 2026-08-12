import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Mic, MicOff, Send, Sparkles, X, Terminal, CheckCircle2,
  Radio, Volume2, AlertCircle
} from 'lucide-react';

const VOICE_API = 'http://localhost:8000/api/voice';

/* ─────────────────────────────────────────────── */
/* Web Speech API — use any-cast to avoid TS err  */
/* ─────────────────────────────────────────────── */
type AnySpeechRecognition = any;
type AnySpeechWindow = Window & {
  SpeechRecognition?: AnySpeechRecognition;
  webkitSpeechRecognition?: AnySpeechRecognition;
};

/* ─────────────────────────────────────────────── */
/* Live animated waveform bars                    */
/* ─────────────────────────────────────────────── */
const WaveformVisualizer: React.FC<{ active: boolean }> = ({ active }) => {
  const bars = 24;
  return (
    <div className="flex items-center justify-center gap-[3px] h-10">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className="rounded-full transition-all"
          style={{
            width: 3,
            background: active
              ? `hsl(${190 + i * 3}, 90%, 60%)`
              : 'rgba(255,255,255,0.08)',
            height: active
              ? `${8 + Math.abs(Math.sin((Date.now() / 200 + i * 0.7))) * 30}px`
              : '4px',
            animation: active ? `wave-bar ${0.6 + (i % 5) * 0.1}s ease-in-out infinite alternate` : 'none',
            animationDelay: `${i * 0.04}s`,
          }}
        />
      ))}
    </div>
  );
};

/* ─────────────────────────────────────────────── */
/* Props                                           */
/* ─────────────────────────────────────────────── */
interface VoiceControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCommandExecuted: (actionResult: any) => void;
}

const QUICK_CMDS = [
  'Run flood prediction for 160mm rainfall',
  'Highlight buildings and show density',
  'Find safe evacuation zones',
  'Show drainage and water bodies',
  'Export spatial data as JSON',
];

/* ─────────────────────────────────────────────── */
/* Component                                       */
/* ─────────────────────────────────────────────── */
export const VoiceControlModal: React.FC<VoiceControlModalProps> = ({
  isOpen, onClose, onCommandExecuted,
}) => {
  const [isListening,    setIsListening]    = useState(false);
  const [liveText,       setLiveText]       = useState('');          // interim transcript
  const [finalText,      setFinalText]      = useState('');          // committed transcript
  const [typedText,      setTypedText]      = useState('');
  const [response,       setResponse]       = useState<any>(null);
  const [loading,        setLoading]        = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [errorMsg,       setErrorMsg]       = useState<string | null>(null);
  const [waveFrame,      setWaveFrame]      = useState(0);          // forces waveform rerender

  const recognitionRef = useRef<AnySpeechRecognition | null>(null);
  const rafRef         = useRef<number>(0);

  /* Animate waveform while listening */
  useEffect(() => {
    if (isListening) {
      const tick = () => {
        setWaveFrame(f => f + 1);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(rafRef.current);
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [isListening]);

  /* Check browser support */
  useEffect(() => {
    const win = window as AnySpeechWindow;
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) setSpeechSupported(false);
  }, []);

  /* Cleanup on modal close */
  useEffect(() => {
    if (!isOpen) stopListening();
  }, [isOpen]);

  /* ── Send transcript to backend ── */
  const sendCommand = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      setLoading(true);
      setErrorMsg(null);
      const res  = await fetch(`${VOICE_API}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: trimmed }),
      });
      const data = await res.json();
      setResponse(data);
      onCommandExecuted(data);
    } catch {
      setErrorMsg('Failed to reach voice backend. Is the server running?');
    } finally {
      setLoading(false);
    }
  }, [onCommandExecuted]);

  /* ── Start Web Speech Recognition ── */
  const startListening = useCallback(() => {
    const win = window as AnySpeechWindow;
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) { setSpeechSupported(false); return; }

    setLiveText('');
    setFinalText('');
    setErrorMsg(null);

    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let final   = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += transcript + ' ';
        else interim += transcript;
      }
      setLiveText(interim);
      if (final) {
        setFinalText(prev => prev + final);
        setTypedText(prev => prev + final);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === 'not-allowed') {
        setErrorMsg('Microphone access denied. Please allow microphone permissions in your browser.');
      } else if (event.error !== 'no-speech') {
        setErrorMsg(`Speech recognition error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setLiveText('');
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (e) {
      setErrorMsg('Could not start microphone. Check browser permissions.');
    }
  }, []);

  /* ── Stop recognition & auto-submit ── */
  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
      // Auto-submit what was captured
      const captured = (finalText + liveText).trim();
      if (captured) {
        setTypedText(captured);
        sendCommand(captured);
      }
    } else {
      startListening();
    }
  };

  if (!isOpen) return null;

  const displayText = finalText + liveText;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(16px)' }}
    >
      {/* Inject waveform keyframe */}
      <style>{`
        @keyframes wave-bar {
          from { transform: scaleY(0.4); }
          to   { transform: scaleY(1.0); }
        }
      `}</style>

      <div
        className="w-full max-w-xl flex flex-col overflow-hidden rounded-2xl fade-slide-in"
        style={{
          background: 'rgba(6,10,20,0.97)',
          border: '1px solid rgba(6,182,212,0.25)',
          boxShadow: '0 0 60px rgba(6,182,212,0.12), 0 40px 80px rgba(0,0,0,0.7)',
        }}
      >
        {/* ── Header ── */}
        <div
          className="flex items-center justify-between px-6 py-4 shrink-0"
          style={{ background: 'rgba(6,182,212,0.06)', borderBottom: '1px solid rgba(6,182,212,0.15)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                background: isListening
                  ? 'rgba(239,68,68,0.2)'
                  : 'rgba(6,182,212,0.15)',
                border: `1px solid ${isListening ? 'rgba(239,68,68,0.5)' : 'rgba(6,182,212,0.35)'}`,
                boxShadow: isListening ? '0 0 12px rgba(239,68,68,0.3)' : 'none',
              }}
            >
              {isListening
                ? <Radio className="w-4 h-4 text-red-400 animate-pulse" />
                : <Mic className="w-4 h-4 text-cyan-400" />}
            </div>
            <div>
              <div className="text-[13px] font-black uppercase tracking-widest text-white">
                Agent 3 — Voice Control
              </div>
              <div className="text-[10px] text-cyan-400">
                {speechSupported ? 'Web Speech API · Real-time Transcription' : 'Fallback Mode — Browser Speech API Unavailable'}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
            style={{ background: 'rgba(255,255,255,0.06)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">

          {/* ── Browser Support Warning ── */}
          {!speechSupported && (
            <div
              className="flex items-start gap-2.5 p-3 rounded-xl text-[11px]"
              style={{ background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.25)' }}
            >
              <AlertCircle className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
              <p className="text-yellow-300">
                Your browser does not support the Web Speech API. Use Chrome or Edge for real voice input.
                You can still type commands below.
              </p>
            </div>
          )}

          {/* ── Central Mic Button + Waveform ── */}
          <div className="flex flex-col items-center gap-4 py-3">
            {/* Waveform */}
            <div className="w-full">
              {/* Force re-render while listening via waveFrame */}
              {waveFrame >= 0 && <WaveformVisualizer active={isListening} />}
            </div>

            {/* Mic Button */}
            <button
              onClick={handleMicToggle}
              disabled={!speechSupported}
              className="relative w-24 h-24 rounded-full flex items-center justify-center cursor-pointer transition-all"
              style={{
                background: isListening
                  ? 'radial-gradient(circle at center, rgba(239,68,68,0.35) 0%, rgba(185,28,28,0.6) 100%)'
                  : speechSupported
                    ? 'radial-gradient(circle at center, rgba(6,182,212,0.25) 0%, rgba(37,99,235,0.45) 100%)'
                    : 'rgba(255,255,255,0.05)',
                border: isListening ? '2px solid rgba(239,68,68,0.6)' : '2px solid rgba(6,182,212,0.4)',
                boxShadow: isListening
                  ? '0 0 30px rgba(239,68,68,0.4), 0 0 60px rgba(239,68,68,0.15)'
                  : speechSupported
                    ? '0 0 30px rgba(6,182,212,0.3), 0 0 60px rgba(6,182,212,0.1)'
                    : 'none',
                transform: isListening ? 'scale(1.05)' : 'scale(1)',
              }}
            >
              {isListening
                ? <MicOff className="w-9 h-9 text-red-300" />
                : <Mic className="w-9 h-9 text-cyan-300" />}

              {/* Ripple ring while listening */}
              {isListening && (
                <>
                  <span
                    className="absolute inset-0 rounded-full border border-red-500 animate-ping"
                    style={{ opacity: 0.4 }}
                  />
                  <span
                    className="absolute rounded-full border border-red-400 animate-ping"
                    style={{ inset: -12, opacity: 0.2, animationDelay: '0.3s' }}
                  />
                </>
              )}
            </button>

            <div className="text-[12px] text-center space-y-0.5">
              {isListening ? (
                <p className="text-red-300 font-semibold animate-pulse">
                  🔴 Listening — Speak your command, then click to stop
                </p>
              ) : (
                <p className="text-slate-400">
                  Click the microphone and speak your command
                </p>
              )}
              <p className="text-slate-600 text-[10px] mono">
                Powered by Web Speech API (browser-native, no cloud required)
              </p>
            </div>
          </div>

          {/* ── Live Transcript Box ── */}
          {speechSupported && (
            <div
              className="p-3.5 rounded-xl min-h-[60px] transition-all"
              style={{
                background: isListening ? 'rgba(6,182,212,0.06)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${isListening ? 'rgba(6,182,212,0.3)' : 'rgba(255,255,255,0.07)'}`,
              }}
            >
              <div className="text-[9px] uppercase tracking-widest font-bold text-slate-500 mb-1.5">
                Live Transcript
              </div>
              {displayText ? (
                <p className="text-[13px] text-slate-200 leading-relaxed">
                  <span className="text-cyan-300">{finalText}</span>
                  {liveText && (
                    <span className="text-slate-400 italic">{liveText}</span>
                  )}
                </p>
              ) : (
                <p className="text-[12px] text-slate-600 italic">
                  {isListening ? 'Waiting for speech...' : 'Transcript will appear here as you speak'}
                </p>
              )}
            </div>
          )}

          {/* ── Error Banner ── */}
          {errorMsg && (
            <div
              className="flex items-start gap-2 p-3 rounded-xl text-[11px]"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}
            >
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
              <span className="text-red-300">{errorMsg}</span>
            </div>
          )}

          {/* ── Text Input (for typing or editing captured text) ── */}
          <div>
            <div className="text-[9px] uppercase tracking-widest font-bold text-slate-500 mb-1.5">
              Command Input (edit or type manually)
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={typedText}
                onChange={e => setTypedText(e.target.value)}
                placeholder="Type or edit your spoken command..."
                className="flex-1 px-3 py-2.5 rounded-xl text-[12px] text-slate-200 focus:outline-none transition-all"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
                onFocus={e => (e.target.style.borderColor = 'rgba(6,182,212,0.45)')}
                onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')}
                onKeyDown={e => e.key === 'Enter' && sendCommand(typedText)}
              />
              <button
                onClick={() => sendCommand(typedText)}
                disabled={loading || !typedText.trim()}
                className="px-4 rounded-xl flex items-center justify-center cursor-pointer transition-all font-bold text-white"
                style={{
                  background: 'linear-gradient(135deg, #0891b2, #2563eb)',
                  border: '1px solid rgba(6,182,212,0.4)',
                  boxShadow: '0 0 14px rgba(6,182,212,0.25)',
                  opacity: loading || !typedText.trim() ? 0.5 : 1,
                }}
              >
                {loading
                  ? <Sparkles className="w-4 h-4 animate-spin" />
                  : <Send className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* ── Quick Commands ── */}
          <div>
            <div className="text-[9px] uppercase tracking-widest font-bold text-slate-500 mb-2">
              Quick Commands — Click to Execute
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CMDS.map((cmd, i) => (
                <button
                  key={i}
                  onClick={() => { setTypedText(cmd); sendCommand(cmd); }}
                  className="px-2.5 py-1 rounded-lg text-[10px] cursor-pointer transition-all font-medium"
                  style={{
                    background: 'rgba(6,182,212,0.08)',
                    border: '1px solid rgba(6,182,212,0.2)',
                    color: '#67e8f9',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(6,182,212,0.18)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(6,182,212,0.08)')}
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* ── Command Result ── */}
          {response && (
            <div
              className="p-4 rounded-xl space-y-3 fade-slide-in"
              style={{
                background: 'rgba(6,182,212,0.05)',
                border: '1px solid rgba(6,182,212,0.2)',
              }}
            >
              {/* Action badge */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-[10px] uppercase tracking-widest font-black text-cyan-400">
                    Parsed Command Result
                  </span>
                </div>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>

              {/* Intent & action */}
              <div className="grid grid-cols-2 gap-2 mono text-[10px]">
                {[
                  { label: 'Intent', value: response.intent },
                  { label: 'Action', value: response.action },
                ].map((row, i) => (
                  <div
                    key={i}
                    className="p-2 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                  >
                    <div className="text-slate-500 text-[9px] uppercase">{row.label}</div>
                    <div className="text-cyan-300 font-bold mt-0.5 truncate">{row.value}</div>
                  </div>
                ))}
              </div>

              {/* Parameters, if any */}
              {Object.keys(response.parameters || {}).length > 0 && (
                <div
                  className="p-2 rounded-lg mono text-[10px]"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
                >
                  <div className="text-slate-500 text-[9px] uppercase mb-1">Extracted Parameters</div>
                  {Object.entries(response.parameters).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-slate-400">{k}</span>
                      <span className="text-blue-300 font-bold">{String(v)}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Response message */}
              <p className="text-[11px] text-slate-300 leading-relaxed">
                <Volume2 className="inline w-3 h-3 mr-1 text-cyan-400" />
                {response.response_message}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
