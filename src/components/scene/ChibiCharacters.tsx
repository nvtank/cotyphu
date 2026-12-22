import { ChibiAccessory } from "./ChibiAccessory";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { positionForTile } from "../../data/vietnamBoard";

export type CharacterKind = "santa" | "penguin" | "bear" | "reindeer";
type BallProps = {
  position?: [number, number, number];
  scale?: [number, number, number];
  color: string;
  radius?: number;
  emissive?: string;
};
function Ball({ position, scale, color, radius = 0.2, emissive }: BallProps) {
  return (
    <mesh position={position} scale={scale} castShadow>
      <sphereGeometry args={[radius, 18, 14]} />
      <meshStandardMaterial
        color={color}
        roughness={0.7}
        emissive={emissive}
        emissiveIntensity={emissive ? 1.2 : 0}
      />
    </mesh>
  );
}
function SantaHat({ small = false }: { small?: boolean }) {
  return (
    <group
      position={[0, small ? 1.19 : 1.12, 0]}
      scale={small ? 0.75 : 1}
      rotation={[0, 0, -0.15]}
    >
      <mesh position={[0, 0.17, 0]} castShadow>
        <coneGeometry args={[0.34, 0.54, 20]} />
        <meshStandardMaterial color="#d92b37" roughness={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.28, 0.075, 8, 24]} />
        <meshStandardMaterial color="#fff9ec" />
      </mesh>
      <Ball position={[0.035, 0.44, 0]} color="#ffffff" radius={0.1} />
    </group>
  );
}
function Scarf({ color }: { color: string }) {
  return (
    <group>
      <mesh position={[0, 0.61, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.24, 0.065, 8, 24]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0.18, 0.43, 0.24]} rotation={[0, 0, 0.16]}>
        <boxGeometry args={[0.12, 0.32, 0.08]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}
export function ChibiModel({
  kind = "santa",
  animated = true,
  accessory = "none",
}: {
  kind?: CharacterKind;
  animated?: boolean;
  color?: string;
  accessory?: string;
}) {
  const model = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (model.current && animated) {
      model.current.position.y = Math.sin(clock.elapsedTime * 2.4) * 0.018;
      model.current.rotation.z = Math.sin(clock.elapsedTime * 1.9) * 0.025;
    }
  });
  const showHat = !["hat", "crown", "star"].includes(accessory);
  const santa = kind === "santa";
  const penguin = kind === "penguin";
  const bear = kind === "bear";
  const fur = santa
    ? "#f5c7a8"
    : penguin
      ? "#263d43"
      : bear
        ? "#fffdf4"
        : "#b67a44";
  return (
    <group ref={model}>
      <Ball
        position={[-0.17, 0.08, 0.07]}
        scale={[1, 0.55, 1.4]}
        radius={0.17}
        color={penguin ? "#edae31" : santa ? "#253c37" : fur}
      />
      <Ball
        position={[0.17, 0.08, 0.07]}
        scale={[1, 0.55, 1.4]}
        radius={0.17}
        color={penguin ? "#edae31" : santa ? "#253c37" : fur}
      />
      <Ball
        position={[0, 0.4, 0]}
        scale={[1, 1.1, 0.85]}
        radius={0.34}
        color={santa ? "#cd2632" : bear ? "#1c7051" : fur}
      />
      <Ball position={[0, 0.89, 0]} radius={0.38} color={fur} />
      {penguin && (
        <>
          <Ball
            position={[0, 0.4, 0.21]}
            radius={0.25}
            scale={[0.9, 1.2, 0.4]}
            color="#fffdf5"
          />
          <Ball
            position={[0, 0.9, 0.22]}
            radius={0.3}
            scale={[1, 0.9, 0.55]}
            color="#fffdf5"
          />
          <mesh position={[0, 0.81, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.09, 0.2, 12]} />
            <meshStandardMaterial color="#f6b82e" />
          </mesh>
        </>
      )}
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <Ball
            position={[side * 0.34, 0.42, 0]}
            scale={penguin ? [0.5, 1.5, 0.6] : [0.65, 1.1, 0.65]}
            radius={0.16}
            color={santa ? "#ce2832" : fur}
          />
          <Ball
            position={[side * 0.13, 0.94, 0.342]}
            radius={0.047}
            color="#152c2c"
          />
          <Ball
            position={[side * 0.13 - 0.012, 0.958, 0.38]}
            radius={0.014}
            color="#ffffff"
          />
          <Ball
            position={[side * 0.217, 0.848, 0.31]}
            radius={0.055}
            scale={[1, 0.6, 0.4]}
            color="#f5a09d"
          />
          {bear && (
            <Ball
              position={[side * 0.29, 1.16, -0.01]}
              radius={0.12}
              color="#fffdf4"
            />
          )}
          {kind === "reindeer" && (
            <group
              position={[side * 0.23, 1.15, 0]}
              rotation={[0, 0, -side * 0.3]}
            >
              <mesh position={[0, 0.17, 0]}>
                <cylinderGeometry args={[0.035, 0.045, 0.4, 8]} />
                <meshStandardMaterial color="#69472e" />
              </mesh>
              <mesh
                position={[side * 0.07, 0.24, 0]}
                rotation={[0, 0, -side * 0.8]}
              >
                <cylinderGeometry args={[0.025, 0.035, 0.2, 8]} />
                <meshStandardMaterial color="#69472e" />
              </mesh>
              <Ball
                position={[side * 0.075, 0.13, 0.02]}
                radius={0.045}
                color="#f5c656"
              />
            </group>
          )}
        </group>
      ))}
      {santa && (
        <>
          <Ball
            position={[0, 0.73, 0.27]}
            scale={[1.35, 0.85, 0.55]}
            radius={0.24}
            color="#fffdf5"
          />
          <Ball position={[0, 0.87, 0.37]} radius={0.075} color="#efb69c" />
          <mesh position={[0, 0.34, 0.28]}>
            <boxGeometry args={[0.55, 0.09, 0.05]} />
            <meshStandardMaterial color="#25352c" />
          </mesh>
          <mesh position={[0, 0.34, 0.315]}>
            <boxGeometry args={[0.13, 0.11, 0.03]} />
            <meshStandardMaterial
              color="#efc55d"
              metalness={0.6}
              roughness={0.3}
            />
          </mesh>
          {showHat && <SantaHat />}
        </>
      )}
      {penguin && (
        <>
          {showHat && <SantaHat small />}
          {accessory !== "scarf" && <Scarf color="#d82a3c" />}
        </>
      )}
      {bear && (
        <>
          <Ball
            position={[0, 0.81, 0.33]}
            radius={0.13}
            scale={[1.1, 0.75, 0.6]}
            color="#f1ede2"
          />
          <Ball position={[0, 0.84, 0.42]} radius={0.055} color="#263737" />
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              position={[0, 0.425, 0.295]}
              rotation={[0, 0, (i * Math.PI) / 3]}
            >
              <boxGeometry args={[0.025, 0.18, 0.015]} />
              <meshStandardMaterial color="#fffdf5" />
            </mesh>
          ))}
        </>
      )}
      {kind === "reindeer" && (
        <>
          <Ball
            position={[0, 0.8, 0.32]}
            radius={0.15}
            scale={[1.2, 0.8, 0.8]}
            color="#e0b186"
          />
          <Ball
            position={[0, 0.85, 0.43]}
            radius={0.085}
            color="#ea2634"
            emissive="#e3312f"
          />
          {accessory !== "scarf" && <Scarf color="#1e7250" />}
        </>
      )}
      <ChibiAccessory accessory={accessory} />
    </group>
  );
}

