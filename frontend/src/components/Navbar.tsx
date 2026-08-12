import React from 'react';
import { Camera, Download, RefreshCw, Send, Activity, Sparkles, Satellite, CloudRain, Mic, Building2 } from 'lucide-react';
import type { ValidationResult } from '../types';

interface NavbarProps {
  onUploadClick: () => void;
  onAnalyseClick: () => void;
  onExportClick: () => void;
  onOpenDispatchClick: () => void;
  onToggleClimateClick: () => void;
  onToggleUrbanClick: () => void;
  onOpenVoiceClick: () => void;
  isClimateOpen: boolean;
  isUrbanOpen: boolean;
  validation?: ValidationResult;
  isAnalyzing: boolean;
  activeFilename?: string;
  objectCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onUploadClick, onAnalyseClick, onExportClick, onOpenDispatchClick,
  onToggleClimateClick, onToggleUrbanClick, onOpenVoiceClick,
  isClimateOpen, isUrbanOpen,
  validation, isAnalyzing, activeFilename, objectCount = 0
}) => {
  return (
    <header
      className="h-[54px] w-full shrink-0 glass flex items-center justify-between px-5 z-40"
      style={{ borderBottom: '1px solid rgba(6,182,212,0.15)' }}
    >
      {/* ── Brand ── */}
      <div className="flex items-center gap-3.5">
        {/* Animated icon badge */}
        <div
          className="relative w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: 'linear-gradient(135deg, rgba(6,182,212,0.18) 0%, rgba(59,130,246,0.22) 100%)',
            border: '1px solid rgba(6,182,212,0.35)',
            boxShadow: '0 0 12px rgba(6,182,212,0.2)',
          }}
        >
          <Satellite className="w-4 h-4 text-cyan-400" />
          <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] font-extrabold tracking-[0.14em] text-white uppercase leading-none">
              Multi-Agent Spatial & Urban Platform
            </span>
            <span
              className="px-1.5 py-0.5 text-[8px] font-black tracking-widest uppercase rounded"
              style={{ background: 'rgba(168,85,247,0.18)', color: '#c084fc', border: '1px solid rgba(168,85,247,0.3)' }}
            >
              AGENTS 1 + 2 + 3 + 4
            </span>
          </div>
          <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 leading-none">
            <Activity className="w-2.5 h-2.5 text-cyan-500" />
            Spatial CV · Climate Simulation · Voice Engine · Urban Optimisation
          </p>
        </div>
      </div>

      {/* ── Image meta strip ── */}
      {activeFilename && (
        <div
          className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] text-slate-300"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <Camera className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="text-cyan-300 font-medium max-w-[160px] truncate">{activeFilename}</span>
          {validation && (
            <>
              <span className="text-slate-600">│</span>
              <span className="mono text-slate-300">{validation.width}×{validation.height}</span>
              <span className="text-slate-500 mono">{validation.resolution_mp} MP</span>
              <span className="text-slate-600">│</span>
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                style={{
                  background: validation.image_quality === 'Excellent'
                    ? 'rgba(34,197,94,0.18)' : validation.image_quality === 'Good'
                    ? 'rgba(6,182,212,0.18)' : 'rgba(234,179,8,0.18)',
                  color: validation.image_quality === 'Excellent'
                    ? '#4ade80' : validation.image_quality === 'Good'
                    ? '#67e8f9' : '#fde047',
                  border: `1px solid ${validation.image_quality === 'Excellent'
                    ? 'rgba(34,197,94,0.3)' : validation.image_quality === 'Good'
                    ? 'rgba(6,182,212,0.3)' : 'rgba(234,179,8,0.3)'}`,
                }}
              >
                {validation.image_quality}
              </span>
              {objectCount > 0 && (
                <>
                  <span className="text-slate-600">│</span>
                  <span className="flex items-center gap-1 text-blue-300">
                    <Sparkles className="w-3 h-3" />
                    <span className="mono font-semibold">{objectCount}</span>
                    <span className="text-slate-400">features</span>
                  </span>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Actions ── */}
      <div className="flex items-center gap-2">
        
        {/* Agent 4: Urban Master Plan Toggle Button */}
        <button
          onClick={onToggleUrbanClick}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
            isUrbanOpen 
              ? 'bg-purple-600 text-white border border-purple-400 shadow-md shadow-purple-500/30' 
              : 'text-purple-300 border border-purple-500/30 bg-purple-950/30'
          }`}
          title="Agent 4: Urban Layout Optimisation Master Plan"
        >
          <Building2 className="w-3.5 h-3.5 text-purple-400" />
          <span>Urban Master Plan</span>
        </button>

        {/* Agent 3: Voice Control Button */}
        <button
          onClick={onOpenVoiceClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-cyan-300 cursor-pointer transition-all"
          style={{ background: 'rgba(6,182,212,0.12)', border: '1px solid rgba(6,182,212,0.3)' }}
          title="Agent 3: Voice & Multimodal Command Interface"
        >
          <Mic className="w-3.5 h-3.5 text-cyan-400" />
          <span>Voice Control</span>
        </button>

        {/* Agent 2: Climate Simulation Toggle Button */}
        <button
          onClick={onToggleClimateClick}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
            isClimateOpen 
              ? 'bg-blue-600 text-white border border-blue-400 shadow-md shadow-blue-500/30' 
              : 'text-blue-300 border border-blue-500/30 bg-blue-950/30'
          }`}
          title="Agent 2: Climate Simulation ML Dashboard"
        >
          <CloudRain className="w-3.5 h-3.5 text-blue-400" />
          <span>Climate Simulation</span>
        </button>

        <button
          onClick={onUploadClick} disabled={isAnalyzing}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-slate-200 cursor-pointer transition-all"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          <Camera className="w-3.5 h-3.5 text-cyan-400" />
          Upload Image
        </button>

        <button
          onClick={onAnalyseClick} disabled={isAnalyzing}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[11px] font-bold text-white cursor-pointer transition-all"
          style={{
            background: isAnalyzing
              ? 'rgba(6,182,212,0.15)'
              : 'linear-gradient(135deg, #0891b2 0%, #2563eb 100%)',
            border: '1px solid rgba(6,182,212,0.4)',
            boxShadow: isAnalyzing ? 'none' : '0 0 16px rgba(6,182,212,0.3)',
            opacity: isAnalyzing ? 0.6 : 1,
          }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
          {isAnalyzing ? 'Analyzing...' : 'Run Pipeline'}
        </button>

        <button
          onClick={onOpenDispatchClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-purple-300 cursor-pointer transition-all"
          style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.25)' }}
        >
          <Send className="w-3.5 h-3.5 text-purple-400" />
          Agent Dispatch
        </button>

        <button
          onClick={onExportClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-emerald-300 cursor-pointer transition-all"
          style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)' }}
        >
          <Download className="w-3.5 h-3.5 text-emerald-400" />
          Export JSON
        </button>
      </div>
    </header>
  );
};
