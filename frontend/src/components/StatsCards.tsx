import React from 'react';
import { Building2, Navigation, Leaf, Home, Crosshair, LayoutGrid, Layers3 } from 'lucide-react';
import type { DynamicStatistics } from '../types';

interface StatsCardsProps {
  stats: DynamicStatistics;
}

const STATS = (s: DynamicStatistics) => [
  {
    icon: <Building2 className="w-3.5 h-3.5" />,
    label: 'Buildings',
    value: s.building_count,
    sub: `density ${s.building_density}/unit`,
    accent: '#3b82f6',
    glow: 'rgba(59,130,246,0.25)',
    border: 'rgba(59,130,246,0.3)',
    bg: 'rgba(59,130,246,0.08)',
  },
  {
    icon: <Navigation className="w-3.5 h-3.5" />,
    label: 'Roads & Paths',
    value: s.road_count,
    sub: `${s.road_connectivity}% connectivity`,
    accent: '#eab308',
    glow: 'rgba(234,179,8,0.25)',
    border: 'rgba(234,179,8,0.3)',
    bg: 'rgba(234,179,8,0.08)',
  },
  {
    icon: <Leaf className="w-3.5 h-3.5" />,
    label: 'Vegetation',
    value: `${s.vegetation_percentage}%`,
    sub: `${(s.vegetation_area / 1000).toFixed(1)}k px²`,
    accent: '#22c55e',
    glow: 'rgba(34,197,94,0.25)',
    border: 'rgba(34,197,94,0.3)',
    bg: 'rgba(34,197,94,0.08)',
  },
  {
    icon: <Home className="w-3.5 h-3.5" />,
    label: 'Built-up Cover',
    value: `${s.built_up_percentage}%`,
    sub: `avg ${s.average_building_area} px²`,
    accent: '#06b6d4',
    glow: 'rgba(6,182,212,0.25)',
    border: 'rgba(6,182,212,0.3)',
    bg: 'rgba(6,182,212,0.08)',
  },
  {
    icon: <Crosshair className="w-3.5 h-3.5" />,
    label: 'Bld Spacing',
    value: `${s.average_distance_between_buildings}px`,
    sub: `road ${s.nearest_road_distance}px`,
    accent: '#a855f7',
    glow: 'rgba(168,85,247,0.25)',
    border: 'rgba(168,85,247,0.3)',
    bg: 'rgba(168,85,247,0.08)',
  },
  {
    icon: <LayoutGrid className="w-3.5 h-3.5" />,
    label: 'Clusters',
    value: s.building_clusters,
    sub: `max ${s.largest_building}px²`,
    accent: '#f97316',
    glow: 'rgba(249,115,22,0.25)',
    border: 'rgba(249,115,22,0.3)',
    bg: 'rgba(249,115,22,0.08)',
  },
  {
    icon: <Layers3 className="w-3.5 h-3.5" />,
    label: 'Open Space',
    value: `${s.open_space_percentage}%`,
    sub: `${s.drain_count} drains`,
    accent: '#818cf8',
    glow: 'rgba(129,140,248,0.25)',
    border: 'rgba(129,140,248,0.3)',
    bg: 'rgba(129,140,248,0.08)',
  },
];

export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  const items = STATS(stats);

  return (
    <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
      {items.map((item, i) => (
        <div
          key={i}
          className="fade-slide-in flex items-center gap-2.5 px-3 py-2 rounded-xl shrink-0 cursor-default"
          style={{
            background: item.bg,
            border: `1px solid ${item.border}`,
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            boxShadow: `0 4px 20px ${item.glow}`,
            animationDelay: `${i * 40}ms`,
          }}
        >
          {/* Icon */}
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: `${item.accent}22`, color: item.accent }}
          >
            {item.icon}
          </div>

          {/* Text */}
          <div>
            <div className="text-[9px] uppercase font-bold tracking-widest leading-none mb-0.5"
              style={{ color: `${item.accent}cc` }}>
              {item.label}
            </div>
            <div className="text-sm font-extrabold leading-none mono" style={{ color: item.accent }}>
              {item.value}
            </div>
            <div className="text-[9px] text-slate-400 leading-none mt-0.5 mono">{item.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
};
