import { Telemetry } from '../../types';

export type VisualizationMode =
  | 'standard'
  | 'exploded'
  | 'wireframe'
  | 'xray'
  | 'cross-section';

export type CrossSectionAxis = 'longitudinal' | 'transverse';

export type SceneStage = 'ev-overview' | 'motor-focus';

export type BLDCPartId =
  | 'Outer Cylindrical Housing'
  | 'Front End Cover'
  | 'Central Output Shaft'
  | 'Drive-End & Rear Bearings'
  | 'Permanent Magnet Rotor'
  | 'NdFeB Permanent Magnets'
  | 'Laminated Stator Core'
  | 'Copper Stator Windings'
  | 'Rear End Cover'
  | 'Electrical Phase Terminals';

export interface BLDCPartSpec {
  id: BLDCPartId;
  shortLabel: string;
  material: string;
  desc: string;
  specs: string;
  explodeOrder: number;
  getMetric: (telemetry?: Telemetry | null) => string;
  getHealth: (temperature: number, vibrationRms: number, rpm: number) => string;
  getStatusBadge: (telemetry?: Telemetry | null) => 'Normal' | 'Warning' | 'Critical' | 'Slip Abnormality';
}

export const BLDC_PARTS: BLDCPartSpec[] = [
  {
    id: 'Outer Cylindrical Housing',
    shortLabel: 'Finned Housing',
    material: 'Anodized 6061-T6 Aluminum',
    desc: 'Black anodized cylindrical outer stator barrel featuring 44 precision longitudinal cooling fins and machined perimeter bolt flanges for passive & air-stream thermal dissipation.',
    specs: 'Finish: Hard Anodized Matte Black | Max Rating: 150°C (Class H)',
    explodeOrder: 6,
    getMetric: (t) => `${(t?.temperature ?? 58.2).toFixed(1)} °C`,
    getHealth: (temp) =>
      temp > 90
        ? 'Critical Thermal Overload'
        : temp > 75
        ? 'Elevated Heat Dissipation'
        : 'Normal Operating Temperature',
    getStatusBadge: (t) => {
      const temp = t?.temperature ?? 58.2;
      if (temp > 90) return 'Critical';
      if (temp > 75) return 'Warning';
      return 'Normal';
    },
  },
  {
    id: 'Front End Cover',
    shortLabel: 'Front Shield',
    material: 'CNC Anodized Aluminum / Steel Collar',
    desc: 'Stepped circular front drive-end housing shield with precision silver machined bearing retainer collar, recessed bolt circle, and EV drivetrain mounting interface.',
    specs: 'Bolt Circle: 10x M6 Socket Cap | Sealing: IP67 Shaft Lip Seal',
    explodeOrder: 2,
    getMetric: (t) => `${((t?.temperature ?? 58.2) * 0.91).toFixed(1)} °C`,
    getHealth: (temp) =>
      temp > 92 ? 'Thermal Expansion Stress' : 'Aligned & Sealed',
    getStatusBadge: (t) => ((t?.temperature ?? 58.2) > 92 ? 'Warning' : 'Normal'),
  },
  {
    id: 'Central Output Shaft',
    shortLabel: 'Output Shaft',
    material: '4140 Hardened Stainless Alloy',
    desc: 'Precision-ground central brushless rotor drive shaft with stepped bearing journals and machined keyway spline coupling directly to the EV rear half-shaft differential.',
    specs: 'Architecture: Brushless Direct Coupling | Max Speed: 6,000 RPM',
    explodeOrder: 1,
    getMetric: (t) => `${Math.round(t?.rpm ?? 1468)} RPM`,
    getHealth: (_temp, _vib, rpm) =>
      Math.abs(rpm - 1470) > 80
        ? 'Torque Ripple / Speed Deviation'
        : 'Synchronized Brushless Drive',
    getStatusBadge: (t) =>
      Math.abs((t?.rpm ?? 1468) - 1470) > 80 ? 'Slip Abnormality' : 'Normal',
  },
  {
    id: 'Drive-End & Rear Bearings',
    shortLabel: 'DE & NDE Bearings',
    material: 'High-Speed Chrome Steel 6208/6308',
    desc: 'Dual front Drive-End (DE) and rear Non-Drive-End (NDE) deep-groove ball bearings supporting radial EV drivetrain loads and maintaining concentric rotor air-gap.',
    specs: 'Type: Sealed Deep-Groove Ball Bearings | Clearance: C3 High-Speed',
    explodeOrder: 7,
    getMetric: (t) => `${(t?.vibration_rms ?? 1.15).toFixed(2)} mm/s`,
    getHealth: (_temp, vib) =>
      vib > 4.5
        ? 'Critical Bearing Spalling / Defect'
        : vib > 2.8
        ? 'Early Bearing Fatigue Warning'
        : 'Nominal ISO 10816 Zone A',
    getStatusBadge: (t) => {
      const vib = t?.vibration_rms ?? 1.15;
      if (vib > 4.5) return 'Critical';
      if (vib > 2.8) return 'Warning';
      return 'Normal';
    },
  },
  {
    id: 'Permanent Magnet Rotor',
    shortLabel: 'Rotor Drum & Impeller',
    material: 'Magnetic Steel Bell + Cooling Impeller',
    desc: 'Balanced cylindrical rotor back-iron carrier with integrated radial cooling impeller blades that circulate internal airflow across stator end-turns without brushes.',
    specs: 'Design: Outer-Rotor Flux Carrier | Dynamic Balance: G2.5',
    explodeOrder: 3,
    getMetric: (t) => `${Math.round(t?.rpm ?? 1468)} RPM`,
    getHealth: (_temp, vib, rpm) =>
      vib > 4.0
        ? 'Dynamic Rotor Imbalance Detected'
        : rpm < 50
        ? 'Rotor Stationary'
        : 'Balanced & Synchronized',
    getStatusBadge: (t) => ((t?.vibration_rms ?? 1.15) > 4.0 ? 'Warning' : 'Normal'),
  },
  {
    id: 'NdFeB Permanent Magnets',
    shortLabel: 'NdFeB Magnets',
    material: 'Sintered N52SH Rare-Earth Array',
    desc: '24 segmented curved-arc neodymium-iron-boron permanent magnet poles bonded radially around the rotor inner wall to generate high torque density.',
    specs: 'Grade: N52SH (Max Operating Temp 150°C) | Poles: 24 Segmented',
    explodeOrder: 4,
    getMetric: (t) => `${(t?.temperature ?? 58.2) > 100 ? 'Demag Risk' : 'Nominal Flux'}`,
    getHealth: (temp) =>
      temp > 105
        ? 'Critical Thermal Demagnetization Risk'
        : temp > 85
        ? 'Elevated Magnet Flux Heating'
        : 'Nominal Magnetic Flux Density',
    getStatusBadge: (t) => {
      const temp = t?.temperature ?? 58.2;
      if (temp > 105) return 'Critical';
      if (temp > 85) return 'Warning';
      return 'Normal';
    },
  },
  {
    id: 'Laminated Stator Core',
    shortLabel: 'Stator Core',
    material: '0.35mm M270 Silicon Steel Stack',
    desc: '24-slot precision-stamped silicon-steel stator lamination stack mounted on an internal aluminum carrier spider to minimize eddy-current core losses.',
    specs: 'Topology: 24-Slot Radial-Flux | Core Carrier: CNC Aluminum Hub',
    explodeOrder: 5,
    getMetric: (t) => `${(t?.temperature ?? 58.2).toFixed(1)} °C`,
    getHealth: (temp) =>
      temp > 95 ? 'High Core Hysteresis Heating' : 'Low Eddy-Current Loss',
    getStatusBadge: (t) => ((t?.temperature ?? 58.2) > 95 ? 'Warning' : 'Normal'),
  },
  {
    id: 'Copper Stator Windings',
    shortLabel: 'Copper Windings',
    material: '99.9% Enameled OFHC Copper (Class H)',
    desc: 'Three-phase (U/V/W) concentrated multi-turn enameled copper stator coils with dual-ended phase ring interconnections; zero brushes or mechanical commutator.',
    specs: 'Config: 3-Phase Star (Y) | Insulation: 200°C Polyimide Enamel',
    explodeOrder: 5,
    getMetric: (t) => `${(t?.current_load ?? 10.4).toFixed(1)} A`,
    getHealth: (temp) =>
      temp > 92
        ? 'Critical Copper Winding Thermal Stress'
        : temp > 78
        ? 'Elevated Phase Copper Loss (I²R)'
        : 'Nominal Phase Winding Resistance',
    getStatusBadge: (t) => {
      const temp = t?.temperature ?? 58.2;
      if (temp > 92) return 'Critical';
      if (temp > 78) return 'Warning';
      return 'Normal';
    },
  },
  {
    id: 'Rear End Cover',
    shortLabel: 'Rear Cover',
    material: 'Die-Cast Anodized Aluminum Bell',
    desc: 'Enclosed dark anodized rear motor end cover with recessed NDE bearing boss, 10 perimeter socket-head bolts, and heavy hex chassis mounting standoffs.',
    specs: 'Enclosure: Totally Enclosed (TEFC/IP67) | Mount: 4-Stud Rear Boss',
    explodeOrder: 8,
    getMetric: (t) => `${((t?.temperature ?? 58.2) * 0.88).toFixed(1)} °C`,
    getHealth: () => 'Structurally Sealed',
    getStatusBadge: () => 'Normal',
  },
  {
    id: 'Electrical Phase Terminals',
    shortLabel: 'Phase Terminals',
    material: 'Silicone HV Leads + M20 Glands + Hall Bus',
    desc: 'Three-phase high-current inverter connection harness with twin M20 compression cable glands, insulated phase boots, and 5-pin Hall-effect rotor position sensor block.',
    specs: 'Phases: U / V / W + 120° Hall Array | Bus: High-Current HV Cable',
    explodeOrder: 9,
    getMetric: (t) => `${(t?.current_load ?? 10.4).toFixed(1)} A @ ${Math.round(t?.voltage ?? 415)}V`,
    getHealth: (temp) =>
      temp > 95 ? 'High Phase Draw / Thermal Load' : 'Normal Phase Isolation',
    getStatusBadge: () => 'Normal',
  },
];

