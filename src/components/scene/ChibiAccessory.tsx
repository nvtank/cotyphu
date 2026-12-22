import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type ChibiAccessoryProps = {
  accessory: string;
};

const PALETTE = {
  red: "#c41e3a",
  deepRed: "#96142a",
  berry: "#e6223c",
  green: "#145a32",
  holly: "#1e7a46",
  gold: "#f4c442",
  goldEmissive: "#a86e14",
  brightGold: "#ffd85c",
  snow: "#fffaf0",
  snowTint: "#f5efe0",
  frost: "#e8f7ff",
} as const;

function HollySprig({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh
        position={[-0.045, 0.01, 0]}
        rotation={[0.15, 0.1, 0.55]}
        scale={[1.45, 0.65, 0.32]}
        castShadow
      >
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshStandardMaterial
          color={PALETTE.holly}
          roughness={0.5}
          metalness={0.05}
        />
      </mesh>
      <mesh
        position={[0.045, 0.01, 0]}
        rotation={[0.15, -0.1, -0.55]}
        scale={[1.45, 0.65, 0.32]}
        castShadow
      >
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshStandardMaterial
          color={PALETTE.green}
          roughness={0.52}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, 0.016, 0.018]}>
        <sphereGeometry args={[0.02, 10, 8]} />
        <meshStandardMaterial
          color={PALETTE.berry}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>
      <mesh position={[-0.02, -0.008, 0.016]}>
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshStandardMaterial
          color={PALETTE.berry}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>
      <mesh position={[0.02, -0.008, 0.016]}>
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshStandardMaterial
          color={PALETTE.berry}
          roughness={0.22}
          metalness={0.12}
        />
      </mesh>
    </group>
  );
}

function FestiveBow({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  color = PALETTE.red,
  accentColor = PALETTE.gold,
  metalness = 0.1,
  roughness = 0.45,
}: {
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  color?: string;
  accentColor?: string;
  metalness?: number;
  roughness?: number;
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <mesh
            position={[side * 0.055, 0.012, 0]}
            rotation={[0.18, side * 0.25, -side * 0.28]}
            scale={[1.2, 0.82, 0.65]}
            castShadow
          >
            <torusGeometry args={[0.042, 0.018, 10, 18]} />
            <meshStandardMaterial
              color={color}
              roughness={roughness}
              metalness={metalness}
            />
          </mesh>
          <mesh
            position={[side * 0.036, -0.058, -0.006]}
            rotation={[0.08, 0, side * 0.34]}
            castShadow
          >
            <boxGeometry args={[0.028, 0.095, 0.012]} />
            <meshStandardMaterial
              color={color}
              roughness={roughness}
              metalness={metalness}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.004, 0.01]} scale={[1, 0.9, 0.85]} castShadow>
        <sphereGeometry args={[0.028, 12, 10]} />
        <meshStandardMaterial
          color={accentColor}
          roughness={0.3}
          metalness={0.55}
        />
      </mesh>
    </group>
  );
}

function createBellGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.001, -0.108),
    new THREE.Vector2(0.06, -0.122),
    new THREE.Vector2(0.078, -0.162),
    new THREE.Vector2(0.094, -0.168),
    new THREE.Vector2(0.098, -0.158),
    new THREE.Vector2(0.084, -0.14),
    new THREE.Vector2(0.066, -0.104),
    new THREE.Vector2(0.058, -0.062),
    new THREE.Vector2(0.048, -0.026),
    new THREE.Vector2(0.028, -0.007),
    new THREE.Vector2(0.001, 0.0),
  ];
  return new THREE.LatheGeometry(points, 24);
}

function createCurvedHatGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.14, 0),
    new THREE.Vector3(0.06, 0.31, -0.02),
    new THREE.Vector3(0.22, 0.42, -0.03),
    new THREE.Vector3(0.35, 0.31, 0.02),
  ]);

  const tubularSegments = 24;
  const radialSegments = 20;
  const baseRadius = 0.285;
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];
    const radius = baseRadius * Math.pow(1 - t, 0.82) + 0.016 * t;

    for (let j = 0; j <= radialSegments; j++) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      const x = center.x + radius * (cos * normal.x + sin * binormal.x);
      const y = center.y + radius * (cos * normal.y + sin * binormal.y);
      const z = center.z + radius * (cos * normal.z + sin * binormal.z);
      positions.push(x, y, z);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b, d, c, b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createStarGeometry(
  outerRadius = 0.19,
  innerRadius = 0.082,
  depth = 0.044,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.48,
    bevelSize: depth * 0.38,
    bevelSegments: 3,
  });
  geometry.center();
  return geometry;
}