export type ScenePlayer = {
  id: number | string;
  position: number;
  character?: CharacterKind;
  color: string;
  bankrupt?: boolean;
  accessory?: string;
};
export function ChibiCharacters({
  players,
  getPosition = positionForTile,
  moving = false,
  activePlayer = 0,
  reaction,
}: {
  players: ScenePlayer[];
  getPosition?: (index: number) => [number, number, number];
  moving?: boolean;
  activePlayer?: number;
  reaction?: { playerId: number | string; emoji: string; key: number } | null;
}) {
  return (
    <group>
      {players.map((player, index) =>
        player.bankrupt ? null : (
          <MovingCharacter
            key={player.id}
            player={player}
            getPosition={getPosition}
            active={index === activePlayer}
            moving={moving && index === activePlayer}
            reaction={reaction?.playerId === player.id ? reaction : undefined}
            index={index}
          />
        ),
      )}
    </group>
  );
}
function MovingCharacter({
  player,
  getPosition,
  active,
  moving,
  reaction,
  index,
}: {
  player: ScenePlayer;
  getPosition: (index: number) => [number, number, number];
  active: boolean;
  moving: boolean;
  reaction?: { emoji: string; key: number };
  index: number;
}) {
  const group = useRef<THREE.Group>(null);
  const destination = new THREE.Vector3(...getPosition(player.position));
  destination.x += ((index % 2) - 0.5) * 0.58;
  destination.z += (Math.floor(index / 2) - 0.5) * 0.58;
  destination.y += 0.45;
  const initial = useRef(destination.clone());
  const origin = useRef(destination.clone());
  const previous = useRef(destination.clone());
  const travel = useRef(1);
  useFrame((_, delta) => {
    if (!group.current) return;
    if (!previous.current.equals(destination)) {
      previous.current.copy(destination);
      origin.current.copy(group.current.position);
      travel.current = 0;
    }
    const duration = moving ? 0.29 : 0.24;
    travel.current = Math.min(1, travel.current + delta / duration);
    const step = travel.current;
    const ease = step * step * (3 - 2 * step);
    group.current.position.lerpVectors(origin.current, destination, ease);
    const jump = moving ? Math.sin(step * Math.PI) : 0;
    group.current.position.y += jump * 0.52;
    group.current.rotation.y = Math.PI / 4 + jump * 0.38;
  });
  return (
    <group
      ref={group}
      position={initial.current}
      scale={0.54}
      rotation={[0, Math.PI / 4, 0]}
    >
      <ChibiModel
        accessory={player.accessory}
        kind={
          player.character ||
          (["santa", "penguin", "bear", "reindeer"] as CharacterKind[])[
            index % 4
          ]
        }
      />
      {active && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.4, 0.46, 32]} />
          <meshBasicMaterial color={player.color} transparent opacity={0.75} />
        </mesh>
      )}
      {moving && <FootSnow />}
      {reaction && (
        <Html
          key={reaction.key}
          center
          position={[0, 1.85, 0]}
          style={{ pointerEvents: "none" }}
        >
          <div className="floating-reaction" aria-hidden="true">
            {reaction.emoji}
          </div>
        </Html>
      )}
    </group>
  );
}
function FootSnow() {
  const particles = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!particles.current) return;
    const progress = (clock.elapsedTime * 2.8) % 1;
    particles.current.children.forEach((particle, index) => {
      const angle = (index * Math.PI) / 4;
      particle.position.set(
        Math.cos(angle) * progress * 0.8,
        Math.sin(progress * Math.PI) * 0.25,
        Math.sin(angle) * progress * 0.8,
      );
      particle.scale.setScalar(1 - progress);
    });
  });
  return (
    <group ref={particles}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.06, 6, 4]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
    </group>
  );
}
