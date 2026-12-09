import React from 'react';
import { 
  Activity, Cpu, Box, Radio, BrainCircuit, Sliders, 
  FileText, ShieldCheck, Settings, Bell, Server, Zap
} from 'lucide-react';

export type PageId = 
  | 'landing' 
  | 'dashboard' 
  | 'twin-studio' 
  | 'live-monitoring' 
  | 'ai-insights' 
  | 'simulation-lab' 
  | 'analytics-reports' 
  | 'device-mgmt' 
  | 'settings';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  backendOnline: boolean;
  hardwareMode: boolean;
  onToggleHardwareMode: () => void;
  activeAlertsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  backendOnline,
  hardwareMode,
  onToggleHardwareMode,
  activeAlertsCount,
}) => {
  const navItems: { id: PageId; label: string; icon: React.ReactNode }[] = [
    { id: 'landing', label: 'Platform Intro', icon: <Cpu className="w-4 h-4" /> },
    { id: 'dashboard', label: 'Dashboard', icon: <Activity className="w-4 h-4" /> },
    { id: 'twin-studio', label: '3D Twin Studio', icon: <Box className="w-4 h-4" /> },
    { id: 'live-monitoring', label: 'Live Monitoring', icon: <Radio className="w-4 h-4" /> },
    { id: 'ai-insights', label: 'AI Insights', icon: <BrainCircuit className="w-4 h-4" /> },
    { id: 'simulation-lab', label: 'Sim Lab', icon: <Sliders className="w-4 h-4" /> },
    { id: 'analytics-reports', label: 'Reports', icon: <FileText className="w-4 h-4" /> },
    { id: 'device-mgmt', label: 'IoT Gateway', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'settings', label: 'System Info', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-surface-nearBlack/90 backdrop-blur-md border-b border-surface-panelBorder px-4 lg:px-8 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Brand & Title */}
        <div 
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-3 cursor-pointer group flex-shrink-0"
        >
          <div className="w-9 h-9 rounded-lg bg-surface-deepBrown border border-signal-orange/60 flex items-center justify-center text-signal-orange shadow-glow-orange group-hover:border-signal-orange transition-all">
            <Zap className="w-5 h-5 fill-signal-orange" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base tracking-wide text-text-primary group-hover:text-signal-orange transition-colors">
                DIGITAL TWIN
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-signal-orange/20 text-signal-orange border border-signal-orange/40 font-semibold">
                ECE-AI
              </span>
            </div>
            <div className="text-[10px] font-mono text-text-subtle">
              Industrial Motor Intelligence Platform
            </div>
          </div>
        </div>

        {/* Navigation Items (Scrollable horizontally on medium screens) */}
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto py-1 scrollbar-none">
          {navItems.map((item) => {
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-signal-orange text-white font-semibold shadow-glow-orange'
                    : 'text-text-muted hover:text-white hover:bg-surface-hover'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Status Controls */}
        <div className="flex items-center gap-3">
          {/* Mode Switcher: Simulation vs Hardware */}
          <div className="flex items-center bg-surface-card border border-surface-panelBorder p-0.5 rounded-lg text-xs font-mono">
            <button
              onClick={() => { if (hardwareMode) onToggleHardwareMode(); }}
              className={`px-2.5 py-1 rounded text-[11px] transition-all ${
                !hardwareMode
                  ? 'bg-signal-orange text-white font-semibold'
                  : 'text-text-muted hover:text-white'
              }`}
            >
              Sim Mode
            </button>
            <button
              onClick={() => { if (!hardwareMode) onToggleHardwareMode(); }}
              className={`px-2.5 py-1 rounded text-[11px] transition-all flex items-center gap-1 ${
                hardwareMode
                  ? 'bg-status-info text-black font-semibold'
                  : 'text-text-muted hover:text-white'
              }`}
            >
              <Radio className="w-3 h-3" />
              ESP32 IoT
            </button>
          </div>

          {/* Backend Status indicator */}
          <div 
            title={backendOnline ? 'Connected to FastAPI (http://localhost:8000)' : 'Running Standalone Physics Engine'}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-panel border border-surface-panelBorder text-[11px] font-mono"
          >
            <Server className="w-3 h-3 text-text-subtle" />
            <span className={`w-1.5 h-1.5 rounded-full ${backendOnline ? 'bg-status-normal animate-pulse' : 'bg-status-warning'}`} />
            <span className="text-text-muted">{backendOnline ? 'FastAPI' : 'Local Sim'}</span>
          </div>

          {/* Alerts Badge Button */}
          <button
            onClick={() => onNavigate('dashboard')}
            className="relative p-2 rounded-lg bg-surface-card border border-surface-panelBorder text-text-muted hover:text-white transition-colors"
            title="Active System Alerts"
          >
            <Bell className="w-4 h-4" />
            {activeAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-status-critical text-[10px] font-bold text-white flex items-center justify-center animate-pulse">
                {activeAlertsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile nav drawer / tabs row */}
      <div className="flex md:hidden items-center gap-1 overflow-x-auto pt-2 pb-1 scrollbar-none border-t border-surface-panelBorder mt-2">
        {navItems.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                isActive
                  ? 'bg-signal-orange text-white font-semibold'
                  : 'text-text-muted hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};

export default Navbar;
