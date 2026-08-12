import React, { useState } from 'react';
import { X, Send, CheckCircle2, Copy, Check, Server, Cpu, FileJson, Zap, ArrowRight } from 'lucide-react';
import type { SpatialAnalysisResult } from '../types';

interface AgentDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysisResult: SpatialAnalysisResult | null;
}

const AGENTS = [
  {
    name: 'Infrastructure Agent',
    desc: 'Consumes roads, drainage, buildings, utility poles and public facility polygons for structural capacity planning.',
    latency: '14ms',
    color: '#06b6d4',
  },
  {
    name: 'Risk Assessment Agent',
    desc: 'Consumes waste dump locations, flood-drain proximity, building density and temporary shacks for hazard analysis.',
    latency: '18ms',
    color: '#f97316',
  },
  {
    name: 'Planning Agent',
    desc: 'Consumes open space %, vegetation cover, building clusters and road connectivity for urban zoning.',
    latency: '22ms',
    color: '#a855f7',
  },
];

export const AgentDispatchModal: React.FC<AgentDispatchModalProps> = ({ isOpen, onClose, analysisResult }) => {
  const [tab, setTab] = useState<'status' | 'json'>('status');
  const [copied, setCopied] = useState(false);

  if (!isOpen || !analysisResult) return null;

  const payload = {
    sender: 'Spatial Analysis Agent (Agent 1)',
    analysis_id: analysisResult.analysis_id,
    target_agents: AGENTS.map(a => a.name),
    spatial_intelligence_summary: {
      building_count: analysisResult.statistics.building_count,
      road_count: analysisResult.statistics.road_count,
      drain_count: analysisResult.statistics.drain_count,
      vegetation_percentage: analysisResult.statistics.vegetation_percentage,
      built_up_percentage: analysisResult.statistics.built_up_percentage,
      open_space_percentage: analysisResult.statistics.open_space_percentage,
      building_clusters: analysisResult.statistics.building_clusters,
      nearest_road_distance: analysisResult.statistics.nearest_road_distance,
      road_connectivity: analysisResult.statistics.road_connectivity,
      total_objects_extracted: analysisResult.objects.length,
    },
    objects_sample: analysisResult.objects.slice(0, 5),
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)' }}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl overflow-hidden fade-slide-in"
        style={{
          background: 'rgba(8,12,22,0.96)',
          border: '1px solid rgba(168,85,247,0.2)',
          boxShadow: '0 0 60px rgba(168,85,247,0.1), 0 40px 80px rgba(0,0,0,0.6)',
          backdropFilter: 'blur(24px)',
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between shrink-0"
          style={{
            background: 'rgba(168,85,247,0.06)',
            borderBottom: '1px solid rgba(168,85,247,0.15)',
          }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.3)' }}
            >
              <Send className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <div className="text-[13px] font-black uppercase tracking-widest text-white">Inter-Agent Dispatch</div>
              <div className="text-[10px] text-purple-300 mono">
                {analysisResult.analysis_id} · {analysisResult.objects.length} features dispatched
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white cursor-pointer transition-colors"
            style={{ background: 'rgba(255,255,255,0.06)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex px-5 pt-3 gap-2 shrink-0">
          {[
            { id: 'status' as const, icon: <Server className="w-3.5 h-3.5" />, label: 'Agent Status' },
            { id: 'json'   as const, icon: <FileJson className="w-3.5 h-3.5" />, label: 'JSON Payload' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all"
              style={{
                background: tab === t.id ? 'rgba(168,85,247,0.2)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${tab === t.id ? 'rgba(168,85,247,0.4)' : 'rgba(255,255,255,0.08)'}`,
                color: tab === t.id ? '#c084fc' : '#64748b',
              }}
            >
              {t.icon}{t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'status' ? (
            <div className="space-y-3">
              {/* Spatial Summary */}
              <div
                className="p-3 rounded-xl mono text-[10px]"
                style={{ background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.15)' }}
              >
                <div className="text-cyan-300 font-bold mb-2 flex items-center gap-1.5">
                  <Zap className="w-3 h-3" />Spatial Summary Payload
                </div>
                <div className="grid grid-cols-3 gap-2 text-slate-300">
                  {Object.entries(payload.spatial_intelligence_summary).map(([k, v]) => (
                    <div key={k}>
                      <div className="text-slate-500 text-[9px]">{k.replace(/_/g, ' ')}</div>
                      <div className="font-bold text-cyan-300">{typeof v === 'number' ? v : v}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Agent cards */}
              {AGENTS.map((agent, i) => (
                <div
                  key={i}
                  className="flex items-start justify-between p-3.5 rounded-xl gap-4"
                  style={{
                    background: `${agent.color}08`,
                    border: `1px solid ${agent.color}22`,
                  }}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <Cpu className="w-4 h-4" style={{ color: agent.color }} />
                      <span className="text-sm font-bold text-white">{agent.name}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{agent.desc}</p>
                    <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-500 mono">
                      <ArrowRight className="w-3 h-3" style={{ color: agent.color }} />
                      <span>POST /api/internal/agent-dispatch</span>
                      <span className="text-slate-600">·</span>
                      <span style={{ color: agent.color }}>{agent.latency} RTT</span>
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold shrink-0"
                    style={{ background: 'rgba(34,197,94,0.12)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.25)' }}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    DELIVERED
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="mono text-[10px] text-purple-300">AgentIntercommunicationPayload</span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
                  style={{
                    background: 'rgba(168,85,247,0.1)',
                    border: '1px solid rgba(168,85,247,0.25)',
                    color: '#c084fc',
                  }}
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied!' : 'Copy JSON'}
                </button>
              </div>
              <pre
                className="p-4 rounded-xl mono text-[10px] text-cyan-300 overflow-auto max-h-72 leading-relaxed"
                style={{ background: 'rgba(6,182,212,0.04)', border: '1px solid rgba(6,182,212,0.12)' }}
              >
                {JSON.stringify(payload, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="px-5 py-3 flex justify-end shrink-0"
          style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}
        >
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-[11px] font-bold text-slate-300 cursor-pointer transition-all"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