function BellAccessory() {
  const swingRef = useRef<THREE.Group>(null);
  const bellGeo = useMemo(() => createBellGeometry(), []);

  useEffect(() => () => bellGeo.dispose(), [bellGeo]);

  useFrame(({ clock }) => {
    if (swingRef.current) {
      swingRef.current.rotation.z = Math.sin(clock.elapsedTime * 3.2) * 0.11;
    }
  });

  return (
    <group name="chibi-accessory-bell">
      <mesh position={[0, 0.585, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.295, 0.034, 10, 28]} />
        <meshStandardMaterial
          color={PALETTE.red}
          roughness={0.5}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.585, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.312, 0.011, 8, 28]} />
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.24}
          metalness={0.78}
          emissive={PALETTE.goldEmissive}
          emissiveIntensity={0.22}
        />
      </mesh>

      <FestiveBow
        position={[0, 0.585, 0.34]}
        scale={1.15}
        color={PALETTE.red}
        accentColor={PALETTE.gold}
      />
      <HollySprig
        position={[0, 0.612, 0.348]}
        rotation={[-0.18, 0, 0]}
        scale={0.95}
      />

      <group
        ref={swingRef}
        position={[0, 0.562, 0.365]}
        rotation={[-0.22, 0, 0]}
      >
        <mesh position={[0, 0.012, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.022, 0.008, 8, 16]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            roughness={0.22}
            metalness={0.82}
          />
        </mesh>
        <mesh geometry={bellGeo} castShadow>
          <meshStandardMaterial
            color={PALETTE.gold}
            roughness={0.2}
            metalness={0.82}
            emissive={PALETTE.goldEmissive}
            emissiveIntensity={0.3}
          />
        </mesh>
        <mesh position={[0, -0.148, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.091, 0.011, 8, 24]} />
          <meshStandardMaterial
            color={PALETTE.snow}
            roughness={0.75}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[0, -0.165, 0]} castShadow>
          <sphereGeometry args={[0.026, 12, 10]} />
          <meshStandardMaterial
            color={PALETTE.brightGold}
            roughness={0.18}
            metalness={0.85}
            emissive={PALETTE.goldEmissive}
            emissiveIntensity={0.35}
          />
        </mesh>
      </group>
    </group>
  );
}

function HatAccessory() {
  const pomRef = useRef<THREE.Group>(null);
  const hatGeo = useMemo(() => createCurvedHatGeometry(), []);

  useEffect(() => () => hatGeo.dispose(), [hatGeo]);

  useFrame(({ clock }) => {
    if (pomRef.current) {
      const t = clock.elapsedTime;
      pomRef.current.position.y = 0.305 + Math.sin(t * 3.4) * 0.014;
      pomRef.current.rotation.z = Math.sin(t * 2.6) * 0.14;
    }
  });

  const cuffPuffs = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        return [Math.cos(angle) * 0.295, 0.004, Math.sin(angle) * 0.295] as [
          number,
          number,
          number,
        ];
      }),
    [],
  );

  return (
    <group
      name="chibi-accessory-hat"
      position={[0, 1.11, 0]}
      rotation={[0.06, 0, -0.08]}
    >
      <mesh geometry={hatGeo} castShadow>
        <meshStandardMaterial
          color={PALETTE.red}
          roughness={0.62}
          metalness={0.05}
        />
      </mesh>

      <mesh position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.268, 0.026, 10, 28]} />
        <meshStandardMaterial
          color={PALETTE.green}
          roughness={0.55}
          metalness={0.06}
        />
      </mesh>
      <mesh position={[0, 0.068, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.266, 0.009, 8, 28]} />
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.22}
          metalness={0.8}
          emissive={PALETTE.goldEmissive}
          emissiveIntensity={0.24}
        />
      </mesh>

      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.288, 0.072, 12, 28]} />
        <meshStandardMaterial
          color={PALETTE.snow}
          roughness={0.82}
          emissive={PALETTE.snowTint}
          emissiveIntensity={0.08}
        />
      </mesh>
      {cuffPuffs.map((pos, index) => (
        <mesh key={index} position={pos}>
          <sphereGeometry args={[0.064, 10, 8]} />
          <meshStandardMaterial
            color={PALETTE.snow}
            roughness={0.84}
            emissive={PALETTE.snowTint}
            emissiveIntensity={0.06}
          />
        </mesh>
      ))}

      <HollySprig
        position={[-0.14, 0.075, 0.275]}
        rotation={[0.12, -0.45, 0.18]}
        scale={1.2}
      />

      <group ref={pomRef} position={[0.355, 0.305, 0.02]}>
        <mesh castShadow>
          <sphereGeometry args={[0.088, 16, 14]} />
          <meshStandardMaterial
            color={PALETTE.snow}
            roughness={0.8}
            emissive={PALETTE.snowTint}
            emissiveIntensity={0.1}
          />
        </mesh>
        <mesh position={[0, -0.095, 0]}>
          <sphereGeometry args={[0.026, 10, 8]} />
          <meshStandardMaterial
            color={PALETTE.gold}
            roughness={0.2}
            metalness={0.82}
            emissive={PALETTE.goldEmissive}
            emissiveIntensity={0.32}
          />
        </mesh>
      </group>
    </group>
  );
}

