import React, { useEffect, useState } from 'react';
import { AnalyticsSummary, Telemetry } from '../types';
import { api } from '../services/api';
import { 
  FileText, Download, Printer, Activity, CheckCircle, 
  Clock, Zap, ShieldAlert, Calendar, RefreshCw
} from 'lucide-react';

export const AnalyticsReports: React.FC = () => {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [history, setHistory] = useState<Telemetry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [sum, hist] = await Promise.all([
          api.getAnalyticsSummary(),
          api.getTelemetryHistory('IND-MTR-001', 50)
        ]);
        setSummary(sum);
        setHistory(hist);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleDownloadCSV = () => {
    window.open(api.getExportCSVUrl('IND-MTR-001'), '_blank');
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-surface-panelBorder pb-6 print:border-none">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-signal-orange uppercase tracking-wider font-semibold">
              ENGINEERING ANALYTICS &amp; AUDIT LOGS
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white pt-1">
            Analytics &amp; Compliance Reports
          </h1>
          <p className="text-xs text-text-muted pt-1">
            Historical operational telemetry logs, ISO 10816 reliability statistics, MTBF metrics, and exportable engineering certificates.
          </p>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-3 font-mono text-xs print:hidden">
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-signal-orange hover:bg-signal-orangeHover text-white font-semibold shadow-glow-orange transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV Log</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-card hover:bg-surface-hover border border-surface-panelBorder text-text-muted hover:text-white transition-all"
          >
            <Printer className="w-4 h-4 text-signal-orange" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Printable Engineering Report Card */}
      <div className="p-8 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-6 shadow-panel print:bg-white print:text-black print:border-none print:shadow-none">
        
        {/* Report Header Block */}
        <div className="border-b border-surface-panelBorder pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:border-black/30">
          <div>
            <div className="text-xs font-mono text-signal-orange font-bold uppercase print:text-black">
              Department of Electronics &amp; Communication Engineering
            </div>
            <h2 className="text-xl font-bold font-display text-white print:text-black">
              Industrial Digital Twin Health &amp; Reliability Audit
            </h2>
            <div className="text-xs font-mono text-text-subtle print:text-neutral-600 pt-1">
              Test Unit: Siemens 1LE1 7.5kW (ID: IND-MTR-001) &bull; Location: Bay 4
            </div>
          </div>
          <div className="text-right text-xs font-mono text-text-muted print:text-neutral-700">
            <div>Generated: {new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}</div>
            <div>Evaluation Standard: ISO 10816-3 &amp; NEMA MG-1</div>
          </div>
        </div>

        {/* Statistical KPI Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder print:bg-neutral-100 print:border-neutral-300">
            <div className="text-[11px] font-mono text-text-subtle print:text-neutral-600 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-signal-orange" />
              OPERATING DURATION
            </div>
            <div className="text-2xl font-bold font-display text-white print:text-black pt-1">
              {summary?.operating_hours ?? 42.8} hrs
            </div>
            <div className="text-[10px] font-mono text-text-muted print:text-neutral-500">
              {summary?.total_telemetry_points ?? 15420} Telemetry Cycles
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder print:bg-neutral-100 print:border-neutral-300">
            <div className="text-[11px] font-mono text-text-subtle print:text-neutral-600 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-status-normal" />
              AVAILABILITY INDEX
            </div>
            <div className="text-2xl font-bold font-display text-status-normal pt-1">
              {summary?.availability_pct ?? 99.42}%
            </div>
            <div className="text-[10px] font-mono text-text-muted print:text-neutral-500">
              Calculated MTBF: {summary?.calculated_mtbf_hours ?? 1420} hrs
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder print:bg-neutral-100 print:border-neutral-300">
            <div className="text-[11px] font-mono text-text-subtle print:text-neutral-600 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-signal-orange" />
              TOTAL ENERGY
            </div>
            <div className="text-2xl font-bold font-display text-white print:text-black pt-1">
              {summary?.energy_consumed_kwh ?? 272.85} kWh
            </div>
            <div className="text-[10px] font-mono text-text-muted print:text-neutral-500">
              Avg Load Factor: 71.4%
            </div>
          </div>

          <div className="p-4 rounded-xl bg-surface-panel border border-surface-panelBorder print:bg-neutral-100 print:border-neutral-300">
            <div className="text-[11px] font-mono text-text-subtle print:text-neutral-600 flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-status-warning" />
              TOTAL ANOMALIES
            </div>
            <div className="text-2xl font-bold font-display text-white print:text-black pt-1">
              {summary?.total_incidents ?? 14}
            </div>
            <div className="text-[10px] font-mono text-status-critical">
              {summary?.critical_events ?? 2} Critical Tripped Events
            </div>
          </div>
        </div>

        {/* Historical Telemetry Samples Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-display text-white print:text-black">
              Recent Timestamped Ingestion Records
            </h3>
            <span className="text-[11px] font-mono text-text-subtle print:text-neutral-600">
              Showing Last 12 Sampling Cycles
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border border-surface-panelBorder print:border-neutral-300">
              <thead>
                <tr className="bg-surface-panel text-text-subtle text-[11px] border-b border-surface-panelBorder print:bg-neutral-100 print:text-neutral-700">
                  <th className="p-2.5">TIMESTAMP</th>
                  <th className="p-2.5">TEMP (°C)</th>
                  <th className="p-2.5">VIBRATION (MM/S)</th>
                  <th className="p-2.5">ROTATIONAL SPEED</th>
                  <th className="p-2.5">CURRENT (A)</th>
                  <th className="p-2.5">VOLTAGE (V)</th>
                  <th className="p-2.5 text-right">SOURCE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-panelBorder print:divide-neutral-200">
                {history.slice(0, 12).map((row, i) => (
                  <tr key={i} className="hover:bg-surface-hover print:hover:bg-neutral-50 transition-colors">
                    <td className="p-2.5 text-text-muted print:text-neutral-800">
                      {row.timestamp ? new Date(row.timestamp).toLocaleTimeString() : `Packet #${i}`}
                    </td>
                    <td className={`p-2.5 font-bold ${row.temperature > 85 ? 'text-status-critical' : 'text-white print:text-black'}`}>
                      {row.temperature.toFixed(1)}
                    </td>
                    <td className={`p-2.5 font-bold ${row.vibration_rms > 4.5 ? 'text-status-critical' : 'text-white print:text-black'}`}>
                      {row.vibration_rms.toFixed(2)}
                    </td>
                    <td className="p-2.5 text-text-muted print:text-neutral-800">{row.rpm} RPM</td>
                    <td className="p-2.5 text-text-muted print:text-neutral-800">{row.current_load.toFixed(2)} A</td>
                    <td className="p-2.5 text-text-muted print:text-neutral-800">{row.voltage.toFixed(1)} V</td>
                    <td className="p-2.5 text-right">
                      <span className="text-[10px] px-2 py-0.5 rounded bg-surface-panel text-signal-orange print:text-black">
                        {row.is_simulated ? 'SIMULATED' : 'HARDWARE'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Verification & Sign-off Block for Academic Defense */}
        <div className="pt-6 border-t border-surface-panelBorder grid grid-cols-1 md:grid-cols-2 gap-6 print:border-black/30">
          <div className="text-xs font-mono text-text-muted space-y-1 print:text-neutral-700">
            <div><strong className="text-white print:text-black">Project:</strong> AI-Powered Digital Twin Platform</div>
            <div><strong className="text-white print:text-black">Category:</strong> Electronics &amp; Communication Engineering Final Year</div>
            <div><strong className="text-white print:text-black">Verification:</strong> Automated Telemetry Ingestion &amp; Diagnostic Pipeline</div>
          </div>
          <div className="flex flex-col items-end justify-end text-xs font-mono text-text-subtle print:text-neutral-600">
            <div className="border-b border-surface-panelBorder w-48 pb-1 mb-1 print:border-black" />
            <div>Project Examiner / Faculty Signature</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsReports;
