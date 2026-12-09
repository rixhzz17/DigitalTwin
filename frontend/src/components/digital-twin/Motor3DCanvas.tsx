import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import {
  Activity,
  ArrowLeft,
  Box,
  Crosshair,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
} from 'lucide-react';
import BLDCMotorModel from './BLDCMotorModel';
import EVWireframeVehicle from './EVWireframeVehicle';
import {
  BLDCPartId,
  BLDC_PARTS_MAP,
  CrossSectionAxis,
  getBLDCPartAnchor3D,
  SceneStage,
  VisualizationMode,
} from './bldcMotorData';

export interface Motor3DProps {
  temperature?: number;
  vibrationRms?: number;
  rpm?: number;
  isSimulated?: boolean;
  selectedPart?: string | null;
  onSelectPart?: (part: string | null) => void;
  exploded?: boolean;
  wireframe?: boolean;
  viewMode?: VisualizationMode;
  onViewModeChange?: (mode: VisualizationMode) => void;
  crossSectionAxis?: CrossSectionAxis;
  onCrossSectionAxisChange?: (axis: CrossSectionAxis) => void;
  sceneStage?: SceneStage;
  onSceneStageChange?: (stage: SceneStage) => void;
}

const EV_CAMERA_POS = new THREE.Vector3(-6.7, 2.35, 6.2);
const EV_CAMERA_TARGET = new THREE.Vector3(-0.7, -0.35, 0);
const MOTOR_CAMERA_POS = new THREE.Vector3(3.6, 1.95, 3.85);
const MOTOR_EXPLODED_CAMERA_POS = new THREE.Vector3(5.35, 2.35, 5.55);
const MOTOR_CAMERA_TARGET = new THREE.Vector3(0, 0, 0);
const MOUNTED_MOTOR_POS = new THREE.Vector3(-2.55, -0.58, 0);
const STANDALONE_MOTOR_POS = new THREE.Vector3(0, 0, 0);

interface SceneControllerProps {
  sceneStage: SceneStage;
  temperature: number;
  vibrationRms: number;
  rpm: number;
  viewMode: VisualizationMode;
  crossSectionAxis: CrossSectionAxis;
  explodeAmount: number;
  selectedPart: string | null;
  onSelectPart: (part: BLDCPartId) => void;
  onRevealMotor: () => void;
  cameraResetTrigger: number;
  evCalloutRef: React.RefObject<HTMLButtonElement | null>;
  partCalloutRef: React.RefObject<HTMLDivElement | null>;
}

