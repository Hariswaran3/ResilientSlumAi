import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Building2, Sun, Route, ShieldCheck, Home, Users,
  IndianRupee, Clock, Download, ArrowLeftRight, Cpu,
  BarChart3, GitBranch, Layers, Zap, AlertTriangle,
  CheckCircle2, Circle, ChevronRight, Trash2, Droplets,
  Activity, Brain
} from 'lucide-react';

const API_BASE    = "http://localhost:8000/api/urban";
const SPATIAL_API = "http://localhost:8000/api/spatial";

interface UrbanMasterPlanPanelProps {
  isOpen:    boolean;
  onClose:   () => void;
  uploadId?: string | null;
}

type Tab = 'overview' | 'infrastructure' | 'budget' | 'timeline' | 'ai';

/* ── INR formatter ─────────────────────────────────────────────────────── */
function formatINR(n: number | undefined | null): string {
  if (n == null) return '₹0';
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(2)} Cr`;
  if (n >= 100_000)    return `₹${(n / 100_000).toFixed(2)} L`;
  return `₹${n.toLocaleString('en-IN')}`;
}

/* ── Score ring ─────────────────────────────────────────────────────────── */
const ScoreRing: React.FC<{ score: number }> = ({ score }) => {
  const r = 36; const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 75 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" width="96" height="96">
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
        <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 1s ease' }} />
      </svg>
      <div className="text-center z-10">
        <div className="text-xl font-black" style={{ color }}>{score}</div>
        <div className="text-[8px] text-slate-500 uppercase">Score</div>
      </div>
    </div>
  );
};

/* ── Before / After Slider ───────────────────────────────────────────────── */
const BeforeAfterSlider: React.FC<{ uploadId?: string | null }> = ({ uploadId }) => {
  const [sliderX, setSliderX]         = useState(50);
  const [isDragging, setIsDragging]   = useState(false);
  const [beforeLoaded, setBeforeLoaded] = useState(false);
  const [afterLoaded, setAfterLoaded]   = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const ts = useRef(Date.now());

  const beforeUrl = uploadId ? `${SPATIAL_API}/image/before/${uploadId}` : `${SPATIAL_API}/image/sample`;
  const afterUrl  = uploadId ? `${SPATIAL_API}/image/after/${uploadId}`  : `${SPATIAL_API}/image/redevelopment`;

  const onMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setSliderX(Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100)));
  }, []);

  const onMouseMove  = useCallback((e: MouseEvent)  => { if (isDragging) onMove(e.clientX); }, [isDragging, onMove]);
  const onTouchMove  = useCallback((e: TouchEvent)  => { if (isDragging) onMove(e.touches[0].clientX); }, [isDragging, onMove]);
  const stopDragging = useCallback(() => setIsDragging(false), []);

  useEffect(() => {
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', stopDragging);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', stopDragging);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', stopDragging);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', stopDragging);
    };
  }, [onMouseMove, onTouchMove, stopDragging]);

  useEffect(() => {
    let dir = 1; let pos = 50;
    const id = setInterval(() => {
      if (isDragging) return;
      pos += dir * 0.5;
      if (pos >= 70 || pos <= 30) dir *= -1;
      setSliderX(pos);
    }, 16);
    return () => clearInterval(id);
  }, [isDragging]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-bold uppercase tracking-widest text-slate-400 flex items-center gap-2">
          <ArrowLeftRight className="w-4 h-4 text-purple-400" /> Before vs After Redevelopment
        </div>
        <div className="flex gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block" />Current</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />Proposed</span>
        </div>
      </div>
      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-xl cursor-col-resize select-none"
        style={{ height: 380, border: '1px solid rgba(168,85,247,0.25)' }}
        onMouseDown={() => setIsDragging(true)}
        onTouchStart={() => setIsDragging(true)}
      >
        {(!beforeLoaded || !afterLoaded) && (
          <div className="absolute inset-0 z-20 flex items-center justify-center" style={{ background: 'rgba(8,12,22,0.9)' }}>
            <div className="text-xs text-slate-400 animate-pulse">Generating AI comparison images…</div>
          </div>
        )}
        <img src={`${afterUrl}?v=${ts.current}`} alt="After" className="absolute inset-0 w-full h-full object-cover" onLoad={() => setAfterLoaded(true)} draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ width: `${sliderX}%` }}>
          <img src={`${beforeUrl}?v=${ts.current}`} alt="Before" className="absolute inset-0 h-full object-cover object-left" style={{ width: containerRef.current?.offsetWidth ?? 800 }} onLoad={() => setBeforeLoaded(true)} draggable={false} />
          <div className="absolute top-3 left-3 px-2 py-1 rounded text-xs font-bold uppercase text-white" style={{ background: 'rgba(239,68,68,0.85)', backdropFilter: 'blur(4px)' }}>Before</div>
        </div>
        <div className="absolute top-3 right-3 px-2 py-1 rounded text-xs font-bold uppercase text-white" style={{ background: 'rgba(34,197,94,0.85)', backdropFilter: 'blur(4px)' }}>After</div>
        <div className="absolute top-0 bottom-0 w-0.5" style={{ left: `${sliderX}%`, background: 'rgba(255,255,255,0.9)', boxShadow: '0 0 10px rgba(168,85,247,0.9)', transform: 'translateX(-50%)' }}>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#a855f7,#06b6d4)', border: '2px solid white', boxShadow: '0 0 14px rgba(168,85,247,0.8)' }}>
            <ArrowLeftRight className="w-4 h-4 text-white" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.18)' }}>
          <div className="font-bold text-red-300 mb-1">Current State</div>
          <p className="text-slate-500 leading-snug">Open drains · Informal housing · Flood-prone · Waste dumps</p>
        </div>
        <div className="p-3 rounded-lg" style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.18)' }}>
          <div className="font-bold text-emerald-300 mb-1">Proposed State</div>
          <p className="text-slate-500 leading-snug">Lined drainage · Solar roofs · Emergency roads · Green parks</p>
        </div>
      </div>
    </div>
  );
};

/* ── KPI Grid ────────────────────────────────────────────────────────────── */
const KPIGrid: React.FC<{ s: any; score: number }> = ({ s, score }) => {
  const kpis = [
    { label: 'Drainage',          value: `${s.drainage_km} km`,                              icon: <Droplets className="w-4 h-4" />, color: '#3b82f6' },
    { label: 'Emergency Roads',   value: `${s.emergency_roads_km} km`,                       icon: <Route className="w-4 h-4" />,    color: '#06b6d4' },
    { label: 'Solar',             value: `${s.solar_panels} panels · ${s.solar_kw_total}kW`, icon: <Sun className="w-4 h-4" />,      color: '#f59e0b' },
    { label: 'Shelters',          value: `${s.community_shelters} units`,                    icon: <ShieldCheck className="w-4 h-4" />, color: '#22c55e' },
    { label: 'Protected Houses',  value: `${s.protected_houses}`,                            icon: <Home className="w-4 h-4" />,     color: '#a855f7' },
    { label: 'Families Benefited',value: (s.families_benefited || 0).toLocaleString('en-IN'),icon: <Users className="w-4 h-4" />,    color: '#6366f1' },
    { label: 'Total Budget',      value: formatINR(s.estimated_budget_inr),                  icon: <IndianRupee className="w-4 h-4" />, color: '#34d399' },
    { label: 'Timeline',          value: `${s.implementation_time_months} Months`,           icon: <Clock className="w-4 h-4" />,    color: '#fde047' },
  ];
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6">
        <ScoreRing score={score} />
        <div>
          <div className="text-xs text-slate-400 uppercase tracking-widest font-bold">AI Improvement Score</div>
          <div className="text-sm text-slate-300 mt-1">
            {score >= 75 ? '✅ Excellent redevelopment impact projected'
              : score >= 50 ? '⚠️ Good impact with optimisation potential'
              : '🔴 High-priority intervention required'}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {kpis.map((item, i) => (
          <div key={i} className="p-3 rounded-xl flex flex-col gap-1.5" style={{ background: `${item.color}0a`, border: `1px solid ${item.color}22` }}>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 uppercase tracking-wide" style={{ color: item.color }}>{item.icon} {item.label}</div>
            <div className="text-sm font-extrabold text-slate-100 leading-tight">{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── Infrastructure Tab ─────────────────────────────────────────────────── */
const InfrastructureTab: React.FC<{ plan: any }> = ({ plan }) => {
  const sections = [
    {
      title: 'Drainage Network',
      icon:  <Droplets className="w-4 h-4 text-blue-400" />,
      color: '#3b82f6',
      items: (plan?.drainage_routes || []).map((r: any) => ({
        id:    r.id,
        label: r.type,
        meta:  `${r.length_m}m · ${r.flow_capacity_m3s} m³/s · ${r.priority || 'MEDIUM'}`,
        badge: r.priority === 'HIGH' ? 'high' : 'med',
      })),
      empty: `${plan?.summary?.drainage_km || '—'} km recommended`,
    },
    {
      title: 'Emergency Roads',
      icon:  <Route className="w-4 h-4 text-cyan-400" />,
      color: '#06b6d4',
      items: (plan?.emergency_routes || []).map((r: any) => ({
        id:    r.id,
        label: r.name,
        meta:  `${r.length_m}m · ${r.path_nodes || '—'} nodes`,
        badge: 'med',
      })),
      empty: `${plan?.summary?.emergency_roads_km || '—'} km planned`,
    },
    {
      title: 'Solar Micro-grid',
      icon:  <Sun className="w-4 h-4 text-amber-400" />,
      color: '#f59e0b',
      items: (plan?.solar_locations || []).slice(0, 6).map((s: any) => ({
        id:    s.id,
        label: `Building ${s.building_id?.slice(-4) || '—'}`,
        meta:  `${s.panel_count} panels · ${s.kw_output} kW · ${formatINR(s.annual_saving_inr)}/yr saved`,
        badge: 'solar',
      })),
      empty: `${plan?.summary?.solar_panels || '—'} panels · ${plan?.summary?.solar_kw_total || '—'} kW`,
    },
    {
      title: 'Shelter Locations',
      icon:  <ShieldCheck className="w-4 h-4 text-emerald-400" />,
      color: '#22c55e',
      items: (plan?.shelter_locations || []).map((s: any) => ({
        id:    s.id,
        label: s.type,
        meta:  `${s.capacity_families} families · ${s.area_m2} m²`,
        badge: 'safe',
      })),
      empty: `${plan?.summary?.community_shelters || '—'} shelters planned`,
    },
    {
      title: 'Relocation Plan',
      icon:  <Home className="w-4 h-4 text-purple-400" />,
      color: '#a855f7',
      items: (plan?.relocations || []).map((r: any) => ({
        id:    r.id,
        label: `Building ${r.building_id?.slice(-4) || '—'}`,
        meta:  `${r.displacement_m}m displacement · ${r.hazard_level} · ${formatINR(r.relocation_cost_inr)}`,
        badge: r.hazard_level === 'Critical' ? 'high' : 'med',
      })),
      empty: 'No relocations required',
    },
    {
      title: 'Waste Collection',
      icon:  <Trash2 className="w-4 h-4 text-slate-400" />,
      color: '#94a3b8',
      items: (plan?.waste_collection_points || []).map((w: any) => ({
        id:    w.id,
        label: w.type,
        meta:  `${w.capacity_kg_day} kg/day capacity`,
        badge: 'med',
      })),
      empty: '4 waste points planned',
    },
  ];

  const badgeColors: Record<string, string> = {
    high:  'rgba(239,68,68,0.2)',
    med:   'rgba(6,182,212,0.15)',
    safe:  'rgba(34,197,94,0.2)',
    solar: 'rgba(245,158,11,0.2)',
  };
  const badgeText: Record<string, string> = {
    high: '#ef4444', med: '#06b6d4', safe: '#22c55e', solar: '#f59e0b',
  };

  return (
    <div className="grid grid-cols-2 gap-4">
      {sections.map((sec) => (
        <div key={sec.title} className="rounded-xl p-4 space-y-3" style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${sec.color}22` }}>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest" style={{ color: sec.color }}>
            {sec.icon} {sec.title}
          </div>
          {sec.items.length === 0 ? (
            <div className="text-xs text-slate-500">{sec.empty}</div>
          ) : (
            <div className="space-y-2">
              {sec.items.map((item: any) => (
                <div key={item.id} className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">{item.id}</div>
                    <div className="text-[10px] text-slate-400 leading-snug">{item.label}</div>
                    <div className="text-[10px] text-slate-500 leading-snug">{item.meta}</div>
                  </div>
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded flex-shrink-0"
                    style={{ background: badgeColors[item.badge], color: badgeText[item.badge] }}>
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

/* ── Budget Tab ─────────────────────────────────────────────────────────── */
const BudgetTab: React.FC<{ plan: any }> = ({ plan }) => {
  const breakdown = plan?.budget_breakdown || [];
  const total     = plan?.summary?.estimated_budget_inr || 0;
  const families  = plan?.summary?.families_benefited || 1;
  const barColors = ['#3b82f6', '#06b6d4', '#f59e0b', '#22c55e', '#a855f7'];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Budget',       value: formatINR(total),               color: '#34d399', icon: <IndianRupee className="w-4 h-4" /> },
          { label: 'Cost Per Family',    value: formatINR(Math.round(total / families)), color: '#a855f7', icon: <Users className="w-4 h-4" /> },
          { label: 'Budget Utilisation', value: `${plan?.optimiser_metrics?.budget_converged ? '✅ Optimal' : '⚠️ Heuristic'}`, color: '#f59e0b', icon: <Activity className="w-4 h-4" /> },
        ].map((m, i) => (
          <div key={i} className="p-4 rounded-xl" style={{ background: `${m.color}0a`, border: `1px solid ${m.color}22` }}>
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide mb-2" style={{ color: m.color }}>{m.icon}{m.label}</div>
            <div className="text-sm font-extrabold text-slate-100">{m.value}</div>
          </div>
        ))}
      </div>

      <div className="p-5 rounded-xl space-y-4" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400">SciPy linprog Allocation · {formatINR(total)} Total</div>
        {breakdown.map((item: any, i: number) => {
          const c = barColors[i % barColors.length];
          return (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300 font-medium">{item.category}</span>
                <span className="font-bold mono" style={{ color: c }}>{formatINR(item.amount_inr)} <span className="text-slate-500">({item.pct}%)</span></span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${item.pct}%`, background: `linear-gradient(90deg,${c}88,${c})` }} />
              </div>
              <div className="text-[10px] text-slate-600">Impact weight: {(item.impact_weight * 100).toFixed(0)}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ── Timeline Tab ────────────────────────────────────────────────────────── */
const TimelineTab: React.FC<{ plan: any }> = ({ plan }) => {
  const phases   = plan?.implementation_phases || [];
  const totalMo  = plan?.summary?.implementation_time_months || 8;
  const phaseColors = ['#3b82f6', '#06b6d4', '#a855f7', '#22c55e'];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
          Genetic Algorithm Schedule · {totalMo} Months Total
        </div>
        <div className="text-xs text-slate-500">{plan?.optimiser_metrics?.ga_generations || 80} generations · {plan?.optimiser_metrics?.ga_population || 60} population</div>
      </div>

      {/* Gantt-style bar chart */}
      <div className="relative p-4 rounded-xl space-y-3" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="text-[10px] text-slate-500 flex justify-between mb-2">
          {Array.from({ length: Math.ceil(totalMo) + 1 }, (_, i) => (
            <span key={i}>M{i}</span>
          ))}
        </div>
        {phases.map((ph: any, i: number) => {
          const c = phaseColors[i % phaseColors.length];
          const leftPct  = (ph.start_month / totalMo) * 100;
          const widthPct = (ph.duration_months / totalMo) * 100;
          return (
            <div key={ph.phase} className="space-y-1">
              <div className="text-xs text-slate-300 font-medium flex items-center justify-between">
                <span>Phase {ph.phase}: {ph.name}</span>
                <span className="text-[10px] text-slate-500">{ph.duration_months.toFixed(1)} mo · {ph.budget_pct}% budget</span>
              </div>
              <div className="h-6 bg-slate-800 rounded-lg overflow-hidden relative">
                <div
                  className="absolute top-0 bottom-0 rounded-lg flex items-center justify-end pr-2 transition-all duration-700"
                  style={{ left: `${leftPct}%`, width: `${widthPct}%`, background: `linear-gradient(90deg,${c}66,${c})`, minWidth: 4 }}
                >
                  {widthPct > 12 && <span className="text-[9px] font-bold text-white">M{ph.start_month.toFixed(0)}–{ph.end_month.toFixed(0)}</span>}
                </div>
              </div>
              {ph.milestones?.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {ph.milestones.map((m: string) => (
                    <span key={m} className="text-[9px] text-slate-500 flex items-center gap-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5 text-slate-600" />{m}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        {phases.length === 0 && (
          <div className="text-xs text-slate-500">Schedule data loading…</div>
        )}
      </div>
    </div>
  );
};

/* ── AI Reasoning Tab ────────────────────────────────────────────────────── */
const AIReasoningTab: React.FC<{ plan: any }> = ({ plan }) => {
  const log    = plan?.ai_reasoning || [];
  const metrics = plan?.optimiser_metrics || {};
  const algoColors: Record<string, string> = {
    drainage_optimiser:      '#3b82f6',
    emergency_road_planner:  '#06b6d4',
    budget_optimiser:        '#34d399',
    solar_facility_locator:  '#f59e0b',
    relocation_optimiser:    '#a855f7',
    genetic_scheduler:       '#f472b6',
    summariser:              '#94a3b8',
  };

  return (
    <div className="space-y-4">
      {/* Pipeline metrics summary */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Pipeline',  value: `${metrics.total_pipeline_ms || '—'}ms`, color: '#06b6d4' },
          { label: 'Drain MST Edges', value: metrics.drainage_mst_edges ?? '—', color: '#3b82f6' },
          { label: 'Road Graph Nodes',value: metrics.road_graph_nodes ?? '—',   color: '#06b6d4' },
          { label: 'Solar Candidates',value: metrics.solar_candidates ?? '—',   color: '#f59e0b' },
        ].map((m, i) => (
          <div key={i} className="p-3 rounded-xl text-center" style={{ background: `${m.color}0a`, border: `1px solid ${m.color}22` }}>
            <div className="text-xs font-black" style={{ color: m.color }}>{m.value}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">{m.label}</div>
          </div>
        ))}
      </div>

      {/* Step-by-step log */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
          <Brain className="w-3.5 h-3.5 text-purple-400" /> LangGraph Execution Log
        </div>
        {log.length === 0 ? (
          <div className="text-xs text-slate-500">No reasoning log available — run analysis first.</div>
        ) : log.map((step: any, i: number) => {
          const c = algoColors[step.step] || '#94a3b8';
          return (
            <div key={i} className="p-3.5 rounded-xl space-y-2" style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${c}22` }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: c }} />
                  <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: c }}>{step.step?.replace(/_/g, ' ')}</span>
                  <span className="text-[10px] text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">{step.algorithm}</span>
                </div>
                <span className="text-[10px] text-slate-600">{step.duration_ms}ms</span>
              </div>
              <div className="text-xs text-slate-300 font-semibold">{step.output_summary}</div>
              <div className="text-[11px] text-slate-500 leading-relaxed">{step.reasoning}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════
   MAIN PANEL COMPONENT
   ════════════════════════════════════════════════ */
export const UrbanMasterPlanPanel: React.FC<UrbanMasterPlanPanelProps> = ({ isOpen, onClose, uploadId }) => {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [planData, setPlanData]   = useState<any>(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) fetchPlanData();
  }, [isOpen, uploadId]);

  const fetchPlanData = async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${API_BASE}/master-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ upload_id: uploadId, budget_limit: 6_500_000, flood_risk: 0.65, community_priority: 0.75 }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPlanData(await res.json());
    } catch (e: any) {
      setError(e.message || 'Failed to load plan');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const s     = planData?.summary || { drainage_km: '—', emergency_roads_km: '—', solar_panels: '—', solar_kw_total: '—', community_shelters: '—', protected_houses: '—', families_benefited: 0, estimated_budget_inr: 0, implementation_time_months: '—', improvement_score: 0 };
  const score = planData?.summary?.improvement_score ?? 0;

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview',        label: 'Overview',        icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'infrastructure',  label: 'Infrastructure',  icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'budget',          label: 'Budget',          icon: <IndianRupee className="w-3.5 h-3.5" /> },
    { id: 'timeline',        label: 'Timeline',        icon: <Clock className="w-3.5 h-3.5" /> },
    { id: 'ai',              label: 'AI Reasoning',    icon: <Brain className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="w-full max-w-6xl h-full flex flex-col overflow-y-auto shrink-0 fade-slide-in p-6 space-y-5 mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 rounded-xl" style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(168,85,247,0.15)', border: '1px solid rgba(168,85,247,0.35)' }}>
            <Building2 className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <div className="text-sm font-black uppercase tracking-widest text-white">Agent 4 · AI Urban Master Plan</div>
            <div className="text-xs text-purple-300 mt-1">
              LangGraph · NetworkX MST · SciPy linprog · Dijkstra · Genetic Algorithm
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {planData?.plan_id && (
            <div className="text-[10px] text-slate-500 font-mono">Plan: {planData.plan_id.slice(0, 8)}…</div>
          )}
          <button
            onClick={fetchPlanData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-purple-300 cursor-pointer hover:bg-purple-500/10 transition-all border border-purple-500/20"
          >
            <Cpu className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Optimising…' : 'Re-run AI'}
          </button>
          <button
            onClick={() => { const url = `${API_BASE}/generate-pdf${uploadId ? `?upload_id=${uploadId}` : ''}${planData?.plan_id ? `&plan_id=${planData.plan_id}` : ''}`; window.open(url, '_blank'); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer transition-all"
            style={{ background: 'linear-gradient(135deg,#a855f7,#0891b2)', border: '1px solid rgba(255,255,255,0.2)' }}
          >
            <Download className="w-3.5 h-3.5" /> Download PDF
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-xs text-red-300" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
          <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
          <button onClick={fetchPlanData} className="ml-auto underline cursor-pointer">Retry</button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-xs text-purple-300 animate-pulse" style={{ background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.15)' }}>
          <Cpu className="w-4 h-4 animate-spin" />
          Running AI pipeline: NetworkX → Dijkstra → SciPy linprog → SLSQP → Genetic Scheduler…
        </div>
      )}

      {/* Tab Bar */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer"
            style={activeTab === t.id
              ? { background: 'rgba(168,85,247,0.2)', color: '#c084fc', border: '1px solid rgba(168,85,247,0.35)' }
              : { color: '#64748b', border: '1px solid transparent' }}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1">
        {activeTab === 'overview' && (
          <div className="space-y-5">
            <KPIGrid s={s} score={score} />
            <BeforeAfterSlider uploadId={uploadId} />
          </div>
        )}
        {activeTab === 'infrastructure' && <InfrastructureTab plan={planData} />}
        {activeTab === 'budget'         && <BudgetTab plan={planData} />}
        {activeTab === 'timeline'       && <TimelineTab plan={planData} />}
        {activeTab === 'ai'             && <AIReasoningTab plan={planData} />}
      </div>
    </div>
  );
};
