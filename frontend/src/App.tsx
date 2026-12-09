import React, { useState, useEffect } from 'react';
import Navbar, { PageId } from './components/layout/Navbar';
import LandingPage from './pages/LandingPage';
import OverviewDashboard from './pages/OverviewDashboard';
import DigitalTwinStudio from './pages/DigitalTwinStudio';
import LiveMonitoring from './pages/LiveMonitoring';
import AIInsights from './pages/AIInsights';
import SimulationLab from './pages/SimulationLab';
import AnalyticsReports from './pages/AnalyticsReports';
import DeviceManagement from './pages/DeviceManagement';
import SettingsInfo from './pages/SettingsInfo';
import { api } from './services/api';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageId>(() => {
    const params = new URLSearchParams(window.location.search);
    const pageParam = params.get('page') as PageId;
    const validPages: PageId[] = ['landing', 'dashboard', 'twin-studio', 'live-monitoring', 'ai-insights', 'simulation-lab', 'analytics-reports', 'device-mgmt', 'settings'];
    return (pageParam && validPages.includes(pageParam)) ? pageParam : 'landing';
  });
  const [backendOnline, setBackendOnline] = useState(false);
  const [hardwareMode, setHardwareMode] = useState(false);
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);

  const handleNavigate = (page: PageId) => {
    setCurrentPage(page);
    const url = new URL(window.location.href);
    url.searchParams.set('page', page);
    window.history.pushState({}, '', url.toString());
  };

  useEffect(() => {
    const pollStatus = async () => {
      const isOnline = await api.checkHealth();
      setBackendOnline(isOnline);
      try {
        const alerts = await api.getAlerts();
        setActiveAlertsCount(alerts.filter(a => !a.acknowledged).length);
      } catch {
        // ignore
      }
    };

    pollStatus();
    const interval = setInterval(pollStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleHardware = async () => {
    const nextMode = !hardwareMode;
    setHardwareMode(nextMode);
    await api.toggleDeviceMode('IND-MTR-001', nextMode ? 'hardware' : 'simulation');
  };

  return (
    <div className="min-h-screen bg-surface-nearBlack text-text-primary font-sans flex flex-col">
      {/* Global Industrial Top Navigation */}
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        backendOnline={backendOnline}
        hardwareMode={hardwareMode}
        onToggleHardwareMode={handleToggleHardware}
        activeAlertsCount={activeAlertsCount}
      />

      {/* Main Page Content Router */}
      <main className="flex-1">
        {currentPage === 'landing' && <LandingPage onNavigate={handleNavigate} />}
        {currentPage === 'dashboard' && <OverviewDashboard onNavigate={handleNavigate} />}
        {currentPage === 'twin-studio' && <DigitalTwinStudio />}
        {currentPage === 'live-monitoring' && <LiveMonitoring />}
        {currentPage === 'ai-insights' && <AIInsights />}
        {currentPage === 'simulation-lab' && <SimulationLab />}
        {currentPage === 'analytics-reports' && <AnalyticsReports />}
        {currentPage === 'device-mgmt' && (
          <DeviceManagement 
            hardwareMode={hardwareMode} 
            onToggleHardwareMode={handleToggleHardware} 
          />
        )}
        {currentPage === 'settings' && <SettingsInfo backendOnline={backendOnline} />}
      </main>
    </div>
  );
};

export default App;
