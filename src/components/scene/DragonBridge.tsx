import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import * as THREE from "three";

export type DragonBridgeProps = ThreeElements["group"];

interface SpineSample {
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
  radius: number;
  t: number;
}

interface PuffSeed {
  offset: number;
  speed: number;
  spreadY: number;
  spreadZ: number;
  baseScale: number;
  rotSpeed: [number, number, number];
  isCrystal: boolean;
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function computeStableFrame(tangent: THREE.Vector3) {
  const right = new THREE.Vector3().crossVectors(tangent, WORLD_UP);
  if (right.lengthSq() < 1e-6) {
    right.set(0, 0, 1);
  } else {
    right.normalize();
  }
  const up = new THREE.Vector3().crossVectors(right, tangent).normalize();
  return { right, up };
}

function dragonRadiusAt(t: number): number {
  // Slim tail (t=0) -> muscular undulating arches -> sculpted neck (t=1)
  const taper = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92 + 0.14);
  return 0.015 + 0.025 * Math.max(0.18, taper);
}

function buildTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  radiusFn: (t: number) => number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const radial = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const { right, up } = computeStableFrame(tangent);
    const r = radiusFn(t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      // Slight vertical oval profile for a sculptural dragon torso
      radial
        .set(0, 0, 0)
        .addScaledVector(right, cos * r * 0.92)
        .addScaledVector(up, sin * r * 1.06);

      positions.push(
        center.x + radial.x,
        center.y + radial.y,
        center.z + radial.z,
      );
      uvs.push(t, v);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function buildOffsetArchTube(
  curve: THREE.CatmullRomCurve3,
  lateralOffset: number,
  verticalOffset: number,
  tubularSegments: number,
  radius: number,
): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const { right, up } = computeStableFrame(tangent);
    points.push(
      p
        .clone()
        .addScaledVector(right, lateralOffset)
        .addScaledVector(up, verticalOffset),
    );
  }
  const offsetCurve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(offsetCurve, tubularSegments, radius, 7, false);
}

const DECK_TOP_Y = 0.16;
const MOUTH_ORIGIN: [number, number, number] = [0.525, 0.345, 0];

const PUFF_SEEDS: PuffSeed[] = Array.from({ length: 14 }, (_, i) => {
  const isCrystal = i % 4 === 3;
  const angle = i * 2.39996; // Golden angle spread
  return {
    offset: i / 14,
    speed: isCrystal ? 0.62 : 0.48 + (i % 3) * 0.05,
    spreadY: Math.sin(angle) * (isCrystal ? 0.055 : 0.042),
    spreadZ: Math.cos(angle) * (isCrystal ? 0.068 : 0.055),
    baseScale: isCrystal ? 0.017 : 0.022 + (i % 4) * 0.0055,
    rotSpeed: [
      (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 3) * 0.4),
      0.9 + (i % 4) * 0.35,
      (i % 3 === 0 ? -1 : 1) * 1.1,
    ],
    isCrystal,
  };
});