function GiftAccessory() {
  const giftRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (giftRef.current) {
      const t = clock.elapsedTime;
      giftRef.current.position.y = 0.36 + Math.sin(t * 2.8) * 0.016;
      giftRef.current.rotation.z = -0.1 + Math.sin(t * 2.2) * 0.04;
    }
  });

  return (
    <group
      ref={giftRef}
      name="chibi-accessory-gift"
      position={[0.42, 0.36, 0.24]}
      rotation={[0.08, -0.36, -0.1]}
    >
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.26, 0.23, 0.26]} />
        <meshStandardMaterial
          color={PALETTE.red}
          roughness={0.46}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.118, 0]} castShadow>
        <boxGeometry args={[0.285, 0.056, 0.285]} />
        <meshStandardMaterial
          color={PALETTE.green}
          roughness={0.5}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.148, 0]}>
        <boxGeometry args={[0.265, 0.012, 0.265]} />
        <meshStandardMaterial color={PALETTE.snow} roughness={0.8} />
      </mesh>

      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.048, 0.275, 0.292]} />
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.24}
          metalness={0.78}
          emissive={PALETTE.goldEmissive}
          emissiveIntensity={0.25}
        />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.292, 0.275, 0.048]} />
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.24}
          metalness={0.78}
          emissive={PALETTE.goldEmissive}
          emissiveIntensity={0.25}
        />
      </mesh>

      {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((angle, i) => (
        <group key={i} rotation={[0, angle, 0]}>
          <mesh
            position={[0.052, 0.19, 0]}
            rotation={[0.22, 0, -0.42]}
            scale={[1.25, 0.78, 0.6]}
            castShadow
          >
            <torusGeometry args={[0.038, 0.015, 10, 18]} />
            <meshStandardMaterial
              color={PALETTE.brightGold}
              roughness={0.22}
              metalness={0.78}
              emissive={PALETTE.goldEmissive}
              emissiveIntensity={0.25}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.18, 0]}>
        <sphereGeometry args={[0.032, 12, 10]} />
        <meshStandardMaterial color={PALETTE.snow} roughness={0.6} />
      </mesh>
      <HollySprig
        position={[0.05, 0.165, 0.08]}
        rotation={[-0.5, 0.4, 0]}
        scale={0.8}
      />
    </group>
  );
}

