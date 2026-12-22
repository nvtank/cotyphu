import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type CameraPhase =
  "lobby" | "overview" | "rolling" | "moving" | "action" | "festival" | "storm";

export interface CameraRigProps {
  phase: CameraPhase;
  focus: [number, number, number];
  resetKey: number;
  reducedMotion?: boolean;
}

const INITIAL_POS = new THREE.Vector3(14, 15, 14);
const INITIAL_LOOK_AT = new THREE.Vector3(0, 0, 0);
const INITIAL_RADIUS = INITIAL_POS.length(); // sqrt(14^2 + 15^2 + 14^2) ≈ 24.839
const INITIAL_AZIMUTH = Math.atan2(INITIAL_POS.x, INITIAL_POS.z); // Math.PI / 4
const INITIAL_POLAR = Math.acos(INITIAL_POS.y / INITIAL_RADIUS); // ≈ 0.9225 rad

const BOARD_HALF = 6.75;
const MIN_POLAR = 0.42;
const MAX_POLAR = 1.18;
const MIN_ZOOM = 0.62;
const MAX_ZOOM = 1.38;
const MAX_PAN = 3.6;
const DRAG_THRESHOLD_PX = 4;

function overviewScale(width: number, height: number) {
  const aspect = Math.max(1, width) / Math.max(1, height);
  return Math.max(0.962, 1.075 / aspect);
}

function clampFocus(
  focus: [number, number, number],
  out: THREE.Vector3,
): THREE.Vector3 {
  const fx = Number.isFinite(focus[0])
    ? THREE.MathUtils.clamp(focus[0], -BOARD_HALF - 1.5, BOARD_HALF + 1.5)
    : 0;
  const fy = Number.isFinite(focus[1])
    ? THREE.MathUtils.clamp(focus[1], -1, 6)
    : 0;
  const fz = Number.isFinite(focus[2])
    ? THREE.MathUtils.clamp(focus[2], -BOARD_HALF - 1.5, BOARD_HALF + 1.5)
    : 0;
  return out.set(fx, fy, fz);
}

function normalizeAngleNear(angle: number, reference: number): number {
  const twoPi = Math.PI * 2;
  let diff = (angle - reference) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  if (diff < -Math.PI) diff += twoPi;
  return reference + diff;
}