const SceneController: React.FC<SceneControllerProps> = ({
  sceneStage,
  temperature,
  vibrationRms,
  rpm,
  viewMode,
  crossSectionAxis,
  explodeAmount,
  selectedPart,
  onSelectPart,
  onRevealMotor,
  cameraResetTrigger,
  evCalloutRef,
  partCalloutRef,
}) => {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const motorWrapperRef = useRef<THREE.Group>(null);
  const projVecRef = useRef(new THREE.Vector3());

  const revealProgressRef = useRef(sceneStage === 'motor-focus' ? 1 : 0);
  const isAnimatingCameraRef = useRef(false);
  const transitionElapsedRef = useRef(0);
  const startCamPosRef = useRef(EV_CAMERA_POS.clone());
  const startTargetRef = useRef(EV_CAMERA_TARGET.clone());
  const prevStageRef = useRef<SceneStage>(sceneStage);
  const prevModeRef = useRef<VisualizationMode>(viewMode);
  const prevResetRef = useRef<number>(cameraResetTrigger);

  const [isMotorHovered, setIsMotorHovered] = useState(false);

  // Trigger smooth camera choreography whenever stage, exploded framing, or camera reset changes
  useEffect(() => {
    const stageChanged = prevStageRef.current !== sceneStage;
    const explodeFramingChanged =
      sceneStage === 'motor-focus' &&
      (prevModeRef.current === 'exploded') !== (viewMode === 'exploded');
    const resetChanged = prevResetRef.current !== cameraResetTrigger;
    if (stageChanged || explodeFramingChanged || resetChanged) {
      prevStageRef.current = sceneStage;
      prevModeRef.current = viewMode;
      prevResetRef.current = cameraResetTrigger;
      startCamPosRef.current.copy(camera.position);
      if (controlsRef.current) {
        startTargetRef.current.copy(controlsRef.current.target);
      }
      transitionElapsedRef.current = 0;
      isAnimatingCameraRef.current = true;
    } else {
      prevModeRef.current = viewMode;
    }
  }, [sceneStage, viewMode, cameraResetTrigger, camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetReveal = sceneStage === 'motor-focus' ? 1 : 0;

    // 1. Smoothly animate revealProgress (0 = inside EV, 1 = standalone studio motor)
    revealProgressRef.current = THREE.MathUtils.lerp(
      revealProgressRef.current,
      targetReveal,
      1 - Math.exp(-3.4 * dt)
    );
    if (Math.abs(revealProgressRef.current - targetReveal) < 0.0015) {
      revealProgressRef.current = targetReveal;
    }

    const p = revealProgressRef.current;

    // 2. Smoothly interpolate BLDC motor position & scale from EV rear axle to center stage
    if (motorWrapperRef.current) {
      motorWrapperRef.current.position.lerpVectors(
        MOUNTED_MOTOR_POS,
        STANDALONE_MOTOR_POS,
        p
      );
      const scaleVal = THREE.MathUtils.lerp(0.42, 1.0, p);
      motorWrapperRef.current.scale.setScalar(scaleVal);
    }

    // 3. Smooth cinematic camera transition (hands control back to user immediately on finish)
    if (isAnimatingCameraRef.current && controlsRef.current) {
      transitionElapsedRef.current += dt;
      const duration = 1.15;
      const rawT = Math.min(1, transitionElapsedRef.current / duration);
      // Cubic ease-in-out
      const ease =
        rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      const destPos =
        sceneStage === 'motor-focus'
          ? viewMode === 'exploded'
            ? MOTOR_EXPLODED_CAMERA_POS
            : MOTOR_CAMERA_POS
          : EV_CAMERA_POS;
      const destTarget =
        sceneStage === 'motor-focus' ? MOTOR_CAMERA_TARGET : EV_CAMERA_TARGET;

      camera.position.lerpVectors(startCamPosRef.current, destPos, ease);
      controlsRef.current.target.lerpVectors(startTargetRef.current, destTarget, ease);
      controlsRef.current.update();

      if (rawT >= 1) {
        isAnimatingCameraRef.current = false;
      }
    }

    // 4. Screen-space 3D-to-2D projection for crisp interactive callouts (zero portal race warnings)
    const proj = projVecRef.current;
    if (evCalloutRef.current) {
      if (sceneStage === 'ev-overview' && p < 0.25) {
        proj.set(-2.55, 0.35, 0).project(camera);
        if (proj.z < 1) {
          const sx = (proj.x * 0.5 + 0.5) * size.width;
          const sy = (-proj.y * 0.5 + 0.5) * size.height;
          evCalloutRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
          evCalloutRef.current.style.opacity = `${Math.max(0, 1 - p * 4)}`;
          evCalloutRef.current.style.pointerEvents = 'auto';
        } else {
          evCalloutRef.current.style.opacity = '0';
          evCalloutRef.current.style.pointerEvents = 'none';
        }
      } else {
        evCalloutRef.current.style.opacity = '0';
        evCalloutRef.current.style.pointerEvents = 'none';
      }
    }

    if (partCalloutRef.current) {
      if (sceneStage === 'motor-focus' && p > 0.85 && selectedPart) {
        const [ax, ay, az] = getBLDCPartAnchor3D(selectedPart, explodeAmount);
        proj.set(ax, ay, az).project(camera);
        if (proj.z < 1) {
          const sx = (proj.x * 0.5 + 0.5) * size.width;
          const sy = (-proj.y * 0.5 + 0.5) * size.height;
          partCalloutRef.current.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
          partCalloutRef.current.style.opacity = '1';
        } else {
          partCalloutRef.current.style.opacity = '0';
        }
      } else {
        partCalloutRef.current.style.opacity = '0';
      }
    }
  });

  const inVehicleContext = sceneStage === 'ev-overview';

  const [initialInMotorFocus] = useState(() => sceneStage === 'motor-focus');
  const [initialExploded] = useState(() => sceneStage === 'motor-focus' && viewMode === 'exploded');

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={
          initialInMotorFocus
            ? initialExploded
              ? [5.35, 2.35, 5.55]
              : [3.6, 1.95, 3.85]
            : [-6.7, 2.35, 6.2]
        }
        fov={42}
      />
      <OrbitControls
        ref={controlsRef}
        target={initialInMotorFocus ? [0, 0, 0] : [-0.7, -0.35, 0]}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={sceneStage === 'motor-focus' ? 2.2 : 4.2}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2 + 0.08}
        onStart={() => {
          // Cancel automated camera glide if user grabs the camera mid-transition
          isAnimatingCameraRef.current = false;
        }}
      />

      {/* Local Procedural Studio Environment (No external HDR fetch) */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#ffffff"
            position={[0, 5, -9]}
            scale={[10, 5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#38BDF8"
            position={[-5, 2, 4]}
            scale={[6, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#FF8447"
            position={[6, -1, 4]}
            scale={[5, 3, 1]}
          />
        </group>
      </Environment>

      {/* Studio Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 9, 6]} intensity={1.4} castShadow />
      <directionalLight position={[-6, 4, -5]} intensity={0.65} color="#38BDF8" />
      <pointLight position={[2.5, -1.8, 2.5]} intensity={0.5} color="#FF6D29" />
      {!inVehicleContext && (viewMode === 'xray' || viewMode === 'exploded' || viewMode === 'cross-section') && (
        <>
          <pointLight position={[0, 0.3, 0.4]} intensity={2.4} distance={5.5} color="#FFF3E0" />
          <pointLight position={[1.4, -0.5, 1.2]} intensity={1.4} distance={4.5} color="#FF8447" />
        </>
      )}

      {/* Tesla-inspired EV Wireframe Scene */}
      <EVWireframeVehicle
        revealProgressRef={revealProgressRef}
        rpm={rpm}
        isMotorHovered={isMotorHovered}
        onHoverMotor={setIsMotorHovered}
        onClickMotor={onRevealMotor}
      />

      {/* Unified Client-Referenced EV BLDC Motor */}
      <group
        ref={motorWrapperRef}
        position={initialInMotorFocus ? [0, 0, 0] : [-2.55, -0.58, 0]}
        scale={initialInMotorFocus ? 1.0 : 0.42}
      >
        <BLDCMotorModel
          temperature={temperature}
          vibrationRms={vibrationRms}
          rpm={rpm}
          viewMode={viewMode}
          crossSectionAxis={crossSectionAxis}
          explodeAmount={explodeAmount}
          selectedPart={selectedPart}
          onSelectPart={onSelectPart}
          interactiveParts={!inVehicleContext}
          inVehicleContext={inVehicleContext}
          isVehicleHovered={isMotorHovered}
          onVehicleMotorClick={onRevealMotor}
          onVehicleMotorHover={setIsMotorHovered}
        />
      </group>

      {/* Technical Ground Grid */}
      <gridHelper
        args={[20, 28, '#FF6D29', '#2E272D']}
        position={[0, -1.2, 0]}
      />
    </>
  );
};

export const Motor3DCanvas: React.FC<Motor3DProps> = ({
  temperature = 58.2,
  vibrationRms = 1.15,
  rpm = 1468,
  isSimulated = true,
  selectedPart,
  onSelectPart = () => {},
  exploded = false,
  wireframe = false,
  viewMode: controlledViewMode,
  onViewModeChange,
  crossSectionAxis: controlledAxis,
  onCrossSectionAxisChange,
  sceneStage: controlledStage,
  onSceneStageChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const evCalloutRef = useRef<HTMLButtonElement>(null);
  const partCalloutRef = useRef<HTMLDivElement>(null);

  const [internalStage, setInternalStage] = useState<SceneStage>('ev-overview');
  const [internalViewMode, setInternalViewMode] = useState<VisualizationMode>(
    exploded ? 'exploded' : wireframe ? 'wireframe' : 'standard'
  );
  const [internalAxis, setInternalAxis] = useState<CrossSectionAxis>('longitudinal');
  const [explodeSlider, setExplodeSlider] = useState<number>(
    exploded || controlledViewMode === 'exploded' ? 1 : 0
  );
  const [isAutoAnimatingExplode, setIsAutoAnimatingExplode] = useState(false);
  const [internalPart, setInternalPart] = useState<string | null>(null);
  const [cameraResetTrigger, setCameraResetTrigger] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const stage = controlledStage ?? internalStage;
  const viewMode =
    controlledViewMode ?? (exploded ? 'exploded' : wireframe ? 'wireframe' : internalViewMode);
  const crossSectionAxis = controlledAxis ?? internalAxis;
  const activePart = selectedPart !== undefined ? selectedPart : internalPart;
  const effectiveExplode =
    viewMode === 'exploded' ? (explodeSlider < 0.01 && !isAutoAnimatingExplode ? 1 : explodeSlider) : 0;

  // Smooth assembly / disassembly playback loop when user hits Play in Exploded view
  useEffect(() => {
    if (!isAutoAnimatingExplode || viewMode !== 'exploded') return;
    let rafId: number;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const val = 0.5 - 0.5 * Math.cos(t * 1.4);
      setExplodeSlider(val);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoAnimatingExplode, viewMode]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const setStage = (next: SceneStage) => {
    setInternalStage(next);
    onSceneStageChange?.(next);
  };

  const setMode = (next: VisualizationMode) => {
    setInternalViewMode(next);
    onViewModeChange?.(next);
    if (next === 'exploded') {
      setExplodeSlider(1);
    } else {
      setExplodeSlider(0);
      setIsAutoAnimatingExplode(false);
    }
    if (stage === 'ev-overview') {
      setStage('motor-focus');
    }
  };

  const setAxis = (axis: CrossSectionAxis) => {
    setInternalAxis(axis);
    onCrossSectionAxisChange?.(axis);
  };

  const handleRevealMotor = () => {
    setStage('motor-focus');
  };

  const handleReturnToEV = () => {
    setIsAutoAnimatingExplode(false);
    setExplodeSlider(0);
    setInternalViewMode('standard');
    onViewModeChange?.('standard');
    setInternalPart(null);
    onSelectPart(null);
    setStage('ev-overview');
  };

  const handleSelectPart = (part: BLDCPartId) => {
    setInternalPart(part);
    onSelectPart(part);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  };

  const partSpec = activePart ? BLDC_PARTS_MAP[activePart as BLDCPartId] : undefined;

  const modeButtons: { id: VisualizationMode; label: string; icon: React.ReactNode }[] = [
    { id: 'standard', label: 'Standard 3D', icon: <Box className="w-3.5 h-3.5" /> },
    { id: 'exploded', label: 'Exploded', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'wireframe', label: 'Wireframe', icon: <Eye className="w-3.5 h-3.5" /> },
    { id: 'xray', label: 'X-Ray', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'cross-section', label: 'Cross-Section', icon: <Scissors className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${
        isFullscreen ? 'h-screen' : 'h-[560px]'
      } bg-[#161316] rounded-xl overflow-hidden border border-[#2E272D] shadow-panel`}
    >
      {/* 3D WebGL Canvas (Local clipping enabled for Cross-Section mode) */}
      <Canvas
        shadows
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
      >
        <SceneController
          sceneStage={stage}
          temperature={temperature}
          vibrationRms={vibrationRms}
          rpm={rpm}
          viewMode={viewMode}
          crossSectionAxis={crossSectionAxis}
          explodeAmount={effectiveExplode}
          selectedPart={activePart}
          onSelectPart={handleSelectPart}
          onRevealMotor={handleRevealMotor}
          cameraResetTrigger={cameraResetTrigger}
          evCalloutRef={evCalloutRef}
          partCalloutRef={partCalloutRef}
        />
      </Canvas>

      {/* Projected 3D Interactive Callout Badge over Rear EV BLDC Motor */}
      <button
        ref={evCalloutRef}
        type="button"
        onClick={handleRevealMotor}
        style={{ opacity: 0, pointerEvents: 'none', left: 0, top: 0 }}
        className="absolute z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-mono bg-[#161316]/90 text-white border border-[#FF6D29]/85 hover:bg-[#FF6D29] backdrop-blur-md shadow-xl transition-colors whitespace-nowrap cursor-pointer"
      >
        <span className="w-2 h-2 rounded-full bg-[#FF6D29] animate-pulse" />
        <span className="font-semibold tracking-wide">
          EV BLDC DRIVE MOTOR &bull; CLICK TO REVEAL
        </span>
      </button>

      {/* Projected 3D Selected Part Label (Motor Focus) */}
      <div
        ref={partCalloutRef}
        style={{ opacity: 0, left: 0, top: 0 }}
        className="absolute z-10 pointer-events-none select-none px-2.5 py-1 rounded-md bg-[#161316]/90 border border-[#FF6D29]/80 text-[11px] font-mono text-white whitespace-nowrap shadow-lg flex items-center gap-1.5"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#FF6D29]" />
        <span className="font-semibold text-[#FF8447]">
          {partSpec?.shortLabel ?? ''}
        </span>
      </div>

      {/* Top-Left HUD Controls */}
      <div className="absolute top-4 left-4 right-48 flex flex-wrap items-center gap-2 z-10 pointer-events-none">
        <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
          {stage === 'motor-focus' ? (
            <button
              type="button"
              onClick={handleReturnToEV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-surface-panel/95 text-white border border-signal-orange/70 hover:bg-signal-orange transition-all shadow-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to EV Chassis</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRevealMotor}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-signal-orange text-white border border-signal-orange hover:bg-signal-orangeHover transition-all shadow-glow-orange"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Reveal BLDC Motor</span>
            </button>
          )}

          {/* Visualization Mode Bar */}
          {stage === 'motor-focus' &&
            modeButtons.map((btn) => {
              const active = viewMode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setMode(btn.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
                    active
                      ? 'bg-signal-orange text-white border-signal-orange shadow-glow-orange'
                      : 'bg-surface-panel/90 text-text-muted border-surface-panelBorder hover:text-white'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}

          {/* Camera Reset & Fullscreen */}
          <button
            type="button"
            onClick={() => setCameraResetTrigger((c) => c + 1)}
            title="Reset Camera View"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-mono bg-surface-panel/90 text-text-muted border border-surface-panelBorder hover:text-white transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen 3D Studio'}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-mono bg-surface-panel/90 text-text-muted border border-surface-panelBorder hover:text-white transition-all"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Sub-Controls Bar for Exploded View Slider & Cross-Section Axis */}
      {stage === 'motor-focus' && viewMode === 'exploded' && (
        <div className="absolute top-16 left-4 flex items-center gap-3 px-3 py-2 rounded-lg bg-surface-panel/95 backdrop-blur-md border border-surface-panelBorder text-xs font-mono z-10 shadow-lg">
          <button
            type="button"
            onClick={() => setIsAutoAnimatingExplode((v) => !v)}
            className="flex items-center gap-1 px-2 py-1 rounded bg-signal-orange/20 border border-signal-orange/50 text-signal-orange hover:bg-signal-orange hover:text-white transition-all"
          >
            {isAutoAnimatingExplode ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>Animate</span>
              </>
            )}
          </button>
          <span className="text-text-subtle">Separation:</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={effectiveExplode}
            onChange={(e) => {
              setIsAutoAnimatingExplode(false);
              setExplodeSlider(parseFloat(e.target.value));
            }}
            className="w-28 accent-[#FF6D29] cursor-pointer"
          />
          <span className="text-white w-9 text-right">
            {Math.round(effectiveExplode * 100)}%
          </span>
        </div>
      )}

      {stage === 'motor-focus' && viewMode === 'cross-section' && (
        <div className="absolute top-16 left-4 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-panel/95 backdrop-blur-md border border-surface-panelBorder text-xs font-mono z-10 shadow-lg">
          <span className="text-text-subtle">Section Plane:</span>
          <button
            type="button"
            onClick={() => setAxis('longitudinal')}
            className={`px-2 py-0.5 rounded border transition-all ${
              crossSectionAxis === 'longitudinal'
                ? 'bg-signal-orange text-white border-signal-orange'
                : 'border-surface-panelBorder text-text-muted hover:text-white'
            }`}
          >
            Longitudinal (Axial)
          </button>
          <button
            type="button"
            onClick={() => setAxis('transverse')}
            className={`px-2 py-0.5 rounded border transition-all ${
              crossSectionAxis === 'transverse'
                ? 'bg-signal-orange text-white border-signal-orange'
                : 'border-surface-panelBorder text-text-muted hover:text-white'
            }`}
          >
            Transverse (Radial)
          </button>
        </div>
      )}

      {/* Top-Right Telemetry HUD Card */}
      <div className="absolute top-4 right-4 bg-surface-panel/95 backdrop-blur-md border border-surface-panelBorder p-3 rounded-lg text-xs font-mono space-y-1.5 min-w-[180px] z-10 shadow-lg">
        <div className="text-text-subtle border-b border-surface-panelBorder pb-1 font-semibold flex items-center justify-between">
          <span>TWIN METRICS</span>
          <Activity className="w-3.5 h-3.5 text-signal-orange" />
        </div>
        <div className="flex justify-between items-center">
          <span className="text-text-muted">Temp:</span>
          <span
            className={`font-bold ${
              temperature > 85
                ? 'text-status-critical'
                : temperature > 75
                ? 'text-status-warning'
                : 'text-text-primary'
            }`}
          >
            {temperature.toFixed(1)} °C
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-text-muted">Vibration:</span>
          <span
            className={`font-bold ${
              vibrationRms > 4.5
                ? 'text-status-critical'
                : vibrationRms > 2.8
                ? 'text-status-warning'
                : 'text-status-normal'
            }`}
          >
            {vibrationRms.toFixed(2)} mm/s
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-text-muted">Rotor RPM:</span>
          <span className="font-bold text-signal-orange">{Math.round(rpm)} RPM</span>
        </div>
        <div className="pt-1 border-t border-surface-panelBorder/60 flex items-center gap-1.5 text-[10px] text-text-subtle">
          <span className="w-1.5 h-1.5 rounded-full bg-status-normal animate-pulse" />
          <span>{isSimulated ? 'Virtual Twin Sync (Sim)' : 'Hardware Live'}</span>
        </div>
      </div>

      {/* Bottom Part Inspection Card (in Motor Focus) */}
      {stage === 'motor-focus' && activePart && partSpec && (
        <div className="absolute bottom-4 left-4 right-4 md:right-auto md:max-w-md bg-surface-panel/95 backdrop-blur-md border border-signal-orange/60 p-3.5 rounded-lg text-xs space-y-1.5 z-10 shadow-xl">
          <div className="flex items-center justify-between border-b border-surface-panelBorder pb-1.5">
            <span className="font-bold text-sm text-signal-orange font-display">
              {partSpec.id}
            </span>
            <button
              type="button"
              onClick={() => {
                setInternalPart(null);
                onSelectPart(null);
              }}
              className="text-text-subtle hover:text-white px-1 text-sm"
            >
              ✕
            </button>
          </div>
          <p className="text-text-muted text-[11px] leading-relaxed">
            {partSpec.desc}
          </p>
          <div className="pt-1 text-[11px] font-mono text-text-subtle">
            <span className="text-text-muted font-semibold">Specs:</span> {partSpec.specs}
          </div>
          <div className="flex items-center gap-1.5 pt-0.5 text-[11px] font-mono">
            <span className="text-text-muted font-semibold">Status:</span>
            <span
              className={
                partSpec.getHealth(temperature, vibrationRms, rpm).includes('Critical')
                  ? 'text-status-critical font-bold'
                  : partSpec.getHealth(temperature, vibrationRms, rpm).includes('Warning') ||
                    partSpec.getHealth(temperature, vibrationRms, rpm).includes('Elevated')
                  ? 'text-status-warning font-bold'
                  : 'text-status-normal'
              }
            >
              {partSpec.getHealth(temperature, vibrationRms, rpm)}
            </span>
          </div>
        </div>
      )}

      {/* Bottom Helper Hint */}
      {stage === 'ev-overview' ? (
        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-mono text-text-muted pointer-events-none">
          <span className="px-2.5 py-1 rounded bg-surface-panel/85 border border-surface-panelBorder">
            Illustrative EV Wireframe Chassis &bull; Click the highlighted rear BLDC motor to zoom in and inspect
          </span>
        </div>
      ) : (
        !activePart && (
          <div className="absolute bottom-3 left-4 text-[11px] font-mono text-text-subtle pointer-events-none">
            Click any BLDC sub-assembly (Housing, Cooling Fins, Copper Windings, NdFeB Magnets, Shaft, Terminals) to inspect.
          </div>
        )
      )}
    </div>
  );
};

export default Motor3DCanvas;