function StarAccessory() {
  const starRef = useRef<THREE.Group>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const starGeo = useMemo(() => createStarGeometry(0.185, 0.08, 0.042), []);
  const coreGeo = useMemo(() => createStarGeometry(0.105, 0.048, 0.056), []);

  useEffect(
    () => () => {
      starGeo.dispose();
      coreGeo.dispose();
    },
    [starGeo, coreGeo],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (starRef.current) {
      starRef.current.position.y = 1.54 + Math.sin(t * 2.6) * 0.035;
      starRef.current.rotation.y = Math.sin(t * 1.1) * 0.45;
    }
    if (orbitRef.current) {
      orbitRef.current.rotation.y = t * 1.2;
    }
  });

  const orbitAngles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];

  return (
    <group name="chibi-accessory-star">
      <mesh position={[0, 1.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.22, 0.013, 10, 32]} />
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.2}
          metalness={0.82}
          emissive={PALETTE.goldEmissive}
          emissiveIntensity={0.4}
        />
      </mesh>

      <group ref={starRef} position={[0, 1.54, 0.02]}>
        <mesh geometry={starGeo} castShadow>
          <meshStandardMaterial
            color={PALETTE.brightGold}
            roughness={0.18}
            metalness={0.76}
            emissive="#e09a1a"
            emissiveIntensity={0.62}
          />
        </mesh>
        <mesh geometry={coreGeo}>
          <meshStandardMaterial
            color={PALETTE.snow}
            roughness={0.22}
            metalness={0.2}
            emissive="#ffe89c"
            emissiveIntensity={1.25}
          />
        </mesh>
        <FestiveBow
          position={[0, -0.155, 0.035]}
          scale={0.75}
          color={PALETTE.red}
          accentColor={PALETTE.green}
        />

        <group ref={orbitRef}>
          {orbitAngles.map((angle, i) => (
            <mesh
              key={i}
              position={[
                Math.cos(angle) * 0.27,
                Math.sin(angle * 2) * 0.045,
                Math.sin(angle) * 0.27,
              ]}
              scale={i % 2 === 0 ? 1 : 0.78}
            >
              <octahedronGeometry args={[0.028]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? PALETTE.snow : PALETTE.brightGold}
                roughness={0.2}
                metalness={0.45}
                emissive={i % 2 === 0 ? "#fff2c2" : "#f5b82e"}
                emissiveIntensity={1.1}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function WreathAccessory() {
  const wreathRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (wreathRef.current) {
      wreathRef.current.rotation.z =
        0.08 + Math.sin(clock.elapsedTime * 2.4) * 0.045;
    }
  });

  const foliage = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const r = 0.172 + (i % 2 === 0 ? 0.01 : -0.008);
        return {
          pos: [
            Math.cos(angle) * r,
            Math.sin(angle) * r,
            (i % 2 === 0 ? 1 : -1) * 0.012,
          ] as [number, number, number],
          color: i % 2 === 0 ? PALETTE.green : PALETTE.holly,
          radius: i % 3 === 0 ? 0.054 : 0.046,
        };
      }),
    [],
  );

  const ornaments = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const angle = Math.PI / 6 + (i / 6) * Math.PI * 2;
        return {
          pos: [Math.cos(angle) * 0.175, Math.sin(angle) * 0.175, 0.042] as [
            number,
            number,
            number,
          ],
          kind: i % 3,
        };
      }),
    [],
  );

  return (
    <group
      ref={wreathRef}
      name="chibi-accessory-wreath"
      position={[-0.44, 0.46, 0.2]}
      rotation={[0.06, 0.38, 0.08]}
    >
      <mesh castShadow>
        <torusGeometry args={[0.172, 0.04, 12, 28]} />
        <meshStandardMaterial color={PALETTE.green} roughness={0.62} />
      </mesh>
      {foliage.map((item, i) => (
        <mesh key={i} position={item.pos} castShadow>
          <sphereGeometry args={[item.radius, 10, 8]} />
          <meshStandardMaterial
            color={item.color}
            roughness={0.58}
            metalness={0.04}
          />
        </mesh>
      ))}
      {ornaments.map((item, i) => (
        <mesh key={i} position={item.pos}>
          <sphereGeometry args={[item.kind === 1 ? 0.025 : 0.021, 10, 8]} />
          <meshStandardMaterial
            color={
              item.kind === 0
                ? PALETTE.berry
                : item.kind === 1
                  ? PALETTE.gold
                  : PALETTE.snow
            }
            roughness={item.kind === 2 ? 0.72 : 0.22}
            metalness={item.kind === 1 ? 0.8 : 0.1}
            emissive={item.kind === 1 ? PALETTE.goldEmissive : "#000000"}
            emissiveIntensity={item.kind === 1 ? 0.28 : 0}
          />
        </mesh>
      ))}
      <FestiveBow
        position={[0, 0.182, 0.044]}
        scale={1.15}
        color={PALETTE.red}
        accentColor={PALETTE.gold}
      />
    </group>
  );
}

