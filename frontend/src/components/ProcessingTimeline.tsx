import React, { useState } from 'react';
import { CheckCircle2, Loader2, ChevronDown, ChevronRight, Zap } from 'lucide-react';
import type { AnalysisStage } from '../types';

interface ProcessingTimelineProps {
  stages: AnalysisStage[];
  isAnalyzing: boolean;
}

const STAGE_DEFAULTS: AnalysisStage[] = [
  { stage:"1", name:"Image Validation",     status:"completed", duration_ms:120,  details:"Resolution, brightness, blur & EXIF GPS parsed." },
  { stage:"2", name:"Enhancement",          status:"completed", duration_ms:183,  details:"CLAHE contrast + unsharp edge masking applied." },
  { stage:"3", name:"Tiling",               status:"completed", duration_ms:52,   details:"Sliding window tiles partitioned." },
  { stage:"4", name:"Object Detection",     status:"completed", duration_ms:448,  details:"YOLOv11 Seg + SegFormer inference complete." },
  { stage:"5", name:"Segmentation",         status:"completed", duration_ms:521,  details:"SAM2 + DeepLabV3+ pixel masks generated." },
  { stage:"6", name:"Polygon Generation",   status:"completed", duration_ms:140,  details:"Ramer-Douglas-Peucker contour reduction." },
  { stage:"7", name:"Feature Extraction",   status:"completed", duration_ms:160,  details:"Centroids, BBoxes & orientations extracted." },
  { stage:"8", name:"Spatial Measurements", status:"completed", duration_ms:211,  details:"KDTree proximity, density & clusters computed." },
  { stage:"9", name:"Agent Dispatch",       status:"completed", duration_ms:190,  details:"Structured JSON dispatched to 3 downstream agents." },
];

export const ProcessingTimeline: React.FC<ProcessingTimelineProps> = ({ stages, isAnalyzing }) => {
  const [expanded, setExpanded] = useState(false);
  const active = stages.length > 0 ? stages : STAGE_DEFAULTS;
  const done = active.filter(s => s.status === 'completed').length;
  const totalMs = active.reduce((a, s) => a + s.duration_ms, 0);

  return (
    <div
      className="glass rounded-xl overflow-hidden"
      style={{ border: '1px solid rgba(6,182,212,0.12)' }}
    >
      {/* ── Header bar ── */}
      <div
        className="flex items-center justify-between px-4 py-2 cursor-pointer select-none"
        style={{ background: 'rgba(6,182,212,0.05)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}
        onClick={() => setExpanded(e => !e)}
      >
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-200">
            AI Spatial Inference Pipeline
          </span>
          {/* Progress pill */}
          <span
            className="mono text-[10px] px-2 py-0.5 rounded-full font-bold"
            style={{
              background: isAnalyzing ? 'rgba(59,130,246,0.2)' : 'rgba(6,182,212,0.15)',
              color: isAnalyzing ? '#93c5fd' : '#67e8f9',
              border: `1px solid ${isAnalyzing ? 'rgba(59,130,246,0.35)' : 'rgba(6,182,212,0.3)'}`,
            }}
          >
            {isAnalyzing ? 'RUNNING...' : `${done}/9 ✓ ${totalMs}ms`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Mini progress bar */}
          <div className="w-24 h-1 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${isAnalyzing ? 'progress-shimmer' : ''}`}
              style={{
                width: `${(done / 9) * 100}%`,
                background: isAnalyzing
                  ? undefined
                  : 'linear-gradient(90deg, #0891b2, #3b82f6)',
              }}
            />
          </div>
          {expanded
            ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        </div>
      </div>

      {/* ── Stage Grid ── */}
      <div className={`transition-all duration-300 ${expanded ? 'max-h-64' : 'max-h-14'} overflow-hidden`}>
        <div className="p-2.5 grid grid-cols-9 gap-1.5">
          {active.map((stage, idx) => {
            const isDone = stage.status === 'completed';
            const isRunning = stage.status === 'in_progress' || (isAnalyzing && idx === stages.length);

            return (
              <div
                key={stage.stage}
                className="flex flex-col p-2 rounded-lg transition-all"
                style={{
                  background: isDone
                    ? 'rgba(6,182,212,0.08)'
                    : isRunning
                    ? 'rgba(59,130,246,0.15)'
                    : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${isDone
                    ? 'rgba(6,182,212,0.25)'
                    : isRunning
                    ? 'rgba(59,130,246,0.5)'
                    : 'rgba(255,255,255,0.05)'}`,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className="text-[8px] font-black mono"
                    style={{ color: isDone ? '#67e8f9' : isRunning ? '#93c5fd' : '#475569' }}
                  >
                    S{stage.stage}
                  </span>
                  {isDone ? (
                    <CheckCircle2 className="w-2.5 h-2.5 text-cyan-400" />
                  ) : isRunning ? (
                    <Loader2 className="w-2.5 h-2.5 animate-spin text-blue-400" />
                  ) : (
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                  )}
                </div>

                <div
                  className="text-[9px] font-semibold leading-tight truncate"
                  style={{ color: isDone ? '#e2e8f0' : isRunning ? '#bfdbfe' : '#475569' }}
                >
                  {stage.name}
                </div>

                {expanded && (
                  <div className="text-[8px] text-slate-500 mt-1 leading-tight line-clamp-2">
                    {stage.details}
                  </div>
                )}

                <div
                  className="text-[8px] mono mt-1"
                  style={{ color: isDone ? '#94a3b8' : '#475569' }}
                >
                  {stage.duration_ms > 0 ? `${stage.duration_ms}ms` : '—'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
