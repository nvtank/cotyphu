import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { Euler, Group, Quaternion, Vector3 } from "three";

const faces = [
  { value: 1, normal: [0, 1, 0], rotation: [-Math.PI / 2, 0, 0] },
  { value: 6, normal: [0, -1, 0], rotation: [Math.PI / 2, 0, 0] },
  { value: 2, normal: [0, 0, 1], rotation: [0, 0, 0] },
  { value: 5, normal: [0, 0, -1], rotation: [0, Math.PI, 0] },
  { value: 3, normal: [1, 0, 0], rotation: [0, Math.PI / 2, 0] },
  { value: 4, normal: [-1, 0, 0], rotation: [0, -Math.PI / 2, 0] },
] as const;
const layouts: Record<number, number[][]> = {
  1: [[0, 0]],
  2: [
    [-1, 1],
    [1, -1],
  ],
  3: [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};
const up = new Vector3(0, 1, 0);
const size = 0.78;
function Die({
  value,
  index,
  rolling,
  rollId,
}: {
  value: number;
  index: number;
  rolling: boolean;
  rollId: number;
}) {
  const mesh = useRef<Group>(null);
  const progress = useRef({ t: 1 });
  const spin = useMemo(() => new Quaternion(), []);
  const euler = useMemo(() => new Euler(), []);
  const end = useMemo(() => {
    const face = faces.find((face) => face.value === value) ?? faces[0];
    return new Quaternion()
      .setFromAxisAngle(up, index ? -0.28 : 0.27)
      .multiply(
        new Quaternion().setFromUnitVectors(new Vector3(...face.normal), up),
      );
  }, [value, index]);
  useEffect(() => {
    if (!rolling) {
      progress.current.t = 1;
      return;
    }
    const animation = gsap.fromTo(
      progress.current,
      { t: 0 },
      { t: 1, duration: 1.48, ease: "none" },
    );
    return () => {
      animation.kill();
    };
  }, [rolling, rollId]);
  useFrame(() => {
    if (!mesh.current) return;
    const t = progress.current.t;
    const bounce = Math.abs(Math.sin(Math.PI * 3 * t)) * (1 - t) ** 1.45 * 1.55;
    // Roll through the middle and settle just west of the coastline.
    const drift = 1.42 * t * t * (3 - 2 * t);
    mesh.current.position.set(
      0.6 - drift + index * 0.96 + (1 - t) * (index ? 1.1 : -0.8),
      0.77 + bounce,
      1.08 + drift + index * 0.37 + (1 - t) * 1.1,
    );
    const windDown = 1 - t;
    euler.set(
      windDown ** 1.42 * (15 + index * 5),
      windDown ** 1.3 * (6 + index * 3),
      windDown ** 1.5 * (12 - index * 4),
    );
    mesh.current.quaternion.copy(end).multiply(spin.setFromEuler(euler));
  });
  return (
    <group ref={mesh} scale={1.05}>
      <RoundedBox
        args={[size, size, size]}
        radius={0.105}
        smoothness={3}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={index ? "#bb2238" : "#e34350"}
          roughness={0.33}
          metalness={0.08}
        />
      </RoundedBox>
      {faces.map((face) => (
        <group
          key={face.value}
          position={
            face.normal.map((n) => n * (size / 2 + 0.001)) as [
              number,
              number,
              number,
            ]
          }
          rotation={[...face.rotation]}
        >
          {layouts[face.value].map(([x, y]) => (
            <mesh key={x + ":" + y} position={[x * 0.172, y * 0.172, 0]}>
              <circleGeometry args={[face.value === 1 ? 0.102 : 0.052, 12]} />
              <meshBasicMaterial color="#fff5df" toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function Dice3D({
  dice,
  rolling,
  rollId,
}: {
  dice: [number, number];
  rolling: boolean;
  rollId: number;
}) {
  return (
    <>
      {dice.map((value, index) => (
        <Die
          key={index}
          value={value}
          index={index}
          rolling={rolling}
          rollId={rollId}
        />
      ))}
    </>
  );
}
