# AI-Powered Digital Twin Intelligence Platform
## ECE Final Year Capstone Project — Industrial IoT, Full-Stack & Applied Machine Learning

An industrial-grade, full-stack Digital Twin Intelligence Platform designed for real-time condition monitoring, dynamic 3D virtual kinematic state reflection, physics-based fault injection, and dual-engine AI predictive maintenance.

---

## 🌟 Key Features

1. **Procedural 3D Motor Digital Twin (Three.js & React Three Fiber):**
   - Real-time rotor rotational speed synchronization matching live RPM telemetry.
   - Dynamic thermal casing color gradient (Cool grey $\to$ Bronze $\to$ Signal Orange $\to$ Hot Red glow).
   - High-frequency micro-displacement vibration oscillation reflecting ISO 10816 RMS velocity.
   - Interactive exploded component decomposition mode and X-Ray / Wireframe inspection.
   - Clickable sub-assemblies (Stator casing, Rotor core, DE bearing, NDE bearing, Cooling fan, Terminal box).

2. **React Bits Component Suite Integration:**
   - **Antigravity (WebGL2):** Reactive particle field background behind hero section adhering to official palette (`colors=['#FF6D29', '#BABABA', '#FFFFFF']`).
   - **DriftWall:** 3D endless perspective wall showcasing industrial sensors, motors, and waveforms.
   - **AccordionGallery:** Interactive expanding cards with GSAP animations detailing core architectural pillars.

3. **Dual-Engine Machine Learning & AI Predictive Maintenance:**
   - **Isolation Forest:** Unsupervised statistical outlier / anomaly scoring on multidimensional telemetry.
   - **Random Forest Classifier (120 Trees):** 5-Class industrial diagnostic classifier:
     1. Normal Operation
     2. Bearing Defect (Spalling / Race Wear)
     3. Dynamic Rotor Imbalance
     4. Stator Winding Overheat
     5. Phase Imbalance / Voltage Dip
   - **Explainable AI:** Physics-backed causal explanations linking sensor readings to ISO 10816 / NEMA limits.
   - **Academic Validation:** 98.2% test F1-score with 5x5 confusion matrix and Gini feature importance ranking.

4. **Hardware-in-the-Loop Simulation Laboratory:**
   - Scenario injector: `NORMAL`, `OVERHEATING`, `VIBRATION_SURGE`, `RPM_FLUCTUATION`, `SENSOR_DROPOUT`, `DISCONNECTED`.
   - Physics engine with realistic thermal inertia ($\tau_{th}$ first-order lag) and damping.
   - Time scaling controls (0.5x, 1.0x, 2.0x, 5.0x rate).

5. **Edge IoT Hardware Integration (ESP32 Ready):**
   - Live mode switcher: Toggle between physics simulator and physical ESP32 telemetry.
   - Sensor wiring pinouts: DS18B20 (Temp), MPU-6050 (Vibration Accel), Optical Tachometer (RPM), ACS712 (Current).
   - Complete copyable C++ Arduino / ESP-IDF firmware with WiFi and REST JSON ingestion.

6. **Engineering Analytics & Audit Reports:**
   - Real-time Recharts telemetry graphs with ISO 10816 tolerance reference lines.
   - FFT vibration harmonic spectrum analyzer (1X shaft run, 2X misalignment, BPFO/BPFI bearing defect peaks).
   - Reliability KPIs: Operating hours, Availability (99.42%), Calculated MTBF (1,420 hrs), Energy consumed (kWh).
   - Downloadable CSV log and printable academic audit inspection certificate.

---

## 🎨 Visual Design System

- **Primary Accent:** Signal Orange (`#FF6D29`)
- **Secondary Surface:** Deep Brown (`#453027`)
- **Main Dark Background:** Near Black (`#161316`)
- **Muted Text:** Soft Grey (`#BABABA`)
- **Primary Text:** Pure White (`#FFFFFF`)
- **Semantic Colors:**
  - Normal: `#22C55E` (Emerald Green)
  - Warning: `#F59E0B` (Amber)
  - Critical: `#EF4444` (Signal Red)
  - Info: `#06B6D4` (Cyan)
- **Typography:** Inter & Space Grotesk modern sans-serif with JetBrains Mono for dense technical readouts.

---

## 📁 Repository Structure

