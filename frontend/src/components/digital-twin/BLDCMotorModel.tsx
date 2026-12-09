import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  BLDCPartId,
  CrossSectionAxis,
  VisualizationMode,
} from './bldcMotorData';

export interface BLDCMotorModelProps {
  temperature: number;
  vibrationRms: number;
  rpm: number;
  viewMode: VisualizationMode;
  crossSectionAxis: CrossSectionAxis;
  explodeAmount: number; // 0..1
  selectedPart: BLDCPartId | string | null;
  onSelectPart?: (part: BLDCPartId) => void;
  interactiveParts?: boolean;
  inVehicleContext?: boolean;
  isVehicleHovered?: boolean;
  onVehicleMotorClick?: () => void;
  onVehicleMotorHover?: (hovered: boolean) => void;
}

const INTERNAL_PARTS = new Set<string>([
  'Permanent Magnet Rotor',
  'NdFeB Permanent Magnets',
  'Laminated Stator Core',
  'Copper Stator Windings',
]);

export const BLDCMotorModel: React.FC<BLDCMotorModelProps> = ({
  temperature,
  vibrationRms,
  rpm,
  viewMode,
  crossSectionAxis,
  explodeAmount,
  selectedPart,
  onSelectPart,
  interactiveParts = true,
  inVehicleContext = false,
  isVehicleHovered = false,
  onVehicleMotorClick,
  onVehicleMotorHover,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const housingGroupRef = useRef<THREE.Group>(null);
  const frontCoverGroupRef = useRef<THREE.Group>(null);
  const shaftGroupRef = useRef<THREE.Group>(null);
  const deBearingGroupRef = useRef<THREE.Group>(null);
  const ndeBearingGroupRef = useRef<THREE.Group>(null);
  const rotorDrumGroupRef = useRef<THREE.Group>(null);
  const magnetsGroupRef = useRef<THREE.Group>(null);
  const statorGroupRef = useRef<THREE.Group>(null);
  const windingsGroupRef = useRef<THREE.Group>(null);
  const rearCoverGroupRef = useRef<THREE.Group>(null);
  const terminalsGroupRef = useRef<THREE.Group>(null);

  const rotorSpinRef = useRef<THREE.Group>(null);
  const magnetSpinRef = useRef<THREE.Group>(null);
  const shaftSpinRef = useRef<THREE.Group>(null);

  const [hoveredPart, setHoveredPart] = useState<BLDCPartId | null>(null);
  const currentExplodeRef = useRef(inVehicleContext ? 0 : explodeAmount);
  const cutPlaneConstantRef = useRef(!inVehicleContext && viewMode === 'cross-section' ? 0 : 2.0);

  // Single reusable clipping plane for CAD cross-section mode
  const clipPlaneRef = useRef<THREE.Plane>(
    new THREE.Plane(
      crossSectionAxis === 'transverse'
        ? new THREE.Vector3(0, 0, -1)
        : new THREE.Vector3(-1, 0, 0),
      !inVehicleContext && viewMode === 'cross-section' ? 0 : 2.0
    )
  );

  // Bind clipping plane across motor materials centrally (keeping shaft uncut in longitudinal cutaway)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const activePlane = [clipPlaneRef.current];
    const isLongitudinalCut =
      !inVehicleContext && viewMode === 'cross-section' && crossSectionAxis === 'longitudinal';

    const shaftObjects = new Set<THREE.Object3D>();
    if (shaftGroupRef.current) {
      shaftGroupRef.current.traverse((obj) => shaftObjects.add(obj));
    }

    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || obj.name === 'cross-section-ring') return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const excludeShaft = isLongitudinalCut && shaftObjects.has(obj);
      for (const mat of mats) {
        if (mat && 'clippingPlanes' in mat) {
          mat.clippingPlanes = excludeShaft ? null : activePlane;
          mat.needsUpdate = true;
        }
      }
    });
  }, [viewMode, crossSectionAxis, inVehicleContext]);

  // Thermal color influence for outer housing (preserves signature black anodized look under normal temps)
  const housingColor = useMemo(() => {
    if (viewMode === 'wireframe') return new THREE.Color('#94A3B8');
    if (viewMode === 'xray') return new THREE.Color('#64748B');
    if (temperature < 68) return new THREE.Color('#191B20'); // Matte black anodized aluminum
    if (temperature < 82) return new THREE.Color('#472A1E'); // Warm heat soak tint
    if (temperature < 95) return new THREE.Color('#C8531E'); // High thermal warning
    return new THREE.Color('#DC2626'); // Critical thermal alert
  }, [temperature, viewMode]);

  const thermalEmissiveIntensity = useMemo(() => {
    if (temperature <= 78) return 0;
    return Math.min(0.65, (temperature - 78) * 0.025);
  }, [temperature]);

  // =========================================================================
  // PROCEDURAL GEOMETRIES (Memoized once — shared across all render modes)
  // =========================================================================
  const geometries = useMemo(() => {
    // 1. Hollow Cylindrical Outer Housing Barrel (LatheGeometry along Y -> rotated to Z)
    const barrelPts = [
      new THREE.Vector2(1.10, -0.82),
      new THREE.Vector2(1.27, -0.82),
      new THREE.Vector2(1.27, -0.71),
      new THREE.Vector2(1.22, -0.69),
      new THREE.Vector2(1.22, 0.69),
      new THREE.Vector2(1.27, 0.71),
      new THREE.Vector2(1.27, 0.82),
      new THREE.Vector2(1.10, 0.82),
      new THREE.Vector2(1.10, -0.82),
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPts, 48);
    barrelGeo.rotateX(Math.PI / 2);

    // Longitudinal Cooling Fin Geometry (44 fins around circumference)
    const finGeo = new THREE.BoxGeometry(0.15, 0.032, 1.32);
    const seamRibGeo = new THREE.BoxGeometry(0.11, 0.14, 1.32);

    // 2. Stepped Front End Cover (LatheGeometry with bearing recess)
    const frontCoverPts = [
      new THREE.Vector2(0.41, 0.78),
      new THREE.Vector2(0.76, 0.78),
      new THREE.Vector2(0.82, 0.82),
      new THREE.Vector2(1.27, 0.82),
      new THREE.Vector2(1.27, 0.93),
      new THREE.Vector2(1.12, 0.96),
      new THREE.Vector2(0.80, 0.96),
      new THREE.Vector2(0.75, 1.02),
      new THREE.Vector2(0.43, 1.02),
      new THREE.Vector2(0.41, 0.96),
      new THREE.Vector2(0.41, 0.78),
    ];
    const frontCoverGeo = new THREE.LatheGeometry(frontCoverPts, 48);
    frontCoverGeo.rotateX(Math.PI / 2);

    // Front Silver Machined Bearing Collar Ring (Ref 03 signature silver ring)
    const silverCollarPts = [
      new THREE.Vector2(0.42, 0.98),
      new THREE.Vector2(0.70, 0.98),
      new THREE.Vector2(0.70, 1.035),
      new THREE.Vector2(0.42, 1.035),
      new THREE.Vector2(0.42, 0.98),
    ];
    const silverCollarGeo = new THREE.LatheGeometry(silverCollarPts, 40);
    silverCollarGeo.rotateX(Math.PI / 2);

    // 3. Rear End Cover (LatheGeometry enclosed dome with recessed bearing seat)
    const rearCoverPts = [
      new THREE.Vector2(0.0, -1.12),
      new THREE.Vector2(0.38, -1.12),
      new THREE.Vector2(0.44, -1.07),
      new THREE.Vector2(1.06, -1.05),
      new THREE.Vector2(1.27, -0.94),
      new THREE.Vector2(1.27, -0.82),
      new THREE.Vector2(0.36, -0.82),
      new THREE.Vector2(0.36, -0.95),
      new THREE.Vector2(0.0, -0.95),
    ];
    const rearCoverGeo = new THREE.LatheGeometry(rearCoverPts, 48);
    rearCoverGeo.rotateX(Math.PI / 2);

    // 4. Rotor Drum / Cup Carrier (Hollow magnetic back-iron ring + rear web)
    const rotorDrumPts = [
      new THREE.Vector2(0.24, -0.62),
      new THREE.Vector2(1.00, -0.62),
      new THREE.Vector2(1.07, -0.56),
      new THREE.Vector2(1.07, 0.56),
      new THREE.Vector2(0.99, 0.56),
      new THREE.Vector2(0.99, -0.50),
      new THREE.Vector2(0.24, -0.50),
      new THREE.Vector2(0.24, -0.62),
    ];
    const rotorDrumGeo = new THREE.LatheGeometry(rotorDrumPts, 44);
    rotorDrumGeo.rotateX(Math.PI / 2);

    // Rotor Impeller Fan Blade (Ref 02 angled radial cooling vanes)
    const impellerBladeGeo = new THREE.BoxGeometry(0.24, 0.03, 0.14);

    // 5. Segmented NdFeB Permanent Magnet Pole Block (24 poles)
    const magnetGeo = new THREE.BoxGeometry(0.055, 0.21, 0.96);

    // 6. 24-Slot Toothed Laminated Stator Core (ExtrudeGeometry)
    const statorShape = new THREE.Shape();
    const numSlots = 24;
    const innerYokeR = 0.54;
    const toothBaseR = 0.65;
    const toothTipR = 0.875;
    // Outer toothed contour
    for (let i = 0; i < numSlots; i++) {
      const aCenter = (i * Math.PI * 2) / numSlots;
      const halfSlot = (Math.PI * 2) / numSlots / 2;
      const aSlotStart = aCenter - halfSlot;
      const aToothStart = aCenter - halfSlot * 0.42;
      const aTipStart = aCenter - halfSlot * 0.62;
      const aTipEnd = aCenter + halfSlot * 0.62;
      const aToothEnd = aCenter + halfSlot * 0.42;

      const p0x = Math.cos(aSlotStart) * toothBaseR;
      const p0y = Math.sin(aSlotStart) * toothBaseR;
      if (i === 0) statorShape.moveTo(p0x, p0y);
      else statorShape.lineTo(p0x, p0y);

      statorShape.lineTo(Math.cos(aToothStart) * toothBaseR, Math.sin(aToothStart) * toothBaseR);
      statorShape.lineTo(Math.cos(aToothStart) * (toothTipR - 0.03), Math.sin(aToothStart) * (toothTipR - 0.03));
      statorShape.lineTo(Math.cos(aTipStart) * toothTipR, Math.sin(aTipStart) * toothTipR);
      statorShape.lineTo(Math.cos(aTipEnd) * toothTipR, Math.sin(aTipEnd) * toothTipR);
      statorShape.lineTo(Math.cos(aToothEnd) * (toothTipR - 0.03), Math.sin(aToothEnd) * (toothTipR - 0.03));
      statorShape.lineTo(Math.cos(aToothEnd) * toothBaseR, Math.sin(aToothEnd) * toothBaseR);
    }
    statorShape.closePath();

    const statorHole = new THREE.Path();
    statorHole.absarc(0, 0, innerYokeR, 0, Math.PI * 2, true);
    statorShape.holes.push(statorHole);

    const statorCoreGeo = new THREE.ExtrudeGeometry(statorShape, {
      depth: 0.90,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 2,
    });
    statorCoreGeo.translate(0, 0, -0.45);

    // Central Stator Spider Hub (Ref 01 machined silver hub)
    const hubRingGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.36, 32, 1, false);
    hubRingGeo.rotateX(Math.PI / 2);

    // 7. Concentrated Copper Coil Winding Block (wrapped per stator tooth)
    const coilShape = new THREE.Shape();
    coilShape.moveTo(-0.075, -0.50);
    coilShape.lineTo(0.075, -0.50);
    coilShape.lineTo(0.095, -0.46);
    coilShape.lineTo(0.095, 0.46);
    coilShape.lineTo(0.075, 0.50);
    coilShape.lineTo(-0.075, 0.50);
    coilShape.lineTo(-0.095, 0.46);
    coilShape.lineTo(-0.095, -0.46);
    coilShape.closePath();

    const coilHole = new THREE.Path();
    coilHole.moveTo(-0.042, -0.43);
    coilHole.lineTo(0.042, -0.43);
    coilHole.lineTo(0.042, 0.43);
    coilHole.lineTo(-0.042, 0.43);
    coilHole.closePath();
    coilShape.holes.push(coilHole);

    const copperCoilGeo = new THREE.ExtrudeGeometry(coilShape, {
      depth: 0.17,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    copperCoilGeo.translate(0, 0, -0.085);
    copperCoilGeo.rotateY(Math.PI / 2);

    // 8. Electrical 3-Phase Braided Cable Tube (Ref 01 exiting rear cover)
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.38, -0.96, -0.92),
      new THREE.Vector3(-0.48, -1.16, -1.35),
      new THREE.Vector3(-0.86, -1.24, -1.62),
      new THREE.Vector3(-1.35, -1.06, -1.45),
    ]);
    const mainCableGeo = new THREE.TubeGeometry(cableCurve, 24, 0.055, 12, false);

    // Secondary Sensor Cable Tube
    const sensorCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.38, -0.96, -0.92),
      new THREE.Vector3(0.50, -1.14, -1.32),
      new THREE.Vector3(0.84, -1.18, -1.55),
    ]);
    const sensorCableGeo = new THREE.TubeGeometry(sensorCurve, 20, 0.036, 10, false);

    // Fastener / Bolt Geometry
    const boltGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.06, 6);
    boltGeo.rotateX(Math.PI / 2);

    const bearingBallGeo = new THREE.SphereGeometry(0.046, 12, 12);

    return {
      barrelGeo,
      finGeo,
      seamRibGeo,
      frontCoverGeo,
      silverCollarGeo,
      rearCoverGeo,
      rotorDrumGeo,
      impellerBladeGeo,
      magnetGeo,
      statorCoreGeo,
      hubRingGeo,
      copperCoilGeo,
      mainCableGeo,
      sensorCableGeo,
      boltGeo,
      bearingBallGeo,
    };
  }, []);

  // Precomputed radial fin angles (44 fins leaving 4 quadrant structural seam ribs)
  const finAngles = useMemo(() => {
    const angles: number[] = [];
    const total = 48;
    for (let i = 0; i < total; i++) {
      if (i % 12 === 0) continue; // reserve 4 quadrant vertical/horizontal boss ribs
      angles.push((i * Math.PI * 2) / total);
    }
    return angles;
  }, []);

  const seamAngles = useMemo(() => [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2], []);

  const perimeterBoltAngles = useMemo(
    () => Array.from({ length: 10 }, (_, i) => (i * Math.PI * 2) / 10),
    []
  );

  const slotAngles = useMemo(
    () => Array.from({ length: 24 }, (_, i) => (i * Math.PI * 2) / 24),
    []
  );

  const impellerAngles = useMemo(
    () => Array.from({ length: 16 }, (_, i) => (i * Math.PI * 2) / 16),
    []
  );

  // =========================================================================
  // FRAME ANIMATION: Rotor RPM, Vibration Micro-Jitter, Explode Lerp, Clip Plane
  // =========================================================================
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    // 1. Rotor, Magnets & Output Shaft rotation proportional to live RPM
    if (rpm > 0) {
      const omega = (rpm / 60) * 2 * Math.PI * dt * 0.35;
      if (rotorSpinRef.current) rotorSpinRef.current.rotation.z += omega;
      if (magnetSpinRef.current) magnetSpinRef.current.rotation.z += omega;
      if (shaftSpinRef.current) shaftSpinRef.current.rotation.z += omega;
    }

    // 2. High-frequency RMS vibration displacement (disabled cleanly when inside EV overview)
    if (rootRef.current) {
      if (!inVehicleContext && vibrationRms > 1.0) {
        const vibAmp = Math.min(0.036, (vibrationRms - 1.0) * 0.0045);
        const freq = 52.0;
        rootRef.current.position.y = Math.sin(state.clock.elapsedTime * freq) * vibAmp;
        rootRef.current.position.x = Math.cos(state.clock.elapsedTime * freq * 1.3) * vibAmp * 0.55;
      } else {
        rootRef.current.position.y = 0;
        rootRef.current.position.x = 0;
      }
    }

    // 3. Smooth axial exploded-view interpolation along Z
    const targetExplode = inVehicleContext ? 0 : explodeAmount;
    currentExplodeRef.current = THREE.MathUtils.lerp(
      currentExplodeRef.current,
      targetExplode,
      1 - Math.exp(-7.5 * dt)
    );
    const e = currentExplodeRef.current;

    if (shaftGroupRef.current) shaftGroupRef.current.position.z = 2.45 * e;
    if (deBearingGroupRef.current) deBearingGroupRef.current.position.z = 1.95 * e;
    if (frontCoverGroupRef.current) frontCoverGroupRef.current.position.z = 1.45 * e;
    if (rotorDrumGroupRef.current) rotorDrumGroupRef.current.position.z = 0.72 * e;
    if (magnetsGroupRef.current) magnetsGroupRef.current.position.z = 0.14 * e;
    if (windingsGroupRef.current) windingsGroupRef.current.position.z = -0.38 * e;
    if (statorGroupRef.current) statorGroupRef.current.position.z = -0.88 * e;
    if (housingGroupRef.current) housingGroupRef.current.position.z = -1.62 * e;
    if (ndeBearingGroupRef.current) ndeBearingGroupRef.current.position.z = -2.18 * e;
    if (rearCoverGroupRef.current) rearCoverGroupRef.current.position.z = -2.56 * e;
    if (terminalsGroupRef.current) terminalsGroupRef.current.position.z = -2.98 * e;

    // 4. Smooth Cross-Section Clipping Plane
    const isCrossSection = !inVehicleContext && viewMode === 'cross-section';
    const plane = clipPlaneRef.current;
    if (isCrossSection) {
      if (crossSectionAxis === 'longitudinal') {
        plane.normal.set(-1, 0, 0);
      } else {
        plane.normal.set(0, 0, -1);
      }
      cutPlaneConstantRef.current = THREE.MathUtils.lerp(
        cutPlaneConstantRef.current,
        0.0,
        1 - Math.exp(-12 * dt)
      );
    } else {
      cutPlaneConstantRef.current = THREE.MathUtils.lerp(
        cutPlaneConstantRef.current,
        2.5,
        1 - Math.exp(-12 * dt)
      );
    }
    plane.constant = cutPlaneConstantRef.current;
  });

  // Helper: Click & Hover handlers
  const bindPartEvents = (partId: BLDCPartId) => ({
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (inVehicleContext) {
        onVehicleMotorClick?.();
      } else if (interactiveParts) {
        onSelectPart?.(partId);
      }
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
      if (inVehicleContext) {
        onVehicleMotorHover?.(true);
      } else if (interactiveParts) {
        setHoveredPart(partId);
      }
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = 'auto';
      if (inVehicleContext) {
        onVehicleMotorHover?.(false);
      } else if (interactiveParts) {
        setHoveredPart((prev) => (prev === partId ? null : prev));
      }
    },
  });

  const isWireframe = !inVehicleContext && viewMode === 'wireframe';
  const isXray = !inVehicleContext && viewMode === 'xray';
  const inspectingInternalInStandard =
    !inVehicleContext &&
    viewMode === 'standard' &&
    explodeAmount < 0.15 &&
    selectedPart !== null &&
    INTERNAL_PARTS.has(selectedPart);

  const shellTransparent = isXray || inspectingInternalInStandard;
  const shellOpacity = isXray ? 0.16 : inspectingInternalInStandard ? 0.22 : 1.0;
  const rotorTransparent =
    isXray ||
    (inspectingInternalInStandard &&
      selectedPart !== 'Permanent Magnet Rotor');
  const rotorOpacity = isXray ? 0.22 : rotorTransparent ? 0.28 : 1.0;

  const isHighlighted = (partId: BLDCPartId) =>
    inVehicleContext ? isVehicleHovered : selectedPart === partId || hoveredPart === partId;

  const activeSelectionColor = '#FF6D29';

  const getEmissive = (partId: BLDCPartId, baseIntensity = 0): { color: string | THREE.Color; intensity: number } => {
    if (inVehicleContext) {
      return {
        color: '#FF6D29',
        intensity: isVehicleHovered ? 0.42 : 0.14,
      };
    }
    if (selectedPart === partId) {
      return { color: activeSelectionColor, intensity: 0.42 };
    }
    if (hoveredPart === partId) {
      return { color: '#FF8447', intensity: 0.24 };
    }
    return { color: '#000000', intensity: baseIntensity };
  };

  return (
    <group ref={rootRef}>
      {/* =================================================================
          1. OUTER CYLINDRICAL HOUSING & 44 LONGITUDINAL COOLING FINS
         ================================================================= */}
      <group ref={housingGroupRef} {...bindPartEvents('Outer Cylindrical Housing')}>
        <mesh geometry={geometries.barrelGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={isHighlighted('Outer Cylindrical Housing') ? '#FF7D3B' : housingColor}
            wireframe={isWireframe}
            transparent={shellTransparent}
            opacity={shellOpacity}
            depthWrite={!shellTransparent}
            metalness={isWireframe ? 0.2 : 0.78}
            roughness={isWireframe ? 0.5 : 0.34}
            side={THREE.DoubleSide}
            emissive={
              isHighlighted('Outer Cylindrical Housing')
                ? activeSelectionColor
                : temperature > 78
                ? housingColor
                : '#000000'
            }
            emissiveIntensity={
              isHighlighted('Outer Cylindrical Housing')
                ? inVehicleContext
                  ? isVehicleHovered
                    ? 0.45
                    : 0.16
                  : 0.35
                : thermalEmissiveIntensity
            }
          />
        </mesh>

        {/* 44 Longitudinal Cooling Fins */}
        {finAngles.map((angle, idx) => (
          <mesh
            key={`fin-${idx}`}
            geometry={geometries.finGeo}
            position={[Math.cos(angle) * 1.28, Math.sin(angle) * 1.28, 0]}
            rotation={[0, 0, angle]}
            castShadow
          >
            <meshStandardMaterial
              color={
                isHighlighted('Outer Cylindrical Housing')
                  ? '#FF7D3B'
                  : isWireframe
                  ? '#64748B'
                  : housingColor
              }
              wireframe={isWireframe}
              transparent={shellTransparent}
              opacity={shellTransparent ? 0.22 : 1.0}
              depthWrite={!shellTransparent}
              metalness={0.82}
              roughness={0.32}
              emissive={getEmissive('Outer Cylindrical Housing').color}
              emissiveIntensity={getEmissive('Outer Cylindrical Housing').intensity * 0.6}
            />
          </mesh>
        ))}

        {/* 4 Quadrant Structural Boss Ribs (matching Ref 03) */}
        {seamAngles.map((angle, idx) => (
          <mesh
            key={`seam-${idx}`}
            geometry={geometries.seamRibGeo}
            position={[Math.cos(angle) * 1.26, Math.sin(angle) * 1.26, 0]}
            rotation={[0, 0, angle]}
          >
            <meshStandardMaterial
              color={isWireframe ? '#94A3B8' : housingColor}
              wireframe={isWireframe}
              transparent={shellTransparent}
              opacity={shellTransparent ? 0.22 : 1.0}
              depthWrite={!shellTransparent}
              metalness={0.8}
              roughness={0.35}
            />
          </mesh>
        ))}
      </group>

      {/* =================================================================
          2. FRONT END COVER & MACHINED SILVER COLLAR (Refs 03 & 04)
         ================================================================= */}
      <group ref={frontCoverGroupRef} {...bindPartEvents('Front End Cover')}>
        <mesh geometry={geometries.frontCoverGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={
              isHighlighted('Front End Cover')
                ? '#FF7D3B'
                : isWireframe
                ? '#CBD5E1'
                : '#191B20'
            }
            wireframe={isWireframe}
            transparent={shellTransparent}
            opacity={shellOpacity}
            depthWrite={!shellTransparent}
            metalness={0.8}
            roughness={0.32}
            side={THREE.DoubleSide}
            emissive={getEmissive('Front End Cover').color}
            emissiveIntensity={getEmissive('Front End Cover').intensity}
          />
        </mesh>

        {/* Machined Silver Bearing Collar Ring */}
        <mesh geometry={geometries.silverCollarGeo}>
          <meshStandardMaterial
            color={isHighlighted('Front End Cover') ? '#FFAD7A' : '#D1D5DB'}
            wireframe={isWireframe}
            transparent={shellTransparent}
            opacity={shellTransparent ? 0.45 : 1.0}
            depthWrite={!shellTransparent}
            metalness={0.92}
            roughness={0.18}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 10 Perimeter Socket-Head Cap Bolts */}
        {perimeterBoltAngles.map((angle, i) => (
          <mesh
            key={`f-bolt-${i}`}
            geometry={geometries.boltGeo}
            position={[Math.cos(angle) * 1.18, Math.sin(angle) * 1.18, 0.94]}
          >
            <meshStandardMaterial
              color="#E2E8F0"
              wireframe={isWireframe}
              transparent={shellTransparent}
              opacity={shellTransparent ? 0.4 : 1.0}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* =================================================================
          3. CENTRAL HARDENED STAINLESS OUTPUT SHAFT (Refs 01, 02, 03)
         ================================================================= */}
      <group ref={shaftGroupRef} {...bindPartEvents('Central Output Shaft')}>
        <group ref={shaftSpinRef}>
          {/* Main Output Shaft Extension (+Z) */}
          <mesh position={[0, 0, 1.30]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.185, 0.185, 1.30, 28]} />
            <meshStandardMaterial
              color={isHighlighted('Central Output Shaft') ? '#FF8447' : '#D8DEE6'}
              wireframe={isWireframe}
              metalness={0.93}
              roughness={0.16}
              emissive={getEmissive('Central Output Shaft').color}
              emissiveIntensity={getEmissive('Central Output Shaft').intensity}
            />
          </mesh>

          {/* Chamfered Shaft Tip */}
          <mesh position={[0, 0, 1.98]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.145, 0.185, 0.06, 28]} />
            <meshStandardMaterial
              color="#CBD5E1"
              wireframe={isWireframe}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>

          {/* Stepped Internal Rotor Journal */}
          <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.23, 0.23, 1.68, 28]} />
            <meshStandardMaterial
              color={isHighlighted('Central Output Shaft') ? '#FF8447' : '#94A3B8'}
              wireframe={isWireframe}
              metalness={0.88}
              roughness={0.25}
              emissive={getEmissive('Central Output Shaft').color}
              emissiveIntensity={getEmissive('Central Output Shaft').intensity}
            />
          </mesh>

          {/* Machined Drive Keyway Slot */}
          <mesh position={[0, 0.165, 1.48]}>
            <boxGeometry args={[0.065, 0.055, 0.62]} />
            <meshStandardMaterial
              color="#1E293B"
              wireframe={isWireframe}
              metalness={0.6}
              roughness={0.45}
            />
          </mesh>
        </group>
      </group>

      {/* =================================================================
          4A. DRIVE-END (DE) BALL BEARING ASSEMBLY (Refs 02 & 03)
         ================================================================= */}
      <group ref={deBearingGroupRef} {...bindPartEvents('Drive-End & Rear Bearings')}>
        <group position={[0, 0, 0.89]}>
          {/* Outer Bearing Race */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.41, 0.41, 0.14, 32, 1, true]} />
            <meshStandardMaterial
              color={
                isHighlighted('Drive-End & Rear Bearings')
                  ? '#FF6D29'
                  : vibrationRms > 4.5
                  ? '#EF4444'
                  : '#94A3B8'
              }
              wireframe={isWireframe}
              metalness={0.9}
              roughness={0.2}
              side={THREE.DoubleSide}
              emissive={getEmissive('Drive-End & Rear Bearings').color}
              emissiveIntensity={getEmissive('Drive-End & Rear Bearings').intensity}
            />
          </mesh>
          {/* Inner Bearing Race */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.23, 0.23, 0.14, 28, 1, true]} />
            <meshStandardMaterial
              color="#CBD5E1"
              wireframe={isWireframe}
              metalness={0.92}
              roughness={0.18}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* 12 Chrome Steel Bearing Balls */}
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i * Math.PI * 2) / 12;
            return (
              <mesh
                key={`de-ball-${i}`}
                geometry={geometries.bearingBallGeo}
                position={[Math.cos(a) * 0.315, Math.sin(a) * 0.315, 0]}
              >
                <meshStandardMaterial
                  color={vibrationRms > 3.5 ? '#F59E0B' : '#E2E8F0'}
                  wireframe={isWireframe}
                  metalness={0.96}
                  roughness={0.1}
                />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* =================================================================
          4B. NON-DRIVE-END (NDE) REAR BALL BEARING ASSEMBLY
         ================================================================= */}
      <group ref={ndeBearingGroupRef} {...bindPartEvents('Drive-End & Rear Bearings')}>
        <group position={[0, 0, -0.86]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 0.12, 28, 1, true]} />
            <meshStandardMaterial
              color={isHighlighted('Drive-End & Rear Bearings') ? '#FF6D29' : '#94A3B8'}
              wireframe={isWireframe}
              metalness={0.9}
              roughness={0.22}
              side={THREE.DoubleSide}
              emissive={getEmissive('Drive-End & Rear Bearings').color}
              emissiveIntensity={getEmissive('Drive-End & Rear Bearings').intensity}
            />
          </mesh>
          {Array.from({ length: 10 }).map((_, i) => {
            const a = (i * Math.PI * 2) / 10;
            return (
              <mesh
                key={`nde-ball-${i}`}
                geometry={geometries.bearingBallGeo}
                scale={0.82}
                position={[Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0]}
              >
                <meshStandardMaterial
                  color="#E2E8F0"
                  wireframe={isWireframe}
                  metalness={0.96}
                  roughness={0.1}
                />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* =================================================================
          5. PERMANENT MAGNET ROTOR DRUM & COOLING IMPELLER (Refs 01 & 02)
         ================================================================= */}
      <group ref={rotorDrumGroupRef} {...bindPartEvents('Permanent Magnet Rotor')}>
        <group ref={rotorSpinRef}>
          <mesh geometry={geometries.rotorDrumGeo} castShadow>
            <meshStandardMaterial
              color={
                isHighlighted('Permanent Magnet Rotor')
                  ? '#FF7D3B'
                  : isWireframe
                  ? '#94A3B8'
                  : '#64748B'
              }
              wireframe={isWireframe}
              transparent={rotorTransparent}
              opacity={rotorOpacity}
              depthWrite={!rotorTransparent}
              metalness={0.86}
              roughness={0.25}
              side={THREE.DoubleSide}
              emissive={getEmissive('Permanent Magnet Rotor').color}
              emissiveIntensity={getEmissive('Permanent Magnet Rotor').intensity}
            />
          </mesh>

          {/* 16 Angled Radial Cooling Impeller Blades (Ref 02) */}
          {impellerAngles.map((angle, i) => (
            <mesh
              key={`imp-${i}`}
              geometry={geometries.impellerBladeGeo}
              position={[Math.cos(angle) * 0.62, Math.sin(angle) * 0.62, -0.66]}
              rotation={[0.42, 0, angle]}
            >
              <meshStandardMaterial
                color={isHighlighted('Permanent Magnet Rotor') ? '#FF945C' : '#334155'}
                wireframe={isWireframe}
                metalness={0.7}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* =================================================================
          6. 24 SEGMENTED NdFeB N52 PERMANENT MAGNETS (Ref 01)
         ================================================================= */}
      <group ref={magnetsGroupRef} {...bindPartEvents('NdFeB Permanent Magnets')}>
        <group ref={magnetSpinRef}>
          {slotAngles.map((angle, i) => {
            const isNorthPole = i % 2 === 0;
            return (
              <mesh
                key={`mag-${i}`}
                geometry={geometries.magnetGeo}
                position={[Math.cos(angle) * 0.945, Math.sin(angle) * 0.945, 0.04]}
                rotation={[0, 0, angle]}
              >
                <meshStandardMaterial
                  color={
                    isHighlighted('NdFeB Permanent Magnets')
                      ? '#FF6D29'
                      : isWireframe
                      ? '#38BDF8'
                      : isNorthPole
                      ? '#CBD5E1'
                      : '#94A3B8'
                  }
                  wireframe={isWireframe}
                  metalness={0.92}
                  roughness={0.18}
                  emissive={getEmissive('NdFeB Permanent Magnets').color}
                  emissiveIntensity={getEmissive('NdFeB Permanent Magnets').intensity}
                />
              </mesh>
            );
          })}
        </group>
      </group>

      {/* =================================================================
          7. 24-SLOT LAMINATED SILICON-STEEL STATOR CORE & HUB (Refs 01 & 02)
         ================================================================= */}
      <group ref={statorGroupRef} {...bindPartEvents('Laminated Stator Core')}>
        <mesh geometry={geometries.statorCoreGeo} castShadow>
          <meshStandardMaterial
            color={
              isHighlighted('Laminated Stator Core')
                ? '#FF7D3B'
                : isWireframe
                ? '#9CA3AF'
                : '#4B5563'
            }
            wireframe={isWireframe}
            metalness={0.82}
            roughness={0.35}
            side={THREE.DoubleSide}
            emissive={getEmissive('Laminated Stator Core').color}
            emissiveIntensity={getEmissive('Laminated Stator Core').intensity}
          />
        </mesh>

        {/* Central Aluminum Stator Carrier Hub (Ref 01) */}
        <mesh geometry={geometries.hubRingGeo}>
          <meshStandardMaterial
            color={isHighlighted('Laminated Stator Core') ? '#FF945C' : '#CBD5E1'}
            wireframe={isWireframe}
            metalness={0.88}
            roughness={0.24}
          />
        </mesh>
      </group>

      {/* =================================================================
          8. THREE-PHASE CONCENTRATED COPPER STATOR WINDINGS (Refs 01 & 02)
         ================================================================= */}
      <group ref={windingsGroupRef} {...bindPartEvents('Copper Stator Windings')}>
        {slotAngles.map((angle, i) => (
          <mesh
            key={`coil-${i}`}
            geometry={geometries.copperCoilGeo}
            position={[Math.cos(angle) * 0.745, Math.sin(angle) * 0.745, 0]}
            rotation={[0, 0, angle]}
          >
            <meshStandardMaterial
              color={
                isHighlighted('Copper Stator Windings')
                  ? '#FF8C42'
                  : isWireframe
                  ? '#F97316'
                  : '#C86428'
              }
              wireframe={isWireframe}
              metalness={0.86}
              roughness={0.22}
              side={THREE.DoubleSide}
              emissive={
                isHighlighted('Copper Stator Windings')
                  ? '#FF6D29'
                  : temperature > 88
                  ? '#EF4444'
                  : '#3B1806'
              }
              emissiveIntensity={
                isHighlighted('Copper Stator Windings')
                  ? 0.55
                  : temperature > 88
                  ? 0.4
                  : 0.22
              }
            />
          </mesh>
        ))}

        {/* 3-Phase Copper Busbar Crown Interconnect Rings */}
        {[0.61, 0.67, 0.73].map((radius, idx) => (
          <mesh key={`phase-ring-${idx}`} position={[0, 0, -0.51]}>
            <torusGeometry args={[radius, 0.022, 10, 48]} />
            <meshStandardMaterial
              color={isWireframe ? '#FB923C' : '#D97736'}
              wireframe={isWireframe}
              metalness={0.88}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* =================================================================
          9. ENCLOSED REAR END COVER & MOUNTING BOSSES (Refs 03 & 04)
         ================================================================= */}
      <group ref={rearCoverGroupRef} {...bindPartEvents('Rear End Cover')}>
        <mesh geometry={geometries.rearCoverGeo} castShadow receiveShadow>
          <meshStandardMaterial
            color={
              isHighlighted('Rear End Cover')
                ? '#FF7D3B'
                : isWireframe
                ? '#CBD5E1'
                : '#17191E'
            }
            wireframe={isWireframe}
            transparent={shellTransparent}
            opacity={shellOpacity}
            depthWrite={!shellTransparent}
            metalness={0.78}
            roughness={0.36}
            side={THREE.DoubleSide}
            emissive={getEmissive('Rear End Cover').color}
            emissiveIntensity={getEmissive('Rear End Cover').intensity}
          />
        </mesh>

        {/* Central Rear Hub Cap Boss (Ref 04 silver center cap) */}
        <mesh position={[0, 0, -1.11]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.31, 0.33, 0.08, 32]} />
          <meshStandardMaterial
            color="#CBD5E1"
            wireframe={isWireframe}
            transparent={shellTransparent}
            opacity={shellTransparent ? 0.35 : 1.0}
            metalness={0.92}
            roughness={0.2}
          />
        </mesh>

        {/* 4 Heavy Hex Mounting Standoffs (Ref 04) */}
        {[0.25, 0.75, 1.25, 1.75].map((q, idx) => {
          const a = q * Math.PI;
          return (
            <mesh
              key={`r-stud-${idx}`}
              position={[Math.cos(a) * 0.62, Math.sin(a) * 0.62, -1.14]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.10, 0.11, 0.16, 6]} />
              <meshStandardMaterial
                color="#9CA3AF"
                wireframe={isWireframe}
                transparent={shellTransparent}
                opacity={shellTransparent ? 0.35 : 1.0}
                metalness={0.9}
                roughness={0.25}
              />
            </mesh>
          );
        })}

        {/* 10 Rear Perimeter Socket Bolts */}
        {perimeterBoltAngles.map((angle, i) => (
          <mesh
            key={`r-bolt-${i}`}
            geometry={geometries.boltGeo}
            position={[Math.cos(angle) * 1.18, Math.sin(angle) * 1.18, -0.96]}
          >
            <meshStandardMaterial
              color="#E2E8F0"
              wireframe={isWireframe}
              transparent={shellTransparent}
              opacity={shellTransparent ? 0.35 : 1.0}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* =================================================================
          10. ELECTRICAL PHASE CONNECTIONS, GLANDS & HARNESS (Refs 01, 03, 04)
         ================================================================= */}
      <group ref={terminalsGroupRef} {...bindPartEvents('Electrical Phase Terminals')}>
        {/* Dual Lower Threaded Cable Glands (Ref 03) */}
        {[-0.38, 0.38].map((xPos, idx) => (
          <group key={`gland-${idx}`} position={[xPos, -0.96, -0.92]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh name="cross-section-ring">
              <cylinderGeometry args={[0.11, 0.12, 0.22, 6]} />
              <meshStandardMaterial
                color={isHighlighted('Electrical Phase Terminals') ? '#FF6D29' : '#94A3B8'}
                wireframe={isWireframe}
                metalness={0.88}
                roughness={0.25}
                emissive={getEmissive('Electrical Phase Terminals').color}
                emissiveIntensity={getEmissive('Electrical Phase Terminals').intensity}
              />
            </mesh>
            <mesh position={[0, -0.13, 0]}>
              <cylinderGeometry args={[0.085, 0.085, 0.10, 16]} />
              <meshStandardMaterial
                color="#111827"
                wireframe={isWireframe}
                metalness={0.4}
                roughness={0.6}
              />
            </mesh>
          </group>
        ))}

        {/* Side Blue/Green Hall Terminal Block (Ref 03) */}
        <mesh position={[-1.23, -0.32, -0.56]} rotation={[0, 0, 0.25]}>
          <boxGeometry args={[0.14, 0.28, 0.22]} />
          <meshStandardMaterial
            color={isHighlighted('Electrical Phase Terminals') ? '#FF6D29' : '#0284C7'}
            wireframe={isWireframe}
            metalness={0.35}
            roughness={0.45}
          />
        </mesh>

        {/* Braided 3-Phase HV Cable Harness (Ref 01) */}
        <mesh geometry={geometries.mainCableGeo}>
          <meshStandardMaterial
            color={isHighlighted('Electrical Phase Terminals') ? '#FF7D3B' : '#1F2937'}
            wireframe={isWireframe}
            metalness={0.3}
            roughness={0.65}
            emissive={getEmissive('Electrical Phase Terminals').color}
            emissiveIntensity={getEmissive('Electrical Phase Terminals').intensity}
          />
        </mesh>

        {/* Hall Sensor Harness */}
        <mesh geometry={geometries.sensorCableGeo}>
          <meshStandardMaterial
            color={isHighlighted('Electrical Phase Terminals') ? '#FF945C' : '#334155'}
            wireframe={isWireframe}
            metalness={0.3}
            roughness={0.65}
          />
        </mesh>

        {/* Multi-Pin Circular Connector Plug at Harness End (Ref 01) */}
        <mesh position={[-1.38, -1.04, -1.43]} rotation={[0.4, 0.8, 0.5]}>
          <cylinderGeometry args={[0.085, 0.075, 0.22, 16]} />
          <meshStandardMaterial
            color="#CBD5E1"
            wireframe={isWireframe}
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>
      </group>

      {/* =================================================================
          CROSS-SECTION CUT PLANE VISUALIZER INDICATOR
         ================================================================= */}
      {!inVehicleContext && viewMode === 'cross-section' && (
        <group
          rotation={
            crossSectionAxis === 'longitudinal'
              ? [0, Math.PI / 2, 0]
              : [0, 0, 0]
          }
        >
          <mesh name="cross-section-ring">
            <ringGeometry args={[1.55, 1.59, 64]} />
            <meshBasicMaterial
              color="#FF6D29"
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};

export default BLDCMotorModel;
