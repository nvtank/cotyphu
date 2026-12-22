import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export interface Fireworks3DProps {
  active: boolean;
  burstKey: number;
}

const MAX_PARTICLES = 1000;
const MAX_ROCKETS = 12;
const MAX_POINTS = MAX_PARTICLES + MAX_ROCKETS;
const MAX_TRAILS = 760;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const UP = new THREE.Vector3(0, 1, 0);

// Linear HDR-friendly Vietnamese Christmas festive palette (light gold, warm gold, red, emerald green)
type RGB = readonly [number, number, number];
const LIGHT_GOLD: RGB = [1.0, 0.87, 0.48];
const WARM_GOLD: RGB = [1.0, 0.68, 0.18];
const IVORY_GOLD: RGB = [1.0, 0.95, 0.74];
const FESTIVE_RED: RGB = [1.0, 0.23, 0.27];
const LIGHT_RED: RGB = [1.0, 0.43, 0.36];
const FESTIVE_GREEN: RGB = [0.22, 0.95, 0.48];
const LIGHT_GREEN: RGB = [0.48, 1.0, 0.64];

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aShape;

  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vShape = aShape;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPosition.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (270.0 / dist), 1.5, 96.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;

  void main() {
    if (vAlpha <= 0.001) discard;

    vec2 p = gl_PointCoord - vec2(0.5);
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    float core = exp(-r * r * 9.0);
    float halo = pow(max(0.0, 1.0 - r), 2.35);

    vec2 ap = abs(p) * 2.0;
    float rayX = exp(-ap.y * 14.0) * max(0.0, 1.0 - ap.x);
    float rayY = exp(-ap.x * 14.0) * max(0.0, 1.0 - ap.y);
    float star = (rayX + rayY) * 0.75 * max(0.0, 1.0 - r * 0.85);

    float shapeMask = mix(halo * 0.68 + core * 1.15, halo * 0.46 + core * 1.08 + star, vShape);
    float alpha = clamp(shapeMask * vAlpha, 0.0, 1.0);
    if (alpha <= 0.002) discard;

    vec3 hotCore = max(vColor * 1.25, vec3(1.28, 1.18, 0.96));
    vec3 finalColor = mix(vColor, hotCore, core * 0.58) * (1.0 + core * 0.35);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const TRAIL_VERTEX_SHADER = /* glsl */ `
  attribute vec4 aTrailColor;

  varying vec2 vUv;
  varying vec4 vTrailColor;

  void main() {
    vUv = uv;
    vTrailColor = aTrailColor;

    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const TRAIL_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vTrailColor;

  void main() {
    float baseAlpha = vTrailColor.a;
    if (baseAlpha <= 0.001) discard;

    float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
    float edgeFade = pow(max(0.0, across), 1.55);

    float lengthFade = pow(clamp(vUv.y, 0.0, 1.0), 1.7) * (1.0 - smoothstep(0.9, 1.0, vUv.y));
    float alpha = clamp(edgeFade * lengthFade * baseAlpha, 0.0, 1.0);
    if (alpha <= 0.002) discard;

    float tipHeat = pow(clamp(vUv.y, 0.0, 1.0), 2.8) * edgeFade;
    vec3 tipColor = max(vTrailColor.rgb * 1.18, vec3(1.15, 1.04, 0.82));
    vec3 color = mix(vTrailColor.rgb * 0.88, tipColor, tipHeat * 0.65);

    gl_FragColor = vec4(color, alpha);
  }
`;

interface SimState {
  // Active particle pool (packed 0..particleCount - 1 via swap-remove)
  particleCount: number;
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  tx: Float32Array;
  ty: Float32Array;
  tz: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  vz: Float32Array;
  age: Float32Array;
  maxAge: Float32Array;
  drag: Float32Array;
  gravity: Float32Array;
  swirl: Float32Array;
  cr: Float32Array;
  cg: Float32Array;
  cb: Float32Array;
  bloom: Float32Array;
  size: Float32Array;
  trailWidth: Float32Array;
  tailLag: Float32Array;
  twinklePhase: Float32Array;
  twinkleSpeed: Float32Array;
  shape: Float32Array;
  fadeIn: Float32Array;

  // Active festival firework rockets (packed 0..rocketCount - 1)
  rocketCount: number;
  rx: Float32Array;
  ry: Float32Array;
  rz: Float32Array;
  rtx: Float32Array;
  rty: Float32Array;
  rtz: Float32Array;
  rvx: Float32Array;
  rvy: Float32Array;
  rvz: Float32Array;
  rage: Float32Array;
  rdur: Float32Array;
  rember: Float32Array;
  rstyle: Uint8Array;

  // Festival scheduler state
  launchTimer: number;
  sparkAccumulator: number;
  launchIndex: number;
  burstStyleIndex: number;
  idleCleared: boolean;
}

function createSimState(): SimState {
  return {
    particleCount: 0,
    px: new Float32Array(MAX_PARTICLES),
    py: new Float32Array(MAX_PARTICLES),
    pz: new Float32Array(MAX_PARTICLES),
    tx: new Float32Array(MAX_PARTICLES),
    ty: new Float32Array(MAX_PARTICLES),
    tz: new Float32Array(MAX_PARTICLES),
    vx: new Float32Array(MAX_PARTICLES),
    vy: new Float32Array(MAX_PARTICLES),
    vz: new Float32Array(MAX_PARTICLES),
    age: new Float32Array(MAX_PARTICLES),
    maxAge: new Float32Array(MAX_PARTICLES),
    drag: new Float32Array(MAX_PARTICLES),
    gravity: new Float32Array(MAX_PARTICLES),
    swirl: new Float32Array(MAX_PARTICLES),
    cr: new Float32Array(MAX_PARTICLES),
    cg: new Float32Array(MAX_PARTICLES),
    cb: new Float32Array(MAX_PARTICLES),
    bloom: new Float32Array(MAX_PARTICLES),
    size: new Float32Array(MAX_PARTICLES),
    trailWidth: new Float32Array(MAX_PARTICLES),
    tailLag: new Float32Array(MAX_PARTICLES),
    twinklePhase: new Float32Array(MAX_PARTICLES),
    twinkleSpeed: new Float32Array(MAX_PARTICLES),
    shape: new Float32Array(MAX_PARTICLES),
    fadeIn: new Float32Array(MAX_PARTICLES),

    rocketCount: 0,
    rx: new Float32Array(MAX_ROCKETS),
    ry: new Float32Array(MAX_ROCKETS),
    rz: new Float32Array(MAX_ROCKETS),
    rtx: new Float32Array(MAX_ROCKETS),
    rty: new Float32Array(MAX_ROCKETS),
    rtz: new Float32Array(MAX_ROCKETS),
    rvx: new Float32Array(MAX_ROCKETS),
    rvy: new Float32Array(MAX_ROCKETS),
    rvz: new Float32Array(MAX_ROCKETS),
    rage: new Float32Array(MAX_ROCKETS),
    rdur: new Float32Array(MAX_ROCKETS),
    rember: new Float32Array(MAX_ROCKETS),
    rstyle: new Uint8Array(MAX_ROCKETS),

    launchTimer: 0,
    sparkAccumulator: 0,
    launchIndex: 0,
    burstStyleIndex: 0,
    idleCleared: false,
  };
}

function createCrossedStreakGeometry(): THREE.BufferGeometry {
  // Two orthogonal tapered quads oriented along local +Y: head at y = 0, tail at y = -1
  const hwHead = 0.5;
  const hwTail = 0.14;
  const positions = new Float32Array([
    // Quad 1 (XY plane)
    -hwTail,
    -1,
    0,
    hwTail,
    -1,
    0,
    hwHead,
    0,
    0,
    -hwHead,
    0,
    0,
    // Quad 2 (ZY plane)
    0,
    -1,
    -hwTail,
    0,
    -1,
    hwTail,
    0,
    0,
    hwHead,
    0,
    0,
    -hwHead,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1,
  ]);
  const indices = new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  return geometry;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function spawnParticle(
  sim: SimState,
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  maxAge: number,
  drag: number,
  gravity: number,
  swirl: number,
  color: RGB,
  bloom: number,
  size: number,
  trailWidth: number,
  tailLag: number,
  twinkleSpeed: number,
  shape: number,
  fadeIn: number,
): void {
  let idx = sim.particleCount;
  if (idx >= MAX_PARTICLES) {
    // Recycle oldest particle slot when pool is saturated
    let oldestIdx = 0;
    let oldestRatio = -1;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const ratio = sim.age[i] / sim.maxAge[i];
      if (ratio > oldestRatio) {
        oldestRatio = ratio;
        oldestIdx = i;
      }
    }
    idx = oldestIdx;
  } else {
    sim.particleCount = idx + 1;
  }

  sim.px[idx] = x;
  sim.py[idx] = y;
  sim.pz[idx] = z;
  sim.tx[idx] = x;
  sim.ty[idx] = y;
  sim.tz[idx] = z;
  sim.vx[idx] = vx;
  sim.vy[idx] = vy;
  sim.vz[idx] = vz;
  sim.age[idx] = 0;
  sim.maxAge[idx] = maxAge;
  sim.drag[idx] = drag;
  sim.gravity[idx] = gravity;
  sim.swirl[idx] = swirl;
  sim.cr[idx] = color[0];
  sim.cg[idx] = color[1];
  sim.cb[idx] = color[2];
  sim.bloom[idx] = bloom;
  sim.size[idx] = size;
  sim.trailWidth[idx] = trailWidth;
  sim.tailLag[idx] = tailLag;
  sim.twinklePhase[idx] = Math.random() * Math.PI * 2;
  sim.twinkleSpeed[idx] = twinkleSpeed;
  sim.shape[idx] = shape;
  sim.fadeIn[idx] = fadeIn;
}

function removeParticle(sim: SimState, idx: number): void {
  const last = sim.particleCount - 1;
  if (idx !== last) {
    sim.px[idx] = sim.px[last];
    sim.py[idx] = sim.py[last];
    sim.pz[idx] = sim.pz[last];
    sim.tx[idx] = sim.tx[last];
    sim.ty[idx] = sim.ty[last];
    sim.tz[idx] = sim.tz[last];
    sim.vx[idx] = sim.vx[last];
    sim.vy[idx] = sim.vy[last];
    sim.vz[idx] = sim.vz[last];
    sim.age[idx] = sim.age[last];
    sim.maxAge[idx] = sim.maxAge[last];
    sim.drag[idx] = sim.drag[last];
    sim.gravity[idx] = sim.gravity[last];
    sim.swirl[idx] = sim.swirl[last];
    sim.cr[idx] = sim.cr[last];
    sim.cg[idx] = sim.cg[last];
    sim.cb[idx] = sim.cb[last];
    sim.bloom[idx] = sim.bloom[last];
    sim.size[idx] = sim.size[last];
    sim.trailWidth[idx] = sim.trailWidth[last];
    sim.tailLag[idx] = sim.tailLag[last];
    sim.twinklePhase[idx] = sim.twinklePhase[last];
    sim.twinkleSpeed[idx] = sim.twinkleSpeed[last];
    sim.shape[idx] = sim.shape[last];
    sim.fadeIn[idx] = sim.fadeIn[last];
  }
  sim.particleCount = last;
}

function removeRocket(sim: SimState, idx: number): void {
  const last = sim.rocketCount - 1;
  if (idx !== last) {
    sim.rx[idx] = sim.rx[last];
    sim.ry[idx] = sim.ry[last];
    sim.rz[idx] = sim.rz[last];
    sim.rtx[idx] = sim.rtx[last];
    sim.rty[idx] = sim.rty[last];
    sim.rtz[idx] = sim.rtz[last];
    sim.rvx[idx] = sim.rvx[last];
    sim.rvy[idx] = sim.rvy[last];
    sim.rvz[idx] = sim.rvz[last];
    sim.rage[idx] = sim.rage[last];
    sim.rdur[idx] = sim.rdur[last];
    sim.rember[idx] = sim.rember[last];
    sim.rstyle[idx] = sim.rstyle[last];
  }
  sim.rocketCount = last;
}

function launchFestivalRocket(sim: SimState): void {
  if (sim.rocketCount >= MAX_ROCKETS) return;
  const idx = sim.rocketCount++;

  const angle = sim.launchIndex * GOLDEN_ANGLE + randRange(-0.28, 0.28);
  sim.launchIndex += 1;

  const startRadius = randRange(2.5, 5.1);
  const startX = Math.cos(angle) * startRadius;
  const startZ = Math.sin(angle) * startRadius;
  const startY = 0.24;

  const targetRadius = Math.max(1.2, startRadius + randRange(-1.35, 0.65));
  const targetAngle = angle + randRange(-0.18, 0.18);
  const targetX = Math.cos(targetAngle) * targetRadius;
  const targetZ = Math.sin(targetAngle) * targetRadius;
  const targetY = randRange(3.4, 5.6);

  const duration = randRange(0.54, 0.82);
  const rocketGravity = 4.6;

  sim.rx[idx] = startX;
  sim.ry[idx] = startY;
  sim.rz[idx] = startZ;
  sim.rtx[idx] = startX;
  sim.rty[idx] = startY;
  sim.rtz[idx] = startZ;

  sim.rvx[idx] = (targetX - startX) / duration;
  sim.rvz[idx] = (targetZ - startZ) / duration;
  sim.rvy[idx] =
    (targetY - startY + 0.5 * rocketGravity * duration * duration) / duration;

  sim.rage[idx] = 0;
  sim.rdur[idx] = duration;
  sim.rember[idx] = 0;
  sim.rstyle[idx] = sim.burstStyleIndex % 4;
  sim.burstStyleIndex += 1;
}

function spawnWarmCenterSpark(sim: SimState, initialHeightOffset = 0): void {
  const angle = Math.random() * Math.PI * 2;
  // Bias slightly toward the glowing central pine medallion & tree area
  const radius = 0.35 + Math.pow(Math.random(), 0.72) * 3.65;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const y = 0.22 + Math.random() * 0.32 + initialHeightOffset;

  const tangentSpeed = randRange(0.28, 0.65) * (Math.random() < 0.8 ? 1 : -1);
  const vx = -Math.sin(angle) * tangentSpeed + randRange(-0.16, 0.16);
  const vz = Math.cos(angle) * tangentSpeed + randRange(-0.16, 0.16);
  const vy = randRange(0.95, 2.05);

  const roll = Math.random();
  const color = roll < 0.52 ? WARM_GOLD : roll < 0.86 ? LIGHT_GOLD : IVORY_GOLD;
  const hasTrail = Math.random() < 0.45;

  spawnParticle(
    sim,
    x,
    y,
    z,
    vx,
    vy,
    vz,
    randRange(1.45, 2.65),
    0.35,
    -0.08, // subtle upward buoyancy
    randRange(0.45, 0.95),
    color,
    randRange(1.5, 2.25),
    randRange(0.24, 0.48),
    hasTrail ? randRange(0.016, 0.026) : 0,
    13.5,
    randRange(9, 17),
    hasTrail ? 0 : 1,
    0.16,
  );
}

function detonateFestivalBurst(
  sim: SimState,
  bx: number,
  by: number,
  bz: number,
  style: number,
): void {
  // Brief incandescent detonation flash for bloom punch
  spawnParticle(
    sim,
    bx,
    by,
    bz,
    0,
    0.15,
    0,
    0.26,
    2.5,
    0,
    0,
    IVORY_GOLD,
    2.8,
    1.15,
    0,
    12,
    0,
    0,
    0.02,
  );

  const phaseOffset = Math.random() * Math.PI * 2;

  if (style === 0) {
    // Style 0: Tri-color Vietnamese Christmas Chrysanthemum (light gold, festive red, emerald green)
    const count = 56;
    const palette: readonly RGB[] = [
      LIGHT_GOLD,
      FESTIVE_RED,
      FESTIVE_GREEN,
      WARM_GOLD,
      LIGHT_RED,
      LIGHT_GREEN,
    ];
    for (let i = 0; i < count; i++) {
      const yNorm = 1 - (i / (count - 1)) * 2;
      const rRing = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = i * GOLDEN_ANGLE + phaseOffset;
      const speed = randRange(3.1, 4.35);

      const color = palette[i % palette.length];
      spawnParticle(
        sim,
        bx,
        by,
        bz,
        Math.cos(theta) * rRing * speed,
        yNorm * speed + 0.35,
        Math.sin(theta) * rRing * speed,
        randRange(1.05, 1.6),
        1.45,
        2.6,
        0,
        color,
        randRange(1.7, 2.45),
        randRange(0.26, 0.42),
        randRange(0.028, 0.044),
        7.5,
        randRange(11, 20),
        i % 3 === 0 ? 1 : 0,
        0.03,
      );
    }

    // Inner warm gold twinkle core
    for (let i = 0; i < 16; i++) {
      const yNorm = 1 - (i / 15) * 2;
      const rRing = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = i * GOLDEN_ANGLE - phaseOffset;
      const speed = randRange(1.2, 2.0);
      spawnParticle(
        sim,
        bx,
        by,
        bz,
        Math.cos(theta) * rRing * speed,
        yNorm * speed + 0.25,
        Math.sin(theta) * rRing * speed,
        randRange(0.9, 1.35),
        1.8,
        1.8,
        0,
        i % 2 === 0 ? LIGHT_GOLD : IVORY_GOLD,
        randRange(1.9, 2.5),
        randRange(0.28, 0.44),
        0,
        10,
        randRange(15, 24),
        1,
        0.04,
      );
    }
  } else if (style === 1) {
    // Style 1: Golden Willow Cascade with crimson & emerald outer tips
    const count = 50;
    for (let i = 0; i < count; i++) {
      const yNorm = 1 - (i / (count - 1)) * 2;
      const rRing = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = i * GOLDEN_ANGLE + phaseOffset;
      const isTip = i % 3 === 0;
      const speed = isTip ? randRange(3.7, 4.55) : randRange(2.4, 3.6);
      const color = isTip
        ? i % 6 === 0
          ? FESTIVE_RED
          : FESTIVE_GREEN
        : i % 2 === 0
          ? LIGHT_GOLD
          : WARM_GOLD;

      spawnParticle(
        sim,
        bx,
        by,
        bz,
        Math.cos(theta) * rRing * speed,
        yNorm * speed + 0.45,
        Math.sin(theta) * rRing * speed,
        isTip ? randRange(1.0, 1.45) : randRange(1.35, 1.95),
        isTip ? 1.5 : 1.15,
        isTip ? 2.4 : 3.25,
        0,
        color,
        isTip ? randRange(1.85, 2.5) : randRange(1.65, 2.3),
        randRange(0.25, 0.4),
        isTip ? 0.032 : 0.038,
        isTip ? 8.0 : 5.4,
        randRange(10, 18),
        isTip ? 1 : 0,
        0.03,
      );
    }
  } else if (style === 2) {
    // Style 2: Tilted Festive Crown Ring (red & light gold) + Emerald/Gold Peony Heart
    const tiltX = randRange(-0.48, 0.48);
    const tiltZ = randRange(-0.48, 0.48);
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);
    const cosZ = Math.cos(tiltZ);
    const sinZ = Math.sin(tiltZ);

    const ringCount = 30;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2 + phaseOffset;
      const speed = randRange(3.6, 4.25);
      const rx = Math.cos(a) * speed;
      const rz = Math.sin(a) * speed;
      // Rotate ring in X then Z
      const y1 = -rz * sinX;
      const z1 = rz * cosX;
      const vx = rx * cosZ - y1 * sinZ;
      const vy = rx * sinZ + y1 * cosZ + 0.35;
      const vz = z1;

      const color = i % 2 === 0 ? FESTIVE_RED : LIGHT_GOLD;
      spawnParticle(
        sim,
        bx,
        by,
        bz,
        vx,
        vy,
        vz,
        randRange(1.05, 1.5),
        1.45,
        2.3,
        0,
        color,
        randRange(1.85, 2.55),
        randRange(0.28, 0.42),
        0.038,
        7.0,
        randRange(12, 20),
        i % 2,
        0.02,
      );
    }

    const coreCount = 32;
    for (let i = 0; i < coreCount; i++) {
      const yNorm = 1 - (i / (coreCount - 1)) * 2;
      const rRing = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = i * GOLDEN_ANGLE + phaseOffset;
      const speed = randRange(1.8, 2.85);
      const color =
        i % 3 === 0 ? LIGHT_GOLD : i % 2 === 0 ? FESTIVE_GREEN : LIGHT_GREEN;
      spawnParticle(
        sim,
        bx,
        by,
        bz,
        Math.cos(theta) * rRing * speed,
        yNorm * speed + 0.3,
        Math.sin(theta) * rRing * speed,
        randRange(0.95, 1.45),
        1.55,
        2.3,
        0,
        color,
        randRange(1.7, 2.35),
        randRange(0.24, 0.38),
        0.028,
        8.5,
        randRange(12, 22),
        i % 3 === 0 ? 1 : 0,
        0.03,
      );
    }
  } else {
    // Style 3: Emerald & Champagne Gold Starburst with Festive Crimson Accents
    const count = 54;
    for (let i = 0; i < count; i++) {
      const yNorm = 1 - (i / (count - 1)) * 2;
      const rRing = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
      const theta = i * GOLDEN_ANGLE + phaseOffset;
      const speed = randRange(2.9, 4.4);
      const color =
        i % 5 === 0 ? LIGHT_RED : i % 2 === 0 ? FESTIVE_GREEN : LIGHT_GOLD;

      spawnParticle(
        sim,
        bx,
        by,
        bz,
        Math.cos(theta) * rRing * speed,
        yNorm * speed + 0.4,
        Math.sin(theta) * rRing * speed,
        randRange(1.05, 1.65),
        1.4,
        2.5,
        0,
        color,
        randRange(1.75, 2.45),
        randRange(0.26, 0.44),
        0.034,
        7.2,
        randRange(13, 22),
        i % 2 === 0 ? 1 : 0,
        0.03,
      );
    }
  }
}

