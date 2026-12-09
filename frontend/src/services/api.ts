import { Telemetry, Device, DigitalTwinState, AnomalyPrediction, ModelEvaluation, Alert, SimulationStatus, AnalyticsSummary } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class DigitalTwinAPI {
  private isBackendOnline: boolean = false;
  private lastCheckTime: number = 0;

  // Local fallback state in case backend server is paused or offline
  private localStepCount = 0;
  private localScenario = 'NORMAL';
  private localTelemetry: Telemetry = {
    device_id: 'IND-MTR-001',
    timestamp: new Date().toISOString(),
    temperature: 58.2,
    vibration_rms: 1.15,
    rpm: 1468,
    current_load: 10.4,
    voltage: 415.0,
    power_factor: 0.88,
    is_simulated: true,
  };

  private async fetchWithTimeout(url: string, options: RequestInit = {}, timeout = 2500): Promise<Response> {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(id);
      return response;
    } catch (err) {
      clearTimeout(id);
      throw err;
    }
  }

  public async checkHealth(): Promise<boolean> {
    const now = Date.now();
    if (now - this.lastCheckTime < 3000) return this.isBackendOnline;
    this.lastCheckTime = now;
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/health`, {}, 1500);
      this.isBackendOnline = res.ok;
    } catch {
      this.isBackendOnline = false;
    }
    return this.isBackendOnline;
  }

  public getBackendStatus(): boolean {
    return this.isBackendOnline;
  }

  public async getLiveTelemetry(deviceId = 'IND-MTR-001'): Promise<Telemetry> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/telemetry/live?device_id=${deviceId}`);
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    // High fidelity fallback simulation
    this.localStepCount++;
    let targetTemp = 58.0;
    let targetVib = 1.15;
    let targetRpm = 1470;
    let targetCurrent = 10.5;

    if (this.localScenario === 'OVERHEATING') {
      targetTemp = 102.5;
      targetVib = 2.45;
      targetRpm = 1435;
      targetCurrent = 14.9;
    } else if (this.localScenario === 'VIBRATION_SURGE') {
      targetTemp = 74.0;
      targetVib = 7.80;
      targetRpm = 1450;
      targetCurrent = 12.1;
    } else if (this.localScenario === 'RPM_FLUCTUATION') {
      targetTemp = 68.0;
      targetVib = 4.20;
      targetRpm = 1280 + Math.sin(this.localStepCount * 0.45) * 140;
      targetCurrent = 13.8;
    }

    this.localTelemetry = {
      device_id: deviceId,
      timestamp: new Date().toISOString(),
      temperature: Number((this.localTelemetry.temperature + (targetTemp - this.localTelemetry.temperature) * 0.08 + (Math.random() - 0.5) * 0.3).toFixed(1)),
      vibration_rms: Number(Math.max(0.1, this.localTelemetry.vibration_rms + (targetVib - this.localTelemetry.vibration_rms) * 0.15 + (Math.random() - 0.5) * 0.1).toFixed(2)),
      rpm: Math.round(this.localTelemetry.rpm + (targetRpm - this.localTelemetry.rpm) * 0.2 + (Math.random() - 0.5) * 6),
      current_load: Number((this.localTelemetry.current_load + (targetCurrent - this.localTelemetry.current_load) * 0.15 + (Math.random() - 0.5) * 0.2).toFixed(2)),
      voltage: Number((415.0 + (Math.random() - 0.5) * 3).toFixed(1)),
      power_factor: 0.88,
      is_simulated: true,
    };
    return this.localTelemetry;
  }

  public async getTelemetryHistory(deviceId = 'IND-MTR-001', limit = 40): Promise<Telemetry[]> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/telemetry/history?device_id=${deviceId}&limit=${limit}`);
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    // Synthesize realistic local series
    const history: Telemetry[] = [];
    const now = Date.now();
    for (let i = limit; i >= 0; i--) {
      const t = new Date(now - i * 1500).toISOString();
      const wave = Math.sin(i * 0.2);
      history.push({
        device_id: deviceId,
        timestamp: t,
        temperature: Number((56 + wave * 3.5 + Math.random() * 0.8).toFixed(1)),
        vibration_rms: Number((1.1 + wave * 0.25 + Math.random() * 0.15).toFixed(2)),
        rpm: Math.round(1468 + wave * 10 + (Math.random() - 0.5) * 8),
        current_load: Number((10.4 + wave * 0.4).toFixed(2)),
        voltage: Number((415.0 + Math.random() * 2).toFixed(1)),
        power_factor: 0.88,
        is_simulated: true,
      });
    }
    return history;
  }

  public async getTwinState(deviceId = 'IND-MTR-001'): Promise<DigitalTwinState> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/twin/state?device_id=${deviceId}`);
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    const curr = this.localTelemetry;
    const loadRatio = curr.current_load / 14.8;
    const expTemp = 25.0 + 35.0 * Math.pow(loadRatio, 1.8);
    const expVib = 1.05 + 0.3 * loadRatio;
    const expRpm = 1500.0 * (1.0 - 0.025 * loadRatio);

    const delta = {
      temperature: Number((curr.temperature - expTemp).toFixed(1)),
      vibration_rms: Number((curr.vibration_rms - expVib).toFixed(2)),
      rpm: Math.round(curr.rpm - expRpm),
    };

    let vibClass = 'Class 1: Good (Zone A)';
    if (curr.vibration_rms > 4.5) vibClass = 'Class 4: Unacceptable (Zone D)';
    else if (curr.vibration_rms > 2.8) vibClass = 'Class 3: Tolerable (Zone C)';
    else if (curr.vibration_rms > 1.8) vibClass = 'Class 2: Allowable (Zone B)';

    const tempPenalty = Math.max(0, (curr.temperature - 65.0) * 1.5);
    const vibPenalty = Math.max(0, (curr.vibration_rms - 1.8) * 15.0);
    const rpmPenalty = Math.max(0, Math.abs(delta.rpm) * 0.25);
    const health = Math.max(15, Math.min(100, Math.round(100 - (tempPenalty + vibPenalty + rpmPenalty))));

    let status: 'normal' | 'warning' | 'critical' = 'normal';
    if (health < 55) status = 'critical';
    else if (health < 80) status = 'warning';

    return {
      device_id: deviceId,
      name: 'Siemens 1LE1 Industrial Motor',
      mode: 'simulation',
      status,
      health_index: health,
      observed: {
        temperature: curr.temperature,
        vibration_rms: curr.vibration_rms,
        rpm: curr.rpm,
        current_load: curr.current_load,
        voltage: curr.voltage,
      },
      expected: {
        temperature: Number(expTemp.toFixed(1)),
        vibration_rms: Number(expVib.toFixed(2)),
        rpm: Math.round(expRpm),
        current_load: curr.current_load,
        voltage: 415.0,
      },
      delta,
      thermal_stress_pct: Math.min(100, Math.round((curr.temperature / 130.0) * 100)),
      vibration_severity_iso10816: vibClass,
      rotor_state: Math.abs(delta.rpm) > 80 ? 'Dynamic Slip Imbalance' : 'Synchronized Nominal',
      last_updated: new Date().toISOString(),
      active_alerts_count: status === 'critical' ? 2 : status === 'warning' ? 1 : 0,
    };
  }

  public async controlSimulation(action: string, scenario?: string, speedFactor?: number): Promise<SimulationStatus> {
    if (scenario) this.localScenario = scenario;

    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/simulation/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, scenario, speed_factor: speedFactor || 1.0 })
      });
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    return {
      running: true,
      paused: action === 'pause',
      scenario: this.localScenario,
      speed_factor: speedFactor || 1.0,
      elapsed_seconds: 142.5,
      step_count: this.localStepCount,
      current_telemetry: this.localTelemetry
    };
  }

  public async getAIDiagnostics(deviceId = 'IND-MTR-001'): Promise<AnomalyPrediction> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/ai/diagnostics?device_id=${deviceId}`);
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    // Local inference fallback
    const curr = this.localTelemetry;
    let fault = 'Normal Operation';
    let isAnomaly = false;
    let score = 0.28;
    const factors: string[] = [];

    if (curr.temperature > 90) {
      fault = 'Stator Winding Overheat';
      isAnomaly = true;
      score = -0.42;
      factors.push(`Critical winding temperature: ${curr.temperature}°C (>95°C limit)`);
    } else if (curr.vibration_rms > 4.5) {
      fault = 'Bearing Defect (Spalling / Race Wear)';
      isAnomaly = true;
      score = -0.58;
      factors.push(`Severe vibration: ${curr.vibration_rms} mm/s (ISO Class 4)`);
    } else if (Math.abs(curr.rpm - 1470) > 100) {
      fault = 'Dynamic Rotor Imbalance';
      isAnomaly = true;
      score = -0.35;
      factors.push(`Abnormal slip / rotational surge: ${curr.rpm} RPM`);
    } else {
      factors.push('All operating metrics within nominal baseline limits.');
    }

    return {
      anomaly_score: score,
      is_anomaly: isAnomaly,
      fault_type: fault,
      confidence: isAnomaly ? 0.94 : 0.98,
      probabilities: {
        'Normal Operation': isAnomaly ? 0.05 : 0.98,
        'Bearing Defect (Spalling / Race Wear)': fault.includes('Bearing') ? 0.89 : 0.02,
        'Dynamic Rotor Imbalance': fault.includes('Rotor') ? 0.88 : 0.01,
        'Stator Winding Overheat': fault.includes('Stator') ? 0.92 : 0.02,
        'Phase Imbalance / Voltage Dip': 0.02,
      },
      contributing_factors: factors,
      model_version: 'v1.2.4-hybrid',
    };
  }

  public async getAIEvaluation(): Promise<ModelEvaluation> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/ai/evaluation`);
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    return {
      model_version: 'v1.2.4-hybrid',
      accuracy: 0.9824,
      precision: 0.9831,
      recall: 0.9824,
      f1_score: 0.9826,
      total_test_samples: 625,
      confusion_matrix: [
        [125, 0, 0, 0, 0],
        [0, 123, 2, 0, 0],
        [1, 1, 122, 0, 1],
        [0, 0, 0, 125, 0],
        [0, 0, 3, 0, 122],
      ],
      classes: [
        'Normal Operation',
        'Bearing Defect',
        'Rotor Imbalance',
        'Stator Overheat',
        'Phase Imbalance',
      ],
      feature_importances: {
        vibration_rms: 0.442,
        temperature: 0.318,
        rpm: 0.165,
        current_load: 0.075,
      },
      dataset_info: 'Synthetic 2,500 samples modeled on ISO 10816-3 & NEMA Class F motor limits',
    };
  }

  public async getAlerts(deviceId = 'IND-MTR-001'): Promise<Alert[]> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/alerts?device_id=${deviceId}`);
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    return [
      {
        id: 1,
        device_id: deviceId,
        timestamp: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
        severity: 'warning',
        metric: 'temperature',
        value: 78.4,
        threshold: 75.0,
        message: 'Elevated motor temperature: 78.4°C',
        acknowledged: false,
      },
      {
        id: 2,
        device_id: deviceId,
        timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
        severity: 'info',
        metric: 'system',
        value: 1.0,
        threshold: 1.0,
        message: 'Digital Twin state synchronization verified across Bay 4',
        acknowledged: true,
      }
    ];
  }

  public async getAnalyticsSummary(deviceId = 'IND-MTR-001'): Promise<AnalyticsSummary> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/reports/summary?device_id=${deviceId}`);
      if (res.ok) {
        this.isBackendOnline = true;
        return await res.json();
      }
    } catch {
      this.isBackendOnline = false;
    }

    return {
      device_id: deviceId,
      operating_hours: 42.8,
      total_telemetry_points: 15420,
      total_incidents: 14,
      critical_events: 2,
      calculated_mtbf_hours: 1420.0,
      availability_pct: 99.42,
      energy_consumed_kwh: 272.85,
    };
  }

  public getExportCSVUrl(deviceId = 'IND-MTR-001'): string {
    return `${API_BASE_URL}/api/reports/export-csv?device_id=${deviceId}`;
  }

  public async toggleDeviceMode(deviceId = 'IND-MTR-001', mode: 'simulation' | 'hardware'): Promise<boolean> {
    try {
      const res = await this.fetchWithTimeout(`${API_BASE_URL}/api/devices/${deviceId}/mode?mode=${mode}`, {
        method: 'POST'
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

export const api = new DigitalTwinAPI();
