import React, { useEffect, useState } from 'react';
import { Motor3DCanvas } from '../components/digital-twin/Motor3DCanvas';
import {
  BLDC_PARTS,
  CrossSectionAxis,
  SceneStage,
  VisualizationMode,
} from '../components/digital-twin/bldcMotorData';
import { Telemetry, DigitalTwinState } from '../types';
import { api } from '../services/api';
import {
  Activity,
  ArrowLeft,
  Box,
  Crosshair,
  Eye,
  Layers,
  Scissors,
  Sparkles,
} from 'lucide-react';

export const DigitalTwinStudio: React.FC = () => {
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [twinState, setTwinState] = useState<DigitalTwinState | null>(null);
  const [selectedPart, setSelectedPart] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('part');
  });
  const [sceneStage, setSceneStage] = useState<SceneStage>(() => {
    const params = new URLSearchParams(window.location.search);
    const stageParam = params.get('stage');
    return stageParam === 'motor-focus' ? 'motor-focus' : 'ev-overview';
  });
  const [viewMode, setViewMode] = useState<VisualizationMode>(() => {
    const params = new URLSearchParams(window.location.search);
    const modeParam = params.get('mode') as VisualizationMode | null;
    const valid: VisualizationMode[] = ['standard', 'exploded', 'wireframe', 'xray', 'cross-section'];
    return modeParam && valid.includes(modeParam) ? modeParam : 'standard';
  });
  const [crossSectionAxis, setCrossSectionAxis] = useState<CrossSectionAxis>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('axis') === 'transverse' ? 'transverse' : 'longitudinal';
  });

  useEffect(() => {
    const fetchTwin = async () => {
      try {
        const [live, state] = await Promise.all([
          api.getLiveTelemetry(),
          api.getTwinState()
        ]);
        setTelemetry(live);
        setTwinState(state);
      } catch (err) {
        console.error(err);
      }
    };

    fetchTwin();
    const interval = setInterval(fetchTwin, 1200);
    return () => clearInterval(interval);
  }, []);

  const handleModeClick = (mode: VisualizationMode) => {
    setViewMode(mode);
    if (sceneStage === 'ev-overview') {
      setSceneStage('motor-focus');
    }
  };

  const handleSelectTablePart = (partId: string) => {
    setSelectedPart(partId);
    if (sceneStage === 'ev-overview') {
      setSceneStage('motor-focus');
    }
  };

  const componentsList = BLDC_PARTS.map((part) => ({
    name: part.id,
    material: part.material,
    metric: part.getMetric(telemetry),
    status: part.getStatusBadge(telemetry),
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-6">
      
      {/* Studio Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-surface-panelBorder pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-signal-orange uppercase tracking-wider font-semibold">
              EV Drivetrain &amp; 3D BLDC Virtual Kinematics
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-deepBrown border border-signal-orange/40 text-signal-orange">
              Three.js WebGL Core
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white pt-1">
            Digital Twin Studio
          </h1>
          <p className="text-xs text-text-muted pt-1">
            Interactive EV wireframe chassis &amp; Brushless DC (BLDC) traction motor replica. Click the highlighted rear motor to zoom in, or switch inspection modes below.
          </p>
        </div>

        {/* View mode buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              if (sceneStage === 'motor-focus') {
                setViewMode('standard');
                setSelectedPart(null);
                setSceneStage('ev-overview');
              } else {
                setSceneStage('motor-focus');
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono border transition-all ${
              sceneStage === 'ev-overview'
                ? 'bg-signal-orange text-white border-signal-orange shadow-glow-orange'
                : 'bg-surface-card text-white border-signal-orange/60 hover:bg-signal-orange'
            }`}
          >
            {sceneStage === 'motor-focus' ? (
              <>
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>EV Chassis View</span>
              </>
            ) : (
              <>
                <Crosshair className="w-3.5 h-3.5" />
                <span>Reveal BLDC Motor</span>
              </>
            )}
          </button>

          <button
            onClick={() => handleModeClick('standard')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono border transition-all ${
              sceneStage === 'motor-focus' && viewMode === 'standard'
                ? 'bg-signal-orange text-white border-signal-orange shadow-glow-orange'
                : 'bg-surface-card text-text-muted border-surface-panelBorder hover:text-white'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Standard 3D</span>
          </button>

          <button
            onClick={() => handleModeClick('exploded')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono border transition-all ${
              sceneStage === 'motor-focus' && viewMode === 'exploded'
                ? 'bg-signal-orange text-white border-signal-orange shadow-glow-orange'
                : 'bg-surface-card text-text-muted border-surface-panelBorder hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Exploded</span>
          </button>

          <button
            onClick={() => handleModeClick('wireframe')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono border transition-all ${
              sceneStage === 'motor-focus' && viewMode === 'wireframe'
                ? 'bg-signal-orange text-white border-signal-orange'
                : 'bg-surface-card text-text-muted border-surface-panelBorder hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Wireframe</span>
          </button>

          <button
            onClick={() => handleModeClick('xray')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono border transition-all ${
              sceneStage === 'motor-focus' && viewMode === 'xray'
                ? 'bg-signal-orange text-white border-signal-orange'
                : 'bg-surface-card text-text-muted border-surface-panelBorder hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>X-Ray</span>
          </button>

          <button
            onClick={() => handleModeClick('cross-section')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono border transition-all ${
              sceneStage === 'motor-focus' && viewMode === 'cross-section'
                ? 'bg-signal-orange text-white border-signal-orange'
                : 'bg-surface-card text-text-muted border-surface-panelBorder hover:text-white'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Cross-Section</span>
          </button>
        </div>
      </div>

      {/* Main Studio 3D Canvas Area */}
      <div className="w-full">
        <Motor3DCanvas
          temperature={telemetry?.temperature ?? 58.2}
          vibrationRms={telemetry?.vibration_rms ?? 1.15}
          rpm={telemetry?.rpm ?? 1468}
          isSimulated={telemetry?.is_simulated ?? true}
          selectedPart={selectedPart}
          onSelectPart={setSelectedPart}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          crossSectionAxis={crossSectionAxis}
          onCrossSectionAxisChange={setCrossSectionAxis}
          sceneStage={sceneStage}
          onSceneStageChange={setSceneStage}
        />
      </div>

      {/* State Delta & Component Decomposition Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Expected vs Observed Mathematical Model (1 Col) */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
          <div className="border-b border-surface-panelBorder pb-3">
            <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-signal-orange" />
              State Delta (Reference Model vs Observed)
            </h2>
            <p className="text-[11px] font-mono text-text-subtle pt-1">
              Analytical Joule heating &amp; rotor slip baseline vs live measurements
            </p>
          </div>

          <div className="space-y-3 font-mono text-xs">
            {/* Metric 1 */}
            <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder space-y-1">
              <div className="flex justify-between text-text-subtle">
                <span>Temperature:</span>
                <span>Observed: <strong className="text-white">{twinState?.observed.temperature ?? 58.2}°C</strong></span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-text-subtle">Expected: {twinState?.expected.temperature ?? 58.0}°C</span>
                <span className={(twinState?.delta.temperature ?? 0) > 10 ? 'text-status-critical font-bold' : 'text-status-normal'}>
                  Delta: {(twinState?.delta.temperature ?? 0) > 0 ? `+${twinState?.delta.temperature}` : twinState?.delta.temperature} °C
                </span>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder space-y-1">
              <div className="flex justify-between text-text-subtle">
                <span>Vibration Velocity:</span>
                <span>Observed: <strong className="text-white">{twinState?.observed.vibration_rms ?? 1.15} mm/s</strong></span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-text-subtle">Expected: {twinState?.expected.vibration_rms ?? 1.10} mm/s</span>
                <span className={(twinState?.delta.vibration_rms ?? 0) > 2.0 ? 'text-status-critical font-bold' : 'text-status-normal'}>
                  Delta: {(twinState?.delta.vibration_rms ?? 0) > 0 ? `+${twinState?.delta.vibration_rms}` : twinState?.delta.vibration_rms} mm/s
                </span>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder space-y-1">
              <div className="flex justify-between text-text-subtle">
                <span>Rotor Speed:</span>
                <span>Observed: <strong className="text-white">{twinState?.observed.rpm ?? 1468} RPM</strong></span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-text-subtle">Expected: {twinState?.expected.rpm ?? 1470} RPM</span>
                <span className={Math.abs(twinState?.delta.rpm ?? 0) > 50 ? 'text-status-warning font-bold' : 'text-status-normal'}>
                  Delta: {twinState?.delta.rpm} RPM
                </span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-deepBrown/40 border border-signal-orange/30 text-[11px] font-mono text-text-muted">
            <strong className="text-signal-orange">Notice:</strong> Discrepancies between expected physics models and observed telemetry trigger early predictive maintenance alerts before catastrophic failure.
          </div>
        </div>

        {/* Right: Component Decomposition List (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
          <div className="border-b border-surface-panelBorder pb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold font-display text-white">
                Equipment Component Decomposition
              </h2>
              <p className="text-[11px] font-mono text-text-subtle pt-1">
                Click any part row to highlight it in the 3D model above
              </p>
            </div>
            <span className="text-[11px] font-mono text-signal-orange">
              {componentsList.length} BLDC Sub-Assemblies
            </span>
          </div>

          <div className="space-y-2 overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-surface-panelBorder text-text-subtle text-[11px]">
                  <th className="pb-2">COMPONENT</th>
                  <th className="pb-2">SPECIFICATION / ALLOY</th>
                  <th className="pb-2">LIVE READING</th>
                  <th className="pb-2 text-right">STATE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-panelBorder/60">
                {componentsList.map(item => {
                  const isSelected = selectedPart === item.name;
                  return (
                    <tr
                      key={item.name}
                      onClick={() => handleSelectTablePart(item.name)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-signal-orange/15 text-white font-semibold' : 'hover:bg-surface-hover text-text-muted'
                      }`}
                    >
                      <td className="py-2.5 flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-signal-orange' : 'bg-surface-panelBorder'}`} />
                        <span className={isSelected ? 'text-signal-orange font-bold' : 'text-white'}>{item.name}</span>
                      </td>
                      <td className="py-2.5 text-text-subtle">{item.material}</td>
                      <td className="py-2.5 text-text-primary">{item.metric}</td>
                      <td className="py-2.5 text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] border ${
                          item.status === 'Critical'
                            ? 'badge-critical'
                            : item.status === 'Warning' || item.status.includes('Abnormality')
                            ? 'badge-warning'
                            : 'badge-normal'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DigitalTwinStudio;
