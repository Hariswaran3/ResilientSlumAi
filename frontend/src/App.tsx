import React, { useState, useEffect, useRef } from 'react';
import { Sidebar, type ActiveView } from './components/Sidebar';
import { DroneCanvasViewer } from './components/DroneCanvasViewer';
import { ProcessingTimeline } from './components/ProcessingTimeline';
import { ObjectInspector } from './components/ObjectInspector';
import { StatsCards } from './components/StatsCards';
import { AgentDispatchModal } from './components/AgentDispatchModal';
import { ClimatePanel } from './components/ClimatePanel';
import { VoiceControlModal } from './components/VoiceControlModal';
import { UrbanMasterPlanPanel } from './components/UrbanMasterPlanPanel';
import type { SpatialAnalysisResult, SpatialObject } from './types';

const API_BASE = 'http://localhost:8000/api/spatial';

export function App() {
  const [uploadId,         setUploadId]         = useState<string | null>(null);
  const [analysisResult,   setAnalysisResult]   = useState<SpatialAnalysisResult | null>(null);
  const [selectedObject,   setSelectedObject]   = useState<SpatialObject | null>(null);
  const [isAnalyzing,      setIsAnalyzing]      = useState(false);
  const [errorMsg,         setErrorMsg]         = useState<string | null>(null);
  
  // Navigation State
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { handleAutoInit(); }, []);

  const handleAutoInit = async () => {
    try {
      setIsAnalyzing(true);
      const u = await (await fetch(`${API_BASE}/upload`, { method: 'POST' })).json();
      if (u.status === 'SUCCESS') {
        setUploadId(u.upload_id);
        const fd = new FormData();
        fd.append('upload_id', u.upload_id);
        const a = await (await fetch(`${API_BASE}/analyse`, { method: 'POST', body: fd })).json();
        if (a.status === 'SUCCESS') setAnalysisResult(a.result);
      }
    } catch { /* backend starting up */ }
    finally { setIsAnalyzing(false); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsAnalyzing(true); setErrorMsg(null);
      const fd = new FormData(); fd.append('file', file);
      const u = await (await fetch(`${API_BASE}/upload`, { method: 'POST', body: fd })).json();
      setUploadId(u.upload_id);
      const fd2 = new FormData(); fd2.append('upload_id', u.upload_id);
      const a = await (await fetch(`${API_BASE}/analyse`, { method: 'POST', body: fd2 })).json();
      if (a.status === 'SUCCESS') { setAnalysisResult(a.result); setSelectedObject(null); }
    } catch { setErrorMsg('Upload or analysis failed. Ensure backend is running.'); }
    finally { setIsAnalyzing(false); }
  };

  const handleExportJSON = () => {
    if (!analysisResult) return;
    const pl = {
      buildings:            analysisResult.objects.filter(o => ['building','school','hospital','community_centre','public_building'].includes(o.category)),
      roads:                analysisResult.objects.filter(o => ['road','footpath'].includes(o.category)),
      drainage:             analysisResult.objects.filter(o => o.category === 'drainage'),
      vegetation:           analysisResult.objects.filter(o => o.category === 'vegetation'),
      open_spaces:          analysisResult.objects.filter(o => o.category === 'open_space'),
      water_bodies:         analysisResult.objects.filter(o => o.category === 'water'),
      temporary_structures: analysisResult.objects.filter(o => o.category === 'temporary_structure'),
      vehicles:             analysisResult.objects.filter(o => o.category === 'vehicle'),
      utility_poles:        analysisResult.objects.filter(o => ['electric_pole','street_light'].includes(o.category)),
      statistics:           analysisResult.statistics,
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(pl, null, 2)], { type: 'application/json' }));
    a.download = `spatial_intelligence_${analysisResult.analysis_id}.json`;
    a.click();
  };

  const handleSelectNeighbor = (id: string) => {
    const found = analysisResult?.objects.find(o => o.id === id);
    if (found) setSelectedObject(found);
  };

  const handleVoiceCommandExecuted = (actionResult: any) => {
    if (actionResult.intent === 'CLIMATE_FLOOD_SIMULATION') {
      setActiveView('climate');
    } else if (actionResult.intent === 'SPATIAL_FILTER_BUILDINGS') {
      setActiveView('dashboard');
      const bld = analysisResult?.objects.find(o => ['building','school','hospital','community_centre','public_building'].includes(o.category));
      if (bld) setSelectedObject(bld);
    } else if (actionResult.intent === 'SPATIAL_FILTER_ROADS') {
      setActiveView('dashboard');
      const rd = analysisResult?.objects.find(o => ['road','footpath'].includes(o.category));
      if (rd) setSelectedObject(rd);
    } else if (actionResult.intent === 'GET_SAFE_ZONES') {
      setActiveView('climate');
    } else if (actionResult.intent === 'EXPORT_RESULTS') {
      handleExportJSON();
    }
  };

  const imageUrl = analysisResult
    ? `${API_BASE}/image/${uploadId || 'sample'}`
    : `${API_BASE}/image/sample`;

  return (
    <div
      className="flex w-screen h-screen overflow-hidden select-none"
      style={{ background: '#04060c', color: '#e2e8f0' }}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef} type="file" className="hidden"
        accept=".geotiff,.tif,.tiff,.jpg,.jpeg,.png"
        onChange={handleFileUpload}
      />

      {/* ── Sidebar Navigation ── */}
      <Sidebar 
        activeView={activeView} 
        onViewChange={setActiveView} 
        onUploadClick={() => fileInputRef.current?.click()} 
        onExportClick={handleExportJSON}
        isAnalyzing={isAnalyzing}
      />

      {/* ── Main Content Area ── */}
      <div className="flex-1 relative flex overflow-hidden">
        
        {/* Error banner */}
        {errorMsg && (
          <div
            className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-[11px] font-semibold text-red-300 fade-slide-in"
            style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', backdropFilter: 'blur(12px)' }}
          >
            {errorMsg}
          </div>
        )}

        {/* ── Active View Rendering ── */}
        
        {/* Dashboard View */}
        {activeView === 'dashboard' && (
          <div className="flex-1 relative overflow-hidden fade-slide-in">
            {/* Stats HUD overlay — top */}
            {analysisResult && (
              <div className="absolute top-3 left-3 right-3 z-20 pointer-events-none">
                <div className="pointer-events-auto">
                  <StatsCards stats={analysisResult.statistics} />
                </div>
              </div>
            )}

            {/* Drone Canvas Viewer */}
            <DroneCanvasViewer
              imageUrl={imageUrl}
              objects={analysisResult?.objects ?? []}
              selectedObject={selectedObject}
              onSelectObject={setSelectedObject}
              isAnalyzing={isAnalyzing}
            />

            {/* Pipeline Timeline — bottom overlay */}
            <div className="absolute bottom-3 left-3 right-3 z-20 pointer-events-none">
              <div className="pointer-events-auto">
                <ProcessingTimeline
                  stages={analysisResult?.stages ?? []}
                  isAnalyzing={isAnalyzing}
                />
              </div>
            </div>

            {/* Object Inspector Side Panel */}
            {selectedObject && (
              <ObjectInspector
                object={selectedObject}
                onClose={() => setSelectedObject(null)}
                onSelectNeighbor={handleSelectNeighbor}
              />
            )}
          </div>
        )}

        {/* Urban Master Plan View */}
        {activeView === 'urban' && (
          <div className="flex-1 w-full h-full overflow-hidden fade-slide-in relative flex justify-center">
             <UrbanMasterPlanPanel
               isOpen={true}
               onClose={() => setActiveView('dashboard')}
               uploadId={uploadId}
             />
          </div>
        )}

        {/* Climate Panel View */}
        {activeView === 'climate' && (
          <div className="flex-1 w-full h-full overflow-hidden fade-slide-in relative flex justify-center">
             <ClimatePanel
               isOpen={true}
               onClose={() => setActiveView('dashboard')}
               spatialBuildingCount={analysisResult?.statistics.building_count}
               spatialDrainageCount={analysisResult?.statistics.drain_count}
               spatialWaterPresent={Boolean(analysisResult?.objects.some(o => o.category === 'water'))}
             />
          </div>
        )}
      </div>

      {/* Overlays / Modals */}
      
      {/* Agent 3: Voice Control Modal */}
      <VoiceControlModal
        isOpen={activeView === 'voice'}
        onClose={() => setActiveView('dashboard')}
        onCommandExecuted={handleVoiceCommandExecuted}
      />

      {/* Inter-Agent Dispatch Telemetry Modal */}
      <AgentDispatchModal
        isOpen={activeView === 'dispatch'}
        onClose={() => setActiveView('dashboard')}
        analysisResult={analysisResult}
      />
    </div>
  );
}