function triggerCenteredConstructionBurst(sim: SimState): void {
  const bx = 0;
  const by = 2.35;
  const bz = 0;
  const phase = Math.random() * Math.PI * 2;

  // 1. Bright centered golden flash core
  spawnParticle(
    sim,
    bx,
    by,
    bz,
    0,
    0.1,
    0,
    0.32,
    2.4,
    0,
    0,
    IVORY_GOLD,
    2.9,
    1.35,
    0,
    12,
    0,
    0,
    0.015,
  );

  // 2. Crisp expanding golden halo ring (immediately readable construction celebration)
  const ringCount = 28;
  const tilt = 0.22;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2 + phase;
    const speed = randRange(3.55, 4.15);
    const rx = Math.cos(a) * speed;
    const rz = Math.sin(a) * speed;
    const vy = -rz * sinT + 0.45;
    const vz = rz * cosT;

    const color =
      i % 3 === 0 ? IVORY_GOLD : i % 2 === 0 ? LIGHT_GOLD : WARM_GOLD;
    spawnParticle(
      sim,
      bx,
      by,
      bz,
      rx,
      vy,
      vz,
      randRange(1.0, 1.4),
      1.55,
      2.0,
      0,
      color,
      randRange(1.9, 2.65),
      randRange(0.28, 0.44),
      0.038,
      6.8,
      randRange(14, 22),
      1,
      0.02,
    );
  }

  // 3. Spherical celebratory burst in light gold, festive red, and emerald green
  const sphereCount = 66;
  for (let i = 0; i < sphereCount; i++) {
    const yNorm = 1 - (i / (sphereCount - 1)) * 2;
    const rRing = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
    const theta = i * GOLDEN_ANGLE + phase;
    const speed = randRange(2.4, 4.45);

    const mod = i % 7;
    const color =
      mod <= 2
        ? mod === 0
          ? LIGHT_GOLD
          : WARM_GOLD
        : mod <= 4
          ? mod === 3
            ? FESTIVE_RED
            : LIGHT_RED
          : mod === 5
            ? FESTIVE_GREEN
            : LIGHT_GREEN;

    spawnParticle(
      sim,
      bx,
      by,
      bz,
      Math.cos(theta) * rRing * speed,
      yNorm * speed + 0.65,
      Math.sin(theta) * rRing * speed,
      randRange(1.1, 1.75),
      1.38,
      2.65,
      0,
      color,
      randRange(1.75, 2.5),
      randRange(0.26, 0.42),
      randRange(0.028, 0.042),
      6.8,
      randRange(11, 20),
      i % 3 === 0 ? 1 : 0,
      0.025,
    );
  }

  // 4. Rising warm gold shimmer fountain from the board center connecting to the burst
  const fountainCount = 22;
  for (let i = 0; i < fountainCount; i++) {
    const a = (i / fountainCount) * Math.PI * 2 + randRange(-0.2, 0.2);
    const r = randRange(0.15, 0.95);
    spawnParticle(
      sim,
      Math.cos(a) * r,
      randRange(0.32, 1.2),
      Math.sin(a) * r,
      Math.cos(a) * randRange(0.45, 1.25),
      randRange(2.1, 3.8),
      Math.sin(a) * randRange(0.45, 1.25),
      randRange(0.85, 1.45),
      1.05,
      1.1,
      0.65,
      i % 2 === 0 ? WARM_GOLD : LIGHT_GOLD,
      randRange(1.7, 2.35),
      randRange(0.24, 0.4),
      0.024,
      9.5,
      randRange(12, 20),
      1,
      0.05,
    );
  }
}