export function DragonBridge(props: DragonBridgeProps = {}) {
  const puffRefs = useRef<(THREE.Mesh | null)[]>([]);
  const breathGlowRef = useRef<THREE.Mesh>(null);
  const headGroupRef = useRef<THREE.Group>(null);

  const procedural = useMemo(() => {
    // Undulating golden dragon spine spanning horizontally across the bridge
    const spinePoints = [
      new THREE.Vector3(-0.52, 0.255, 0.0), // Tail base
      new THREE.Vector3(-0.44, 0.195, -0.014), // Rear trough
      new THREE.Vector3(-0.31, 0.335, 0.022), // Arch 1 crest
      new THREE.Vector3(-0.16, 0.195, -0.018), // Mid-left trough
      new THREE.Vector3(0.01, 0.425, 0.024), // Central grand arch crest
      new THREE.Vector3(0.17, 0.198, -0.02), // Mid-right trough
      new THREE.Vector3(0.31, 0.375, 0.016), // Shoulder arch crest
      new THREE.Vector3(0.415, 0.355, 0.0), // Neck leading into dragon head
    ];

    const curve = new THREE.CatmullRomCurve3(
      spinePoints,
      false,
      "catmullrom",
      0.48,
    );
    const bodyGeometry = buildTaperedTubeGeometry(
      curve,
      72,
      12,
      dragonRadiusAt,
    );
    const leftArchGeometry = buildOffsetArchTube(
      curve,
      0.036,
      -0.012,
      56,
      0.0065,
    );
    const rightArchGeometry = buildOffsetArchTube(
      curve,
      -0.036,
      -0.012,
      56,
      0.0065,
    );

    const sampleAt = (t: number): SpineSample => {
      const position = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();
      const { right, up } = computeStableFrame(tangent);
      return { position, tangent, right, up, radius: dragonRadiusAt(t), t };
    };

    // Dorsal golden flame fins along the dragon's back
    const dorsalFins: {
      position: [number, number, number];
      quaternion: THREE.Quaternion;
      scale: number;
    }[] = [];
    const finCount = 22;
    const basis = new THREE.Matrix4();
    for (let i = 1; i < finCount; i++) {
      const t = 0.05 + (i / finCount) * 0.88;
      const s = sampleAt(t);
      const finPos = s.position
        .clone()
        .addScaledVector(s.up, s.radius * 1.02 + 0.012);
      basis.makeBasis(s.tangent, s.up, s.right);
      const quaternion = new THREE.Quaternion().setFromRotationMatrix(basis);
      const scale = 0.72 + 0.42 * Math.sin(t * Math.PI);
      dorsalFins.push({
        position: [finPos.x, finPos.y, finPos.z],
        quaternion,
        scale,
      });
    }

    // Golden scale collars emphasizing the segmented steel dragon body
    const scaleRings: {
      position: [number, number, number];
      quaternion: THREE.Quaternion;
      radius: number;
    }[] = [];
    const ringCount = 15;
    const negRight = new THREE.Vector3();
    for (let i = 1; i < ringCount; i++) {
      const t = 0.08 + (i / ringCount) * 0.84;
      const s = sampleAt(t);
      // Right-handed basis aligning torus +Z axis with spine tangent
      negRight.copy(s.right).negate();
      basis.makeBasis(negRight, s.up, s.tangent);
      const quaternion = new THREE.Quaternion().setFromRotationMatrix(basis);
      scaleRings.push({
        position: [s.position.x, s.position.y, s.position.z],
        quaternion,
        radius: s.radius * 1.02,
      });
    }

    // Vertical suspender cables tying the golden dragon arches down to the bridge deck
    const hangers: { x: number; y: number; z: number; height: number }[] = [];
    const hangerCount = 18;
    for (let i = 0; i < hangerCount; i++) {
      const t = 0.08 + (i / (hangerCount - 1)) * 0.82;
      const s = sampleAt(t);
      const anchorY = s.position.y - s.radius * 0.65;
      const height = anchorY - DECK_TOP_Y;
      if (height > 0.025) {
        hangers.push({
          x: s.position.x,
          y: DECK_TOP_Y + height * 0.5,
          z: s.position.z + 0.036,
          height,
        });
        hangers.push({
          x: s.position.x,
          y: DECK_TOP_Y + height * 0.5,
          z: s.position.z - 0.036,
          height,
        });
      }
    }

    // Snow caps resting on the dragon's three arch crests
    const snowCapTs = [0.22, 0.255, 0.29, 0.5, 0.54, 0.58, 0.81, 0.85, 0.885];
    const snowCaps = snowCapTs.map((t, idx) => {
      const s = sampleAt(t);
      const pos = s.position
        .clone()
        .addScaledVector(s.up, s.radius * 0.92 + 0.004);
      const isCenter = idx % 3 === 1;
      return {
        position: [pos.x, pos.y, pos.z] as [number, number, number],
        scale: (isCenter ? [0.048, 0.017, 0.038] : [0.036, 0.014, 0.032]) as [
          number,
          number,
          number,
        ],
      };
    });

    return {
      bodyGeometry,
      leftArchGeometry,
      rightArchGeometry,
      dorsalFins,
      scaleRings,
      hangers,
      snowCaps,
    };
  }, []);

  useEffect(() => {
    return () => {
      procedural.bodyGeometry.dispose();
      procedural.leftArchGeometry.dispose();
      procedural.rightArchGeometry.dispose();
    };
  }, [procedural]);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();

    // Subtle proud breathing bob of the dragon head
    if (headGroupRef.current) {
      headGroupRef.current.rotation.z = 0.08 + Math.sin(elapsed * 2.1) * 0.035;
    }

    // Frosty glow pulse inside the dragon's mouth
    if (breathGlowRef.current) {
      const pulse = 0.88 + Math.sin(elapsed * 4.5) * 0.16;
      breathGlowRef.current.scale.setScalar(pulse);
    }

    // Continuous billowing snow puffs streaming from the dragon's head (staying inside x <= 0.74)
    for (let i = 0; i < PUFF_SEEDS.length; i++) {
      const mesh = puffRefs.current[i];
      if (!mesh) continue;
      const seed = PUFF_SEEDS[i];
      const p = (elapsed * seed.speed + seed.offset) % 1;
      const easeOut = 1 - Math.pow(1 - p, 2);

      const x = MOUTH_ORIGIN[0] + easeOut * 0.185;
      const y =
        MOUTH_ORIGIN[1] +
        0.035 * p +
        Math.sin(p * Math.PI) * 0.032 +
        seed.spreadY * p;
      const z =
        MOUTH_ORIGIN[2] +
        seed.spreadZ * p +
        Math.sin(p * Math.PI * 2 + seed.offset * 10) * 0.012;

      // Smooth emerge from mouth -> swell -> dissipate cleanly
      const envelope =
        p < 0.25
          ? 0.2 + (p / 0.25) * 0.8
          : Math.max(0.001, Math.cos(((p - 0.25) / 0.75) * (Math.PI * 0.5)));
      const s = seed.baseScale * envelope;

      mesh.position.set(x, y, z);
      mesh.scale.set(s * 1.15, s * 0.92, s);
      mesh.rotation.set(
        elapsed * seed.rotSpeed[0],
        elapsed * seed.rotSpeed[1],
        elapsed * seed.rotSpeed[2],
      );
    }
  });

  const pierXs = [-0.33, 0, 0.33];
  const lampXs = [-0.43, -0.22, 0, 0.22, 0.43];
  const dashXs = [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4];

  return (
    <group {...props}>
      {/* === HAN RIVER BASE (y = 0 ground, fits strictly inside 1.5 x 1.5 tile) === */}
      <mesh position={[0, 0.011, 0]} receiveShadow>
        <boxGeometry args={[1.38, 0.022, 0.74]} />
        <meshStandardMaterial color="#d8eef7" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.023, 0]} receiveShadow>
        <boxGeometry args={[1.08, 0.008, 0.68]} />
        <meshStandardMaterial
          color="#4e9ec0"
          roughness={0.22}
          metalness={0.22}
        />
      </mesh>

      {/* Subtle icy snow floes & river shimmer strips */}
      {[
        {
          pos: [-0.22, 0.028, 0.22] as [number, number, number],
          size: [0.16, 0.006, 0.07] as [number, number, number],
        },
        {
          pos: [0.16, 0.028, -0.23] as [number, number, number],
          size: [0.18, 0.006, 0.065] as [number, number, number],
        },
        {
          pos: [0.36, 0.028, 0.24] as [number, number, number],
          size: [0.11, 0.006, 0.055] as [number, number, number],
        },
        {
          pos: [-0.36, 0.028, -0.24] as [number, number, number],
          size: [0.12, 0.006, 0.055] as [number, number, number],
        },
      ].map((floe, idx) => (
        <mesh key={idx} position={floe.pos} receiveShadow>
          <boxGeometry args={floe.size} />
          <meshStandardMaterial color="#eef9ff" roughness={0.7} />
        </mesh>
      ))}

      {/* === SNOWY RIVERBANKS & END ABUTMENTS === */}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          {/* Snowy bank base */}
          <mesh position={[side * 0.585, 0.032, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.21, 0.064, 0.72]} />
            <meshStandardMaterial color="#f5faff" roughness={0.92} />
          </mesh>
          {/* Concrete bridge abutment block */}
          <mesh position={[side * 0.545, 0.085, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.11, 0.34]} />
            <meshStandardMaterial color="#dce6ea" roughness={0.72} />
          </mesh>
          {/* Sloped roadway approach ramp */}
          <mesh
            position={[side * 0.595, 0.102, 0]}
            rotation={[0, 0, -side * 0.42]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.18, 0.03, 0.28]} />
            <meshStandardMaterial color="#3c4b57" roughness={0.85} />
          </mesh>
          {/* Fluffy snow drifts flanking each bridge entrance */}
          {([-1, 1] as const).map((zSide) => (
            <mesh
              key={zSide}
              position={[side * 0.59, 0.072, zSide * 0.235]}
              scale={[1.15, 0.55, 0.95]}
              castShadow
              receiveShadow
            >
              <sphereGeometry args={[0.075, 10, 8]} />
              <meshStandardMaterial color="#ffffff" roughness={0.92} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === RIVER PIERS === */}
      {pierXs.map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {/* Pier column */}
          <mesh position={[0, 0.072, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.056, 0.118, 0.22]} />
            <meshStandardMaterial color="#dfe8ec" roughness={0.7} />
          </mesh>
          {/* Flared pier capital */}
          <mesh position={[0, 0.125, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.082, 0.022, 0.27]} />
            <meshStandardMaterial color="#edf3f5" roughness={0.68} />
          </mesh>
          {/* Icy snow collar at waterline */}
          <mesh position={[0, 0.029, 0]} receiveShadow>
            <boxGeometry args={[0.076, 0.012, 0.25]} />
            <meshStandardMaterial color="#f5fbff" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* === HORIZONTAL BRIDGE DECK === */}
      <group>
        {/* Structural concrete deck slab */}
        <mesh position={[0, 0.143, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.06, 0.032, 0.31]} />
          <meshStandardMaterial color="#e6eef0" roughness={0.7} />
        </mesh>
        {/* Asphalt roadway */}
        <mesh position={[0, 0.16, 0]} receiveShadow>
          <boxGeometry args={[1.05, 0.006, 0.22]} />
          <meshStandardMaterial color="#384752" roughness={0.86} />
        </mesh>
        {/* Dashed golden center lane markings */}
        {dashXs.map((x) => (
          <mesh key={x} position={[x, 0.164, 0]}>
            <boxGeometry args={[0.075, 0.002, 0.011]} />
            <meshStandardMaterial color="#f7dc88" roughness={0.6} />
          </mesh>
        ))}

        {/* Snow-covered sidewalks & golden/white guardrails on both sides */}
        {([-1, 1] as const).map((zSide) => (
          <group key={zSide}>
            {/* Snow-dusted pedestrian walkway */}
            <mesh position={[0, 0.165, zSide * 0.132]} receiveShadow>
              <boxGeometry args={[1.06, 0.012, 0.048]} />
              <meshStandardMaterial color="#f8fcff" roughness={0.92} />
            </mesh>
            {/* Outer guardrail bar */}
            <mesh position={[0, 0.184, zSide * 0.15]} castShadow>
              <boxGeometry args={[1.05, 0.008, 0.008]} />
              <meshStandardMaterial
                color="#e8be56"
                metalness={0.55}
                roughness={0.3}
              />
            </mesh>
            {/* Snow puffs clinging to railing */}
            {[-0.38, -0.13, 0.13, 0.38].map((sx, idx) => (
              <mesh
                key={idx}
                position={[sx, 0.174, zSide * 0.142]}
                scale={[1.4, 0.55, 0.8]}
              >
                <sphereGeometry args={[0.016, 7, 6]} />
                <meshStandardMaterial color="#ffffff" roughness={0.94} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Miniature festive bridge lampposts */}
        {lampXs.map((x) =>
          ([-1, 1] as const).map((zSide) => (
            <group key={`${x}-${zSide}`} position={[x, 0.168, zSide * 0.148]}>
              <mesh position={[0, 0.025, 0]}>
                <cylinderGeometry args={[0.0035, 0.0045, 0.05, 6]} />
                <meshStandardMaterial
                  color="#c89e3c"
                  metalness={0.55}
                  roughness={0.3}
                />
              </mesh>
              <mesh position={[0, 0.054, 0]}>
                <sphereGeometry args={[0.009, 8, 8]} />
                <meshStandardMaterial
                  color="#fff5c8"
                  emissive="#ffca57"
                  emissiveIntensity={1.45}
                  roughness={0.2}
                />
              </mesh>
            </group>
          )),
        )}
      </group>

      {/* === SUSPENDER CABLES CONNECTING DRAGON ARCHES TO BRIDGE DECK === */}
      {procedural.hangers.map((h, idx) => (
        <mesh key={idx} position={[h.x, h.y, h.z]}>
          <cylinderGeometry args={[0.0028, 0.0028, h.height, 5]} />
          <meshStandardMaterial
            color="#f0c965"
            metalness={0.6}
            roughness={0.28}
          />
        </mesh>
      ))}

      {/* === UNDULATING GOLDEN DRAGON BODY === */}
      <mesh geometry={procedural.bodyGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          color="#f3c044"
          metalness={0.62}
          roughness={0.25}
          emissive="#b97810"
          emissiveIntensity={0.2}
        />
      </mesh>
      {/* Twin tubular steel side ribs characteristic of Đà Nẵng Dragon Bridge */}
      <mesh geometry={procedural.leftArchGeometry} castShadow>
        <meshStandardMaterial
          color="#e4ad34"
          metalness={0.65}
          roughness={0.28}
        />
      </mesh>
      <mesh geometry={procedural.rightArchGeometry} castShadow>
        <meshStandardMaterial
          color="#e4ad34"
          metalness={0.65}
          roughness={0.28}
        />
      </mesh>

      {/* Golden scale rings along the torso */}
      {procedural.scaleRings.map((ring, idx) => (
        <mesh key={idx} position={ring.position} quaternion={ring.quaternion}>
          <torusGeometry args={[ring.radius, 0.0042, 6, 12]} />
          <meshStandardMaterial
            color="#ffd970"
            metalness={0.68}
            roughness={0.22}
          />
        </mesh>
      ))}

      {/* Golden Lý-dynasty dorsal spine fins */}
      {procedural.dorsalFins.map((fin, idx) => (
        <mesh
          key={idx}
          position={fin.position}
          quaternion={fin.quaternion}
          scale={[fin.scale, fin.scale, fin.scale]}
          castShadow
        >
          <coneGeometry args={[0.011, 0.036, 4]} />
          <meshStandardMaterial
            color="#ffd56b"
            metalness={0.58}
            roughness={0.22}
            emissive="#c88718"
            emissiveIntensity={0.26}
          />
        </mesh>
      ))}

      {/* Fresh snow resting on top of the undulating dragon arches */}
      {procedural.snowCaps.map((cap, idx) => (
        <mesh key={idx} position={cap.position} scale={cap.scale}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial color="#f9fdff" roughness={0.93} />
        </mesh>
      ))}

      {/* === STYLIZED GOLDEN DRAGON TAIL (West End) === */}
      <group position={[-0.525, 0.26, 0]} rotation={[0, 0, 0.35]}>
        {/* Rounded tail cap closing tube end */}
        <mesh position={[0.004, -0.004, 0]} castShadow>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial
            color="#f3c044"
            metalness={0.62}
            roughness={0.25}
            emissive="#b97810"
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Center lotus tail blade */}
        <mesh
          position={[-0.035, 0.03, 0]}
          rotation={[0, 0, 0.65]}
          scale={[0.7, 1.5, 0.35]}
          castShadow
        >
          <octahedronGeometry args={[0.032]} />
          <meshStandardMaterial
            color="#ffd56b"
            metalness={0.6}
            roughness={0.22}
            emissive="#c88718"
            emissiveIntensity={0.25}
          />
        </mesh>
        {/* Outer fanned tail petals */}
        {([-1, 1] as const).map((zSide) => (
          <mesh
            key={zSide}
            position={[-0.024, 0.018, zSide * 0.02]}
            rotation={[zSide * 0.35, 0, 0.95]}
            scale={[0.55, 1.25, 0.3]}
            castShadow
          >
            <octahedronGeometry args={[0.025]} />
            <meshStandardMaterial
              color="#f3c044"
              metalness={0.62}
              roughness={0.25}
            />
          </mesh>
        ))}
        {/* Dab of snow on the tail tip */}
        <mesh position={[-0.038, 0.062, 0]} scale={[1.2, 0.6, 0.9]}>
          <sphereGeometry args={[0.012, 7, 6]} />
          <meshStandardMaterial color="#ffffff" roughness={0.92} />
        </mesh>
      </group>

      {/* === SCULPTED GOLDEN DRAGON HEAD (East End, facing +X) === */}
      <group
        ref={headGroupRef}
        position={[0.415, 0.355, 0]}
        rotation={[0, 0, 0.08]}
      >
        {/* Golden mane collar around neck */}
        {Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * Math.PI * 2 + 0.3;
          return (
            <mesh
              key={i}
              position={[-0.005, Math.sin(a) * 0.034, Math.cos(a) * 0.032]}
              rotation={[0, 0, Math.sin(a) * 0.5 + 0.85]}
            >
              <coneGeometry args={[0.013, 0.044, 4]} />
              <meshStandardMaterial
                color="#ffd56b"
                metalness={0.58}
                roughness={0.22}
                emissive="#c88718"
                emissiveIntensity={0.24}
              />
            </mesh>
          );
        })}

        {/* Cranium */}
        <mesh position={[0.032, 0.016, 0]} castShadow>
          <boxGeometry args={[0.072, 0.056, 0.062]} />
          <meshStandardMaterial
            color="#f5c348"
            metalness={0.62}
            roughness={0.24}
            emissive="#b97810"
            emissiveIntensity={0.22}
          />
        </mesh>

        {/* Upper snout */}
        <mesh position={[0.086, 0.012, 0]} castShadow>
          <boxGeometry args={[0.062, 0.034, 0.048]} />
          <meshStandardMaterial
            color="#f8cb54"
            metalness={0.6}
            roughness={0.24}
            emissive="#b97810"
            emissiveIntensity={0.2}
          />
        </mesh>

        {/* Upturned dragon nose crest */}
        <mesh position={[0.114, 0.028, 0]} rotation={[0, 0, -0.35]} castShadow>
          <boxGeometry args={[0.022, 0.022, 0.042]} />
          <meshStandardMaterial
            color="#ffd970"
            metalness={0.62}
            roughness={0.22}
          />
        </mesh>

        {/* Open lower jaw */}
        <mesh position={[0.078, -0.022, 0]} rotation={[0, 0, -0.32]} castShadow>
          <boxGeometry args={[0.064, 0.018, 0.042]} />
          <meshStandardMaterial
            color="#e8b338"
            metalness={0.62}
            roughness={0.26}
          />
        </mesh>

        {/* Tiny fangs */}
        {([-1, 1] as const).map((zSide) => (
          <mesh
            key={zSide}
            position={[0.104, -0.008, zSide * 0.015]}
            rotation={[0, 0, Math.PI]}
          >
            <coneGeometry args={[0.0045, 0.014, 4]} />
            <meshStandardMaterial color="#fffdf5" roughness={0.4} />
          </mesh>
        ))}

        {/* Frosty icy-blue breath glow inside open mouth */}
        <mesh ref={breathGlowRef} position={[0.092, -0.006, 0]}>
          <sphereGeometry args={[0.019, 8, 8]} />
          <meshStandardMaterial
            color="#e2f7ff"
            emissive="#8edcff"
            emissiveIntensity={1.35}
            roughness={0.3}
          />
        </mesh>

        {/* Glowing eyes, sweeping antlers & golden whiskers */}
        {([-1, 1] as const).map((zSide) => (
          <group key={zSide}>
            {/* Eye */}
            <mesh position={[0.056, 0.024, zSide * 0.032]}>
              <sphereGeometry args={[0.0105, 8, 8]} />
              <meshStandardMaterial
                color="#fff3be"
                emissive="#ff8c24"
                emissiveIntensity={1.25}
                roughness={0.2}
              />
            </mesh>
            {/* Golden brow ridge */}
            <mesh
              position={[0.052, 0.036, zSide * 0.028]}
              rotation={[zSide * 0.25, 0, 0.18]}
            >
              <boxGeometry args={[0.032, 0.009, 0.012]} />
              <meshStandardMaterial
                color="#ffd970"
                metalness={0.64}
                roughness={0.22}
              />
            </mesh>
            {/* Sweeping horn / antler */}
            <mesh
              position={[-0.005, 0.066, zSide * 0.028]}
              rotation={[zSide * 0.26, 0, 0.62]}
              castShadow
            >
              <coneGeometry args={[0.009, 0.072, 6]} />
              <meshStandardMaterial
                color="#ffe082"
                metalness={0.65}
                roughness={0.2}
              />
            </mesh>
            {/* Whisker curling back from snout */}
            <mesh
              position={[0.094, -0.002, zSide * 0.038]}
              rotation={[zSide * 0.55, zSide * 0.45, 0.45]}
            >
              <cylinderGeometry args={[0.0022, 0.0038, 0.048, 5]} />
              <meshStandardMaterial
                color="#ffe082"
                metalness={0.65}
                roughness={0.22}
              />
            </mesh>
          </group>
        ))}

        {/* Snow cap resting gently on the dragon's head & snout */}
        <mesh position={[0.034, 0.048, 0]} scale={[1.45, 0.52, 1.15]}>
          <sphereGeometry args={[0.024, 9, 7]} />
          <meshStandardMaterial color="#ffffff" roughness={0.93} />
        </mesh>
        <mesh position={[0.084, 0.032, 0]} scale={[1.35, 0.45, 0.95]}>
          <sphereGeometry args={[0.018, 8, 6]} />
          <meshStandardMaterial color="#f7fcff" roughness={0.93} />
        </mesh>
      </group>

      {/* === ANIMATED SNOW PUFFS FROM THE DRAGON'S HEAD === */}
      <group>
        {PUFF_SEEDS.map((seed, i) => {
          const p = seed.offset;
          const easeOut = 1 - Math.pow(1 - p, 2);
          const initX = MOUTH_ORIGIN[0] + easeOut * 0.185;
          const initY =
            MOUTH_ORIGIN[1] +
            0.035 * p +
            Math.sin(p * Math.PI) * 0.032 +
            seed.spreadY * p;
          const initZ =
            MOUTH_ORIGIN[2] +
            seed.spreadZ * p +
            Math.sin(p * Math.PI * 2 + seed.offset * 10) * 0.012;
          const envelope =
            p < 0.25
              ? 0.2 + (p / 0.25) * 0.8
              : Math.max(
                  0.001,
                  Math.cos(((p - 0.25) / 0.75) * (Math.PI * 0.5)),
                );
          const s = seed.baseScale * envelope;
          return (
            <mesh
              key={i}
              ref={(el) => {
                puffRefs.current[i] = el;
              }}
              position={[initX, initY, initZ]}
              scale={[s * 1.15, s * 0.92, s]}
            >
              {seed.isCrystal ? (
                <octahedronGeometry args={[1, 0]} />
              ) : (
                <dodecahedronGeometry args={[1, 1]} />
              )}
              <meshStandardMaterial
                color={seed.isCrystal ? "#e6f7ff" : "#ffffff"}
                emissive={seed.isCrystal ? "#a9e4ff" : "#cdeeff"}
                emissiveIntensity={seed.isCrystal ? 1.15 : 0.24}
                roughness={seed.isCrystal ? 0.25 : 0.9}
                metalness={seed.isCrystal ? 0.2 : 0}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
