import React from 'react';
import { Antigravity } from '../components/react-bits/Antigravity';
import { DriftWall } from '../components/react-bits/DriftWall';
import { AccordionGallery } from '../components/react-bits/AccordionGallery';
import { PageId } from '../components/layout/Navbar';
import { 
  ArrowRight, Activity, Cpu, ShieldCheck, Box, 
  Terminal, CheckCircle, Database, Layers, Radio
} from 'lucide-react';

interface LandingPageProps {
  onNavigate: (page: PageId) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  // DriftWall showcase items with technical industrial assets
  const driftItems = [
    {
      image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=600&q=80',
      title: 'Stator Winding Core',
    },
    {
      image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
      title: 'Rotor Dynamic Balance',
    },
    {
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80',
      title: 'ESP32 IoT Controller',
    },
    {
      image: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?auto=format&fit=crop&w=600&q=80',
      title: 'Piezoelectric Accelerometer',
    },
    {
      image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=80',
      title: 'Thermal Infrared Imaging',
    },
    {
      image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=600&q=80',
      title: 'Three-Phase Drive VFD',
    },
    {
      image: 'https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?auto=format&fit=crop&w=600&q=80',
      title: 'Deep Groove Ball Bearing',
    },
    {
      image: 'https://images.unsplash.com/photo-1581092334651-ddf26d9a09d0?auto=format&fit=crop&w=600&q=80',
      title: 'ISO 10816 Vibration Waveform',
    },
    {
      image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80',
      title: 'Isolation Forest AI Matrix',
    },
    {
      image: 'https://images.unsplash.com/photo-1581092162384-8987c1d64718?auto=format&fit=crop&w=600&q=80',
      title: 'Industrial Substation Testbed',
    },
  ];

  // AccordionGallery use-case & technology pillars
  const galleryItems = [
    {
      image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=900&q=80',
      label: '3D Virtual Motor Kinematics',
      alt: 'Three.js 3D induction motor digital twin',
    },
    {
      image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80',
      label: 'Real-Time Edge Telemetry',
      alt: 'Sensor stream from ESP32 gateway',
    },
    {
      image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=900&q=80',
      label: 'Dual AI Anomaly Detection',
      alt: 'Isolation Forest & Random Forest fault diagnosis',
    },
    {
      image: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?auto=format&fit=crop&w=900&q=80',
      label: 'ISO 10816 Vibration Analysis',
      alt: 'Vibration velocity and acceleration health evaluation',
    },
    {
      image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=80',
      label: 'Hardware-in-the-Loop Simulation',
      alt: 'Thermal inertia and failure scenario injector',
    },
  ];