export function Fireworks3D({ active, burstKey }: Fireworks3DProps) {
  const { gl } = useThree();

  const pointsRef = useRef<THREE.Points>(null);
  const trailsRef = useRef<THREE.InstancedMesh>(null);

  const activeRef = useRef<boolean>(active);
  activeRef.current = active;

  const prevActiveRef = useRef<boolean>(false);
  const prevBurstKeyRef = useRef<number>(burstKey);
  const pendingBurstsRef = useRef<number>(0);

  const simRef = useRef<SimState | null>(null);
  if (simRef.current === null) {
    simRef.current = createSimState();
  }

  // Pre-allocated scratch math objects for zero-GC per-frame trail matrix assembly
  const scratch = useMemo(
    () => ({
      dir: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      scale: new THREE.Vector3(),
      quat: new THREE.Quaternion(),
      mat: new THREE.Matrix4(),
    }),
    [],
  );

  // Trigger exactly one centered burst whenever burstKey changes after mount
  useEffect(() => {
    if (burstKey !== prevBurstKeyRef.current) {
      prevBurstKeyRef.current = burstKey;
      pendingBurstsRef.current = Math.min(pendingBurstsRef.current + 1, 3);
    }
  }, [burstKey]);

  // Draw Call 1: Points geometry & HDR bloom-ready ShaderMaterial
  const {
    pointsGeometry,
    pointsMaterial,
    posArray,
    colorArray,
    sizeArray,
    alphaArray,
    shapeArray,
  } = useMemo(() => {
    const pos = new Float32Array(MAX_POINTS * 3);
    const col = new Float32Array(MAX_POINTS * 3);
    const sz = new Float32Array(MAX_POINTS);
    const alp = new Float32Array(MAX_POINTS);
    const shp = new Float32Array(MAX_POINTS);

    const posAttr = new THREE.BufferAttribute(pos, 3);
    const colAttr = new THREE.BufferAttribute(col, 3);
    const szAttr = new THREE.BufferAttribute(sz, 1);
    const alpAttr = new THREE.BufferAttribute(alp, 1);
    const shpAttr = new THREE.BufferAttribute(shp, 1);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    szAttr.setUsage(THREE.DynamicDrawUsage);
    alpAttr.setUsage(THREE.DynamicDrawUsage);
    shpAttr.setUsage(THREE.DynamicDrawUsage);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", posAttr);
    geo.setAttribute("aColor", colAttr);
    geo.setAttribute("aSize", szAttr);
    geo.setAttribute("aAlpha", alpAttr);
    geo.setAttribute("aShape", shpAttr);
    geo.setDrawRange(0, 0);

    const mat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: {
          value:
            typeof window !== "undefined"
              ? Math.min(window.devicePixelRatio || 1, 2)
              : 1,
        },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    return {
      pointsGeometry: geo,
      pointsMaterial: mat,
      posArray: pos,
      colorArray: col,
      sizeArray: sz,
      alphaArray: alp,
      shapeArray: shp,
    };
  }, []);

  // Draw Call 2: InstancedMesh crossed-quad trails geometry & HDR bloom-ready ShaderMaterial
  const { trailGeometry, trailMaterial, trailColorAttr, trailColorArray } =
    useMemo(() => {
      const geo = createCrossedStreakGeometry();
      const colArr = new Float32Array(MAX_TRAILS * 4);
      const colAttr = new THREE.InstancedBufferAttribute(colArr, 4);
      colAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute("aTrailColor", colAttr);

      const mat = new THREE.ShaderMaterial({
        vertexShader: TRAIL_VERTEX_SHADER,
        fragmentShader: TRAIL_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      });

      return {
        trailGeometry: geo,
        trailMaterial: mat,
        trailColorAttr: colAttr,
        trailColorArray: colArr,
      };
    }, []);

  // Initialize InstancedMesh count to 0 and dispose GPU resources cleanly on unmount
  useEffect(() => {
    if (trailsRef.current) {
      trailsRef.current.count = 0;
      trailsRef.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    return () => {
      pointsGeometry.dispose();
      pointsMaterial.dispose();
      trailGeometry.dispose();
      trailMaterial.dispose();
    };
  }, [pointsGeometry, pointsMaterial, trailGeometry, trailMaterial]);

  useFrame(({ clock }, rawDelta) => {
    const sim = simRef.current;
    const trailMesh = trailsRef.current;
    if (!sim || !trailMesh) return;

    const dt = Math.min(rawDelta, 0.05);
    const now = clock.elapsedTime;
    const isActive = activeRef.current;

    // Detect festival activation edge for immediate opening celebration
    if (isActive && !prevActiveRef.current) {
      prevActiveRef.current = true;
      sim.launchTimer = 0.24;
      launchFestivalRocket(sim);
      for (let i = 0; i < 24; i++) {
        spawnWarmCenterSpark(sim, Math.random() * 1.9);
      }
    } else if (!isActive && prevActiveRef.current) {
      prevActiveRef.current = false;
    }

    // Consume any pending centered construction bursts
    while (pendingBurstsRef.current > 0) {
      pendingBurstsRef.current -= 1;
      triggerCenteredConstructionBurst(sim);
    }

    // Early-out with zero GPU uploads when completely idle
    if (!isActive && sim.rocketCount === 0 && sim.particleCount === 0) {
      if (!sim.idleCleared) {
        pointsGeometry.setDrawRange(0, 0);
        trailMesh.count = 0;
        sim.idleCleared = true;
      }
      return;
    }
    sim.idleCleared = false;

    // Keep pixel ratio uniform synchronized
    pointsMaterial.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);

    // 1. Festival emitters (aerial rockets + warm gold sparks around board center)
    if (isActive) {
      sim.launchTimer -= dt;
      if (sim.launchTimer <= 0) {
        launchFestivalRocket(sim);
        // Occasional paired salvo for lively festival rhythm
        if (Math.random() < 0.34) {
          launchFestivalRocket(sim);
        }
        sim.launchTimer = randRange(0.46, 0.88);
      }

      sim.sparkAccumulator += dt * 34;
      while (sim.sparkAccumulator >= 1) {
        sim.sparkAccumulator -= 1;
        spawnWarmCenterSpark(sim, 0);
      }
    }

    // 2. Step rising rockets
    const rocketGravity = 4.6;
    for (let i = sim.rocketCount - 1; i >= 0; i--) {
      sim.rage[i] += dt;
      const prevX = sim.rx[i];
      const prevY = sim.ry[i];
      const prevZ = sim.rz[i];

      sim.rvy[i] -= rocketGravity * dt;
      sim.rx[i] += sim.rvx[i] * dt;
      sim.ry[i] += sim.rvy[i] * dt;
      sim.rz[i] += sim.rvz[i] * dt;

      const tailFollow = Math.min(1, dt * 11.5);
      sim.rtx[i] += (prevX - sim.rtx[i]) * tailFollow;
      sim.rty[i] += (prevY - sim.rty[i]) * tailFollow;
      sim.rtz[i] += (prevZ - sim.rtz[i]) * tailFollow;

      // Shed warm golden rocket trail embers
      sim.rember[i] += dt;
      if (sim.rember[i] >= 0.028) {
        sim.rember[i] -= 0.028;
        spawnParticle(
          sim,
          sim.rx[i] + randRange(-0.04, 0.04),
          sim.ry[i] + randRange(-0.04, 0.04),
          sim.rz[i] + randRange(-0.04, 0.04),
          sim.rvx[i] * 0.12 + randRange(-0.32, 0.32),
          sim.rvy[i] * 0.08 + randRange(-0.25, 0.15),
          sim.rvz[i] * 0.12 + randRange(-0.32, 0.32),
          randRange(0.28, 0.5),
          2.2,
          2.2,
          0,
          Math.random() < 0.65 ? WARM_GOLD : LIGHT_GOLD,
          1.65,
          randRange(0.18, 0.28),
          0,
          12,
          14,
          0,
          0.02,
        );
      }

      if (sim.rage[i] >= sim.rdur[i]) {
        const bx = sim.rx[i];
        const by = sim.ry[i];
        const bz = sim.rz[i];
        const style = sim.rstyle[i];
        removeRocket(sim, i);
        detonateFestivalBurst(sim, bx, by, bz, style);
      }
    }

    // 3. Step particles and pack GPU buffers (Points + InstancedMesh trails)
    let pointCount = 0;
    let trailCount = 0;
    const matrixArray = trailMesh.instanceMatrix.array as Float32Array;
    const { dir, pos, scale, quat, mat } = scratch;

    // Helper to append a luminous trail instance
    const pushTrail = (
      hx: number,
      hy: number,
      hz: number,
      tx: number,
      ty: number,
      tz: number,
      width: number,
      maxLen: number,
      r: number,
      g: number,
      b: number,
      alpha: number,
    ) => {
      if (trailCount >= MAX_TRAILS || alpha <= 0.02) return;
      dir.set(hx - tx, hy - ty, hz - tz);
      const len = dir.length();
      if (len < 0.02) return;

      dir.multiplyScalar(1 / len);
      quat.setFromUnitVectors(UP, dir);
      pos.set(hx, hy, hz);
      scale.set(width, Math.min(len, maxLen), width);
      mat.compose(pos, quat, scale);
      mat.toArray(matrixArray, trailCount * 16);

      const c4 = trailCount * 4;
      trailColorArray[c4] = r;
      trailColorArray[c4 + 1] = g;
      trailColorArray[c4 + 2] = b;
      trailColorArray[c4 + 3] = alpha;
      trailCount += 1;
    };

    // Pack rising rockets first so they always render cleanly
    for (let i = 0; i < sim.rocketCount; i++) {
      const rx = sim.rx[i];
      const ry = sim.ry[i];
      const rz = sim.rz[i];

      const p3 = pointCount * 3;
      posArray[p3] = rx;
      posArray[p3 + 1] = ry;
      posArray[p3 + 2] = rz;

      const rocketBloom = 2.4;
      colorArray[p3] = IVORY_GOLD[0] * rocketBloom;
      colorArray[p3 + 1] = IVORY_GOLD[1] * rocketBloom;
      colorArray[p3 + 2] = IVORY_GOLD[2] * rocketBloom;
      sizeArray[pointCount] = 0.42;
      alphaArray[pointCount] = 1.0;
      shapeArray[pointCount] = 1.0;
      pointCount += 1;

      pushTrail(
        rx,
        ry,
        rz,
        sim.rtx[i],
        sim.rty[i],
        sim.rtz[i],
        0.048,
        1.1,
        LIGHT_GOLD[0] * 1.9,
        LIGHT_GOLD[1] * 1.9,
        LIGHT_GOLD[2] * 1.9,
        0.92,
      );
    }

    // Step and pack all live particles
    for (let i = sim.particleCount - 1; i >= 0; i--) {
      const nextAge = sim.age[i] + dt;
      const maxAge = sim.maxAge[i];
      if (nextAge >= maxAge) {
        removeParticle(sim, i);
        continue;
      }
      sim.age[i] = nextAge;
      const life = nextAge / maxAge;

      // Apply exponential drag & gravity
      const damp = Math.exp(-sim.drag[i] * dt);
      let vx = sim.vx[i] * damp;
      let vy = (sim.vy[i] - sim.gravity[i] * dt) * damp;
      let vz = sim.vz[i] * damp;

      // Gentle circular swirl around board center for warm gold festival sparks
      const swirl = sim.swirl[i];
      if (swirl !== 0) {
        const pxCur = sim.px[i];
        const pzCur = sim.pz[i];
        const rXZ = Math.hypot(pxCur, pzCur);
        if (rXZ > 0.08) {
          const invR = 1 / rXZ;
          const swirlForce = swirl * dt;
          vx += -pzCur * invR * swirlForce;
          vz += pxCur * invR * swirlForce;
          // Gentle inward pull if drifting too far from center
          if (rXZ > 4.2) {
            const pull = (rXZ - 4.2) * 0.35 * dt;
            vx -= pxCur * invR * pull;
            vz -= pzCur * invR * pull;
          }
        }
      }

      sim.vx[i] = vx;
      sim.vy[i] = vy;
      sim.vz[i] = vz;

      const x = sim.px[i] + vx * dt;
      const y = sim.py[i] + vy * dt;
      const z = sim.pz[i] + vz * dt;
      sim.px[i] = x;
      sim.py[i] = y;
      sim.pz[i] = z;

      // Smooth lagging tail anchor for natural curved trails
      const lagAlpha = Math.min(1, dt * sim.tailLag[i]);
      sim.tx[i] += (x - sim.tx[i]) * lagAlpha;
      sim.ty[i] += (y - sim.ty[i]) * lagAlpha;
      sim.tz[i] += (z - sim.tz[i]) * lagAlpha;

      // Envelope: crisp fade-in + graceful cubic fade-out + twinkle shimmer
      const fadeInDur = sim.fadeIn[i];
      const enter = fadeInDur > 0 ? Math.min(1, life / fadeInDur) : 1;
      const remain = 1 - life;
      const exit = remain * remain * (3 - 2 * remain); // smoothstep fade
      const twinkleSpeed = sim.twinkleSpeed[i];
      const twinkle =
        twinkleSpeed > 0
          ? 0.72 + 0.28 * Math.sin(now * twinkleSpeed + sim.twinklePhase[i])
          : 1.0;

      // Late-life sparkle pops on fading embers
      const alpha = enter * exit * twinkle;
      if (alpha <= 0.005 || pointCount >= MAX_POINTS) continue;

      // Slight HDR bloom boost early in life that cools down gracefully as spark fades
      const hdr = sim.bloom[i] * (0.62 + 0.58 * remain);
      const cr = sim.cr[i] * hdr;
      const cg = sim.cg[i] * hdr;
      const cb = sim.cb[i] * hdr;

      const p3 = pointCount * 3;
      posArray[p3] = x;
      posArray[p3 + 1] = y;
      posArray[p3 + 2] = z;

      colorArray[p3] = cr;
      colorArray[p3 + 1] = cg;
      colorArray[p3 + 2] = cb;

      sizeArray[pointCount] =
        sim.size[i] * (0.55 + 0.55 * remain) * (0.85 + 0.25 * twinkle);
      alphaArray[pointCount] = alpha;
      shapeArray[pointCount] = sim.shape[i];
      pointCount += 1;

      const tw = sim.trailWidth[i];
      if (tw > 0) {
        pushTrail(
          x,
          y,
          z,
          sim.tx[i],
          sim.ty[i],
          sim.tz[i],
          tw * (0.45 + 0.55 * remain),
          1.05,
          cr * 0.88,
          cg * 0.88,
          cb * 0.88,
          alpha * 0.84,
        );
      }
    }

    // 4. Commit active ranges to GPU
    pointsGeometry.setDrawRange(0, pointCount);
    (
      pointsGeometry.getAttribute("position") as THREE.BufferAttribute
    ).needsUpdate = true;
    (
      pointsGeometry.getAttribute("aColor") as THREE.BufferAttribute
    ).needsUpdate = true;
    (
      pointsGeometry.getAttribute("aSize") as THREE.BufferAttribute
    ).needsUpdate = true;
    (
      pointsGeometry.getAttribute("aAlpha") as THREE.BufferAttribute
    ).needsUpdate = true;
    (
      pointsGeometry.getAttribute("aShape") as THREE.BufferAttribute
    ).needsUpdate = true;

    trailMesh.count = trailCount;
    if (trailCount > 0) {
      trailMesh.instanceMatrix.needsUpdate = true;
      trailColorAttr.needsUpdate = true;
    }
  });

  return (
    <group name="fireworks-3d">
      <points
        ref={pointsRef}
        geometry={pointsGeometry}
        material={pointsMaterial}
        frustumCulled={false}
      />
      <instancedMesh
        ref={trailsRef}
        args={[trailGeometry, trailMaterial, MAX_TRAILS]}
        frustumCulled={false}
      />
    </group>
  );
}