function ScarfAccessory() {
  const tailRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (tailRef.current) {
      tailRef.current.rotation.x = Math.sin(clock.elapsedTime * 2.5) * 0.06;
    }
  });

  return (
    <group name="chibi-accessory-scarf">
      <mesh position={[0, 0.595, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.288, 0.066, 12, 28]} />
        <meshStandardMaterial color={PALETTE.red} roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.628, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.296, 0.024, 10, 28]} />
        <meshStandardMaterial color={PALETTE.green} roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.562, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.304, 0.018, 10, 28]} />
        <meshStandardMaterial color={PALETTE.snow} roughness={0.78} />
      </mesh>

      <group ref={tailRef} position={[0.165, 0.55, 0.315]}>
        <group position={[0.03, -0.14, 0.005]} rotation={[-0.08, 0.14, 0.14]}>
          <mesh castShadow>
            <boxGeometry args={[0.115, 0.28, 0.044]} />
            <meshStandardMaterial color={PALETTE.red} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.055, 0]}>
            <boxGeometry args={[0.118, 0.044, 0.048]} />
            <meshStandardMaterial color={PALETTE.green} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.105, 0]}>
            <boxGeometry args={[0.118, 0.026, 0.048]} />
            <meshStandardMaterial color={PALETTE.snow} roughness={0.78} />
          </mesh>
          {[-0.036, 0, 0.036].map((x, i) => (
            <mesh key={i} position={[x, -0.16, 0]}>
              <cylinderGeometry args={[0.008, 0.01, 0.042, 6]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                roughness={0.35}
                metalness={0.55}
              />
            </mesh>
          ))}
        </group>

        <group
          position={[-0.045, -0.175, 0.032]}
          rotation={[-0.12, -0.08, -0.08]}
        >
          <mesh castShadow>
            <boxGeometry args={[0.105, 0.23, 0.04]} />
            <meshStandardMaterial color={PALETTE.deepRed} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.045, 0]}>
            <boxGeometry args={[0.108, 0.038, 0.044]} />
            <meshStandardMaterial color={PALETTE.green} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.086, 0]}>
            <boxGeometry args={[0.108, 0.024, 0.044]} />
            <meshStandardMaterial color={PALETTE.snow} roughness={0.78} />
          </mesh>
          {[-0.03, 0, 0.03].map((x, i) => (
            <mesh key={i} position={[x, -0.132, 0]}>
              <cylinderGeometry args={[0.008, 0.01, 0.038, 6]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                roughness={0.35}
                metalness={0.55}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function GlassesAccessory() {
  const { leftTemple, rightTemple, bridge } = useMemo(() => {
    const makeTemple = (side: -1 | 1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.223, 0.91, 0.395),
        new THREE.Vector3(side * 0.355, 0.91, 0.27),
        new THREE.Vector3(side * 0.388, 0.905, 0.08),
        new THREE.Vector3(side * 0.372, 0.855, -0.05),
      ]);
      return new THREE.TubeGeometry(curve, 16, 0.011, 8, false);
    };
    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.047, 0.914, 0.395),
      new THREE.Vector3(0, 0.936, 0.422),
      new THREE.Vector3(0.047, 0.914, 0.395),
    ]);
    return {
      leftTemple: makeTemple(-1),
      rightTemple: makeTemple(1),
      bridge: new THREE.TubeGeometry(bridgeCurve, 10, 0.012, 8, false),
    };
  }, []);

  useEffect(
    () => () => {
      leftTemple.dispose();
      rightTemple.dispose();
      bridge.dispose();
    },
    [leftTemple, rightTemple, bridge],
  );

  return (
    <group name="chibi-accessory-glasses">
      {([-1, 1] as const).map((side) => (
        <group key={side} position={[side * 0.135, 0.91, 0.395]}>
          <mesh castShadow>
            <torusGeometry args={[0.088, 0.014, 10, 28]} />
            <meshStandardMaterial
              color={PALETTE.gold}
              roughness={0.2}
              metalness={0.85}
              emissive={PALETTE.goldEmissive}
              emissiveIntensity={0.25}
            />
          </mesh>
          <mesh position={[0, 0, -0.002]}>
            <circleGeometry args={[0.082, 24]} />
            <meshStandardMaterial
              color={PALETTE.frost}
              transparent
              opacity={0.26}
              roughness={0.08}
              metalness={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[-0.028, 0.032, 0.004]} rotation={[0, 0, -0.45]}>
            <boxGeometry args={[0.036, 0.01, 0.004]} />
            <meshStandardMaterial
              color={PALETTE.snow}
              transparent
              opacity={0.7}
              roughness={0.1}
            />
          </mesh>
        </group>
      ))}

      <mesh geometry={bridge}>
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.2}
          metalness={0.85}
        />
      </mesh>
      <mesh geometry={leftTemple}>
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.2}
          metalness={0.85}
        />
      </mesh>
      <mesh geometry={rightTemple}>
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.2}
          metalness={0.85}
        />
      </mesh>

      <HollySprig
        position={[0.23, 0.96, 0.4]}
        rotation={[0.1, 0.35, -0.22]}
        scale={0.72}
      />
    </group>
  );
}

