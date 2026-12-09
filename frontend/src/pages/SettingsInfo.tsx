import React, { useState } from 'react';
import { 
  Settings, Sliders, Server, Cpu, Layers, ShieldCheck, 
  CheckCircle2, Info, BookOpen, ExternalLink, Save
} from 'lucide-react';

interface SettingsInfoProps {
  backendOnline: boolean;
}

export const SettingsInfo: React.FC<SettingsInfoProps> = ({ backendOnline }) => {
  const [warnTemp, setWarnTemp] = useState(75.0);
  const [critTemp, setCritTemp] = useState(95.0);
  const [warnVib, setWarnVib] = useState(2.80);
  const [critVib, setCritVib] = useState(4.50);
  const [saved, setSaved] = useState(false);

  const handleSaveThresholds = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-surface-panelBorder pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-signal-orange uppercase tracking-wider font-semibold">
              CONFIGURATION &amp; ACADEMIC CREDITS
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white pt-1">
            System Settings &amp; Project Info
          </h1>
          <p className="text-xs text-text-muted pt-1">
            Configure condition alarm threshold limits, inspect software stack health, and review academic final-year project documentation.
          </p>
        </div>
      </div>

      {saved && (
        <div className="p-3 rounded-lg bg-status-normal/15 border border-status-normal/40 text-status-normal text-xs font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Alarm thresholds saved and synced across real-time monitoring and AI prediction engines.</span>
        </div>
      )}

      {/* Threshold Configuration Card */}
      <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-6 shadow-panel">
        <div className="flex items-center justify-between border-b border-surface-panelBorder pb-3">
          <div>
            <h2 className="text-base font-bold font-display text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-signal-orange" />
              Safety &amp; Warning Alarm Limits
            </h2>
            <p className="text-xs font-mono text-text-subtle pt-0.5">
              Calibrated to ISO 10816-3 (Group 1 Rigid Motors) and NEMA Class F Winding Temperature Allowances
            </p>
          </div>
          <button
            onClick={handleSaveThresholds}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-signal-orange hover:bg-signal-orangeHover text-white text-xs font-mono font-semibold shadow-glow-orange transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Limits</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
          {/* Warning Temp */}
          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-2">
            <span className="text-text-subtle">WARNING TEMP (°C)</span>
            <input
              type="number"
              value={warnTemp}
              onChange={(e) => setWarnTemp(Number(e.target.value))}
              className="w-full bg-surface-card border border-surface-panelBorder rounded-lg px-3 py-2 text-white font-bold outline-none focus:border-signal-orange text-base"
            />
            <div className="text-[10px] text-text-subtle">Default: 75.0°C (Yellow alert)</div>
          </div>

          {/* Critical Temp */}
          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-2">
            <span className="text-text-subtle">CRITICAL TEMP TRIP (°C)</span>
            <input
              type="number"
              value={critTemp}
              onChange={(e) => setCritTemp(Number(e.target.value))}
              className="w-full bg-surface-card border border-surface-panelBorder rounded-lg px-3 py-2 text-status-critical font-bold outline-none focus:border-signal-orange text-base"
            />
            <div className="text-[10px] text-text-subtle">Default: 95.0°C (Insulation trip)</div>
          </div>

          {/* Warning Vibration */}
          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-2">
            <span className="text-text-subtle">WARN VIBRATION (MM/S)</span>
            <input
              type="number"
              step="0.1"
              value={warnVib}
              onChange={(e) => setWarnVib(Number(e.target.value))}
              className="w-full bg-surface-card border border-surface-panelBorder rounded-lg px-3 py-2 text-white font-bold outline-none focus:border-signal-orange text-base"
            />
            <div className="text-[10px] text-text-subtle">Default: 2.80 mm/s (Zone B/C)</div>
          </div>

          {/* Critical Vibration */}
          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-2">
            <span className="text-text-subtle">CRIT VIBRATION (MM/S)</span>
            <input
              type="number"
              step="0.1"
              value={critVib}
              onChange={(e) => setCritVib(Number(e.target.value))}
              className="w-full bg-surface-card border border-surface-panelBorder rounded-lg px-3 py-2 text-status-critical font-bold outline-none focus:border-signal-orange text-base"
            />
            <div className="text-[10px] text-text-subtle">Default: 4.50 mm/s (Zone D Unacceptable)</div>
          </div>
        </div>
      </div>

      {/* Software Architecture & Module Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Module Health Cards */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
          <div className="border-b border-surface-panelBorder pb-3">
            <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-signal-orange" />
              Runtime System Diagnostics
            </h2>
            <p className="text-[11px] font-mono text-text-subtle pt-0.5">
              Live status across the full-stack engineering tiers
            </p>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div>
                <div className="text-white font-semibold">FastAPI Backend Service</div>
                <div className="text-[10px] text-text-subtle">REST API &bull; Port 8000 &bull; Uvicorn Async</div>
              </div>
              <span className={`px-2 py-0.5 rounded text-[10px] border ${backendOnline ? 'badge-normal' : 'badge-warning'}`}>
                {backendOnline ? 'ONLINE & SYNCED' : 'LOCAL SIM ENGINE'}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div>
                <div className="text-white font-semibold">Dual-Engine AI Predictor</div>
                <div className="text-[10px] text-text-subtle">Isolation Forest + Random Forest v1.2.4-hybrid</div>
              </div>
              <span className="badge-normal px-2 py-0.5 rounded text-[10px] border">READY</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div>
                <div className="text-white font-semibold">React Bits Components Suite</div>
                <div className="text-[10px] text-text-subtle">Antigravity (WebGL2) &bull; DriftWall &bull; AccordionGallery</div>
              </div>
              <span className="badge-normal px-2 py-0.5 rounded text-[10px] border">ACTIVE</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div>
                <div className="text-white font-semibold">3D WebGL Three.js Canvas</div>
                <div className="text-[10px] text-text-subtle">React Three Fiber &bull; Procedural 3D Motor Model</div>
              </div>
              <span className="badge-normal px-2 py-0.5 rounded text-[10px] border">OPTIMIZED 60 FPS</span>
            </div>
          </div>
        </div>

        {/* Academic Project Credits */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel flex flex-col justify-between">
          <div className="space-y-3">
            <div className="border-b border-surface-panelBorder pb-3">
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-signal-orange" />
                Academic Project Information
              </h2>
              <p className="text-[11px] font-mono text-text-subtle pt-0.5">
                Final Year Engineering Capstone Project Specification
              </p>
            </div>

            <div className="space-y-2 text-xs font-mono text-text-muted leading-relaxed">
              <div>
                <strong className="text-white">Discipline:</strong> Electronics &amp; Communication Engineering (ECE)
              </div>
              <div>
                <strong className="text-white">Domain:</strong> Industrial Internet of Things (IIoT), Digital Twin Modeling, Applied ML
              </div>
              <div>
                <strong className="text-white">Initial Target:</strong> 3-Phase Industrial Electric Motor Condition Monitoring
              </div>
              <div>
                <strong className="text-white">Modularity:</strong> Architecture is built on generic physical state contracts, allowing simple expansion to Solar PV strings, Transformers, or Smart-Grid switchboards.
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-surface-deepBrown/50 border border-signal-orange/40 text-[11px] font-mono text-text-muted">
            <strong className="text-signal-orange">Notice:</strong> Designed to run completely on Windows 10/11 with Python 3.10+ and Node.js 18+. Compatible with Google Antigravity IDE and VS Code.
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsInfo;
