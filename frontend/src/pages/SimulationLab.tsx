import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { SimulationStatus, Telemetry } from '../types';
import { 
  Sliders, Play, Pause, RotateCcw, AlertTriangle, 
  Flame, Activity, Gauge, WifiOff, CheckCircle2, Zap
} from 'lucide-react';

export const SimulationLab: React.FC = () => {
  const [status, setStatus] = useState<SimulationStatus | null>(null);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [activeScenario, setActiveScenario] = useState('NORMAL');
  const [speedFactor, setSpeedFactor] = useState(1.0);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const live = await api.getLiveTelemetry();
      setTelemetry(live);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (action: string, scenarioName?: string, speed?: number) => {
    const sc = scenarioName || activeScenario;
    const sp = speed ?? speedFactor;
    try {
      const res = await api.controlSimulation(action, sc, sp);
      setStatus(res);
      if (scenarioName) setActiveScenario(scenarioName);
      if (speed) setSpeedFactor(sp);
      setFeedbackMsg(`Action executed: ${action.toUpperCase()} [${sc}]`);
      setTimeout(() => setFeedbackMsg(null), 3500);
      await fetchStatus();
    } catch (err) {
      console.error(err);
    }
  };

  const scenarios = [
    {
      id: 'NORMAL',
      title: 'Nominal Operating Run',
      desc: 'Balanced 3-phase supply, nominal 1470 RPM, 58°C thermal equilibrium, ISO 10816 Zone A vibration (1.15 mm/s).',
      icon: <CheckCircle2 className="w-5 h-5 text-status-normal" />,
      tag: 'Healthy Baseline',
      color: 'border-status-normal/40 hover:border-status-normal',
    },
    {
      id: 'OVERHEATING',
      title: 'Stator Thermal Overload',
      desc: 'Simulates cooling fan blockage and continuous 110% over-torque. Temperature climbs exponentially towards 105°C.',
      icon: <Flame className="w-5 h-5 text-status-critical" />,
      tag: 'Thermal Limit Trip',
      color: 'border-status-critical/40 hover:border-status-critical',
    },
    {
      id: 'VIBRATION_SURGE',
      title: 'Bearing Cage Failure (ISO Zone D)',
      desc: 'Simulates severe spalling on drive-end outer race. Vibration surges to 7.8 mm/s RMS with harmonic frequency spikes.',
      icon: <Activity className="w-5 h-5 text-signal-orange" />,
      tag: 'ISO 10816 Critical',
      color: 'border-signal-orange/40 hover:border-signal-orange',
    },
    {
      id: 'RPM_FLUCTUATION',
      title: 'Rotor Bar Defect & Load Surge',
      desc: 'Simulates cracked rotor bar producing dynamic pulsating torque. RPM slips and oscillates between 1200 and 1420 RPM.',
      icon: <Gauge className="w-5 h-5 text-status-warning" />,
      tag: 'Slip Imbalance',
      color: 'border-status-warning/40 hover:border-status-warning',
    },
    {
      id: 'SENSOR_DROPOUT',
      title: 'Telemetry Bus Dropouts',
      desc: 'Simulates noisy industrial electromagnetic interference causing intermittent packet loss (35% drop rate).',
      icon: <WifiOff className="w-5 h-5 text-text-subtle" />,
      tag: 'Data Integrity Test',
      color: 'border-surface-panelBorder hover:border-text-subtle',
    },
    {
      id: 'DISCONNECTED',
      title: 'Emergency Power Cutoff',
      desc: 'Simulates main circuit breaker trip. Rotor spins down to 0 RPM, current drops to 0A, cooling down to ambient.',
      icon: <Zap className="w-5 h-5 text-status-critical" />,
      tag: 'Offline State',
      color: 'border-status-critical/40 hover:border-status-critical',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-surface-panelBorder pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-signal-orange uppercase tracking-wider font-semibold">
              HARDWARE-IN-THE-LOOP SIMULATION ENGINE
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-deepBrown border border-signal-orange/40 text-signal-orange">
              Physics Model
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white pt-1">
            Fault Scenario Laboratory
          </h1>
          <p className="text-xs text-text-muted pt-1">
            Inject repeatable industrial failure scenarios into the motor physics simulation to test real-time digital twin state reactions and AI alarm triggers.
          </p>
        </div>

        {/* Master Controls */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <button
            onClick={() => handleAction('reset', 'NORMAL')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-card hover:bg-surface-hover border border-surface-panelBorder text-text-muted hover:text-white transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Normal</span>
          </button>

          <button
            onClick={() => handleAction(status?.paused ? 'resume' : 'pause')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-card hover:bg-surface-hover border border-surface-panelBorder text-text-muted hover:text-white transition-all"
          >
            {status?.paused ? <Play className="w-3.5 h-3.5 text-status-normal" /> : <Pause className="w-3.5 h-3.5 text-status-warning" />}
            <span>{status?.paused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-lg bg-signal-orange/15 border border-signal-orange/40 text-signal-orange text-xs font-mono flex items-center gap-2">
          <Activity className="w-4 h-4 animate-spin" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Speed Multiplier & Live Engine Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Speed Factor Control */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-3">
            <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-signal-orange" />
              Simulation Speed Multiplier
            </h2>
            <span className="text-xs font-mono text-signal-orange font-bold">
              {speedFactor}x Rate
            </span>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="flex justify-between text-text-muted">
              <span>Time Scaling:</span>
              <span className="text-white">{speedFactor === 1.0 ? 'Real-Time (1 sec = 1 sec)' : `${speedFactor}x Accelerated Dynamics`}</span>
            </div>
            <div className="grid grid-cols-4 gap-2 pt-1">
              {[0.5, 1.0, 2.0, 5.0].map(s => (
                <button
                  key={s}
                  onClick={() => handleAction('start', undefined, s)}
                  className={`py-2 rounded text-center transition-all ${
                    speedFactor === s
                      ? 'bg-signal-orange text-white font-bold'
                      : 'bg-surface-panel text-text-muted hover:text-white border border-surface-panelBorder'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Simulation Response Telemetry (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-3">
            <div>
              <h2 className="text-sm font-bold font-display text-white">
                Active Scenario Telemetry Output
              </h2>
              <div className="text-[11px] font-mono text-text-subtle">
                Current Scenario: <strong className="text-signal-orange">{activeScenario}</strong>
              </div>
            </div>
            <span className="flex items-center gap-1.5 text-xs font-mono text-status-normal">
              <span className="w-2 h-2 rounded-full bg-status-normal animate-pulse" />
              Engine Stepping
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
            <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div className="text-[10px] text-text-subtle">TEMPERATURE</div>
              <div className={`text-lg font-bold pt-1 ${
                (telemetry?.temperature ?? 58) > 90 ? 'text-status-critical' : 'text-white'
              }`}>
                {telemetry?.temperature.toFixed(1) ?? '58.2'} °C
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div className="text-[10px] text-text-subtle">VIBRATION RMS</div>
              <div className={`text-lg font-bold pt-1 ${
                (telemetry?.vibration_rms ?? 1.1) > 4.5 ? 'text-status-critical' : (telemetry?.vibration_rms ?? 1.1) > 2.8 ? 'text-status-warning' : 'text-white'
              }`}>
                {telemetry?.vibration_rms.toFixed(2) ?? '1.15'} mm/s
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div className="text-[10px] text-text-subtle">ROTOR SPEED</div>
              <div className="text-lg font-bold text-white pt-1">
                {telemetry?.rpm ?? 1468} RPM
              </div>
            </div>

            <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
              <div className="text-[10px] text-text-subtle">CURRENT LOAD</div>
              <div className="text-lg font-bold text-white pt-1">
                {telemetry?.current_load.toFixed(2) ?? '10.40'} A
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Preset Scenario Cards */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold font-display text-white">
          Scenario Injector Library
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scenarios.map(sc => {
            const isActive = activeScenario === sc.id;
            return (
              <div
                key={sc.id}
                onClick={() => handleAction('start', sc.id)}
                className={`p-5 rounded-xl bg-surface-card border transition-all cursor-pointer space-y-3 industrial-panel-hover ${sc.color} ${
                  isActive ? 'ring-2 ring-signal-orange bg-surface-deepBrown/30' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-surface-panel">
                      {sc.icon}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold font-display text-white">{sc.title}</h3>
                      <span className="text-[10px] font-mono text-signal-orange">{sc.tag}</span>
                    </div>
                  </div>
                  {isActive && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-signal-orange text-white font-bold">
                      ACTIVE
                    </span>
                  )}
                </div>

                <p className="text-xs text-text-muted leading-relaxed">
                  {sc.desc}
                </p>

                <div className="pt-2 border-t border-surface-panelBorder flex justify-between items-center text-[11px] font-mono">
                  <span className="text-text-subtle">Click to Inject</span>
                  <span className="text-signal-orange font-semibold flex items-center gap-1">
                    Execute &rarr;
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SimulationLab;