export const BLDC_PARTS_MAP: Record<BLDCPartId, BLDCPartSpec> = BLDC_PARTS.reduce(
  (acc, part) => {
    acc[part.id] = part;
    return acc;
  },
  {} as Record<BLDCPartId, BLDCPartSpec>
);

export function getBLDCPartAnchor3D(
  partId: string,
  explodeAmount: number
): [number, number, number] {
  const e = explodeAmount;
  switch (partId) {
    case 'Central Output Shaft':
      return [0, 0.35, 1.45 + 2.45 * e];
    case 'Drive-End & Rear Bearings':
      return [0.35, 0.45, 0.88 + 1.95 * e];
    case 'Front End Cover':
      return [0.75, 0.85, 0.92 + 1.45 * e];
    case 'Permanent Magnet Rotor':
      return [0.75, 0.85, 0.72 * e];
    case 'NdFeB Permanent Magnets':
      return [0, 1.0, 0.14 * e];
    case 'Copper Stator Windings':
      return [0.65, 0.65, -0.38 * e];
    case 'Laminated Stator Core':
      return [-0.65, 0.75, -0.88 * e];
    case 'Outer Cylindrical Housing':
      return [0, 1.38, -1.62 * e];
    case 'Rear End Cover':
      return [0, 1.05, -1.05 - 2.56 * e];
    case 'Electrical Phase Terminals':
      return [-0.55, -1.25, -1.18 - 2.98 * e];
    default:
      return [0, 0.5, 0];
  }
}
