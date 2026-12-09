import time
import random
import math
from datetime import datetime
from typing import Dict, Any, Optional

class MotorSimulationEngine:
    """
    Industrial 3-Phase Electric Motor Physics & Telemetry Simulator.
    Simulates thermal dynamics, mechanical vibration (ISO 10816),
    rotor slip, and electrical load characteristics.
    """
    def __init__(self, device_id: str = "IND-MTR-001"):
        self.device_id = device_id
        self.running = True
        self.paused = False
        self.scenario = "NORMAL"
        self.speed_factor = 1.0
        self.start_time = time.time()
        self.step_count = 0

        # Physical state variables
        self.temperature = 58.0      # °C
        self.vibration_rms = 1.10    # mm/s RMS (ISO 10816 Zone A: <1.8 mm/s)
        self.rpm = 1468.0            # Nominal 1500 RPM synchronous, 2.1% slip
        self.current_load = 10.4     # Amperes (Rated 14.8A)
        self.voltage = 415.0         # 415V 3-phase
        self.power_factor = 0.88

        # Target dynamics per scenario
        self._setup_scenario("NORMAL")

    def _setup_scenario(self, scenario: str):
        self.scenario = scenario
        self.target_temp = 58.0
        self.target_vib = 1.15
        self.target_rpm = 1470.0
        self.target_current = 10.5

        if scenario == "NORMAL":
            self.target_temp = 58.0
            self.target_vib = 1.15
            self.target_rpm = 1470.0
            self.target_current = 10.5
        elif scenario == "OVERHEATING":
            # Cooling fan failure or bearing friction overload
            self.target_temp = 102.5
            self.target_vib = 2.45
            self.target_rpm = 1435.0
            self.target_current = 14.9
        elif scenario == "VIBRATION_SURGE":
            # Bearing spalling defect / dynamic mechanical misalignment
            self.target_temp = 74.0
            self.target_vib = 7.80  # ISO Zone D (Dangerous/Unacceptable)
            self.target_rpm = 1450.0
            self.target_current = 12.1
        elif scenario == "RPM_FLUCTUATION":
            # Broken rotor bar or pulsating torque load
            self.target_temp = 68.0
            self.target_vib = 4.20
            self.target_rpm = 1260.0
            self.target_current = 13.8
        elif scenario == "SENSOR_DROPOUT":
            # Data corruption / intermittent dropouts
            self.target_temp = 58.0
            self.target_vib = 1.15
            self.target_rpm = 1470.0
            self.target_current = 10.5
        elif scenario == "DISCONNECTED":
            self.target_temp = 25.0 # Ambient
            self.target_vib = 0.0
            self.target_rpm = 0.0
            self.target_current = 0.0

    def step(self) -> Optional[Dict[str, Any]]:
        """Advance simulation by 1 discrete step (dt ~ 1 sec scaled by speed_factor)"""
        if not self.running or self.paused:
            return self.get_current_telemetry()

        self.step_count += 1
        dt = 0.5 * self.speed_factor

        if self.scenario == "DISCONNECTED":
            return {
                "device_id": self.device_id,
                "timestamp": datetime.utcnow().isoformat(),
                "temperature": 24.5 + random.uniform(-0.2, 0.2),
                "vibration_rms": 0.0,
                "rpm": 0.0,
                "current_load": 0.0,
                "voltage": 0.0,
                "power_factor": 0.0,
                "is_simulated": True,
                "status": "offline"
            }

        if self.scenario == "SENSOR_DROPOUT" and random.random() < 0.35:
            # Drop 35% of packets or return noisy anomaly
            return None

        # Thermal inertia (First-order lag response)
        thermal_tau = 18.0 # time constant in steps
        self.temperature += (self.target_temp - self.temperature) / thermal_tau + random.uniform(-0.15, 0.15)

        # Vibration response
        vib_tau = 6.0
        self.vibration_rms += (self.target_vib - self.vibration_rms) / vib_tau + random.uniform(-0.08, 0.08)
        self.vibration_rms = max(0.1, self.vibration_rms)

        # RPM response (dynamic oscillation in RPM_FLUCTUATION scenario)
        if self.scenario == "RPM_FLUCTUATION":
            oscillation = 140.0 * math.sin(self.step_count * 0.45)
            self.rpm = self.target_rpm + oscillation + random.uniform(-15.0, 15.0)
        else:
            rpm_tau = 4.0
            self.rpm += (self.target_rpm - self.rpm) / rpm_tau + random.uniform(-4.0, 4.0)

        # Current load proportional to slip & torque
        current_tau = 3.0
        self.current_load += (self.target_current - self.current_load) / current_tau + random.uniform(-0.12, 0.12)
        self.current_load = max(0.0, self.current_load)

        # Voltage fluctuation
        self.voltage = 415.0 + random.uniform(-2.5, 2.5)

        return self.get_current_telemetry()

    def get_current_telemetry(self) -> Dict[str, Any]:
        return {
            "device_id": self.device_id,
            "timestamp": datetime.utcnow().isoformat(),
            "temperature": round(self.temperature, 2),
            "vibration_rms": round(self.vibration_rms, 3),
            "rpm": round(self.rpm, 1),
            "current_load": round(self.current_load, 2),
            "voltage": round(self.voltage, 1),
            "power_factor": round(self.power_factor, 2),
            "is_simulated": True
        }

    def control(self, action: str, scenario: Optional[str] = None, speed_factor: Optional[float] = None):
        action = action.lower()
        if action == "start":
            self.running = True
            self.paused = False
        elif action == "pause":
            self.paused = True
        elif action == "resume":
            self.paused = False
        elif action == "stop":
            self.running = False
        elif action == "reset":
            self.running = True
            self.paused = False
            self.step_count = 0
            self._setup_scenario("NORMAL")
            self.temperature = 58.0
            self.vibration_rms = 1.10
            self.rpm = 1468.0
            self.current_load = 10.4

        if scenario:
            self._setup_scenario(scenario.upper())

        if speed_factor and speed_factor > 0:
            self.speed_factor = speed_factor

    def get_status(self) -> Dict[str, Any]:
        return {
            "running": self.running,
            "paused": self.paused,
            "scenario": self.scenario,
            "speed_factor": self.speed_factor,
            "elapsed_seconds": round(time.time() - self.start_time, 1),
            "step_count": self.step_count,
            "current_telemetry": self.get_current_telemetry()
        }

# Global singleton simulator
simulator = MotorSimulationEngine()
