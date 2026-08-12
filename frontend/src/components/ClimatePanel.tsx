import React, { useState, useEffect } from 'react';
import {
  CloudRain, ShieldAlert, Home, Users, CheckCircle,
  Flame, Droplets, Search, Key, Wind, Eye, Gauge,
  Cloud, RefreshCw, Zap, MapPin
} from 'lucide-react';

const API_BASE = "http://localhost:8000/api/climate";

interface ClimatePanelProps {
  isOpen: boolean;
  onClose: () => void;
  spatialBuildingCount?: number;
  spatialDrainageCount?: number;
  spatialWaterPresent?: boolean;
}

/* ── Compass bearing ── */
function windDir(deg: number): string {
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  return dirs[Math.round(deg / 45) % 8];
}

/* ── Condition colour ── */
function condColor(cond: string): string {
  const c = cond.toLowerCase();
  if (c.includes('rain') || c.includes('drizzle')) return '#3b82f6';
  if (c.includes('thunder') || c.includes('storm'))  return '#a855f7';
  if (c.includes('snow'))  return '#e2e8f0';
  if (c.includes('clear')) return '#f59e0b';
  if (c.includes('cloud')) return '#94a3b8';
  return '#06b6d4';
}

export const ClimatePanel: React.FC<ClimatePanelProps> = ({
  isOpen, onClose, spatialDrainageCount = 2, spatialWaterPresent = true
}) => {
  /* ── Simulation sliders ── */
  const [rainfall,    setRainfall]    = useState(140);
  const [temperature, setTemperature] = useState(33);
  const [elevation,   setElevation]   = useState(4.5);
  const [humidity]                    = useState(85);

  /* ── ML results ── */
  const [floodResult,    setFloodResult]    = useState<any>(null);
  const [climateResult,  setClimateResult]  = useState<any>(null);
  const [safeZones,      setSafeZones]      = useState<any[]>([]);
  const [mlLoading,      setMlLoading]      = useState(false);

  /* ── Real weather ── */
  const [apiKey,       setApiKey]       = useState('e2e0edfa9d7f3da86943cf391444a75d');
  const [cityInput,    setCityInput]    = useState('Mumbai');
  const [realWeather,  setRealWeather]  = useState<any>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [apiKeyVisible,  setApiKeyVisible]  = useState(false);
  const [tab,          setTab]          = useState<'simulation' | 'realtime'>('realtime');

  /* ── Auto-run ML when sliders change ── */
  useEffect(() => {
    if (isOpen) runML();
  }, [isOpen, rainfall, temperature, humidity, elevation]);

  /* ── Auto-populate sliders from live weather ── */
  useEffect(() => {
    if (realWeather?.current) {
      const cur = realWeather.current;
      setTemperature(Math.round(cur.temperature_c));
      setRainfall(Math.min(300, Math.round(cur.rainfall_daily_mm || 0)));
    }
  }, [realWeather]);

  const runML = async () => {
    try {
      setMlLoading(true);
      const payload = {
        rainfall, temperature, humidity, elevation,
        water_body: spatialWaterPresent ? 1 : 0,
        drainage_cap: Math.min(1.0, spatialDrainageCount * 0.25)
      };
      const [floodRes, analysisRes, safeRes] = await Promise.all([
        fetch(`${API_BASE}/flood-prediction`,  { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) }),
        fetch(`${API_BASE}/climate-analysis`,  { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) }),
        fetch(`${API_BASE}/safe-zones`),
      ]);
      setFloodResult(await floodRes.json());
      setClimateResult(await analysisRes.json());
      setSafeZones((await safeRes.json()).safe_zones || []);
    } catch { /* backend still starting */ }
    finally { setMlLoading(false); }
  };

  const fetchRealWeather = async () => {
    if (!apiKey.trim()) { setWeatherError('Enter your OpenWeatherMap API key.'); return; }
    if (!cityInput.trim()) { setWeatherError('Enter a city name.'); return; }
    try {
      setWeatherLoading(true);
      setWeatherError(null);
      const url = `${API_BASE}/realweather?api_key=${encodeURIComponent(apiKey)}&city=${encodeURIComponent(cityInput)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) { setWeatherError(data.detail || 'API error.'); return; }
      setRealWeather(data);
    } catch { setWeatherError('Could not reach backend.'); }
    finally { setWeatherLoading(false); }
  };

  if (!isOpen) return null;

  const riskColor = floodResult?.risk_level === 'Critical' ? '#ef4444'
    : floodResult?.risk_level === 'High'     ? '#f97316'
    : floodResult?.risk_level === 'Moderate' ? '#eab308'
    : '#22c55e';

  return (
    <div
      className="w-full max-w-5xl h-full flex flex-col overflow-y-auto shrink-0 fade-slide-in p-6 mx-auto"
    >
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between px-6 py-4 shrink-0 rounded-xl mb-6"
        style={{ background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.15)' }}
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background:'rgba(6,182,212,0.15)', border:'1px solid rgba(6,182,212,0.35)' }}>
            <CloudRain className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <div className="text-sm font-black uppercase tracking-widest text-white">Agent 2 · Climate Simulation</div>
            <div className="text-xs text-cyan-400 mt-1">ML Flood Risk · OpenWeatherMap Live</div>
          </div>
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="flex px-3 pt-2.5 gap-1.5 shrink-0">
        {[
          { id:'realtime'   as const, label:'🌍 Live Weather',      },
          { id:'simulation' as const, label:'⚡ ML Flood Risk',    },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all"
            style={{
              background: tab===t.id ? 'rgba(6,182,212,0.2)'  : 'rgba(255,255,255,0.04)',
              border: `1px solid ${tab===t.id ? 'rgba(6,182,212,0.45)' : 'rgba(255,255,255,0.07)'}`,
              color: tab===t.id ? '#67e8f9' : '#475569',
            }}
          >{t.label}</button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4 pt-3 space-y-3">

        {/* ════════════════════════════════════════
            TAB 1: REAL-TIME OPENWEATHERMAP
            ════════════════════════════════════════ */}
        {tab === 'realtime' && (
          <>
            {/* API Key + City Input */}
            <div className="p-3 rounded-xl space-y-2.5" style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)' }}>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                <Key className="w-3 h-3 text-cyan-400" /> OpenWeatherMap Configuration
              </div>

              {/* API Key row */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-500">API Key</label>
                <div className="flex gap-1.5">
                  <input
                    type={apiKeyVisible ? 'text' : 'password'}
                    value={apiKey}
                    onChange={e => setApiKey(e.target.value)}
                    placeholder="Paste your OWM API key..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px] text-slate-200 focus:outline-none mono"
                    style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)' }}
                    onFocus={e => e.target.style.borderColor='rgba(6,182,212,0.4)'}
                    onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.1)'}
                  />
                  <button onClick={() => setApiKeyVisible(v=>!v)}
                    className="px-2 rounded-lg text-[10px] text-slate-400 cursor-pointer hover:text-white transition-colors"
                    style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)' }}
                  >{apiKeyVisible ? '🙈' : '👁'}</button>
                </div>
                <p className="text-[9px] text-slate-600">
                  Get a free key at{' '}
                  <a href="https://openweathermap.org/api" target="_blank" rel="noreferrer"
                    className="text-cyan-500 hover:underline">openweathermap.org/api</a>
                </p>
              </div>

              {/* City + Fetch */}
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <MapPin className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
                  <input
                    type="text"
                    value={cityInput}
                    onChange={e => setCityInput(e.target.value)}
                    placeholder="City name…"
                    className="w-full pl-6 pr-2 py-1.5 rounded-lg text-[11px] text-slate-200 focus:outline-none"
                    style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)' }}
                    onFocus={e => e.target.style.borderColor='rgba(6,182,212,0.4)'}
                    onBlur={e => e.target.style.borderColor='rgba(255,255,255,0.1)'}
                    onKeyDown={e => e.key==='Enter' && fetchRealWeather()}
                  />
                </div>
                <button onClick={fetchRealWeather} disabled={weatherLoading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-white cursor-pointer transition-all"
                  style={{ background:'linear-gradient(135deg,#0891b2,#2563eb)', border:'1px solid rgba(6,182,212,0.4)', opacity: weatherLoading ? 0.6 : 1 }}
                >
                  {weatherLoading
                    ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    : <Search className="w-3.5 h-3.5" />}
                  Fetch
                </button>
              </div>

              {/* Error */}
              {weatherError && (
                <div className="text-[10px] text-red-400 px-2 py-1.5 rounded-lg" style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)' }}>
                  {weatherError}
                </div>
              )}
            </div>

            {/* ── Live Weather Card ── */}
            {realWeather?.current && (() => {
              const cur = realWeather.current;
              const cc  = condColor(cur.condition);
              return (
                <div className="rounded-xl overflow-hidden" style={{ border:`1px solid ${cc}33` }}>
                  {/* Top banner */}
                  <div className="p-3.5" style={{ background:`linear-gradient(135deg,${cc}15,rgba(6,10,20,0.9))` }}>
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3 h-3" style={{ color:cc }} />
                          <span className="text-sm font-black text-white">{cur.city}</span>
                          <span className="text-[10px] text-slate-400">{cur.country}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mono mt-0.5">{cur.lat}°, {cur.lon}°</div>
                      </div>
                      <img src={cur.icon_url} alt={cur.description} className="w-12 h-12" />
                    </div>

                    {/* Big temp */}
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-4xl font-black" style={{ color:cc }}>{cur.temperature_c}°</span>
                      <span className="text-sm text-slate-400">Feels {cur.feels_like_c}°C</span>
                    </div>
                    <div className="text-[11px] font-semibold mt-0.5" style={{ color:cc }}>{cur.description}</div>
                  </div>

                  {/* Stats grid */}
                  <div className="grid grid-cols-3 gap-px bg-white/5">
                    {[
                      { icon:<Droplets className="w-3 h-3 text-blue-400" />,   label:'Humidity',   value:`${cur.humidity_pct}%` },
                      { icon:<Wind className="w-3 h-3 text-cyan-400" />,        label:'Wind',       value:`${cur.wind_speed_kmh} km/h ${windDir(cur.wind_deg)}` },
                      { icon:<Gauge className="w-3 h-3 text-purple-400" />,     label:'Pressure',   value:`${cur.pressure_hpa} hPa` },
                      { icon:<Eye className="w-3 h-3 text-emerald-400" />,      label:'Visibility', value:`${cur.visibility_km} km` },
                      { icon:<Cloud className="w-3 h-3 text-slate-400" />,      label:'Cloud Cover',value:`${cur.cloud_cover_pct}%` },
                      { icon:<CloudRain className="w-3 h-3 text-blue-300" />,   label:'Rain 1h',    value:`${cur.rain_1h_mm} mm` },
                    ].map((s,i) => (
                      <div key={i} className="flex flex-col items-center p-2 gap-0.5" style={{ background:'rgba(8,12,22,0.7)' }}>
                        {s.icon}
                        <div className="text-[9px] text-slate-500 uppercase">{s.label}</div>
                        <div className="text-[11px] font-bold text-slate-200 mono text-center">{s.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Daily rainfall estimate note */}
                  {cur.rain_1h_mm > 0 && (
                    <div className="px-3 py-2 text-[10px] text-blue-300 flex items-center gap-1.5" style={{ background:'rgba(59,130,246,0.08)', borderTop:'1px solid rgba(59,130,246,0.15)' }}>
                      <Zap className="w-3 h-3" />
                      Est. daily rainfall: <span className="font-bold ml-1">{cur.rainfall_daily_mm} mm</span> · Sliders auto-updated for ML simulation
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ── 5-Day Forecast ── */}
            {realWeather?.forecast?.length > 0 && (
              <div className="rounded-xl overflow-hidden" style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)' }}>
                <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-400" style={{ borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
                  5-Day Forecast
                </div>
                <div className="divide-y divide-white/5">
                  {realWeather.forecast.map((day: any, i: number) => (
                    <div key={i} className="flex items-center justify-between px-3 py-2">
                      <div className="flex items-center gap-2">
                        <img src={day.icon_url} alt="" className="w-6 h-6" />
                        <span className="text-[11px] text-slate-300 font-medium">
                          {new Date(day.date).toLocaleDateString('en', { weekday:'short', month:'short', day:'numeric' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mono text-[10px]">
                        {day.rain_mm > 0 && (
                          <span className="text-blue-400 flex items-center gap-0.5">
                            <CloudRain className="w-2.5 h-2.5" />{day.rain_mm.toFixed(1)}mm
                          </span>
                        )}
                        <span className="text-red-300">{day.temp_max}°</span>
                        <span className="text-slate-500">/</span>
                        <span className="text-blue-300">{day.temp_min}°</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state */}
            {!realWeather && !weatherLoading && (
              <div className="flex flex-col items-center justify-center py-10 text-center space-y-2">
                <CloudRain className="w-10 h-10 text-slate-700" />
                <p className="text-[11px] text-slate-500">Enter your OpenWeatherMap API key and a city to fetch live weather data.</p>
              </div>
            )}
          </>
        )}

        {/* ════════════════════════════════════════
            TAB 2: ML FLOOD SIMULATION
            ════════════════════════════════════════ */}
        {tab === 'simulation' && (
          <>
            {/* Sliders */}
            <div className="p-3 rounded-xl space-y-3" style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)' }}>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><Droplets className="w-3 h-3 text-cyan-400" /> Climate Inputs</span>
                {mlLoading && <span className="text-cyan-400 animate-pulse">Running ML...</span>}
              </div>

              {[
                { label:'Rainfall (mm/day)', value:rainfall,    set:setRainfall,    min:0,   max:300, step:5,   color:'#3b82f6', unit:'mm' },
                { label:'Temperature (°C)',  value:temperature, set:setTemperature, min:15,  max:50,  step:1,   color:'#f59e0b', unit:'°C' },
                { label:'Elevation (m)',     value:elevation,   set:setElevation,   min:0.5, max:50,  step:0.5, color:'#22c55e', unit:'m'  },
              ].map((s, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-400">{s.label}</span>
                    <span className="mono font-bold" style={{ color:s.color }}>{s.value} {s.unit}</span>
                  </div>
                  <input type="range" min={s.min} max={s.max} step={s.step} value={s.value}
                    onChange={e => s.set(parseFloat(e.target.value))}
                    className="w-full h-1 rounded-lg appearance-none cursor-pointer"
                    style={{ accentColor: s.color }}
                  />
                </div>
              ))}
            </div>

            {/* Flood result */}
            {floodResult && (
              <div className="rounded-xl overflow-hidden" style={{ border:`1px solid ${riskColor}33` }}>
                <div className="p-3" style={{ background:`linear-gradient(135deg,${riskColor}12,rgba(6,10,20,0.9))` }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-slate-300">Ensemble Flood Risk (RF + XGB)</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase"
                      style={{ background:`${riskColor}22`, color:riskColor, border:`1px solid ${riskColor}44` }}>
                      {floodResult.risk_level} Risk
                    </span>
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-black mono" style={{ color:riskColor }}>{floodResult.flood_probability}%</span>
                    <span className="text-xs text-slate-400 mono">Depth: <span className="text-blue-300 font-bold">{floodResult.flood_depth_m} m</span></span>
                  </div>
                  {/* Mini bar */}
                  <div className="mt-2 h-1 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width:`${floodResult.flood_probability}%`, background:`linear-gradient(90deg,${riskColor}99,${riskColor})` }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-px bg-white/5">
                  {[
                    { icon:<Home className="w-3 h-3 text-blue-400" />,   label:'Affected Houses',   value:floodResult.affected_houses },
                    { icon:<Users className="w-3 h-3 text-purple-400" />,label:'Affected Families',  value:floodResult.affected_families },
                  ].map((s,i)=>(
                    <div key={i} className="p-2.5" style={{ background:'rgba(8,12,22,0.7)' }}>
                      <div className="flex items-center gap-1 mb-0.5">{s.icon}<span className="text-[9px] text-slate-500 uppercase">{s.label}</span></div>
                      <div className="mono text-sm font-black text-slate-200">{s.value.toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Climate analysis */}
            {climateResult && (
              <div className="p-3 rounded-xl space-y-2" style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)' }}>
                <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-widest">
                  <Flame className="w-3 h-3 text-orange-400" /> Urban Heat & Flow
                </div>
                {[
                  { label:'Heat Island Index', value:`${climateResult.heat_island_index}  (${climateResult.heat_island_level})`, color:'#f97316' },
                  { label:'Water Runoff Flow',  value:`${climateResult.water_flow_mm} mm`,   color:'#3b82f6' },
                  { label:'Drainage Status',    value:climateResult.drainage_status,          color:'#22c55e' },
                ].map((r,i)=>(
                  <div key={i} className="flex justify-between text-[11px]">
                    <span className="text-slate-400">{r.label}:</span>
                    <span className="mono font-bold" style={{ color:r.color }}>{r.value}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Safe Zones */}
            {safeZones.length > 0 && (
              <div className="rounded-xl overflow-hidden" style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)' }}>
                <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5" style={{ borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
                  <ShieldAlert className="w-3 h-3 text-emerald-400" /> Safe Evacuation Zones ({safeZones.length})
                </div>
                <div className="divide-y divide-white/5 max-h-40 overflow-y-auto">
                  {safeZones.map((sz:any,i:number)=>(
                    <div key={i} className="flex items-center justify-between px-3 py-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="text-[11px] font-semibold text-slate-200">{sz.name}</span>
                      </div>
                      <span className="mono text-[10px] text-emerald-300">{sz.capacity} cap</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
