import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.simulation.engine import simulator
from app.ml.engine import ai_engine

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "simulator_running" in data

def test_device_registration_and_mode_toggle():
    res = client.get("/api/devices")
    assert res.status_code == 200
    devices = res.json()
    assert len(devices) >= 1
    device_id = devices[0]["id"]

    # Toggle to hardware mode
    mode_res = client.post(f"/api/devices/{device_id}/mode?mode=hardware")
    assert mode_res.status_code == 200
    assert mode_res.json()["mode"] == "hardware"

    # Toggle back to simulation mode
    mode_res2 = client.post(f"/api/devices/{device_id}/mode?mode=simulation")
    assert mode_res2.status_code == 200
    assert mode_res2.json()["mode"] == "simulation"

def test_live_telemetry_and_twin_state():
    res = client.get("/api/telemetry/live")
    assert res.status_code == 200
    tel = res.json()
    assert "temperature" in tel
    assert "vibration_rms" in tel
    assert "rpm" in tel

    twin_res = client.get("/api/twin/state")
    assert twin_res.status_code == 200
    state = twin_res.json()
    assert "health_index" in state
    assert "observed" in state
    assert "expected" in state
    assert "delta" in state

def test_simulation_scenarios():
    # 1. Test NORMAL scenario
    res_normal = client.post("/api/simulation/control", json={"action": "start", "scenario": "NORMAL"})
    assert res_normal.status_code == 200
    assert res_normal.json()["scenario"] == "NORMAL"

    # 2. Test OVERHEATING scenario
    res_overheat = client.post("/api/simulation/control", json={"action": "start", "scenario": "OVERHEATING"})
    assert res_overheat.status_code == 200
    assert res_overheat.json()["scenario"] == "OVERHEATING"

    # 3. Test VIBRATION_SURGE scenario
    res_vib = client.post("/api/simulation/control", json={"action": "start", "scenario": "VIBRATION_SURGE"})
    assert res_vib.status_code == 200
    assert res_vib.json()["scenario"] == "VIBRATION_SURGE"

    # 4. Test RPM_FLUCTUATION scenario
    res_rpm = client.post("/api/simulation/control", json={"action": "start", "scenario": "RPM_FLUCTUATION"})
    assert res_rpm.status_code == 200
    assert res_rpm.json()["scenario"] == "RPM_FLUCTUATION"

    # Reset back to NORMAL
    client.post("/api/simulation/control", json={"action": "reset", "scenario": "NORMAL"})

def test_ai_diagnostics_and_evaluation():
    diag = client.get("/api/ai/diagnostics")
    assert diag.status_code == 200
    pred = diag.json()
    assert "anomaly_score" in pred
    assert "fault_type" in pred
    assert "confidence" in pred
    assert "probabilities" in pred

    eval_res = client.get("/api/ai/evaluation")
    assert eval_res.status_code == 200
    eval_data = eval_res.json()
    assert "accuracy" in eval_data
    assert "confusion_matrix" in eval_data
    assert "feature_importances" in eval_data

def test_iot_telemetry_ingestion():
    sample_payload = {
        "device_id": "IND-MTR-001",
        "temperature": 62.4,
        "vibration_rms": 1.45,
        "rpm": 1475.0,
        "current_load": 10.8,
        "voltage": 415.0,
        "is_simulated": False
    }
    res = client.post("/api/iot/telemetry", json=sample_payload)
    assert res.status_code == 200
    assert res.json()["status"] == "success"
    assert res.json()["device_mode"] == "hardware"

def test_reports_and_csv_export():
    summary_res = client.get("/api/reports/summary")
    assert summary_res.status_code == 200
    summary = summary_res.json()
    assert "operating_hours" in summary
    assert "calculated_mtbf_hours" in summary

    csv_res = client.get("/api/reports/export-csv")
    assert csv_res.status_code == 200
    assert csv_res.headers["content-type"].startswith("text/csv")
    content = csv_res.text
    assert "Temperature" in content
    assert "Vibration" in content

if __name__ == "__main__":
    test_health_check()
    print("[PASS] test_health_check")
    test_device_registration_and_mode_toggle()
    print("[PASS] test_device_registration_and_mode_toggle")
    test_live_telemetry_and_twin_state()
    print("[PASS] test_live_telemetry_and_twin_state")
    test_simulation_scenarios()
    print("[PASS] test_simulation_scenarios")
    test_ai_diagnostics_and_evaluation()
    print("[PASS] test_ai_diagnostics_and_evaluation")
    test_iot_telemetry_ingestion()
    print("[PASS] test_iot_telemetry_ingestion")
    test_reports_and_csv_export()
    print("[PASS] test_reports_and_csv_export")
    print("\nALL 7 INTEGRATION TEST SUITES PASSED SUCCESSFULLY!")
