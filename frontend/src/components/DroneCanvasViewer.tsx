import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Layers, Sparkles, MapPin } from 'lucide-react';
import type { SpatialObject } from '../types';

interface DroneCanvasViewerProps {
  imageUrl: string;
  objects: SpatialObject[];
  selectedObject: SpatialObject | null;
  onSelectObject: (obj: SpatialObject | null) => void;
  isAnalyzing: boolean;
}

const CAT_STYLE: Record<string, { stroke: string; fill: string }> = {
  building:            { stroke: '#3b82f6', fill: 'rgba(59,130,246,0.25)' },
  school:              { stroke: '#3b82f6', fill: 'rgba(59,130,246,0.25)' },
  hospital:            { stroke: '#3b82f6', fill: 'rgba(59,130,246,0.25)' },
  community_centre:    { stroke: '#3b82f6', fill: 'rgba(59,130,246,0.25)' },
  public_building:     { stroke: '#3b82f6', fill: 'rgba(59,130,246,0.25)' },
  road:                { stroke: '#eab308', fill: 'rgba(234,179,8,0.25)' },
  footpath:            { stroke: '#fde047', fill: 'rgba(253,224,71,0.18)' },
  drainage:            { stroke: '#06b6d4', fill: 'rgba(6,182,212,0.28)' },
  vegetation:          { stroke: '#22c55e', fill: 'rgba(34,197,94,0.25)' },
  open_space:          { stroke: '#818cf8', fill: 'rgba(129,140,248,0.18)' },
  waste:               { stroke: '#ef4444', fill: 'rgba(239,68,68,0.30)' },
  water:               { stroke: '#2563eb', fill: 'rgba(37,99,235,0.32)' },
  temporary_structure: { stroke: '#f97316', fill: 'rgba(249,115,22,0.28)' },
  vehicle:             { stroke: '#a855f7', fill: 'rgba(168,85,247,0.30)' },
  electric_pole:       { stroke: '#ec4899', fill: 'rgba(236,72,153,0.35)' },
  street_light:        { stroke: '#f43f5e', fill: 'rgba(244,63,94,0.35)' },
};

const LAYER_GROUPS = [
  { key: 'building',            label: 'Buildings',          color: '#3b82f6' },
  { key: 'road',                label: 'Roads & Footpaths',  color: '#eab308' },
  { key: 'drainage',            label: 'Drainage',           color: '#06b6d4' },
  { key: 'vegetation',          label: 'Vegetation',         color: '#22c55e' },
  { key: 'waste',               label: 'Waste Dumps',        color: '#ef4444' },
  { key: 'water',               label: 'Water Bodies',       color: '#2563eb' },
  { key: 'temporary_structure', label: 'Temp Structures',    color: '#f97316' },
  { key: 'vehicle',             label: 'Vehicles',           color: '#a855f7' },
  { key: 'utility',             label: 'Utility Infra',      color: '#ec4899' },
];

function catGroup(cat: string): string {
  if (['building','school','hospital','community_centre','public_building'].includes(cat)) return 'building';
  if (['road','footpath'].includes(cat)) return 'road';
  if (['electric_pole','street_light'].includes(cat)) return 'utility';
  return cat;
}