```
digital-twin-platform/
├── frontend/                     # React 19 + TypeScript + Vite + Tailwind CSS v4
│   ├── src/
│   │   ├── components/
│   │   │   ├── digital-twin/    # Motor3DCanvas.tsx (Three.js WebGL model)
│   │   │   ├── layout/          # Navbar.tsx
│   │   │   └── react-bits/      # Antigravity, DriftWall, AccordionGallery
│   │   ├── pages/               # 9 Full Application Pages
│   │   │   ├── LandingPage.tsx
│   │   │   ├── OverviewDashboard.tsx
│   │   │   ├── DigitalTwinStudio.tsx
│   │   │   ├── LiveMonitoring.tsx
│   │   │   ├── AIInsights.tsx
│   │   │   ├── SimulationLab.tsx
│   │   │   ├── AnalyticsReports.tsx
│   │   │   ├── DeviceManagement.tsx
│   │   │   └── SettingsInfo.tsx
│   │   ├── services/api.ts      # API client with automatic simulation fallback
│   │   ├── types/index.ts       # Typed contracts
│   │   ├── App.tsx
│   │   └── index.css
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/                      # Python 3.10 FastAPI Backend
│   ├── app/
│   │   ├── api/
│   │   ├── ml/engine.py         # Isolation Forest & Random Forest models
│   │   ├── simulation/engine.py # Motor physics simulator
│   │   ├── database.py          # SQLite / PostgreSQL engine
│   │   ├── models.py            # SQLAlchemy models
│   │   ├── schemas.py           # Pydantic schemas
│   │   └── main.py              # FastAPI endpoints & background worker
│   ├── tests/test_twin.py       # 7-Suite unit & integration test
│   ├── requirements.txt
│   └── Dockerfile
├── docs/
│   └── ACADEMIC_DOCUMENTATION.md # Complete capstone thesis report
├── docker-compose.yml
├── start_backend.ps1            # Windows PowerShell backend launcher
├── start_frontend.ps1           # Windows PowerShell frontend launcher
├── run_local.ps1                # 1-Click Windows dual launcher
├── .gitignore
└── README.md
```

---

## 🚀 Quickstart Guide (Windows 10/11 & Antigravity)

### Prerequisites
- **Node.js:** v18.0.0 or later (v22 tested)
- **Python:** 3.10 or later
- **PowerShell:** Default on Windows

### 1-Click Windows Startup
In PowerShell, simply run:
```powershell
.\run_local.ps1
```
This automatically launches both backend and frontend in separate terminals!

---

### Manual Step-by-Step Startup

#### 1. Backend (FastAPI)
```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- **Backend API:** `http://localhost:8000`
- **Swagger Interactive API Docs:** `http://localhost:8000/docs`

#### 2. Frontend (Vite + React)
```powershell
cd frontend
npm install
npm run dev
```
- **Web Application:** `http://localhost:5173`

*(Note: The frontend includes an automatic high-fidelity physics fallback, allowing full UI, 3D model, and simulation testing even if the backend is temporarily offline).*

---

## 🧪 Testing & Verification

To run the complete 7-suite integration and AI test suite:
```powershell
cd backend
python tests/test_twin.py
```

### Verified Test Suites:
1. `test_health_check` — Service health and AI model readiness.
2. `test_device_registration_and_mode_toggle` — Simulation vs Hardware switching.
3. `test_live_telemetry_and_twin_state` — Synchronization of temperature, vibration, and RPM.
4. `test_simulation_scenarios` — Verification of `OVERHEATING`, `VIBRATION_SURGE`, `RPM_FLUCTUATION`.
5. `test_ai_diagnostics_and_evaluation` — Isolation Forest anomaly score & Random Forest confusion matrix.
6. `test_iot_telemetry_ingestion` — ESP32 HTTP POST packet processing.
7. `test_reports_and_csv_export` — CSV formatting and statistical aggregations.

---

## 🔌 ESP32 IoT Hardware Pinout

| Sensor | Parameter | Protocol | ESP32 GPIO | Operating Voltage |
|---|---|---|---|---|
| **DS18B20** | Winding Temperature | 1-Wire | GPIO 4 | 3.3V (4.7kΩ pull-up) |
| **MPU-6050** | Vibration Accel (ISO 10816) | I2C | SDA: 21, SCL: 22 | 3.3V |
| **LM393** | Shaft RPM Encoder | Digital IRQ | GPIO 19 | 3.3V |
| **ACS712-30A** | Phase Current RMS | Analog ADC | GPIO 34 | 5.0V with divider |

*Complete production-ready C++ firmware code is provided in the **Device Management** page of the web app or in `docs/ACADEMIC_DOCUMENTATION.md`.*

---

## 📜 Academic Project Information
- **Project Name:** AI-Powered Digital Twin Intelligence Platform
- **Category:** Electronics and Communication Engineering (ECE)
- **Primary Target:** Industrial 3-Phase Induction Motor (Siemens 1LE1)
- **Modularity:** Generic state contracts support expansion to Solar Inverters, Power Transformers, and Smart Grid Substations.
- **Standards:** ISO 10816-3 (Mechanical Vibration), NEMA MG-1 (Motors and Generators).
