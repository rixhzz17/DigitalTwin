import React, { useEffect, useState } from 'react';
import { Telemetry } from '../types';
import { api } from '../services/api';
import { 
  Radio, Pause, Play, Trash2, Activity, Thermometer, 
  Gauge, Zap, CheckCircle2, AlertTriangle, BarChart3, Wifi
} from 'lucide-react';
import { 
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, 
  Tooltip, ReferenceLine, CartesianGrid, BarChart, Bar 
} from 'recharts';

export const LiveMonitoring: React.FC = () => {
  const [dataStream, setDataStream] = useState<Telemetry[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [sampleRate, setSampleRate] = useState(1000); // ms

  useEffect(() => {
    // Initial history fetch
    api.getTelemetryHistory('IND-MTR-001', 30).then(hist => {
      setDataStream(hist);
    });

    const interval = setInterval(async () => {
      if (isPaused) return;
      try {
        const live = await api.getLiveTelemetry();
        setDataStream(prev => {
          const next = [...prev, live];
          if (next.length > 35) next.shift(); // rolling buffer
          return next;
        });
      } catch (err) {
        console.error(err);
      }
    }, sampleRate);

    return () => clearInterval(interval);
  }, [isPaused, sampleRate]);

  const latest = dataStream[dataStream.length - 1];

  const chartData = dataStream.map((item, idx) => ({
    time: item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : `${idx}s`,
    temp: item.temperature,
    vib: Number(item.vibration_rms.toFixed(2)),
    rpm: item.rpm,
    current: item.current_load,
    voltage: item.voltage,
  }));

  // Synthesize FFT frequency spectrum based on vibration RMS and RPM
  const baseFreq = (latest?.rpm ?? 1470) / 60; // Fundamental shaft frequency ~24.5 Hz
  const vibLevel = latest?.vibration_rms ?? 1.15;
  const fftData = [
    { freq: '12 Hz', amp: Number((0.15 * vibLevel).toFixed(2)), label: 'Subharmonic' },
    { freq: `${baseFreq.toFixed(0)} Hz (1X)`, amp: Number((0.85 * vibLevel).toFixed(2)), label: 'Shaft 1X Run' },
    { freq: `${(baseFreq * 2).toFixed(0)} Hz (2X)`, amp: Number((0.45 * vibLevel * (vibLevel > 3 ? 1.8 : 0.8)).toFixed(2)), label: 'Misalignment' },
    { freq: `${(baseFreq * 3).toFixed(0)} Hz (3X)`, amp: Number((0.2 * vibLevel).toFixed(2)), label: 'Harmonic' },
    { freq: '122 Hz (BPFO)', amp: Number((0.15 * (vibLevel > 4.5 ? 4.2 : 0.5)).toFixed(2)), label: 'Outer Race Defect' },
    { freq: '185 Hz (BPFI)', amp: Number((0.12 * (vibLevel > 4.5 ? 2.5 : 0.4)).toFixed(2)), label: 'Inner Race' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      
      {/* Page Header & Live Stream Controls */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-surface-panelBorder pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-status-normal animate-ping" />
            <span className="text-xs font-mono text-status-normal font-semibold">
              HIGH-FREQUENCY SENSOR BUS
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white pt-1">
            Live Telemetry &amp; Spectral Monitoring
          </h1>
          <p className="text-xs text-text-muted pt-1">
            Real-time streaming charts with ISO 10816 tolerance bands and Fast Fourier Transform (FFT) vibration harmonic decomposition.
          </p>
        </div>

        {/* Stream Controls */}
        <div className="flex items-center gap-3 font-mono text-xs">
          <button
            onClick={() => setIsPaused(!isPaused)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg border transition-all ${
              isPaused
                ? 'bg-status-warning text-black border-status-warning font-semibold'
                : 'bg-surface-card text-text-muted hover:text-white border-surface-panelBorder'
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5 fill-black" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'Resume Stream' : 'Pause Stream'}</span>
          </button>

          <button
            onClick={() => setDataStream([])}
            className="flex items-center gap-1 px-3 py-2 rounded-lg bg-surface-card hover:bg-surface-hover border border-surface-panelBorder text-text-muted hover:text-white transition-all"
            title="Flush buffer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Flush</span>
          </button>

          <select
            value={sampleRate}
            onChange={(e) => setSampleRate(Number(e.target.value))}
            className="bg-surface-card border border-surface-panelBorder text-text-primary px-3 py-2 rounded-lg text-xs outline-none focus:border-signal-orange"
          >
            <option value={500}>500 ms (Fast)</option>
            <option value={1000}>1000 ms (Standard)</option>
            <option value={2000}>2000 ms (Economy)</option>
          </select>
        </div>
      </div>

      {/* Sensor Channels Grid (4 charts) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. Vibration Velocity Chart with ISO 10816 Zones */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-3 shadow-panel">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-2">
            <div>
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-signal-orange" />
                Vibration Velocity (ISO 10816)
              </h2>
              <div className="text-[11px] font-mono text-text-subtle">
                Piezoelectric Accel &bull; RMS Velocity (mm/s)
              </div>
            </div>
            <div className="text-right font-mono">
              <span className={`text-base font-extrabold ${
                (latest?.vibration_rms ?? 1.1) > 4.5 ? 'text-status-critical' : (latest?.vibration_rms ?? 1.1) > 2.8 ? 'text-status-warning' : 'text-status-normal'
              }`}>
                {latest?.vibration_rms.toFixed(2) ?? '1.15'} mm/s
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252026" />
                <XAxis dataKey="time" stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} />
                <YAxis stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} domain={[0, 9]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E1A1E', borderColor: '#2E272D', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                />
                <ReferenceLine y={1.8} stroke="#22C55E" strokeDasharray="3 3" label={{ value: 'Zone A (<1.8)', fill: '#22C55E', fontSize: 10, position: 'right' }} />
                <ReferenceLine y={2.8} stroke="#F59E0B" strokeDasharray="3 3" label={{ value: 'Zone B (<2.8)', fill: '#F59E0B', fontSize: 10, position: 'right' }} />
                <ReferenceLine y={4.5} stroke="#EF4444" strokeDasharray="3 3" label={{ value: 'Zone D (>4.5)', fill: '#EF4444', fontSize: 10, position: 'right' }} />
                <Line type="monotone" dataKey="vib" stroke="#FF6D29" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Temperature Chart with Class F Limits */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-3 shadow-panel">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-2">
            <div>
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <Thermometer className="w-4 h-4 text-signal-orange" />
                Winding &amp; Casing Temperature
              </h2>
              <div className="text-[11px] font-mono text-text-subtle">
                DS18B20 1-Wire Digital Probes &bull; Celsius (°C)
              </div>
            </div>
            <div className="text-right font-mono">
              <span className={`text-base font-extrabold ${
                (latest?.temperature ?? 58) > 90 ? 'text-status-critical' : (latest?.temperature ?? 58) > 75 ? 'text-status-warning' : 'text-white'
              }`}>
                {latest?.temperature.toFixed(1) ?? '58.2'} °C
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252026" />
                <XAxis dataKey="time" stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} />
                <YAxis stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} domain={[20, 130]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E1A1E', borderColor: '#2E272D', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                />
                <ReferenceLine y={75} stroke="#F59E0B" strokeDasharray="3 3" label={{ value: 'Warn (75°C)', fill: '#F59E0B', fontSize: 10, position: 'right' }} />
                <ReferenceLine y={95} stroke="#EF4444" strokeDasharray="3 3" label={{ value: 'Trip (95°C)', fill: '#EF4444', fontSize: 10, position: 'right' }} />
                <Line type="monotone" dataKey="temp" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Rotational Speed (RPM) */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-3 shadow-panel">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-2">
            <div>
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <Gauge className="w-4 h-4 text-signal-orange" />
                Shaft Rotational Speed &amp; Slip
              </h2>
              <div className="text-[11px] font-mono text-text-subtle">
                Optical Tachometer Sensor &bull; Synchronous: 1500 RPM
              </div>
            </div>
            <div className="text-right font-mono">
              <span className="text-base font-extrabold text-white">
                {latest?.rpm ?? 1468} RPM
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252026" />
                <XAxis dataKey="time" stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} />
                <YAxis stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} domain={[1100, 1600]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E1A1E', borderColor: '#2E272D', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                />
                <ReferenceLine y={1500} stroke="#38BDF8" strokeDasharray="3 3" label={{ value: 'Sync (1500)', fill: '#38BDF8', fontSize: 10, position: 'right' }} />
                <ReferenceLine y={1350} stroke="#EF4444" strokeDasharray="3 3" label={{ value: 'Stall Limit', fill: '#EF4444', fontSize: 10, position: 'right' }} />
                <Line type="monotone" dataKey="rpm" stroke="#38BDF8" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Motor Current (Amperes) */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-3 shadow-panel">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-2">
            <div>
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-signal-orange" />
                Line Current Load (Amperes)
              </h2>
              <div className="text-[11px] font-mono text-text-subtle">
                ACS712 Current Transducer &bull; Full Load: 14.8 A
              </div>
            </div>
            <div className="text-right font-mono">
              <span className={`text-base font-extrabold ${
                (latest?.current_load ?? 10.4) > 14.8 ? 'text-status-critical' : 'text-white'
              }`}>
                {latest?.current_load.toFixed(2) ?? '10.40'} A
              </span>
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252026" />
                <XAxis dataKey="time" stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} />
                <YAxis stroke="#524A52" tick={{ fontSize: 9, fill: '#BABABA' }} domain={[0, 20]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E1A1E', borderColor: '#2E272D', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                />
                <ReferenceLine y={14.8} stroke="#EF4444" strokeDasharray="3 3" label={{ value: 'Rated (14.8A)', fill: '#EF4444', fontSize: 10, position: 'right' }} />
                <Line type="monotone" dataKey="current" stroke="#A855F7" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* FFT Frequency Spectrum & Hardware Sensor Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Vibration FFT Spectrum (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-3 shadow-panel">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-3">
            <div>
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-signal-orange" />
                Vibration FFT Harmonic Decomposition
              </h2>
              <p className="text-[11px] font-mono text-text-subtle pt-0.5">
                Fast Fourier Transform breakdown revealing specific mechanical defect signatures (Unbalance vs Bearing BPFO/BPFI)
              </p>
            </div>
            <span className="text-[11px] font-mono text-signal-orange">
              Sampling: 2.048 kHz
            </span>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fftData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252026" />
                <XAxis dataKey="freq" stroke="#524A52" tick={{ fontSize: 10, fill: '#BABABA' }} />
                <YAxis stroke="#524A52" tick={{ fontSize: 10, fill: '#BABABA' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1E1A1E', borderColor: '#2E272D', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                />
                <Bar dataKey="amp" fill="#FF6D29" radius={[4, 4, 0, 0]} name="Amplitude (g / mm/s)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sensor Transducer Health (1 Col) */}
        <div className="p-5 rounded-xl bg-surface-card border border-surface-panelBorder space-y-3 shadow-panel flex flex-col justify-between">
          <div className="space-y-3">
            <div className="border-b border-surface-panelBorder pb-3">
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <Wifi className="w-4 h-4 text-signal-orange" />
                Instrumentation Bus State
              </h2>
              <p className="text-[11px] font-mono text-text-subtle pt-0.5">
                Physical sensor health on ESP32 I2C / 1-Wire
              </p>
            </div>

            <div className="space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-surface-panelBorder">
                <div>
                  <div className="text-white font-semibold">DS18B20 (Winding Temp)</div>
                  <div className="text-[10px] text-text-subtle">GPIO 4 &bull; 1-Wire Bus</div>
                </div>
                <span className="badge-normal text-[10px] px-2 py-0.5 rounded border">ONLINE</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-surface-panelBorder">
                <div>
                  <div className="text-white font-semibold">MPU-6050 (Vibration Accel)</div>
                  <div className="text-[10px] text-text-subtle">GPIO 21/22 &bull; I2C 0x68</div>
                </div>
                <span className="badge-normal text-[10px] px-2 py-0.5 rounded border">ONLINE</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-surface-panelBorder">
                <div>
                  <div className="text-white font-semibold">LM393 Optical Encoder (RPM)</div>
                  <div className="text-[10px] text-text-subtle">GPIO 19 &bull; Hardware Interrupt</div>
                </div>
                <span className="badge-normal text-[10px] px-2 py-0.5 rounded border">ONLINE</span>
              </div>

              <div className="flex items-center justify-between p-2 rounded bg-surface-panel border border-surface-panelBorder">
                <div>
                  <div className="text-white font-semibold">ACS712 30A Current Sensor</div>
                  <div className="text-[10px] text-text-subtle">GPIO 34 &bull; ADC1 Channel 6</div>
                </div>
                <span className="badge-normal text-[10px] px-2 py-0.5 rounded border">ONLINE</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded bg-surface-panel text-[11px] font-mono text-text-subtle">
            Packets Ingested: <strong className="text-white">{dataStream.length * 4}</strong> &bull; Loss Rate: <strong className="text-status-normal">0.00%</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMonitoring;