export const DroneCanvasViewer: React.FC<DroneCanvasViewerProps> = ({
  imageUrl, objects, selectedObject, onSelectObject, isAnalyzing
}) => {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef   = useRef<HTMLImageElement | null>(null);
  const rafRef     = useRef<number>(0);

  const [scale,    setScale]    = useState(1);
  const [offset,   setOffset]   = useState({ x: 0, y: 0 });
  const [drag,     setDrag]     = useState<{ active: boolean; sx: number; sy: number }>({ active: false, sx: 0, sy: 0 });
  const [hovered,  setHovered]  = useState<SpatialObject | null>(null);
  const [opacity,  setOpacity]  = useState(0.7);
  const [layers,   setLayers]   = useState<Record<string, boolean>>(
    Object.fromEntries(LAYER_GROUPS.map(l => [l.key, true]))
  );
  const [layerOpen, setLayerOpen] = useState(false);

  const resetView = useCallback(() => {
    const canvas = canvasRef.current;
    const img    = imageRef.current;
    if (!canvas || !img) return;
    const fit = Math.min(canvas.width / img.width, canvas.height / img.height) * 0.97;
    setScale(fit);
    setOffset({ x: (canvas.width - img.width * fit) / 2, y: (canvas.height - img.height * fit) / 2 });
  }, []);

  // Load image
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { imageRef.current = img; resetView(); };
    img.src = imageUrl;
  }, [imageUrl, resetView]);

  // Resize observer
  useEffect(() => {
    const resize = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width  = containerRef.current.clientWidth;
        canvasRef.current.height = containerRef.current.clientHeight;
        resetView();
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [resetView]);

  // Draw
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    // Drone image
    if (imageRef.current) ctx.drawImage(imageRef.current, 0, 0);

    // Polygons
    objects.forEach(obj => {
      if (!layers[catGroup(obj.category)]) return;
      if (!obj.polygon || obj.polygon.length < 3) return;

      const style = CAT_STYLE[obj.category] ?? { stroke: '#94a3b8', fill: 'rgba(148,163,184,0.2)' };
      const isSelected = selectedObject?.id === obj.id;
      const isHovered  = hovered?.id === obj.id;

      ctx.beginPath();
      ctx.moveTo(obj.polygon[0][0], obj.polygon[0][1]);
      obj.polygon.slice(1).forEach(p => ctx.lineTo(p[0], p[1]));
      ctx.closePath();

      // Fill
      ctx.globalAlpha = isSelected ? 0.85 : isHovered ? 0.75 : opacity * 0.85;
      ctx.fillStyle   = isSelected ? 'rgba(6,182,212,0.45)' : style.fill;
      ctx.fill();

      // Stroke
      ctx.globalAlpha = 1;
      ctx.lineWidth   = (isSelected ? 3 : isHovered ? 2.5 : 1.5) / scale;
      ctx.strokeStyle = isSelected ? '#ffffff' : isHovered ? '#06b6d4' : style.stroke;

      if (isSelected || isHovered) {
        ctx.shadowColor = isSelected ? '#06b6d4' : style.stroke;
        ctx.shadowBlur  = 10 / scale;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Centroid dot
      const [cx, cy] = obj.centroid;
      ctx.fillStyle = isSelected ? '#fff' : style.stroke;
      ctx.beginPath();
      ctx.arc(cx, cy, (isSelected ? 5 : 3) / scale, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }, [offset, scale, objects, selectedObject, hovered, opacity, layers]);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  // Helpers
  const toImg = (sx: number, sy: number): [number, number] => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [(sx - r.left - offset.x) / scale, (sy - r.top - offset.y) / scale];
  };
  const hitTest = (px: number, py: number, poly: number[][]): boolean => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi,yi] = poly[i], [xj,yj] = poly[j];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi))
        inside = !inside;
    }
    return inside;
  };

  const onMouseDown = (e: React.MouseEvent) => setDrag({ active: true, sx: e.clientX - offset.x, sy: e.clientY - offset.y });
  const onMouseMove = (e: React.MouseEvent) => {
    if (drag.active) {
      setOffset({ x: e.clientX - drag.sx, y: e.clientY - drag.sy });
      return;
    }
    const [ix, iy] = toImg(e.clientX, e.clientY);
    setHovered(objects.find(o => hitTest(ix, iy, o.polygon)) ?? null);
  };
  const onMouseUp   = () => setDrag(d => ({ ...d, active: false }));
  const onClick     = (e: React.MouseEvent) => {
    const [ix, iy] = toImg(e.clientX, e.clientY);
    onSelectObject(objects.find(o => hitTest(ix, iy, o.polygon)) ?? null);
  };
  const onWheel     = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor   = e.deltaY < 0 ? 1.14 : 0.86;
    const newScale = Math.max(0.15, Math.min(16, scale * factor));
    const r        = canvasRef.current!.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    setOffset({ x: mx - (mx - offset.x) * (newScale / scale), y: my - (my - offset.y) * (newScale / scale) });
    setScale(newScale);
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-[#04060c]">
      <canvas
        ref={canvasRef}
        onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp}
        onClick={onClick} onWheel={onWheel}
        style={{ display: 'block', width: '100%', height: '100%', cursor: drag.active ? 'grabbing' : 'crosshair' }}
      />

      {/* Scan beam overlay while analyzing */}
      {isAnalyzing && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="scan-beam" />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-2.5 px-4 py-2.5 rounded-xl"
            style={{
              background: 'rgba(6,182,212,0.12)',
              border: '1px solid rgba(6,182,212,0.35)',
              backdropFilter: 'blur(16px)',
            }}
          >
            <Sparkles className="w-4 h-4 text-cyan-400 animate-spin" />
            <span className="text-sm font-bold text-cyan-300 mono">AI Spatial Inference Running…</span>
          </div>
        </div>
      )}

      {/* Hover tooltip */}
      {hovered && !drag.active && canvasRef.current && (() => {
        const r  = canvasRef.current!.getBoundingClientRect();
        const tx = offset.x + hovered.centroid[0] * scale - r.left + 16;
        const ty = offset.y + hovered.centroid[1] * scale - r.top  - 10;
        const style = CAT_STYLE[hovered.category] ?? { stroke: '#94a3b8' };
        return (
          <div
            className="absolute pointer-events-none px-3 py-2 rounded-xl fade-slide-in"
            style={{
              left: tx, top: ty,
              background: 'rgba(8,12,22,0.92)',
              border: `1px solid ${style.stroke}55`,
              backdropFilter: 'blur(16px)',
              boxShadow: `0 4px 20px rgba(0,0,0,0.5), 0 0 10px ${style.stroke}22`,
            }}
          >
            <div className="flex items-center gap-1.5 mb-0.5">
              <div className="w-2 h-2 rounded-full shrink-0" style={{ background: style.stroke }} />
              <span className="mono text-[11px] font-bold" style={{ color: style.stroke }}>{hovered.id}</span>
            </div>
            <div className="text-[10px] text-slate-300 capitalize">{hovered.category.replace(/_/g,' ')}</div>
            <div className="text-[9px] text-slate-400 mono mt-0.5">
              {hovered.area.toLocaleString()} px² · {Math.round(hovered.confidence*100)}% conf
            </div>
            <div className="text-[9px] text-cyan-400 italic mt-0.5">Click to inspect</div>
          </div>
        );
      })()}

      {/* ── Viewport Controls ── */}
      <div
        className="absolute bottom-5 left-5 flex items-center gap-1 p-1.5 rounded-xl"
        style={{ background: 'rgba(8,12,22,0.85)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(16px)' }}
      >
        {[
          { icon: <ZoomIn className="w-4 h-4" />,   fn: () => setScale(s => Math.min(16, s * 1.2)), title: 'Zoom In'  },
          { icon: <ZoomOut className="w-4 h-4" />,  fn: () => setScale(s => Math.max(0.15, s * 0.83)), title: 'Zoom Out' },
          { icon: <Maximize2 className="w-4 h-4" />, fn: resetView, title: 'Fit to view' },
          { icon: <MapPin className="w-4 h-4" />,   fn: () => onSelectObject(null), title: 'Clear selection' },
        ].map((btn, i) => (
          <button
            key={i} onClick={btn.fn} title={btn.title}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
            style={{ background: 'transparent' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(6,182,212,0.15)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
          >
            {btn.icon}
          </button>
        ))}
        <div className="w-px h-5 bg-slate-700 mx-1" />
        <span className="mono text-[11px] text-cyan-400 px-2 font-bold">{Math.round(scale * 100)}%</span>
      </div>

      {/* ── Layer Controls ── */}
      <div className="absolute top-0 right-0 z-20">
        <button
          onClick={() => setLayerOpen(o => !o)}
          className="flex items-center gap-1.5 px-3 py-2 text-[11px] font-semibold text-slate-200 cursor-pointer"
          style={{
            background: 'rgba(8,12,22,0.82)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderTop: 'none',
            borderRight: 'none',
            borderRadius: '0 0 0 10px',
            backdropFilter: 'blur(16px)',
          }}
        >
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          Layers
          <span
            className="mono text-[9px] px-1.5 py-0.5 rounded-full font-bold"
            style={{ background: 'rgba(6,182,212,0.15)', color: '#67e8f9' }}
          >
            {objects.length}
          </span>
        </button>

        {layerOpen && (
          <div
            className="absolute right-0 top-full w-60 rounded-b-xl rounded-tl-xl p-3 fade-slide-in"
            style={{
              background: 'rgba(8,12,22,0.94)',
              border: '1px solid rgba(255,255,255,0.08)',
              backdropFilter: 'blur(24px)',
            }}
          >
            {/* Opacity */}
            <div className="mb-3">
              <div className="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>Mask Opacity</span>
                <span className="mono font-bold text-cyan-400">{Math.round(opacity * 100)}%</span>
              </div>
              <input
                type="range" min="0.1" max="1" step="0.05" value={opacity}
                onChange={e => setOpacity(parseFloat(e.target.value))}
                className="w-full h-0.5 accent-cyan-400 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              {LAYER_GROUPS.map(lg => (
                <label key={lg.key} className="flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer text-[11px] text-slate-300 transition-colors"
                  style={{ background: 'rgba(255,255,255,0.03)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: lg.color }} />
                    <span>{lg.label}</span>
                  </div>
                  <input
                    type="checkbox" checked={layers[lg.key]}
                    onChange={() => setLayers(l => ({ ...l, [lg.key]: !l[lg.key] }))}
                    className="accent-cyan-400 w-3.5 h-3.5"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