export function CameraRig({
  phase,
  focus,
  resetKey,
  reducedMotion,
}: CameraRigProps) {
  const { camera, gl, size } = useThree();
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const isReduced = reducedMotion ?? systemReducedMotion;

  // Live props mirrored into refs for event handlers and useFrame without re-binding listeners
  const phaseRef = useRef<CameraPhase>(phase);
  phaseRef.current = phase;
  const reducedRef = useRef<boolean>(isReduced);
  reducedRef.current = isReduced;

  // Core damped camera state
  const currentPos = useRef(INITIAL_POS.clone());
  const currentLookAt = useRef(INITIAL_LOOK_AT.clone());
  const smoothedFocus = useRef(new THREE.Vector3(0, 0, 0));
  const lastRawFocus = useRef(new THREE.Vector3(0, 0, 0));
  const baseFov = useRef<number>(
    camera instanceof THREE.PerspectiveCamera ? camera.fov : 40,
  );
  const currentFov = useRef<number>(baseFov.current);
  const currentRoll = useRef<number>(0);

  // Interactive overview orbit / pan / zoom state
  const targetAzimuth = useRef<number>(INITIAL_AZIMUTH);
  const currentAzimuth = useRef<number>(INITIAL_AZIMUTH);
  const targetPolar = useRef<number>(INITIAL_POLAR);
  const currentPolar = useRef<number>(INITIAL_POLAR);
  const targetZoom = useRef<number>(1);
  const currentZoom = useRef<number>(1);
  const targetPan = useRef(new THREE.Vector2(0, 0));
  const currentPan = useRef(new THREE.Vector2(0, 0));

  // Procedural motion timers & stateful phases
  const prevPhaseRef = useRef<CameraPhase>(phase);
  const prevResetKeyRef = useRef<number>(resetKey);
  const phaseTimeRef = useRef<number>(0);
  const orbitAngleRef = useRef<number>(INITIAL_AZIMUTH);
  const resetBoostRef = useRef<number>(0);
  const dragBlendRef = useRef<number>(0);
  const hopProgressRef = useRef<number>(1);
  const rollImpulseRef = useRef<number>(0);

  // Pointer drag & pinch state
  const pointerState = useRef<{
    activePointers: Map<number, { x: number; y: number }>;
    primaryId: number | null;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    dragging: boolean;
    panMode: boolean;
    pinchDist: number | null;
  }>({
    activePointers: new Map(),
    primaryId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    dragging: false,
    panMode: false,
    pinchDist: null,
  });

  // Scratch vectors (zero allocations inside useFrame)
  const scratchFocus = useRef(new THREE.Vector3());
  const scratchTargetPos = useRef(new THREE.Vector3());
  const scratchTargetLook = useRef(new THREE.Vector3());
  const scratchLead = useRef(new THREE.Vector3());
  const scratchShake = useRef(new THREE.Vector3());

  // Respect OS prefers-reduced-motion when reducedMotion prop is omitted
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setSystemReducedMotion(mql.matches);
    const onChange = (e: MediaQueryListEvent) =>
      setSystemReducedMotion(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // Snap camera to initial hero perspective on mount
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      baseFov.current = camera.fov;
      currentFov.current = camera.fov;
    }
    const framing = size.width < 560 ? 0.2 : 1.21;
    currentLookAt.current.set(framing, 0, framing);
    currentPos.current
      .copy(INITIAL_POS)
      .multiplyScalar(overviewScale(size.width, size.height))
      .add(currentLookAt.current);
    clampFocus(focus, smoothedFocus.current);
    lastRawFocus.current.copy(smoothedFocus.current);

    camera.position.copy(currentPos.current);
    camera.up.set(0, 1, 0);
    camera.lookAt(currentLookAt.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  // Handle resetKey changes: smoothly restore initial hero view along shortest arc
  useEffect(() => {
    if (resetKey === prevResetKeyRef.current) return;
    prevResetKeyRef.current = resetKey;

    currentAzimuth.current = normalizeAngleNear(
      currentAzimuth.current,
      INITIAL_AZIMUTH,
    );
    targetAzimuth.current = INITIAL_AZIMUTH;
    targetPolar.current = INITIAL_POLAR;
    targetZoom.current = 1;
    targetPan.current.set(0, 0);
    orbitAngleRef.current = INITIAL_AZIMUTH;
    resetBoostRef.current = 0.75;
  }, [resetKey]);

  // Handle phase transitions seamlessly
  useEffect(() => {
    if (phase === prevPhaseRef.current) return;
    prevPhaseRef.current = phase;
    phaseTimeRef.current = 0;

    // Seed circling angle from actual camera azimuth for seamless entry
    const dx = currentPos.current.x - currentLookAt.current.x;
    const dz = currentPos.current.z - currentLookAt.current.z;
    if (dx * dx + dz * dz > 0.01) {
      orbitAngleRef.current = Math.atan2(dx, dz);
    }

    if (phase === "rolling") {
      rollImpulseRef.current = 1;
    }

    if (phase === "moving") {
      hopProgressRef.current = 0;
    }

    if (phase !== "overview") {
      const ps = pointerState.current;
      ps.activePointers.clear();
      ps.primaryId = null;
      ps.dragging = false;
      ps.pinchDist = null;
    }
  }, [phase]);

  // Pointer drag orbit/pan & wheel/pinch zoom in overview
  useEffect(() => {
    const dom = gl.domElement;
    if (!dom) return;

    const getPinchDistance = (map: Map<number, { x: number; y: number }>) => {
      const pts = Array.from(map.values());
      if (pts.length < 2) return null;
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (phaseRef.current !== "overview") return;
      if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1) return;

      const ps = pointerState.current;
      ps.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (ps.activePointers.size === 1) {
        ps.primaryId = e.pointerId;
        ps.startX = e.clientX;
        ps.startY = e.clientY;
        ps.lastX = e.clientX;
        ps.lastY = e.clientY;
        ps.dragging = false;
        ps.panMode = e.shiftKey || e.button === 1;
        ps.pinchDist = null;
      } else if (ps.activePointers.size === 2) {
        ps.pinchDist = getPinchDistance(ps.activePointers);
        ps.dragging = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const ps = pointerState.current;
      if (!ps.activePointers.has(e.pointerId)) return;
      if (phaseRef.current !== "overview") {
        ps.activePointers.clear();
        ps.primaryId = null;
        ps.dragging = false;
        ps.pinchDist = null;
        return;
      }

      ps.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Two-finger pinch zoom
      if (ps.activePointers.size >= 2) {
        const dist = getPinchDistance(ps.activePointers);
        if (dist !== null && ps.pinchDist !== null && ps.pinchDist > 1) {
          const ratio = ps.pinchDist / dist;
          targetZoom.current = THREE.MathUtils.clamp(
            targetZoom.current * ratio,
            MIN_ZOOM,
            MAX_ZOOM,
          );
        }
        ps.pinchDist = dist;
        return;
      }

      if (ps.primaryId !== e.pointerId) return;

      const totalDist = Math.hypot(
        e.clientX - ps.startX,
        e.clientY - ps.startY,
      );
      if (!ps.dragging && totalDist >= DRAG_THRESHOLD_PX) {
        ps.dragging = true;
        ps.lastX = e.clientX;
        ps.lastY = e.clientY;
        return;
      }
      if (!ps.dragging) return;

      const dx = e.clientX - ps.lastX;
      const dy = e.clientY - ps.lastY;
      ps.lastX = e.clientX;
      ps.lastY = e.clientY;

      if (ps.panMode) {
        const az = currentAzimuth.current;
        const panScale = 0.014 * currentZoom.current;
        const rightX = Math.cos(az);
        const rightZ = -Math.sin(az);
        const fwdX = -Math.sin(az);
        const fwdZ = -Math.cos(az);

        const nextX =
          targetPan.current.x - dx * panScale * rightX + dy * panScale * fwdX;
        const nextZ =
          targetPan.current.y - dx * panScale * rightZ + dy * panScale * fwdZ;
        targetPan.current.set(
          THREE.MathUtils.clamp(nextX, -MAX_PAN, MAX_PAN),
          THREE.MathUtils.clamp(nextZ, -MAX_PAN, MAX_PAN),
        );
      } else {
        targetAzimuth.current -= dx * 0.0062;
        targetPolar.current = THREE.MathUtils.clamp(
          targetPolar.current - dy * 0.005,
          MIN_POLAR,
          MAX_POLAR,
        );
      }
    };

    const endPointer = (e: PointerEvent) => {
      const ps = pointerState.current;
      ps.activePointers.delete(e.pointerId);
      if (ps.primaryId === e.pointerId) {
        ps.primaryId = null;
      }
      if (ps.activePointers.size < 2) {
        ps.pinchDist = null;
      }
      if (ps.activePointers.size === 0) {
        ps.dragging = false;
      }
    };

    const clearPointers = () => {
      const ps = pointerState.current;
      ps.activePointers.clear();
      ps.primaryId = null;
      ps.dragging = false;
      ps.pinchDist = null;
    };

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current !== "overview") return;
      e.preventDefault();
      const delta = THREE.MathUtils.clamp(e.deltaY, -120, 120);
      targetZoom.current = THREE.MathUtils.clamp(
        targetZoom.current * (1 + delta * 0.0011),
        MIN_ZOOM,
        MAX_ZOOM,
      );
    };

    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endPointer);
    window.addEventListener("pointercancel", endPointer);
    window.addEventListener("blur", clearPointers);
    dom.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endPointer);
      window.removeEventListener("pointercancel", endPointer);
      window.removeEventListener("blur", clearPointers);
      dom.removeEventListener("wheel", onWheel);
    };
  }, [gl]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = clock.elapsedTime;
    const activePhase = phaseRef.current;
    const reduced = reducedRef.current;
    phaseTimeRef.current += dt;

    if (resetBoostRef.current > 0) {
      resetBoostRef.current = Math.max(0, resetBoostRef.current - dt);
    }

    // Clamp & track focus + detect tile hops
    const rawFocus = clampFocus(focus, scratchFocus.current);
    const focusJumpDist = rawFocus.distanceTo(lastRawFocus.current);
    if (focusJumpDist > 0.05) {
      lastRawFocus.current.copy(rawFocus);
      if (activePhase === "moving") {
        hopProgressRef.current = 0;
      }
    }

    // Smoothly track focus and advance hop / roll envelopes
    const focusLambda = activePhase === "moving" ? 8.5 : 6.0;
    smoothedFocus.current.x = THREE.MathUtils.damp(
      smoothedFocus.current.x,
      rawFocus.x,
      focusLambda,
      dt,
    );
    smoothedFocus.current.y = THREE.MathUtils.damp(
      smoothedFocus.current.y,
      rawFocus.y,
      focusLambda,
      dt,
    );
    smoothedFocus.current.z = THREE.MathUtils.damp(
      smoothedFocus.current.z,
      rawFocus.z,
      focusLambda,
      dt,
    );

    if (hopProgressRef.current < 1) {
      hopProgressRef.current = Math.min(1, hopProgressRef.current + dt / 0.34);
    }
    if (rollImpulseRef.current > 0.001) {
      rollImpulseRef.current = THREE.MathUtils.damp(
        rollImpulseRef.current,
        0,
        5.2,
        dt,
      );
    } else {
      rollImpulseRef.current = 0;
    }

    // Smoothly damp user overview controls
    const isDragging =
      pointerState.current.dragging && activePhase === "overview";
    const controlLambda = isDragging
      ? 15
      : resetBoostRef.current > 0
        ? 7.5
        : 8.5;
    currentAzimuth.current = THREE.MathUtils.damp(
      currentAzimuth.current,
      targetAzimuth.current,
      controlLambda,
      dt,
    );
    currentPolar.current = THREE.MathUtils.damp(
      currentPolar.current,
      targetPolar.current,
      controlLambda,
      dt,
    );
    currentZoom.current = THREE.MathUtils.damp(
      currentZoom.current,
      targetZoom.current,
      controlLambda,
      dt,
    );
    currentPan.current.x = THREE.MathUtils.damp(
      currentPan.current.x,
      targetPan.current.x,
      controlLambda,
      dt,
    );
    currentPan.current.y = THREE.MathUtils.damp(
      currentPan.current.y,
      targetPan.current.y,
      controlLambda,
      dt,
    );

    dragBlendRef.current = THREE.MathUtils.damp(
      dragBlendRef.current,
      isDragging ? 1 : 0,
      7,
      dt,
    );

    const targetPos = scratchTargetPos.current;
    const targetLook = scratchTargetLook.current;
    const shake = scratchShake.current.set(0, 0, 0);

    let posLambda = 4.4;
    let lookLambda = 5.2;
    let targetFov = baseFov.current;
    let targetRoll = 0;

    const fitScale = overviewScale(size.width, size.height);
    switch (activePhase) {
      case "lobby": {
        if (reduced) {
          targetPos.copy(INITIAL_POS);
          targetLook.copy(INITIAL_LOOK_AT);
        } else {
          orbitAngleRef.current += 0.11 * dt;
          const horizR = 19.8 + Math.sin(t * 0.27) * 0.65;
          const elevY = 14.4 + Math.sin(t * 0.36) * 1.15;
          targetPos.set(
            Math.sin(orbitAngleRef.current) * horizR,
            elevY,
            Math.cos(orbitAngleRef.current) * horizR,
          );
          targetLook.set(0, 0.2 + Math.sin(t * 0.31) * 0.12, 0);
        }
        posLambda = 2.8;
        lookLambda = 3.4;
        break;
      }

      case "overview": {
        const breathAmt = reduced ? 0 : 1 - dragBlendRef.current;
        const breathAz = Math.sin(t * 0.28) * 0.045 * breathAmt;
        const breathPolar = Math.sin(t * 0.37) * 0.018 * breathAmt;
        const breathRadius = Math.cos(t * 0.31) * 0.3 * breathAmt;

        const az = currentAzimuth.current + breathAz;
        const polar = THREE.MathUtils.clamp(
          currentPolar.current +
            breathPolar -
            Math.max(0, 1 - size.width / size.height) * 0.3,
          MIN_POLAR,
          MAX_POLAR,
        );
        const radius =
          INITIAL_RADIUS * currentZoom.current * fitScale + breathRadius;
        const sinPolar = Math.sin(polar);

        const framing = size.width < 560 ? 0.2 : 1.21;
        const panX = currentPan.current.x + framing;
        const panZ = currentPan.current.y + framing;

        targetLook.set(panX, Math.sin(t * 0.34) * 0.07 * breathAmt, panZ);
        targetPos.set(
          panX + radius * sinPolar * Math.sin(az),
          Math.max(3.0, radius * Math.cos(polar)),
          panZ + radius * sinPolar * Math.cos(az),
        );

        posLambda = isDragging ? 14 : resetBoostRef.current > 0 ? 6.8 : 4.4;
        lookLambda = isDragging ? 14 : resetBoostRef.current > 0 ? 7.2 : 5.2;
        break;
      }

      case "rolling": {
        const az = currentAzimuth.current;
        const sinAz = Math.sin(az);
        const cosAz = Math.cos(az);
        const fx = smoothedFocus.current.x;
        const fy = smoothedFocus.current.y;
        const fz = smoothedFocus.current.z;

        const hover = reduced ? 0 : Math.sin(t * 2.1) * 0.16;
        const sway = reduced ? 0 : Math.cos(t * 1.45) * 0.22;
        const punch = reduced ? 0 : rollImpulseRef.current * 0.85;

        // Frame board center dice area while subtly acknowledging active player's quadrant
        targetLook.set(fx * 0.22, 0.32 + fy * 0.2, fz * 0.22);

        const horizDist = 11.4 - punch;
        const height = 10.9 - punch * 0.55 + hover;
        targetPos.set(
          targetLook.x + sinAz * horizDist + cosAz * sway,
          Math.max(3.5, height),
          targetLook.z + cosAz * horizDist - sinAz * sway,
        );

        if (!reduced && rollImpulseRef.current > 0.04) {
          const tremor = rollImpulseRef.current * 0.11;
          shake.set(
            Math.sin(t * 29.0) * tremor,
            Math.cos(t * 23.0) * tremor * 0.7,
            Math.sin(t * 31.0) * tremor,
          );
        }

        targetFov = baseFov.current - (reduced ? 1.0 : 1.8);
        posLambda = 5.6;
        lookLambda = 6.6;
        break;
      }

      case "moving": {
        const sf = smoothedFocus.current;
        const az = currentAzimuth.current;
        const dirX = Math.sin(az);
        const dirZ = Math.cos(az);

        // Velocity-based look-ahead along the board track
        const lead = scratchLead.current.set(
          rawFocus.x - sf.x,
          0,
          rawFocus.z - sf.z,
        );
        if (lead.lengthSq() > 0.0001) {
          lead.multiplyScalar(0.45);
          if (lead.length() > 1.35) lead.setLength(1.35);
        }

        const hopSin = reduced ? 0 : Math.sin(hopProgressRef.current * Math.PI);
        const hopCamLift = hopSin * 0.34;
        const hopLookLift = hopSin * 0.14;

        targetLook.set(
          sf.x * 0.94 + lead.x * 0.38,
          sf.y + 0.52 + hopLookLift,
          sf.z * 0.94 + lead.z * 0.38,
        );

        // Preserve consistent board orientation across all 4 edges without 180° flips
        targetPos.set(
          sf.x * 0.82 + lead.x * 0.35 + dirX * 8.5,
          Math.max(3.2, sf.y + 7.7 + hopCamLift),
          sf.z * 0.82 + lead.z * 0.35 + dirZ * 8.5,
        );

        targetFov = baseFov.current - 0.8;
        posLambda = 5.2;
        lookLambda = 7.6;
        break;
      }

      case "action": {
        const sf = smoothedFocus.current;
        const drift = reduced
          ? 0
          : Math.sin(phaseTimeRef.current * 0.45) * 0.095;
        const verticalDrift = reduced
          ? 0
          : Math.cos(phaseTimeRef.current * 0.55) * 0.14;
        const az = currentAzimuth.current + 0.16 + drift;

        const closeDist = 5.9;
        targetLook.set(sf.x, sf.y + 0.55, sf.z);
        targetPos.set(
          sf.x * 0.93 + Math.sin(az) * closeDist,
          Math.max(2.6, sf.y + 4.55 + verticalDrift),
          sf.z * 0.93 + Math.cos(az) * closeDist,
        );

        targetFov = baseFov.current - (reduced ? 1.8 : 2.6);
        posLambda = 4.6;
        lookLambda = 6.2;
        break;
      }

      case "festival": {
        const sf = smoothedFocus.current;
        if (!reduced) {
          orbitAngleRef.current += 0.36 * dt;
        }
        const radius = reduced ? 15.2 : 14.4 + Math.sin(t * 0.65) * 1.1;
        const height = reduced ? 10.8 : 10.1 + Math.sin(t * 0.85) * 1.35;
        const cx = sf.x * 0.25;
        const cz = sf.z * 0.25;

        targetLook.set(cx, 0.72 + (reduced ? 0 : Math.sin(t * 0.6) * 0.22), cz);
        targetPos.set(
          cx + Math.sin(orbitAngleRef.current) * radius,
          Math.max(3.8, height),
          cz + Math.cos(orbitAngleRef.current) * radius,
        );

        targetFov =
          baseFov.current + (reduced ? 0.5 : 0.8 + Math.sin(t * 0.6) * 0.7);
        posLambda = 3.2;
        lookLambda = 4.0;
        break;
      }

      case "storm": {
        const sf = smoothedFocus.current;
        if (!reduced) {
          orbitAngleRef.current -= 0.48 * dt;
        }
        const radius = reduced ? 16.4 : 15.5 + Math.sin(t * 1.1) * 1.3;
        const height = reduced ? 11.2 : 8.5 + Math.cos(t * 0.95) * 1.65;
        const cx = sf.x * 0.2;
        const cz = sf.z * 0.2;

        targetLook.set(cx, 0.52, cz);
        targetPos.set(
          cx + Math.sin(orbitAngleRef.current) * radius,
          Math.max(3.4, height),
          cz + Math.cos(orbitAngleRef.current) * radius,
        );

        if (!reduced) {
          // Multi-frequency blizzard wind-buffet micro-shake + subtle Dutch roll
          shake.set(
            Math.sin(t * 7.3) * 0.065 + Math.sin(t * 13.7) * 0.035,
            Math.cos(t * 8.9) * 0.055 + Math.sin(t * 17.3) * 0.025,
            Math.sin(t * 6.7 + 1.2) * 0.065 + Math.cos(t * 15.1) * 0.035,
          );
          targetRoll = Math.sin(t * 1.65) * 0.03 + Math.sin(t * 3.7) * 0.011;
        }

        targetFov = baseFov.current + (reduced ? 1.5 : 3.0);
        posLambda = 3.8;
        lookLambda = 4.8;
        break;
      }
    }

    // Ease portrait transitions by widening moving and cinematic shots as well.
    if (fitScale > 1 && activePhase !== "overview") {
      const tracking = activePhase === "action" || activePhase === "moving";
      const scale = tracking ? 1 + (fitScale - 1) * 0.55 : fitScale;
      targetPos.sub(targetLook).multiplyScalar(scale).add(targetLook);
    }

    // Smoothly damp camera position, lookAt, FOV, and roll
    currentPos.current.x = THREE.MathUtils.damp(
      currentPos.current.x,
      targetPos.x,
      posLambda,
      dt,
    );
    currentPos.current.y = THREE.MathUtils.damp(
      currentPos.current.y,
      targetPos.y,
      posLambda,
      dt,
    );
    currentPos.current.z = THREE.MathUtils.damp(
      currentPos.current.z,
      targetPos.z,
      posLambda,
      dt,
    );

    currentLookAt.current.x = THREE.MathUtils.damp(
      currentLookAt.current.x,
      targetLook.x,
      lookLambda,
      dt,
    );
    currentLookAt.current.y = THREE.MathUtils.damp(
      currentLookAt.current.y,
      targetLook.y,
      lookLambda,
      dt,
    );
    currentLookAt.current.z = THREE.MathUtils.damp(
      currentLookAt.current.z,
      targetLook.z,
      lookLambda,
      dt,
    );

    currentRoll.current = THREE.MathUtils.damp(
      currentRoll.current,
      targetRoll,
      4.5,
      dt,
    );

    // Apply transform to active R3F camera
    camera.position.set(
      currentPos.current.x + shake.x,
      Math.max(2.2, currentPos.current.y + shake.y),
      currentPos.current.z + shake.z,
    );
    camera.up.set(0, 1, 0);
    camera.lookAt(currentLookAt.current);
    if (Math.abs(currentRoll.current) > 0.0001) {
      camera.rotateZ(currentRoll.current);
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      const nextFov = THREE.MathUtils.damp(
        currentFov.current,
        targetFov,
        4.2,
        dt,
      );
      currentFov.current = nextFov;
      if (Math.abs(camera.fov - nextFov) > 0.005) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
