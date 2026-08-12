import React from 'react';
import { X, Ruler, Crosshair, Network, Tag, Zap } from 'lucide-react';
import type { SpatialObject } from '../types';

const CATEGORY_META: Record<string, { color: string; label: string }> = {
  building:           { color: '#3b82f6', label: 'Building' },
  school:             { color: '#3b82f6', label: 'School' },
  hospital:           { color: '#3b82f6', label: 'Hospital' },
  community_centre:   { color: '#3b82f6', label: 'Community Centre' },
  public_building:    { color: '#3b82f6', label: 'Public Building' },
  road:               { color: '#eab308', label: 'Road' },
  footpath:           { color: '#fde047', label: 'Footpath' },
  drainage:           { color: '#06b6d4', label: 'Drainage' },
  vegetation:         { color: '#22c55e', label: 'Vegetation' },
  waste:              { color: '#ef4444', label: 'Waste Dump' },
  water:              { color: '#1d4ed8', label: 'Water Body' },
  temporary_structure:{ color: '#f97316', label: 'Temp Structure' },
  vehicle:            { color: '#a855f7', label: 'Vehicle' },
  electric_pole:      { color: '#ec4899', label: 'Electric Pole' },
  street_light:       { color: '#f43f5e', label: 'Street Light' },
  open_space:         { color: '#818cf8', label: 'Open Space' },
};

interface ObjectInspectorProps {
  object: SpatialObject | null;
  onClose: () => void;
  onSelectNeighbor?: (id: string) => void;
}

export const ObjectInspector: React.FC<ObjectInspectorProps> = ({ object, onClose, onSelectNeighbor }) => {
  if (!object) return null;

  const meta = CATEGORY_META[object.category] ?? { color: '#94a3b8', label: object.category };
  const conf = Math.round(object.confidence * 100);

  return (
    <aside
      className="w-[280px] h-full flex flex-col overflow-hidden fade-slide-in shrink-0"
      style={{
        background: 'rgba(8,12,22,0.88)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderLeft: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      {/* ── Header ── */}
      <div
        className="px-4 py-3 flex items-center justify-between shrink-0"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-ping" style={{ background: meta.color }} />
          <span className="text-[11px] font-black uppercase tracking-widest text-slate-200">Object Inspector</span>
        </div>
        <button
          onClick={onClose}
          className="w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* ── ID + Category Badge ── */}
        <div
          className="p-3 rounded-xl"
          style={{ background: `${meta.color}0f`, border: `1px solid ${meta.color}33` }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[9px] text-slate-400 uppercase tracking-widest font-bold mb-0.5">Object ID</div>
              <div className="mono text-sm font-black" style={{ color: meta.color }}>{object.id}</div>
            </div>
            <div
              className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider shrink-0"
              style={{ background: `${meta.color}22`, color: meta.color, border: `1px solid ${meta.color}44` }}
            >
              {meta.label}
            </div>
          </div>

          {/* Confidence bar */}
          <div className="mt-3">
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-slate-400">Detection Confidence</span>
              <span className="mono font-bold" style={{ color: conf > 90 ? '#4ade80' : conf > 75 ? '#facc15' : '#f87171' }}>
                {conf}%
              </span>
            </div>
            <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${conf}%`,
                  background: conf > 90
                    ? 'linear-gradient(90deg, #16a34a, #4ade80)'
                    : conf > 75
                    ? 'linear-gradient(90deg, #b45309, #facc15)'
                    : 'linear-gradient(90deg, #b91c1c, #f87171)',
                }}
              />
            </div>
          </div>
        </div>

        {/* ── Spatial Measurements ── */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Ruler className="w-3 h-3 text-cyan-400" />
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Spatial Measurements</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { label: 'Area', value: `${object.area.toLocaleString()} px²` },
              { label: 'Perimeter', value: `${object.perimeter.toLocaleString()} px` },
              { label: 'Width', value: `${object.width} px` },
              { label: 'Height', value: `${object.height} px` },
              { label: 'Orientation', value: `${object.orientation}°` },
              { label: 'Compactness', value: object.compactness.toFixed(3) },
            ].map((m, i) => (
              <div
                key={i}
                className="p-2 rounded-lg"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className="text-[9px] text-slate-500 uppercase tracking-wider">{m.label}</div>
                <div className="mono text-xs font-bold text-slate-200 mt-0.5">{m.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Centroid & GPS ── */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Crosshair className="w-3 h-3 text-cyan-400" />
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Position Data</span>
          </div>
          <div
            className="p-2.5 rounded-lg space-y-1.5 mono text-[10px]"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div className="flex justify-between">
              <span className="text-slate-500">Centroid [X, Y]</span>
              <span className="text-cyan-300">[{object.centroid[0]}, {object.centroid[1]}]</span>
            </div>
            {object.gps_coordinates && (
              <div className="flex justify-between pt-1.5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                <span className="text-slate-500">GPS Coord</span>
                <span className="text-emerald-400">{object.gps_coordinates[0]}, {object.gps_coordinates[1]}</span>
              </div>
            )}
          </div>
        </div>

        {/* ── Nearest Neighbours ── */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Network className="w-3 h-3 text-cyan-400" />
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">
              Neighbours ({object.neighbors?.length ?? 0})
            </span>
          </div>
          <div className="space-y-1">
            {object.neighbors && object.neighbors.length > 0 ? (
              object.neighbors.map((nb, i) => (
                <div
                  key={i}
                  onClick={() => onSelectNeighbor?.(nb.id)}
                  className="flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'rgba(6,182,212,0.1)';
                    e.currentTarget.style.borderColor = 'rgba(6,182,212,0.3)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <Tag className="w-2.5 h-2.5 text-cyan-400" />
                    <span className="mono text-[10px] text-cyan-300 font-semibold">{nb.id}</span>
                    <span className="text-[9px] text-slate-500 capitalize">{nb.category.replace('_', ' ')}</span>
                  </div>
                  <span className="mono text-[10px] text-slate-400">{nb.distance}px</span>
                </div>
              ))
            ) : (
              <div className="text-[10px] text-slate-600 italic p-2">No adjacent features within proximity.</div>
            )}
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <div
        className="px-4 py-2 text-center mono text-[9px] text-slate-600 shrink-0"
        style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
      >
        <Zap className="inline w-2.5 h-2.5 mr-1 text-slate-700" />
        Spatial Intelligence Feature ID: {object.id}
      </div>
    </aside>
  );
};
