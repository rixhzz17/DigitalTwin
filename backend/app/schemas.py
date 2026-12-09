from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class TelemetryPayload(BaseModel):
    device_id: str
    temperature: float = Field(..., description="Temperature in Celsius")
    vibration_rms: float = Field(..., description="Vibration RMS velocity in mm/s")
    rpm: float = Field(..., description="Rotational speed in RPM")
    current_load: float = Field(..., description="RMS current in Amperes")
    voltage: Optional[float] = 415.0
    power_factor: Optional[float] = 0.88
    is_simulated: Optional[bool] = False

class TelemetryResponse(BaseModel):
    id: Optional[int] = None
    device_id: str
    timestamp: datetime
    temperature: float
    vibration_rms: float
    rpm: float
    current_load: float
    voltage: float
    power_factor: float
    is_simulated: bool

    class Config:
        from_attributes = True

class DeviceResponse(BaseModel):
    id: str
    name: str
    equipment_type: str
    location: str
    status: str
    mode: str
    ip_address: Optional[str] = None
    last_seen: datetime

    class Config:
        from_attributes = True

class SimulationControlRequest(BaseModel):
    action: str = Field(..., description="start, pause, resume, stop, reset")
    scenario: Optional[str] = Field("NORMAL", description="NORMAL, OVERHEATING, VIBRATION_SURGE, RPM_FLUCTUATION, SENSOR_DROPOUT, DISCONNECTED")
    speed_factor: Optional[float] = 1.0

class SimulationStatusResponse(BaseModel):
    running: bool
    paused: bool
    scenario: str
    speed_factor: float
    elapsed_seconds: float
    step_count: int
    current_telemetry: Dict[str, Any]

class AnomalyPrediction(BaseModel):
    anomaly_score: float
    is_anomaly: bool
    fault_type: str
    confidence: float
    probabilities: Dict[str, float]
    contributing_factors: List[str]
    model_version: str

class AlertResponse(BaseModel):
    id: int
    device_id: str
    timestamp: datetime
    severity: str
    metric: str
    value: float
    threshold: float
    message: str
    acknowledged: bool

    class Config:
        from_attributes = True

class DigitalTwinState(BaseModel):
    device_id: str
    name: str
    mode: str
    status: str # normal, warning, critical, offline
    health_index: float # 0 - 100%
    observed: Dict[str, float]
    expected: Dict[str, float]
    delta: Dict[str, float]
    thermal_stress_pct: float
    vibration_severity_iso10816: str # Class 1 (Good), Class 2 (Allowable), Class 3 (Tolerable), Class 4 (Unacceptable)
    rotor_state: str # Nominal, Imbalance, Stalled
    last_updated: datetime
    active_alerts_count: int