function CrownAccessory() {
  const crownRef = useRef<THREE.Group>(null);
  const topStarGeo = useMemo(() => createStarGeometry(0.048, 0.022, 0.014), []);

  useEffect(() => () => topStarGeo.dispose(), [topStarGeo]);

  useFrame(({ clock }) => {
    if (crownRef.current) {
      crownRef.current.rotation.z = Math.sin(clock.elapsedTime * 2) * 0.025;
    }
  });

  const points = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        angle: (i / 6) * Math.PI * 2,
        isFront: i === 0,
        isEmerald: i % 2 === 1,
      })),
    [],
  );

  return (
    <group ref={crownRef} name="chibi-accessory-crown" position={[0, 1.16, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.236, 0.036, 10, 28]} />
        <meshStandardMaterial
          color={PALETTE.snow}
          roughness={0.8}
          emissive={PALETTE.snowTint}
          emissiveIntensity={0.08}
        />
      </mesh>

      <mesh position={[0, 0.072, 0]} castShadow>
        <cylinderGeometry args={[0.252, 0.228, 0.115, 24, 1, true]} />
        <meshStandardMaterial
          color={PALETTE.gold}
          roughness={0.2}
          metalness={0.84}
          emissive={PALETTE.goldEmissive}
          emissiveIntensity={0.28}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0.055, 0]} scale={[0.92, 0.56, 0.92]}>
        <sphereGeometry args={[0.225, 18, 12]} />
        <meshStandardMaterial color={PALETTE.deepRed} roughness={0.68} />
      </mesh>

      <mesh position={[0, 0.128, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.252, 0.013, 8, 28]} />
        <meshStandardMaterial
          color={PALETTE.brightGold}
          roughness={0.18}
          metalness={0.86}
        />
      </mesh>

      {points.map((pt, i) => (
        <group key={i} rotation={[0, pt.angle, 0]}>
          <group position={[0, 0.178, 0.235]} rotation={[0.16, 0, 0]}>
            <mesh castShadow>
              <coneGeometry args={[0.068, pt.isFront ? 0.175 : 0.145, 4]} />
              <meshStandardMaterial
                color={PALETTE.gold}
                roughness={0.2}
                metalness={0.84}
                emissive={PALETTE.goldEmissive}
                emissiveIntensity={0.3}
              />
            </mesh>
            {pt.isFront ? (
              <mesh geometry={topStarGeo} position={[0, 0.11, 0]}>
                <meshStandardMaterial
                  color={PALETTE.brightGold}
                  roughness={0.18}
                  metalness={0.8}
                  emissive="#f0a820"
                  emissiveIntensity={0.65}
                />
              </mesh>
            ) : (
              <mesh position={[0, 0.082, 0]}>
                <sphereGeometry args={[0.024, 10, 8]} />
                <meshStandardMaterial
                  color={PALETTE.snow}
                  roughness={0.28}
                  metalness={0.15}
                />
              </mesh>
            )}
          </group>

          <mesh position={[0, 0.068, 0.246]} scale={[0.9, 1.15, 0.7]}>
            <octahedronGeometry args={[0.028]} />
            <meshStandardMaterial
              color={pt.isEmerald ? PALETTE.holly : PALETTE.berry}
              roughness={0.18}
              metalness={0.2}
              emissive={pt.isEmerald ? "#0e5c31" : "#8a1020"}
              emissiveIntensity={0.35}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ChibiAccessory({ accessory }: ChibiAccessoryProps) {
  const kind = (accessory || "none").trim().toLowerCase();

  switch (kind) {
    case "none":
    case "":
      return null;
    case "bell":
      return <BellAccessory />;
    case "hat":
      return <HatAccessory />;
    case "gift":
      return <GiftAccessory />;
    case "star":
      return <StarAccessory />;
    case "wreath":
      return <WreathAccessory />;
    case "scarf":
      return <ScarfAccessory />;
    case "glasses":
      return <GlassesAccessory />;
    case "crown":
      return <CrownAccessory />;
    default:
      return null;
  }
}
