export interface Telemetry {
  id?: number;
  device_id: string;
  timestamp: string;
  temperature: number;      // °C
  vibration_rms: number;    // mm/s
  rpm: number;              // RPM
  current_load: number;     // A
  voltage: number;          // V
  power_factor: number;
  is_simulated: boolean;
}

export interface Device {
  id: string;
  name: string;
  equipment_type: string;
  location: string;
  status: 'online' | 'warning' | 'critical' | 'offline';
  mode: 'simulation' | 'hardware';
  ip_address?: string;
  last_seen: string;
}

export interface DigitalTwinState {
  device_id: string;
  name: string;
  mode: 'simulation' | 'hardware';
  status: 'normal' | 'warning' | 'critical' | 'offline';
  health_index: number; // 0 - 100%
  observed: {
    temperature: number;
    vibration_rms: number;
    rpm: number;
    current_load: number;
    voltage: number;
  };
  expected: {
    temperature: number;
    vibration_rms: number;
    rpm: number;
    current_load: number;
    voltage: number;
  };
  delta: {
    temperature: number;
    vibration_rms: number;
    rpm: number;
  };
  thermal_stress_pct: number;
  vibration_severity_iso10816: string;
  rotor_state: string;
  last_updated: string;
  active_alerts_count: number;
}

export interface AnomalyPrediction {
  anomaly_score: number;
  is_anomaly: boolean;
  fault_type: string;
  confidence: number;
  probabilities: Record<string, number>;
  contributing_factors: string[];
  model_version: string;
}

export interface ModelEvaluation {
  model_version: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  total_test_samples: number;
  confusion_matrix: number[][];
  classes: string[];
  feature_importances: Record<string, number>;
  dataset_info: string;
}

export interface Alert {
  id: number;
  device_id: string;
  timestamp: string;
  severity: 'info' | 'warning' | 'critical';
  metric: string;
  value: number;
  threshold: number;
  message: string;
  acknowledged: boolean;
}

export interface SimulationStatus {
  running: boolean;
  paused: boolean;
  scenario: string;
  speed_factor: number;
  elapsed_seconds: number;
  step_count: number;
  current_telemetry: Record<string, any>;
}

export interface AnalyticsSummary {
  device_id: string;
  operating_hours: number;
  total_telemetry_points: number;
  total_incidents: number;
  critical_events: number;
  calculated_mtbf_hours: number;
  availability_pct: number;
  energy_consumed_kwh: number;
}
