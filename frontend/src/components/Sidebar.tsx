import React from 'react';
import { 
  LayoutDashboard, 
  Map as MapIcon, 
  CloudRain, 
  Building2, 
  Mic, 
  Settings2,
  FileDown
} from 'lucide-react';

export type ActiveView = 'dashboard' | 'climate' | 'urban' | 'voice' | 'dispatch';

interface SidebarProps {
  activeView: ActiveView;
  onViewChange: (view: ActiveView) => void;
  onUploadClick: () => void;
  onExportClick: () => void;
  isAnalyzing: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onViewChange,
  onUploadClick,
  onExportClick,
  isAnalyzing
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Spatial Dashboard', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'climate',   label: 'Climate Intelligence', icon: <CloudRain className="w-4 h-4" /> },
    { id: 'urban',     label: 'Urban Master Plan', icon: <Building2 className="w-4 h-4" /> },
    { id: 'dispatch',  label: 'Agent Telemetry', icon: <Settings2 className="w-4 h-4" /> },
    { id: 'voice',     label: 'Voice Interface', icon: <Mic className="w-4 h-4" /> },
  ];

  return (
    <div 
      className="w-[240px] h-full flex flex-col shrink-0 border-r border-slate-800"
      style={{ background: '#0a0d14' }}
    >
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-7 h-7 rounded bg-blue-500/20 flex items-center justify-center border border-blue-500/40 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <LayoutDashboard className="w-4 h-4 text-blue-400" />
          </div>
          <span className="font-black text-sm tracking-widest text-slate-100 uppercase">Slumanalyze</span>
        </div>
        <div className="text-[10px] text-slate-500 ml-9 font-medium tracking-wide">
          Multi-Agent System
        </div>
      </div>

      <div className="flex-1 py-4 px-2 space-y-1">
        <div className="px-2 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Agents & Modules
        </div>
        
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onViewChange(item.id as ActiveView)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeView === item.id 
                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-[inset_0_0_10px_rgba(59,130,246,0.1)]' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <button
          onClick={onUploadClick}
          disabled={isAnalyzing}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-slate-900 uppercase tracking-wider transition-all"
          style={{ 
            background: isAnalyzing ? '#475569' : 'linear-gradient(135deg, #3b82f6, #06b6d4)',
            cursor: isAnalyzing ? 'not-allowed' : 'pointer',
            opacity: isAnalyzing ? 0.7 : 1
          }}
        >
          {isAnalyzing ? (
            <span className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Processing...
            </span>
          ) : (
            <>
              <MapIcon className="w-3.5 h-3.5" /> Upload Drone Image
            </>
          )}
        </button>

        <button
          onClick={onExportClick}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold text-slate-300 uppercase tracking-wider hover:bg-slate-800 hover:text-white transition-all border border-slate-700"
        >
          <FileDown className="w-3.5 h-3.5" /> Export Data
        </button>
      </div>
    </div>
  );
};
