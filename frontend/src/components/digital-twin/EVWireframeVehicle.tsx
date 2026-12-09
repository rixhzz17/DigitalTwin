import React, { useMemo, useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

interface EVWireframeVehicleProps {
  revealProgressRef: React.MutableRefObject<number>; // 0 = full EV view, 1 = motor focus
  rpm: number;
  isMotorHovered: boolean;
  onHoverMotor: (hovered: boolean) => void;
  onClickMotor: () => void;
}

// Smooth body profile evaluator for a modern sleek fastback EV sedan (length ~8.5m scaled)
function evalBodyStation(t: number) {
  // t from 0 (rear tail x = -4.2) to 1 (front nose x = +4.3)
  const x = THREE.MathUtils.lerp(-4.2, 4.3, t);

  // Planform half-width (max ~1.54 across doors/fenders, smooth taper at ends)
  const endTaper = Math.pow(Math.sin(t * Math.PI), 0.36);
  const haunchBoost =
    0.08 * Math.exp(-Math.pow((x + 2.5) / 1.1, 2)) +
    0.06 * Math.exp(-Math.pow((x - 2.5) / 1.1, 2));
  const zShoulder = Math.max(0.45, 1.48 * endTaper + haunchBoost);
  const zFloor = Math.max(0.38, zShoulder * 0.92);

  // Lower sill / rocker height
  let yFloor = -0.84;
  if (x > 3.2) yFloor = THREE.MathUtils.lerp(-0.84, -0.62, (x - 3.2) / 1.1);
  if (x < -3.2) yFloor = THREE.MathUtils.lerp(-0.84, -0.58, (-3.2 - x) / 1.0);

  // Sculpted shoulder / beltline height (higher muscular rear haunch, low sleek nose)
  let yBelt = 0.08;
  if (x >= 1.35) {
    // Hood slope down to front bumper nose
    const u = (x - 1.35) / (4.3 - 1.35);
    yBelt = THREE.MathUtils.lerp(0.24, -0.34, Math.pow(u, 1.35));
  } else if (x >= -1.8) {
    // Mid body slight rise toward rear fender
    const u = (1.35 - x) / (1.35 + 1.8);
    yBelt = THREE.MathUtils.lerp(0.24, 0.34, u);
  } else {
    // Rear deck taper
    const u = (-1.8 - x) / (-1.8 + 4.2);
    yBelt = THREE.MathUtils.lerp(0.34, 0.16, Math.pow(u, 1.2));
  }

  // Greenhouse / roof arch (between x = -3.45 and x = +1.45)
  const hasCabin = x > -3.45 && x < 1.45;
  let yRoof = yBelt + 0.02;
  let zRoof = zShoulder * 0.85;
  if (hasCabin) {
    // Normalized cabin coordinate c: 0 at rear fastback base (-3.45), 1 at windshield base (+1.45)
    const c = (x - -3.45) / (1.45 - -3.45);
    // Asymmetric sleek fastback dome peaking near c = 0.62 (A/B pillar crown)
    const arch =
      c < 0.62
        ? Math.sin((c / 0.62) * (Math.PI / 2))
        : Math.sin(((1 - c) / 0.38) * (Math.PI / 2));
    yRoof = yBelt + 0.04 + 0.88 * Math.pow(arch, 0.82);
    zRoof = THREE.MathUtils.lerp(zShoulder * 0.88, 1.02, Math.pow(arch, 0.6));
  }

  return { x, yFloor, yBelt, yRoof, zFloor, zShoulder, zRoof, hasCabin };
}

export const EVWireframeVehicle: React.FC<EVWireframeVehicleProps> = ({
  revealProgressRef,
  rpm,
  isMotorHovered,
  onHoverMotor,
  onClickMotor,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([]);

  const bodyLineMatRef = useRef<THREE.LineBasicMaterial>(null);
  const accentLineMatRef = useRef<THREE.LineBasicMaterial>(null);
  const ghostMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const chassisMatRef = useRef<THREE.LineBasicMaterial>(null);
  const hvBusMatRef = useRef<THREE.LineBasicMaterial>(null);
  const wheelMatRefs = useRef<(THREE.LineBasicMaterial | null)[]>([]);

  const geometries = useMemo(() => {
    const stationsCount = 26;
    const stations = Array.from({ length: stationsCount }, (_, i) =>
      evalBodyStation(i / (stationsCount - 1))
    );

    // Build 9-point symmetric cross-section contour per station:
    // 0: bottom-right, 1: mid-right-lower, 2: shoulder-right, 3: roof-right,
    // 4: roof-center, 5: roof-left, 6: shoulder-left, 7: mid-left-lower, 8: bottom-left
    const ringPtsList = stations.map((s) => {
      const yMidLower = THREE.MathUtils.lerp(s.yFloor, s.yBelt, 0.45);
      const zMidLower = Math.max(s.zFloor, s.zShoulder * 1.03);
      return [
        new THREE.Vector3(s.x, s.yFloor, s.zFloor),
        new THREE.Vector3(s.x, yMidLower, zMidLower),
        new THREE.Vector3(s.x, s.yBelt, s.zShoulder),
        new THREE.Vector3(s.x, s.yRoof - 0.06, s.zRoof),
        new THREE.Vector3(s.x, s.yRoof, 0),
        new THREE.Vector3(s.x, s.yRoof - 0.06, -s.zRoof),
        new THREE.Vector3(s.x, s.yBelt, -s.zShoulder),
        new THREE.Vector3(s.x, yMidLower, -zMidLower),
        new THREE.Vector3(s.x, s.yFloor, -s.zFloor),
      ];
    });

    // 1. Body Wireframe LineSegments (Longitudinal curves + Transverse ribs)
    const bodyPositions: number[] = [];
    const ptsPerRing = 9;
    for (let i = 0; i < stationsCount; i++) {
      const ring = ringPtsList[i];
      // Transverse frame rib (draw selectively every 2nd station + endpoints for clean CAD look)
      if (i % 2 === 0 || i === stationsCount - 1) {
        for (let j = 0; j < ptsPerRing - 1; j++) {
          bodyPositions.push(
            ring[j].x,
            ring[j].y,
            ring[j].z,
            ring[j + 1].x,
            ring[j + 1].y,
            ring[j + 1].z
          );
        }
      }
      // Longitudinal flow lines
      if (i < stationsCount - 1) {
        const nextRing = ringPtsList[i + 1];
        for (let j = 0; j < ptsPerRing; j++) {
          bodyPositions.push(
            ring[j].x,
            ring[j].y,
            ring[j].z,
            nextRing[j].x,
            nextRing[j].y,
            nextRing[j].z
          );
        }
      }
    }

    // Add 4 sculpted wheel-arch wireframe arcs
    const wheelX = [2.55, -2.55];
    const wheelSides = [1, -1];
    for (const wx of wheelX) {
      for (const side of wheelSides) {
        const archSteps = 16;
        const archRadius = 0.68;
        const archZ = side * 1.48;
        for (let k = 0; k < archSteps; k++) {
          const a0 = (k / archSteps) * Math.PI;
          const a1 = ((k + 1) / archSteps) * Math.PI;
          bodyPositions.push(
            wx + Math.cos(a0) * archRadius,
            -0.60 + Math.sin(a0) * archRadius,
            archZ,
            wx + Math.cos(a1) * archRadius,
            -0.60 + Math.sin(a1) * archRadius,
            archZ
          );
        }
      }
    }

    // Add side window greenhouse divider pillars, door seams, hood creases, & side mirrors
    for (const side of wheelSides) {
      // B-pillar & C-pillar greenhouse mullions
      bodyPositions.push(
        -0.25, 0.28, side * 1.38,
        -0.30, 1.06, side * 1.01,
        1.15, 0.25, side * 1.34,
        0.52, 0.94, side * 1.00,
        // Door lower crease line
        -1.55, -0.35, side * 1.50,
        1.45, -0.38, side * 1.48,
        // Hood aerodynamic crease
        1.45, 0.24, side * 0.65,
        3.95, -0.22, side * 0.45,
        // Sleek side mirror wireframe pod
        1.05, 0.28, side * 1.38,
        0.92, 0.34, side * 1.66,
        0.92, 0.34, side * 1.66,
        0.78, 0.32, side * 1.66,
        0.78, 0.32, side * 1.66,
        0.95, 0.25, side * 1.38
      );
    }

    const bodyWireGeo = new THREE.BufferGeometry();
    bodyWireGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(bodyPositions, 3)
    );

    // 2. Subtle Ghost Shell Mesh for spatial depth separation
    const ghostVerts: number[] = [];
    const ghostIndices: number[] = [];
    for (let i = 0; i < stationsCount; i++) {
      for (let j = 0; j < ptsPerRing; j++) {
        const p = ringPtsList[i][j];
        ghostVerts.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < stationsCount - 1; i++) {
      for (let j = 0; j < ptsPerRing - 1; j++) {
        const a = i * ptsPerRing + j;
        const b = (i + 1) * ptsPerRing + j;
        const c = (i + 1) * ptsPerRing + (j + 1);
        const d = i * ptsPerRing + (j + 1);
        ghostIndices.push(a, b, d, b, c, d);
      }
    }
    const ghostGeo = new THREE.BufferGeometry();
    ghostGeo.setAttribute('position', new THREE.Float32BufferAttribute(ghostVerts, 3));
    ghostGeo.setIndex(ghostIndices);
    ghostGeo.computeVertexNormals();

    // 3. Sleek Headlight & Taillight Accent Curves (No logos)
    const accentPositions: number[] = [];
    // Front DRL sweeps (left & right)
    for (const side of [1, -1]) {
      accentPositions.push(
        3.65, -0.14, side * 1.18,
        4.10, -0.26, side * 0.92,
        4.10, -0.26, side * 0.92,
        3.88, -0.34, side * 1.24
      );
      // Rear tail light bar
      accentPositions.push(
        -4.06, 0.04, side * 1.18,
        -4.16, -0.02, side * 0.85,
        -4.16, -0.02, side * 0.85,
        -4.18, -0.04, 0
      );
    }
    const accentGeo = new THREE.BufferGeometry();
    accentGeo.setAttribute('position', new THREE.Float32BufferAttribute(accentPositions, 3));

    // 4. Skateboard Battery Pack & Rear Subframe Chassis Lines
    const chassisPositions: number[] = [];
    // Battery pack outer rectangle & internal cell grid
    const bx0 = -1.65;
    const bx1 = 1.65;
    const bz = 1.06;
    const by0 = -0.84;
    const by1 = -0.70;
    const addBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
      const corners = [
        [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
        [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
      ];
      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      for (const [a, b] of edges) {
        chassisPositions.push(...corners[a], ...corners[b]);
      }
    };
    addBox(bx0, bx1, by0, by1, -bz, bz);
    // Battery module cross-ribs
    for (let cx = -1.2; cx <= 1.21; cx += 0.6) {
      chassisPositions.push(cx, by1, -bz, cx, by1, bz);
    }
    // Longitudinal frame rails from front axle to rear subframe
    for (const side of [1, -1]) {
      chassisPositions.push(
        -3.25, -0.68, side * 0.62,
        3.25, -0.68, side * 0.62
      );
      // Front axle shaft
      chassisPositions.push(2.55, -0.60, 0, 2.55, -0.60, side * 1.42);
    }
    // Rear drivetrain subframe cradle around BLDC motor (x=-2.55)
    addBox(-3.08, -2.02, -0.92, -0.25, -0.78, 0.78);
    // Rear axle half-shafts connecting BLDC motor out to both rear wheels
    chassisPositions.push(
      -2.55, -0.58, -1.42, -2.55, -0.58, -0.52,
      -2.55, -0.58, 0.52, -2.55, -0.58, 1.42
    );

    const chassisGeo = new THREE.BufferGeometry();
    chassisGeo.setAttribute('position', new THREE.Float32BufferAttribute(chassisPositions, 3));

    // 5. High-Voltage DC Bus lines running from Skateboard Battery to Rear BLDC Motor
    const hvPositions: number[] = [];
    for (const offset of [-0.12, 0.12]) {
      hvPositions.push(
        -1.65, -0.72, offset,
        -2.18, -0.66, offset,
        -2.18, -0.66, offset,
        -2.55, -0.58, offset * 2.2
      );
    }
    const hvBusGeo = new THREE.BufferGeometry();
    hvBusGeo.setAttribute('position', new THREE.Float32BufferAttribute(hvPositions, 3));

    // 6. Wireframe Aero Wheel Geometry (Tire + 10-Spoke Rim)
    const wheelPositions: number[] = [];
    const tireR = 0.56;
    const rimR = 0.38;
    const wHalf = 0.16;
    const segs = 28;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      for (const zOff of [-wHalf, wHalf]) {
        wheelPositions.push(
          Math.cos(a0) * tireR, Math.sin(a0) * tireR, zOff,
          Math.cos(a1) * tireR, Math.sin(a1) * tireR, zOff,
          Math.cos(a0) * rimR, Math.sin(a0) * rimR, zOff,
          Math.cos(a1) * rimR, Math.sin(a1) * rimR, zOff
        );
      }
      if (i % 2 === 0) {
        wheelPositions.push(
          Math.cos(a0) * tireR, Math.sin(a0) * tireR, -wHalf,
          Math.cos(a0) * tireR, Math.sin(a0) * tireR, wHalf
        );
      }
    }
    // 10 Aero turbine spokes
    for (let s = 0; s < 10; s++) {
      const a = (s * Math.PI * 2) / 10;
      wheelPositions.push(
        Math.cos(a) * 0.08, Math.sin(a) * 0.08, wHalf * 0.85,
        Math.cos(a + 0.14) * rimR, Math.sin(a + 0.14) * rimR, wHalf * 0.85,
        Math.cos(a) * 0.08, Math.sin(a) * 0.08, -wHalf * 0.85,
        Math.cos(a + 0.14) * rimR, Math.sin(a + 0.14) * rimR, -wHalf * 0.85
      );
    }
    const wheelWireGeo = new THREE.BufferGeometry();
    wheelWireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wheelPositions, 3));

    return {
      bodyWireGeo,
      ghostGeo,
      accentGeo,
      chassisGeo,
      hvBusGeo,
      wheelWireGeo,
    };
  }, []);

  const wheelPositions: [number, number, number][] = useMemo(
    () => [
      [2.55, -0.60, 1.42],
      [2.55, -0.60, -1.42],
      [-2.55, -0.60, 1.42],
      [-2.55, -0.60, -1.42],
    ],
    []
  );

  useFrame((state, delta) => {
    const progress = revealProgressRef.current;
    const visOpacity = THREE.MathUtils.clamp(1 - progress * 1.45, 0, 1);

    if (groupRef.current) {
      groupRef.current.visible = visOpacity > 0.01;
      // Gently expand chassis outward slightly as it dissolves away during reveal
      const scaleExpand = 1 + progress * 0.08;
      groupRef.current.scale.setScalar(scaleExpand);
    }

    if (bodyLineMatRef.current) bodyLineMatRef.current.opacity = visOpacity * 0.72;
    if (accentLineMatRef.current) accentLineMatRef.current.opacity = visOpacity * 0.9;
    if (ghostMatRef.current) ghostMatRef.current.opacity = visOpacity * 0.07;
    if (chassisMatRef.current) chassisMatRef.current.opacity = visOpacity * 0.55;
    if (hvBusMatRef.current) hvBusMatRef.current.opacity = visOpacity * 0.85;
    wheelMatRefs.current.forEach((mat) => {
      if (mat) mat.opacity = visOpacity * 0.78;
    });

    // Spin EV wireframe wheels gently synced with motor RPM
    if (rpm > 0 && visOpacity > 0.05) {
      const wheelOmega = (rpm / 60) * 2 * Math.PI * Math.min(delta, 0.05) * 0.12;
      wheelRefs.current.forEach((w) => {
        if (w) w.rotation.z -= wheelOmega;
      });
    }

    // Pulse targeting ring around rear BLDC motor
    const t = state.clock.elapsedTime;
    if (pulseRingRef.current) {
      const s = (isMotorHovered ? 1.12 : 1.0) + Math.sin(t * 3.2) * 0.04;
      pulseRingRef.current.scale.setScalar(s);
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z = t * 0.45;
    }
  });

  const handleMotorOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHoverMotor(true);
  };

  const handleMotorOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHoverMotor(false);
  };

  const handleMotorClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onClickMotor();
  };

  return (
    <group ref={groupRef}>
      {/* Sleek Tesla Model 3-inspired EV Wireframe Body Shell */}
      <lineSegments geometry={geometries.bodyWireGeo}>
        <lineBasicMaterial
          ref={bodyLineMatRef}
          color="#38BDF8"
          transparent
          opacity={0.72}
        />
      </lineSegments>

      {/* Subtle Structural Ghost Skin for 3D Depth Readability */}
      <mesh geometry={geometries.ghostGeo}>
        <meshBasicMaterial
          ref={ghostMatRef}
          color="#0F172A"
          transparent
          opacity={0.07}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Headlight & Rear Taillight Contour Accents */}
      <lineSegments geometry={geometries.accentGeo}>
        <lineBasicMaterial
          ref={accentLineMatRef}
          color="#BAE6FD"
          transparent
          opacity={0.9}
        />
      </lineSegments>

      {/* Skateboard Battery Pack, Frame Rails & Rear Drivetrain Subframe */}
      <lineSegments geometry={geometries.chassisGeo}>
        <lineBasicMaterial
          ref={chassisMatRef}
          color="#64748B"
          transparent
          opacity={0.55}
        />
      </lineSegments>

      {/* HV Power Bus Lines Connecting Battery Pack -> Rear BLDC Drive Motor */}
      <lineSegments geometry={geometries.hvBusGeo}>
        <lineBasicMaterial
          ref={hvBusMatRef}
          color="#FF6D29"
          transparent
          opacity={0.85}
        />
      </lineSegments>

      {/* 4 Wireframe Aero Wheels */}
      {wheelPositions.map((pos, idx) => (
        <group
          key={`ev-wheel-${idx}`}
          position={pos}
          ref={(el) => {
            wheelRefs.current[idx] = el;
          }}
        >
          <lineSegments geometry={geometries.wheelWireGeo}>
            <lineBasicMaterial
              ref={(el) => {
                wheelMatRefs.current[idx] = el;
              }}
              color="#7DD3FC"
              transparent
              opacity={0.78}
            />
          </lineSegments>
        </group>
      ))}

      {/* =================================================================
          BLDC MOTOR TARGETING HALO & INTERACTIVE HIT COLLIDER AT REAR AXLE
         ================================================================= */}
      <group position={[-2.55, -0.58, 0]}>
        {/* Generous invisible hit sphere for effortless mouse selection */}
        <mesh
          onClick={handleMotorClick}
          onPointerOver={handleMotorOver}
          onPointerOut={handleMotorOut}
        >
          <sphereGeometry args={[0.98, 16, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Dedicated warm highlight light inside rear motor bay */}
        <pointLight
          position={[0.4, 0.8, 0.8]}
          intensity={isMotorHovered ? 3.5 : 2.0}
          distance={3.2}
          color="#FF6D29"
        />

        {/* Pulsing Target Selection Ring */}
        <mesh ref={pulseRingRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.74, 0.79, 48]} />
          <meshBasicMaterial
            color={isMotorHovered ? '#FF8447' : '#FF6D29'}
            transparent
            opacity={isMotorHovered ? 0.95 : 0.68}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Outer Technical Reticle Ring */}
        <mesh ref={outerRingRef} rotation={[0, Math.PI / 2, 0]}>
          <ringGeometry args={[0.84, 0.865, 6]} />
          <meshBasicMaterial
            color="#FF6D29"
            transparent
            opacity={isMotorHovered ? 0.85 : 0.4}
            side={THREE.DoubleSide}
          />
        </mesh>

      </group>
    </group>
  );
};

export default EVWireframeVehicle;
