import React, { useEffect, useState } from 'react';
import { Telemetry, DigitalTwinState, Alert } from '../types';
import { api } from '../services/api';
import { PageId } from '../components/layout/Navbar';
import { 
  Activity, Thermometer, Gauge, Zap, AlertTriangle, 
  CheckCircle, ArrowUpRight, Radio, RefreshCw, Cpu, Layers, Play
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

interface OverviewDashboardProps {
  onNavigate: (page: PageId) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ onNavigate }) => {
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);
  const [twinState, setTwinState] = useState<DigitalTwinState | null>(null);
  const [history, setHistory] = useState<Telemetry[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [live, state, hist, alertList] = await Promise.all([
        api.getLiveTelemetry(),
        api.getTwinState(),
        api.getTelemetryHistory('IND-MTR-001', 30),
        api.getAlerts()
      ]);
      setTelemetry(live);
      setTwinState(state);
      setHistory(hist);
      setAlerts(alertList);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 1200);
    return () => clearInterval(interval);
  }, []);

  const handleAckAlert = async (id: number) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  };

  const chartData = history.map((item, idx) => ({
    time: item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : `${idx}s`,
    temp: item.temperature,
    vib: Number(item.vibration_rms.toFixed(2)),
    rpm: item.rpm,
    current: item.current_load,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner: Equipment Header & Overall Status */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 rounded-2xl bg-surface-card border border-surface-panelBorder shadow-panel">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-surface-deepBrown border border-signal-orange/60 flex items-center justify-center text-signal-orange shadow-glow-orange flex-shrink-0">
            <Cpu className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold font-display text-white">
                {twinState?.name || 'Siemens 1LE1 7.5kW Industrial Induction Motor'}
              </h1>
              <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded border ${
                twinState?.status === 'critical'
                  ? 'badge-critical'
                  : twinState?.status === 'warning'
                  ? 'badge-warning'
                  : 'badge-normal'
              }`}>
                {(twinState?.status || 'NORMAL').toUpperCase()}
              </span>
            </div>
            <div className="text-xs font-mono text-text-subtle pt-1 flex flex-wrap gap-x-4 gap-y-1">
              <span>Device ID: <strong className="text-text-muted">IND-MTR-001</strong></span>
              <span>Class: <strong className="text-text-muted">3-Phase 4-Pole (415V/50Hz)</strong></span>
              <span>Testbed: <strong className="text-text-muted">Bay 4 Hardware Rack</strong></span>
              <span>Data Stream: <strong className="text-signal-orange">{telemetry?.is_simulated ? 'Physics Simulator' : 'ESP32 Hardware'}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('twin-studio')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-signal-orange hover:bg-signal-orangeHover text-white text-xs font-semibold font-mono transition-all shadow-glow-orange"
          >
            <Layers className="w-4 h-4" />
            <span>Open 3D Studio</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('simulation-lab')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-panel hover:bg-surface-hover border border-surface-panelBorder text-text-muted hover:text-white text-xs font-mono transition-all"
          >
            <Play className="w-3.5 h-3.5 text-signal-orange" />
            <span>Inject Fault</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Health Index */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-2 industrial-panel-hover">
          <div className="flex items-center justify-between text-text-subtle text-xs font-mono">
            <span>HEALTH INDEX</span>
            <Activity className="w-4 h-4 text-signal-orange" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-display text-white">
              {twinState?.health_index ?? 98.4}%
            </span>
            <span className="text-[11px] font-mono text-text-muted">RUL: 1,420 hrs</span>
          </div>
          <div className="w-full bg-surface-panel rounded-full h-2 overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ${
                (twinState?.health_index ?? 98) > 80 ? 'bg-status-normal' : (twinState?.health_index ?? 98) > 50 ? 'bg-status-warning' : 'bg-status-critical'
              }`}
              style={{ width: `${twinState?.health_index ?? 98}%` }}
            />
          </div>
          <div className="text-[10px] font-mono text-text-subtle pt-1">
            Status: {twinState?.vibration_severity_iso10816 ?? 'ISO 10816 Zone A'}
          </div>
        </div>

        {/* Card 2: Temperature */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-2 industrial-panel-hover">
          <div className="flex items-center justify-between text-text-subtle text-xs font-mono">
            <span>WINDING TEMPERATURE</span>
            <Thermometer className="w-4 h-4 text-signal-orange" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold font-display ${
              (telemetry?.temperature ?? 58) > 90 ? 'text-status-critical' : (telemetry?.temperature ?? 58) > 75 ? 'text-status-warning' : 'text-white'
            }`}>
              {telemetry?.temperature ?? 58.2} °C
            </span>
            <span className="text-[11px] font-mono text-text-subtle">
              Exp: {twinState?.expected.temperature ?? 58.0}°C
            </span>
          </div>
          <div className="w-full bg-surface-panel rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-signal-orange transition-all duration-500"
              style={{ width: `${Math.min(100, ((telemetry?.temperature ?? 58) / 120) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-text-subtle pt-1">
            <span>Delta: {(twinState?.delta?.temperature ?? 0) > 0 ? `+${twinState?.delta?.temperature}` : (twinState?.delta?.temperature ?? 0)} °C</span>
            <span>Limit: 130°C (Class F)</span>
          </div>
        </div>

        {/* Card 3: Vibration Velocity */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-2 industrial-panel-hover">
          <div className="flex items-center justify-between text-text-subtle text-xs font-mono">
            <span>VIBRATION RMS</span>
            <Activity className="w-4 h-4 text-signal-orange" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold font-display ${
              (telemetry?.vibration_rms ?? 1.1) > 4.5 ? 'text-status-critical' : (telemetry?.vibration_rms ?? 1.1) > 2.8 ? 'text-status-warning' : 'text-white'
            }`}>
              {telemetry?.vibration_rms.toFixed(2) ?? '1.15'} mm/s
            </span>
            <span className="text-[11px] font-mono text-text-subtle">ISO 10816</span>
          </div>
          <div className="w-full bg-surface-panel rounded-full h-2 overflow-hidden">
            <div 
              className={`h-full transition-all duration-500 ${
                (telemetry?.vibration_rms ?? 1.1) > 4.5 ? 'bg-status-critical' : (telemetry?.vibration_rms ?? 1.1) > 2.8 ? 'bg-status-warning' : 'bg-status-normal'
              }`}
              style={{ width: `${Math.min(100, ((telemetry?.vibration_rms ?? 1.15) / 8.0) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-text-subtle pt-1">
            <span>Class: {twinState?.vibration_severity_iso10816.split(':')[0] ?? 'Class 1'}</span>
            <span>Crit: &gt;4.5 mm/s</span>
          </div>
        </div>

        {/* Card 4: Rotational Speed & Load */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-2 industrial-panel-hover">
          <div className="flex items-center justify-between text-text-subtle text-xs font-mono">
            <span>ROTATIONAL SPEED</span>
            <Gauge className="w-4 h-4 text-signal-orange" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-display text-white">
              {telemetry?.rpm ?? 1468}
            </span>
            <span className="text-[11px] font-mono text-text-subtle">RPM</span>
          </div>
          <div className="w-full bg-surface-panel rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-status-info transition-all duration-500"
              style={{ width: `${Math.min(100, ((telemetry?.rpm ?? 1468) / 1600) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-text-subtle pt-1">
            <span>Current: {telemetry?.current_load ?? 10.4} A</span>
            <span>Slip: {(((1500 - (telemetry?.rpm ?? 1468)) / 1500) * 100).toFixed(1)}%</span>
          </div>
        </div>
      </div>

      {/* Main Charts & Telemetry Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend Area Chart (2 Cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-panelBorder pb-3">
            <div>
              <h2 className="text-base font-bold font-display text-white">
                Synchronized Virtual Telemetry Stream
              </h2>
              <p className="text-xs font-mono text-text-subtle">
                Continuous real-time sampling &bull; Temperature (°C) &amp; Vibration Velocity (mm/s &times; 10)
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="flex items-center gap-1.5 text-signal-orange">
                <span className="w-2.5 h-2.5 rounded-sm bg-signal-orange" /> Temp (°C)
              </span>
              <span className="flex items-center gap-1.5 text-status-info">
                <span className="w-2.5 h-2.5 rounded-sm bg-status-info" /> Vibration (&times;10)
              </span>
            </div>
          </div>

          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF6D29" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#FF6D29" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="vibGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#524A52" tick={{ fontSize: 10, fill: '#BABABA' }} />
                <YAxis stroke="#524A52" tick={{ fontSize: 10, fill: '#BABABA' }} domain={['dataMin - 10', 'dataMax + 10']} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E1A1E', borderColor: '#2E272D', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                  labelStyle={{ color: '#FF6D29' }}
                />
                <Area type="monotone" dataKey="temp" stroke="#FF6D29" strokeWidth={2} fillOpacity={1} fill="url(#tempGradient)" name="Temperature (°C)" />
                <Area type="monotone" dataKey="vib" stroke="#06B6D4" strokeWidth={2} fillOpacity={1} fill="url(#vibGradient)" name="Vibration (mm/s)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Alerts Panel (1 Col) */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-surface-panelBorder pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-signal-orange" />
                <h2 className="text-base font-bold font-display text-white">Event &amp; Alert Log</h2>
              </div>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-panel border border-surface-panelBorder text-text-subtle">
                {alerts.filter(a => !a.acknowledged).length} Active
              </span>
            </div>

            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {alerts.length === 0 ? (
                <div className="text-center py-8 text-xs font-mono text-text-subtle">
                  <CheckCircle className="w-6 h-6 mx-auto mb-2 text-status-normal" />
                  No active alarms. Equipment operates within nominal limits.
                </div>
              ) : (
                alerts.slice(0, 5).map(alert => (
                  <div
                    key={alert.id}
                    className={`p-3 rounded-xl border text-xs font-mono transition-all ${
                      alert.acknowledged
                        ? 'bg-surface-panel/40 border-surface-panelBorder text-text-subtle'
                        : alert.severity === 'critical'
                        ? 'bg-status-critical/10 border-status-critical/40 text-red-200'
                        : 'bg-status-warning/10 border-status-warning/40 text-amber-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold">{alert.message}</div>
                      {!alert.acknowledged && (
                        <button
                          onClick={() => handleAckAlert(alert.id)}
                          className="px-2 py-0.5 rounded bg-surface-panel hover:bg-surface-hover border border-surface-panelBorder text-[10px] text-text-primary whitespace-nowrap"
                        >
                          Ack
                        </button>
                      )}
                    </div>
                    <div className="text-[10px] text-text-subtle pt-1 flex justify-between">
                      <span>Threshold: {alert.threshold}</span>
                      <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-surface-panelBorder flex justify-between text-xs font-mono">
            <button
              onClick={() => onNavigate('analytics-reports')}
              className="text-signal-orange hover:underline flex items-center gap-1"
            >
              <span>Export Full CSV Log</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewDashboard;
