import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { Group, MathUtils } from "three";
import type { CharacterId } from "../../store/gameStore";
import { ChibiModel } from "./ChibiCharacters";

export interface StageSeat {
  character: CharacterId;
  accessory: string;
  color: string;
  self: boolean;
}

function Podium({
  seat,
  index,
  still,
}: {
  seat: StageSeat;
  index: number;
  still: boolean;
}) {
  const { width, height } = useThree((state) => state.size);
  // Matches the CSS grid of names beneath the single, shared canvas.
  const columns = width < 620 ? 2 : 4;
  const cellW = width / columns,
    cellH = height / (4 / columns);
  const x = ((index % columns) + 0.5) * cellW - width / 2;
  const y =
    height / 2 -
    (1 + Math.floor(index / columns)) * cellH +
    (columns === 2 ? 52 : 83);
  const size = Math.max(
    1,
    Math.min((cellH - (columns === 2 ? 52 : 83)) / 1.88, cellW / 1.58),
  );
  const model = useRef<Group>(null);
  const drag = useRef<number | null>(null);
  const angle = useRef(0);
  useFrame(({ clock }, delta) => {
    if (!model.current) return;
    if (drag.current === null) {
      angle.current = MathUtils.damp(angle.current, 0, 3.2, delta);
    }
    model.current.rotation.y =
      angle.current +
      (still ? 0 : Math.sin(clock.elapsedTime * 0.9 + index) * 0.18);
  });
  return (
    <group position={[x, y, 0]} scale={size} rotation={[0.195, 0, 0]}>
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[0.67, 0.69, 0.12, 48]} />
        <meshStandardMaterial color={seat.color} roughness={0.38} />
      </mesh>
      <mesh position={[0, -0.047, 0]}>
        <cylinderGeometry args={[0.68, 0.69, 0.036, 48]} />
        <meshStandardMaterial
          color="#ffcb55"
          emissive="#f49419"
          emissiveIntensity={seat.self ? 0.8 : 0.15}
        />
      </mesh>
      <mesh position={[0, -0.012, 0]}>
        <cylinderGeometry args={[0.63, 0.67, 0.06, 48]} />
        <meshStandardMaterial color="#effcff" />
      </mesh>
      <mesh
        position={[0, 0.021, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.42, 0.3, 1]}
      >
        <circleGeometry args={[1, 36]} />
        <meshBasicMaterial transparent color="#25315c" opacity={0.16} />
      </mesh>
      <group
        ref={model}
        position={[0, 0.02, 0]}
        onPointerDown={(event) => {
          event.stopPropagation();
          drag.current = event.clientX;
          (event.target as Element).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (drag.current === null) return;
          angle.current += (event.clientX - drag.current) * 0.02;
          drag.current = event.clientX;
        }}
        onPointerUp={(event) => {
          drag.current = null;
          (event.target as Element).releasePointerCapture(event.pointerId);
          angle.current = Math.atan2(
            Math.sin(angle.current),
            Math.cos(angle.current),
          );
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        <ChibiModel
          kind={seat.character}
          accessory={seat.accessory}
          animated={!still}
        />
      </group>
    </group>
  );
}

export function LobbyStage({ seats }: { seats: StageSeat[] }) {
  const still = !!useReducedMotion();
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 900], zoom: 1, near: 1, far: 2000 }}
      gl={{ alpha: true, antialias: true }}
      dpr={[1, 1.65]}
      aria-hidden="true"
    >
      <hemisphereLight intensity={1.85} color="#fff9f4" groundColor="#d2e3ff" />
      <directionalLight position={[3, 5, 5]} intensity={2} color="#fff2ce" />
      <directionalLight position={[-2, 4, -3]} intensity={3} color="#9adfff" />
      {seats.map((seat, index) => (
        <Podium key={index} seat={seat} index={index} still={still} />
      ))}
    </Canvas>
  );
}