  return (
    <div className="min-h-screen bg-surface-nearBlack text-text-primary selection:bg-signal-orange selection:text-white">
      
      {/* 1. HERO SECTION WITH REACT BITS ANTIGRAVITY PARTICLE CANVAS */}
      <section className="relative w-full min-h-[92vh] flex items-center justify-center overflow-hidden border-b border-surface-panelBorder">
        {/* Antigravity background particle effect */}
        <div className="absolute inset-0 z-0">
          <Antigravity
            colors={['#FF6D29', '#BABABA', '#FFFFFF']}
            count={1400}
            magnetRadius={9}
            ringRadius={7}
            particleSize={0.9}
            autoAnimate={true}
            opacity={0.85}
          />
        </div>

        {/* Subtle radial dark overlay for maximum text contrast */}
        <div className="absolute inset-0 bg-radial-vignette pointer-events-none z-[1]" 
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(22, 19, 22, 0.4) 0%, rgba(22, 19, 22, 0.88) 80%, #161316 100%)'
          }}
        />

        {/* Hero Content */}
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center space-y-6 pt-12">
          {/* ECE Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-deepBrown/80 border border-signal-orange/60 text-xs font-mono text-signal-orange shadow-glow-orange">
            <span className="w-2 h-2 rounded-full bg-signal-orange animate-ping" />
            <span>ECE FINAL YEAR CAPSTONE PROJECT &bull; INDUSTRIAL IoT & DIGITAL TWIN</span>
          </div>

          {/* Heading */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-display font-extrabold tracking-tight leading-[1.08] text-white">
            AI-POWERED <span className="text-signal-orange">DIGITAL TWIN</span>
            <br />
            INTELLIGENCE PLATFORM
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-text-muted leading-relaxed font-sans">
            Real-time virtual representation, physics-based thermal/vibration modeling, 
            and dual-engine Machine Learning predictive maintenance for industrial 3-phase electric motors.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              onClick={() => onNavigate('twin-studio')}
              className="flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-signal-orange hover:bg-signal-orangeHover text-white font-semibold text-sm transition-all shadow-glow-orange hover:scale-[1.02] active:scale-[0.98]"
            >
              <Box className="w-4 h-4" />
              <span>Launch 3D Twin Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-surface-card hover:bg-surface-hover border border-surface-panelBorder text-text-primary font-medium text-sm transition-all hover:border-signal-orange/50"
            >
              <Activity className="w-4 h-4 text-signal-orange" />
              <span>Open Fleet Dashboard</span>
            </button>

            <button
              onClick={() => onNavigate('simulation-lab')}
              className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-surface-card/60 hover:bg-surface-hover border border-surface-panelBorder text-text-muted hover:text-white font-mono text-xs transition-all"
            >
              <Terminal className="w-4 h-4 text-status-info" />
              <span>Fault Injector Lab</span>
            </button>
          </div>

          {/* Metric highlights bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto pt-8 border-t border-surface-panelBorder/70 text-left">
            <div className="p-3 rounded-lg bg-surface-card/70 border border-surface-panelBorder">
              <div className="text-[11px] font-mono text-text-subtle">DEMO SYSTEM</div>
              <div className="text-sm font-bold text-white font-display">Siemens 1LE1 7.5kW</div>
              <div className="text-[10px] text-signal-orange">3-Phase Induction Motor</div>
            </div>
            <div className="p-3 rounded-lg bg-surface-card/70 border border-surface-panelBorder">
              <div className="text-[11px] font-mono text-text-subtle">STANDARDS COMPLIANCE</div>
              <div className="text-sm font-bold text-white font-display">ISO 10816-3</div>
              <div className="text-[10px] text-status-normal">Vibration Severity Zones A-D</div>
            </div>
            <div className="p-3 rounded-lg bg-surface-card/70 border border-surface-panelBorder">
              <div className="text-[11px] font-mono text-text-subtle">AI ARCHITECTURE</div>
              <div className="text-sm font-bold text-white font-display">Isolation + Random Forest</div>
              <div className="text-[10px] text-signal-orange">98.2% Synthetic F1-Score</div>
            </div>
            <div className="p-3 rounded-lg bg-surface-card/70 border border-surface-panelBorder">
              <div className="text-[11px] font-mono text-text-subtle">EDGE TELEMETRY</div>
              <div className="text-sm font-bold text-white font-display">ESP32 MQTT / HTTP</div>
              <div className="text-[10px] text-status-info">Hardware Ready Architecture</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ACCORDION GALLERY — INTERACTIVE PROJECT PILLARS */}
      <section className="py-20 px-6 max-w-7xl mx-auto space-y-10 border-b border-surface-panelBorder">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-signal-orange">System Breakdown</div>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">
            Core Digital Twin Engineering Capabilities
          </h2>
          <p className="text-sm text-text-muted">
            Hover and click to explore each architectural pillar of the digital twin platform.
          </p>
        </div>

        {/* Official React Bits AccordionGallery */}
        <div className="w-full">
          <AccordionGallery
            items={galleryItems}
            defaultIndex={0}
            expandRatio={0.52}
            trigger="hover"
            height={460}
            gap={12}
            radius={16}
            duration={0.6}
            ease="power3.out"
            parallax={0.5}
            tilt={6}
            stagger={0.06}
            grayscale={true}
            showLabels={true}
            accentColor="#FF6D29"
            overlayColor="#161316"
            textColor="#FFFFFF"
          />
        </div>
      </section>

      {/* 3. DRIFTWALL — IMMERSIVE VISUAL SHOWCASE */}
      <section className="py-20 px-6 max-w-7xl mx-auto space-y-10 border-b border-surface-panelBorder">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <div className="text-xs font-mono uppercase tracking-widest text-signal-orange">
              Visual Laboratory &amp; Field Assets
            </div>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">
              Endless Perspective DriftWall
            </h2>
            <p className="text-sm text-text-muted">
              Live hardware testbeds, sensor instrumentation, rotor dynamics, and industrial telemetry visual stream.
            </p>
          </div>
          <button
            onClick={() => onNavigate('twin-studio')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-surface-panel border border-signal-orange/40 text-xs font-mono text-signal-orange hover:bg-signal-orange hover:text-white transition-all"
          >
            <span>Interactive 3D Inspector</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Official React Bits DriftWall */}
        <div className="w-full h-[540px] rounded-2xl overflow-hidden border border-surface-panelBorder bg-surface-card shadow-panel">
          <DriftWall
            items={driftItems}
            columns={5}
            tileWidth={200}
            tileHeight={132}
            gap={18}
            tilt={16}
            turn={-14}
            perspective={1200}
            depth={120}
            speed={38}
            direction="up"
            variance={0.45}
            parallax={0.6}
            lift={64}
            fade={0.6}
            dim={0.55}
            overlayColor="#161316"
          />
        </div>
      </section>

      {/* 4. SYSTEM WORKFLOW & ARCHITECTURE CARDS */}
      <section className="py-20 px-6 max-w-7xl mx-auto space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-signal-orange">Data Flow Pipeline</div>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">
            From Physical Vibration to Predictive Virtual State
          </h2>
          <p className="text-sm text-text-muted">
            The synchronized digital twin loop operates continuously across three integrated tiers.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Step 1 */}
          <div className="p-6 rounded-xl bg-surface-card border border-surface-panelBorder space-y-4 industrial-panel-hover">
            <div className="w-10 h-10 rounded-lg bg-surface-deepBrown flex items-center justify-center text-signal-orange font-bold font-mono">
              01
            </div>
            <h3 className="text-lg font-bold text-white font-display flex items-center gap-2">
              <Radio className="w-4 h-4 text-signal-orange" />
              Sensor Ingestion Tier
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Instrumentation with DS18B20 digital temperature sensors, MPU-6050 3-axis accelerometer for ISO 10816 velocity RMS, and optical RPM encoders. 
              Sampled at 100 Hz and transmitted via ESP32 WiFi MQTT/HTTP.
            </p>
            <div className="text-[11px] font-mono text-text-subtle pt-2 border-t border-surface-panelBorder">
              Protocol: MQTT / REST JSON Telemetry
            </div>
          </div>

          {/* Step 2 */}
          <div className="p-6 rounded-xl bg-surface-card border border-surface-panelBorder space-y-4 industrial-panel-hover">
            <div className="w-10 h-10 rounded-lg bg-surface-deepBrown flex items-center justify-center text-signal-orange font-bold font-mono">
              02
            </div>
            <h3 className="text-lg font-bold text-white font-display flex items-center gap-2">
              <Database className="w-4 h-4 text-signal-orange" />
              FastAPI & Physics Core
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Processes telemetry stream against analytical physical reference models. Calculates thermal inertia, slip factor, 
              expected vs observed metric deltas, and stores indexed time series in SQLite/PostgreSQL.
            </p>
            <div className="text-[11px] font-mono text-text-subtle pt-2 border-t border-surface-panelBorder">
              Engine: Python 3.10 + SQLAlchemy + NumPy
            </div>
          </div>

          {/* Step 3 */}
          <div className="p-6 rounded-xl bg-surface-card border border-surface-panelBorder space-y-4 industrial-panel-hover">
            <div className="w-10 h-10 rounded-lg bg-surface-deepBrown flex items-center justify-center text-signal-orange font-bold font-mono">
              03
            </div>
            <h3 className="text-lg font-bold text-white font-display flex items-center gap-2">
              <Layers className="w-4 h-4 text-signal-orange" />
              3D Twin & AI Diagnostics
            </h3>
            <p className="text-xs text-text-muted leading-relaxed">
              Three.js model renders dynamic rotor angular velocity, casing thermal gradient, and micro-displacement vibration oscillation. 
              Dual AI model performs unsupervised Isolation Forest anomaly scoring and 5-class fault classification.
            </p>
            <div className="text-[11px] font-mono text-text-subtle pt-2 border-t border-surface-panelBorder">
              ML: Scikit-learn Random Forest + Three.js WebGL
            </div>
          </div>
        </div>

        {/* CTA Footer banner */}
        <div className="p-8 rounded-2xl bg-gradient-to-r from-surface-card via-surface-deepBrown/40 to-surface-card border border-signal-orange/40 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-xl font-bold font-display text-white">
              Ready to inspect the live motor Digital Twin?
            </h3>
            <p className="text-xs text-text-muted">
              Explore live telemetry graphs, inject failure scenarios, and test AI predictive maintenance diagnostics.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => onNavigate('dashboard')}
              className="px-5 py-2.5 rounded-xl bg-signal-orange hover:bg-signal-orangeHover text-white text-xs font-semibold font-mono flex items-center gap-2 shadow-glow-orange"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-panelBorder py-8 px-6 text-center text-xs font-mono text-text-subtle space-y-2">
        <div>DIGITAL TWIN INTELLIGENCE PLATFORM &bull; ELECTRONICS AND COMMUNICATION ENGINEERING</div>
        <div className="text-text-muted">Academic Final Year Project Demonstration &bull; Powered by Three.js, React Bits, FastAPI &amp; Scikit-learn</div>
      </footer>
    </div>
  );
};

export default LandingPage;
