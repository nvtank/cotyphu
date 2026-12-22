import { DragonBridge } from "./DragonBridge";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BOARD, positionForTile } from "../../data/vietnamBoard";

type Property = {
  ownerId: number;
  level: number;
  frozenUntil?: number;
  festival?: boolean;
};
type Owner = { id: number; color: string; cash: number };
function Block({
  position,
  size,
  color,
  metalness = 0,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  metalness?: number;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={0.55}
        metalness={metalness}
      />
    </mesh>
  );
}
function Building({
  tileId,
  property,
  color,
}: {
  tileId: number;
  property: Property;
  color: string;
}) {
  const root = useRef<THREE.Group>(null);
  const [x, , z] = positionForTile(tileId);
  const height = 0.22 + property.level * 0.18;
  const bounce = useRef(0);
  useFrame((_, delta) => {
    if (root.current) {
      bounce.current = Math.min(1, bounce.current + delta * 1.85);
      const t = bounce.current;
      const spring = 1 + 2.15 * (t - 1) ** 3 + 1.15 * (t - 1) ** 2;
      root.current.scale.y = Math.max(0.01, spring);
    }
  });
  const landmark = property.level >= 4;
  return (
    <group position={[x, 0.2, z]}>
      <group
        ref={root}
        scale={[1, 0.01, 1]}
        key={property.level}
        position={[0, 0, -0.12]}
        visible={property.level > 0}
      >
        {landmark && tileId === 15 ? (
          <DragonBridge scale={0.8} />
        ) : landmark && tileId === 30 ? (
          <>
            {[0, 1, 2, 3].map((i) => (
              <Block
                key={i}
                position={[
                  ((i % 2) - 0.5) * 0.23,
                  (1.2 - i * 0.2) / 2,
                  (Math.floor(i / 2) - 0.5) * 0.23,
                ]}
                size={[0.22, 1.2 - i * 0.2, 0.22]}
                color={i % 2 ? "#e9f6ed" : "#78bbb4"}
                metalness={0.3}
              />
            ))}
            <mesh position={[-0.11, 1.34, -0.11]}>
              <cylinderGeometry args={[0.015, 0.025, 0.4, 8]} />
              <meshStandardMaterial
                color="#f9d05c"
                emissive="#c38b25"
                emissiveIntensity={0.4}
              />
            </mesh>
          </>
        ) : landmark && tileId === 31 ? (
          <>
            <Block
              position={[0, 0.1, 0]}
              size={[0.75, 0.2, 0.58]}
              color="#d9d4b4"
            />
            {[0, 1, 2].map((i) => (
              <group
                key={i}
                position={[0, 0.18 + i * 0.25, 0]}
                scale={1 - i * 0.16}
              >
                <Block
                  position={[0, 0.13, 0]}
                  size={[0.5, 0.25, 0.4]}
                  color="#e7d8b2"
                />
                <mesh position={[0, 0.3, 0]} rotation={[0, Math.PI / 4, 0]}>
                  <coneGeometry args={[0.48, 0.17, 4]} />
                  <meshStandardMaterial color="#236b53" />
                </mesh>
              </group>
            ))}
          </>
        ) : (
          <>
            <Block
              position={[0, height / 2, 0]}
              size={[0.58, height, 0.48]}
              color={landmark ? "#e9e4cb" : "#f0dbc0"}
            />
            <Block
              position={[0, 0.15, 0.248]}
              size={[0.1, 0.3, 0.015]}
              color="#6a4940"
            />
            {Array.from({ length: Math.min(property.level + 1, 4) }, (_, i) => (
              <group key={i}>
                <Block
                  position={[-0.17, 0.22 + i * 0.16, 0.248]}
                  size={[0.09, 0.1, 0.018]}
                  color="#f6cf68"
                />
                <Block
                  position={[0.17, 0.22 + i * 0.16, 0.248]}
                  size={[0.09, 0.1, 0.018]}
                  color="#f6cf68"
                />
              </group>
            ))}
            <mesh
              position={[0, height + 0.13, 0]}
              rotation={[0, Math.PI / 4, 0]}
              castShadow
            >
              <coneGeometry args={[0.5, 0.3, 4]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh
              position={[0, height + 0.2, 0]}
              rotation={[0, Math.PI / 4, 0]}
            >
              <coneGeometry args={[0.37, 0.21, 4]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
            {landmark && (
              <mesh position={[0, height + 0.48, 0]}>
                <octahedronGeometry args={[0.11]} />
                <meshStandardMaterial
                  color="#f5c34d"
                  metalness={0.55}
                  roughness={0.3}
                  emissive="#d89a21"
                  emissiveIntensity={0.4}
                />
              </mesh>
            )}
          </>
        )}
      </group>
      <mesh position={[0.48, 0.25, 0.38]}>
        <cylinderGeometry args={[0.015, 0.015, 0.5, 8]} />
        <meshStandardMaterial color="#e7cb86" />
      </mesh>
      <Block
        position={[0.58, 0.43, 0.38]}
        size={[0.21, 0.15, 0.035]}
        color={color}
      />
      {property.festival && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.54, 32]} />
          <meshBasicMaterial color="#ffd669" />
        </mesh>
      )}
    </group>
  );
}
export function Buildings3D({
  properties,
  players,
}: {
  properties: Record<number, Property>;
  players: Owner[];
}) {
  return (
    <group>
      {Object.entries(properties)
        .filter(([tileId]) => BOARD[Number(tileId)])
        .map(([tileId, property]) => (
          <Building
            key={tileId + ":" + property.level}
            tileId={Number(tileId)}
            property={property}
            color={
              players.find((player) => player.id === property.ownerId)?.color ||
              "#c92b39"
            }
          />
        ))}
    </group>
  );
}
export function CashStacks({ players }: { players: Owner[] }) {
  return (
    <group>
      {players.map((player, index) => {
        const stacks = Math.max(0, Math.min(18, Math.ceil(player.cash / 250)));
        return (
          <group
            key={player.id}
            position={
              [
                [0, 0, 7.7],
                [7.7, 0, 0],
                [0, 0, -7.7],
                [-7.7, 0, 0],
              ][index] as [number, number, number]
            }
            rotation={[0, (index * Math.PI) / 2, 0]}
          >
            {Array.from({ length: stacks }, (_, i) => (
              <group
                key={i}
                position={[
                  ((i % 3) - 1) * 0.62,
                  0.03 + Math.floor(i / 3) * 0.065,
                  0,
                ]}
              >
                <Block
                  position={[0, 0, 0]}
                  size={[0.53, 0.055, 0.3]}
                  color={player.color}
                />
                <Block
                  position={[0, 0.031, 0]}
                  size={[0.12, 0.008, 0.31]}
                  color="#e3d5a1"
                />
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
}
