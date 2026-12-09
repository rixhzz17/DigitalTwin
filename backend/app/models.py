from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from .database import Base

class Device(Base):
    __tablename__ = "devices"

    id = Column(String(50), primary_key=True, index=True) # e.g. "IND-MTR-001"
    name = Column(String(100), nullable=False)
    equipment_type = Column(String(50), default="3-Phase Induction Motor")
    location = Column(String(100), default="ECE Testbed Bay 4")
    status = Column(String(20), default="online") # online, warning, critical, offline
    mode = Column(String(20), default="simulation") # simulation, hardware
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_seen = Column(DateTime, default=datetime.utcnow)

    telemetry = relationship("Telemetry", back_populates="device", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="device", cascade="all, delete-orphan")


class Telemetry(Base):
    __tablename__ = "telemetry"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    device_id = Column(String(50), ForeignKey("devices.id"), index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    temperature = Column(Float, nullable=False) # °C
    vibration_rms = Column(Float, nullable=False) # mm/s
    rpm = Column(Float, nullable=False) # RPM
    current_load = Column(Float, nullable=False) # Amperes
    voltage = Column(Float, default=415.0) # Volts
    power_factor = Column(Float, default=0.88)
    is_simulated = Column(Boolean, default=True)

    device = relationship("Device", back_populates="telemetry")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    device_id = Column(String(50), ForeignKey("devices.id"), index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    severity = Column(String(20), default="warning") # info, warning, critical
    metric = Column(String(50)) # temperature, vibration, rpm, current
    value = Column(Float)
    threshold = Column(Float)
    message = Column(String(255), nullable=False)
    acknowledged = Column(Boolean, default=False)

    device = relationship("Device", back_populates="alerts")


class PredictionLog(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    device_id = Column(String(50), index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    anomaly_score = Column(Float)
    is_anomaly = Column(Boolean)
    fault_type = Column(String(50))
    confidence = Column(Float)
    details = Column(Text, nullable=True)
