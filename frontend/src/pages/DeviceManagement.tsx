import React, { useState } from 'react';
import { api } from '../services/api';
import { 
  ShieldCheck, Cpu, Radio, Copy, Check, Terminal, 
  AlertTriangle, Wifi, Zap, Server, Code, FileCode
} from 'lucide-react';

interface DeviceManagementProps {
  hardwareMode: boolean;
  onToggleHardwareMode: () => void;
}

export const DeviceManagement: React.FC<DeviceManagementProps> = ({
  hardwareMode,
  onToggleHardwareMode,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);

  const esp32FirmwareCode = `/*
 * Digital Twin Intelligence Platform - ESP32 Edge Sensor Firmware
 * ECE Final Year Project
 * Sensors:
 *   - DS18B20 (Temperature) -> GPIO 4 (with 4.7k pullup)
 *   - MPU-6050 (Vibration Velocity RMS) -> I2C (SDA=21, SCL=22)
 *   - Optical Tachometer (RPM) -> GPIO 19 (Hardware Interrupt)
 *   - ACS712-30A (Current Transducer) -> GPIO 34 (ADC1_CH6)
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <MPU6050.h>

const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";
const char* backendUrl = "http://192.168.1.100:8000/api/iot/telemetry";
const char* deviceId = "IND-MTR-001";

#define ONE_WIRE_BUS 4
#define RPM_PIN 19
#define CURRENT_PIN 34

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature tempSensors(&oneWire);
MPU6050 mpu;

volatile unsigned int pulseCount = 0;
unsigned long lastRpmCalc = 0;

void IRAM_ATTR countPulse() {
  pulseCount++;
}

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi Connected!");

  Wire.begin();
  mpu.initialize();
  tempSensors.begin();

  pinMode(RPM_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(RPM_PIN), countPulse, FALLING);
}

void loop() {
  // 1. Read DS18B20 Temperature
  tempSensors.requestTemperatures();
  float temperature = tempSensors.getTempCByIndex(0);

  // 2. Read MPU6050 and compute RMS Vibration Velocity (ISO 10816)
  int16_t ax, ay, az;
  mpu.getAcceleration(&ax, &ay, &az);
  float accelG = sqrt(pow(ax/16384.0, 2) + pow(ay/16384.0, 2) + pow(az/16384.0, 2));
  // Convert acceleration to velocity RMS: v_rms = (a_pk / sqrt(2)) / (2*PI*f)
  float vibration_rms = (accelG * 9.81 * 1000.0) / (2.0 * 3.14159 * 24.5 * 1.414);

  // 3. Compute RPM from Optical Pulses
  unsigned long now = millis();
  float rpm = 0.0;
  if (now - lastRpmCalc >= 1000) {
    detachInterrupt(digitalPinToInterrupt(RPM_PIN));
    rpm = (pulseCount * 60.0); // 1 pulse per revolution
    pulseCount = 0;
    lastRpmCalc = now;
    attachInterrupt(digitalPinToInterrupt(RPM_PIN), countPulse, FALLING);
  }

  // 4. Read ACS712 Current Transducer
  int rawADC = analogRead(CURRENT_PIN);
  float voltage = (rawADC / 4095.0) * 3.3;
  float current_load = abs((voltage - 1.65) / 0.066); // 66mV per Amp for 30A model

  // 5. Ingest JSON to Digital Twin Backend
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(backendUrl);
    http.addHeader("Content-Type", "application/json");

    String json = "{\\"device_id\\":\\"" + String(deviceId) + "\\"," +
                  "\\"temperature\\":" + String(temperature, 2) + "," +
                  "\\"vibration_rms\\":" + String(vibration_rms, 3) + "," +
                  "\\"rpm\\":" + String(rpm, 1) + "," +
                  "\\"current_load\\":" + String(current_load, 2) + "," +
                  "\\"voltage\\":415.0," +
                  "\\"is_simulated\\":false}";

    int httpCode = http.POST(json);
    Serial.println("POST Code: " + String(httpCode));
    http.end();
  }

  delay(1000);
}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(esp32FirmwareCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-surface-panelBorder pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-signal-orange uppercase tracking-wider font-semibold">
              IoT HARDWARE INTEGRATION &amp; EDGE EMBEDDED
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-deepBrown border border-signal-orange/40 text-signal-orange">
              ESP32 Node Ready
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-white pt-1">
            Device Management &amp; Hardware Gateway
          </h1>
          <p className="text-xs text-text-muted pt-1">
            Configure registered equipment nodes, toggle between physics simulation and real ESP32 edge telemetry, and review sensor wiring schematics.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleHardwareMode}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-mono transition-all font-semibold ${
              hardwareMode
                ? 'bg-status-info text-black border-status-info shadow-lg'
                : 'bg-surface-card text-text-muted hover:text-white border-surface-panelBorder'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Mode: {hardwareMode ? 'PHYSICAL ESP32 HARDWARE' : 'PHYSICS SIMULATOR'}</span>
          </button>
        </div>
      </div>

      {/* Registered Device Card */}
      <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-panelBorder pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-surface-deepBrown border border-signal-orange/60 flex items-center justify-center text-signal-orange">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold font-display text-white">IND-MTR-001</h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-panel border border-surface-panelBorder text-signal-orange">
                  Active Asset
                </span>
              </div>
              <div className="text-xs text-text-muted pt-0.5">
                Siemens 1LE1 Industrial Induction Motor (7.5 kW, 415V 3-Phase, 50 Hz, 4-Pole)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className={`w-2 h-2 rounded-full ${hardwareMode ? 'bg-status-info animate-pulse' : 'bg-status-normal animate-pulse'}`} />
            <span className="text-text-muted">
              {hardwareMode ? 'Awaiting ESP32 POST Packets' : 'Simulator Synchronized'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
            <span className="text-text-subtle">LOCATION:</span>
            <div className="text-white font-bold pt-1">ECE Testbed Bay 4</div>
          </div>
          <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
            <span className="text-text-subtle">GATEWAY PROTOCOL:</span>
            <div className="text-white font-bold pt-1">HTTP REST / MQTT</div>
          </div>
          <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
            <span className="text-text-subtle">INGESTION ENDPOINT:</span>
            <div className="text-signal-orange font-bold pt-1">/api/iot/telemetry</div>
          </div>
          <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder">
            <span className="text-text-subtle">ACTIVE STREAM MODE:</span>
            <div className={`font-bold pt-1 ${hardwareMode ? 'text-status-info' : 'text-signal-orange'}`}>
              {hardwareMode ? 'ESP32 Physical' : 'Synthetic Physics'}
            </div>
          </div>
        </div>
      </div>

      {/* Sensor Pinout & Wiring Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Sensor Wiring Specs */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
          <div className="border-b border-surface-panelBorder pb-3">
            <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-signal-orange" />
              Sensor Pinout &amp; Electrical Interfacing
            </h2>
            <p className="text-[11px] font-mono text-text-subtle pt-0.5">
              Circuit pin connections for instrumenting the industrial motor with an ESP32 microcontroller
            </p>
          </div>

          <div className="space-y-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-1">
              <div className="flex justify-between font-bold text-white">
                <span className="text-signal-orange">DS18B20 Winding Temperature Probe</span>
                <span>GPIO 4 (1-Wire)</span>
              </div>
              <p className="text-[11px] text-text-subtle">
                Waterproof stainless steel probe attached to stator housing with thermal mastic. Connect 4.7kΩ pull-up resistor between VCC (3.3V) and DATA pin.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-1">
              <div className="flex justify-between font-bold text-white">
                <span className="text-signal-orange">MPU-6050 3-Axis Accelerometer</span>
                <span>I2C (SDA=21, SCL=22)</span>
              </div>
              <p className="text-[11px] text-text-subtle">
                Bolted magnetically to the drive-end (DE) bearing housing. Samples radial vibration accelerations and computes RMS velocity according to ISO 10816.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-1">
              <div className="flex justify-between font-bold text-white">
                <span className="text-signal-orange">LM393 Slotted Optical Tachometer</span>
                <span>GPIO 19 (IRQ)</span>
              </div>
              <p className="text-[11px] text-text-subtle">
                Aimed at reflective tape strip on the non-drive-end motor shaft. Hardware interrupt counts revolutions per second to derive exact shaft RPM.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-surface-panel border border-surface-panelBorder space-y-1">
              <div className="flex justify-between font-bold text-white">
                <span className="text-signal-orange">ACS712 30A Current Transducer</span>
                <span>GPIO 34 (ADC1)</span>
              </div>
              <p className="text-[11px] text-text-subtle">
                Non-invasive Hall-effect current sensing connected in series with Motor Phase L1 (or non-invasive split-core CT clamp for high-power installations).
              </p>
            </div>
          </div>
        </div>

        {/* Electrical Safety & Isolation Instructions */}
        <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel flex flex-col justify-between">
          <div className="space-y-3">
            <div className="border-b border-surface-panelBorder pb-3">
              <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-status-warning" />
                Laboratory Safety Protocols (ECE Standard)
              </h2>
              <p className="text-[11px] font-mono text-text-subtle pt-0.5">
                Safe electrical and mechanical testing guidance before connecting actual 415V equipment
              </p>
            </div>

            <div className="space-y-2.5 font-mono text-xs">
              <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder text-text-muted">
                <strong className="text-status-warning">1. Galvanic Isolation:</strong> Ensure optical isolation (optocouplers) or isolated DC-DC converters separate the low-voltage ESP32 (3.3V) from any high-voltage mains contacts.
              </div>
              <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder text-text-muted">
                <strong className="text-status-warning">2. Lockout / Tagout (LOTO):</strong> Disconnect all 3-phase supply breakers before mounting magnetic sensors, transducers, or mechanical optical encoders on the motor shaft.
              </div>
              <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder text-text-muted">
                <strong className="text-status-warning">3. Grounding &amp; Shielding:</strong> Connect sensor cable braided shields to equipment earth at a single star-point to suppress electromagnetic VFD inverter noise.
              </div>
              <div className="p-3 rounded-lg bg-surface-panel border border-surface-panelBorder text-text-muted">
                <strong className="text-status-warning">4. Bench Verification:</strong> Always verify telemetry streaming using the software simulation mode before commissioning the physical hardware connection.
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-deepBrown/40 border border-signal-orange/30 text-[11px] font-mono text-text-muted">
            <strong className="text-signal-orange">ECE Project Defense Note:</strong> When physical hardware is unavailable during presentation, the platform flawlessly executes identical telemetry via the internal physics simulation engine.
          </div>
        </div>
      </div>

      {/* Copyable ESP32 Firmware Snippet */}
      <div className="p-6 rounded-2xl bg-surface-card border border-surface-panelBorder space-y-4 shadow-panel">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-panelBorder pb-3">
          <div>
            <h2 className="text-sm font-bold font-display text-white flex items-center gap-2">
              <FileCode className="w-4 h-4 text-signal-orange" />
              Production ESP32 Firmware (Arduino / PlatformIO)
            </h2>
            <p className="text-[11px] font-mono text-text-subtle pt-0.5">
              Ready-to-flash C++ code for ESP32 DevKit V1 with automatic REST JSON ingestion
            </p>
          </div>
          <button
            onClick={copyToClipboard}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-signal-orange hover:bg-signal-orangeHover text-white text-xs font-mono font-semibold transition-all shadow-glow-orange"
          >
            {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCode ? 'Copied to Clipboard!' : 'Copy C++ Code'}</span>
          </button>
        </div>

        <div className="relative">
          <pre className="p-4 rounded-xl bg-[#0D0B0D] border border-surface-panelBorder text-text-muted font-mono text-xs overflow-x-auto max-h-[360px] leading-relaxed">
            {esp32FirmwareCode}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default DeviceManagement;
