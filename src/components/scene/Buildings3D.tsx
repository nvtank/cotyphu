import { DragonBridge } from "./DragonBridge";
import { useEffect, useMemo, useRef } from "react";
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

function SnowRoof({
  y,
  color,
  width = 0.48,
}: {
  y: number;
  color: string;
  width?: number;
}) {
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[width, 0.27, 4]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.055, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[width * 0.86, 0.23, 4]} />
        <meshStandardMaterial color="#fffdf6" roughness={0.85} />
      </mesh>
    </group>
  );
}

function LevelBadge({ level, y }: { level: number; y: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 192;
    canvas.height = 96;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle =
        level === 3 ? "#a62d3a" : level === 2 ? "#245d47" : "#7e5234";
      context.beginPath();
      context.roundRect(4, 4, 184, 88, 22);
      context.fill();
      context.strokeStyle = "#ebd197";
      context.lineWidth = 5;
      context.stroke();
      context.font = "bold 57px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#fff8dc";
      context.fillText(`C${level}`, 96, 51);
    }
    const result = new THREE.CanvasTexture(canvas);
    result.colorSpace = THREE.SRGBColorSpace;
    return result;
  }, [level]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={[0, y, 0]} scale={[0.35, 0.175, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}

function ResidentialBuilding({
  level,
  color,
}: {
  level: number;
  color: string;
}) {
  if (level === 0) return null;
  if (level === 1)
    return (
      <group>
        <Block
          position={[0, 0.04, 0]}
          size={[0.66, 0.08, 0.57]}
          color="#8e6850"
        />
        <Block
          position={[0, 0.26, 0]}
          size={[0.54, 0.44, 0.44]}
          color="#b98350"
        />
        {[0, 1, 2, 3].map((row) => (
          <Block
            key={row}
            position={[0, 0.12 + row * 0.095, 0.227]}
            size={[0.58, 0.026, 0.018]}
            color="#92603c"
          />
        ))}
        <Block
          position={[0, 0.19, 0.246]}
          size={[0.12, 0.3, 0.025]}
          color="#6a4631"
        />
        {[-1, 1].map((side) => (
          <Block
            key={side}
            position={[side * 0.18, 0.29, 0.248]}
            size={[0.11, 0.13, 0.025]}
            color="#ffd47a"
          />
        ))}
        <SnowRoof y={0.57} color={color} />
        <Block
          position={[-0.19, 0.66, -0.08]}
          size={[0.09, 0.23, 0.09]}
          color="#a15643"
        />
        <Block
          position={[-0.19, 0.78, -0.08]}
          size={[0.12, 0.035, 0.12]}
          color="#fffdf6"
        />
        <LevelBadge level={level} y={0.92} />
      </group>
    );

  if (level === 2)
    return (
      <group>
        <Block
          position={[0, 0.035, 0]}
          size={[0.99, 0.07, 0.67]}
          color="#e1d5ba"
        />
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.28, 0, -0.04]}>
            <Block
              position={[0, 0.3, 0]}
              size={[0.4, 0.55, 0.48]}
              color="#f4e4c6"
            />
            <SnowRoof y={0.65} color={color} width={0.36} />
            {[0.2, 0.43].map((y) => (
              <Block
                key={y}
                position={[0, y, 0.25]}
                size={[0.17, 0.12, 0.025]}
                color="#efc75d"
              />
            ))}
          </group>
        ))}
        <Block
          position={[0, 0.22, 0.13]}
          size={[0.21, 0.39, 0.42]}
          color="#eadbbd"
        />
        <Block
          position={[0, 0.18, 0.35]}
          size={[0.12, 0.29, 0.025]}
          color="#608c7c"
        />
        <Block
          position={[0, 0.45, 0.3]}
          size={[0.35, 0.055, 0.25]}
          color={color}
        />
        <Block
          position={[0, 0.49, 0.3]}
          size={[0.36, 0.03, 0.26]}
          color="#fffdf6"
        />
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.135, 0.24, 0.37]} castShadow>
            <cylinderGeometry args={[0.023, 0.023, 0.4, 8]} />
            <meshStandardMaterial color="#fff3d5" />
          </mesh>
        ))}
        <LevelBadge level={level} y={0.99} />
      </group>
    );

  return (
    <group>
      <Block
        position={[0, 0.045, 0]}
        size={[0.76, 0.09, 0.66]}
        color="#d5c5a4"
      />
      <Block
        position={[0, 0.58, 0]}
        size={[0.57, 1.08, 0.48]}
        color="#f0e8d6"
      />
      {[-1, 1].map((side) => (
        <Block
          key={side}
          position={[side * 0.27, 0.58, 0.255]}
          size={[0.035, 1.03, 0.025]}
          color={color}
        />
      ))}
      {[0.43, 0.69, 0.95].map((y) => (
        <group key={y}>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * 0.15, y, 0]}>
              <Block
                position={[0, 0, 0.25]}
                size={[0.16, 0.16, 0.025]}
                color="#b2d2c4"
              />
              <Block
                position={[0, -0.1, 0.3]}
                size={[0.23, 0.035, 0.16]}
                color="#e4dbc2"
              />
              <Block
                position={[0, -0.045, 0.375]}
                size={[0.23, 0.075, 0.025]}
                color={color}
              />
              <Block
                position={[0, 0, 0.375]}
                size={[0.24, 0.025, 0.035]}
                color="#fffdf6"
              />
            </group>
          ))}
        </group>
      ))}
      <Block
        position={[0, 0.18, 0.253]}
        size={[0.2, 0.28, 0.028]}
        color="#658f82"
      />
      <Block
        position={[0, 0.34, 0.36]}
        size={[0.37, 0.055, 0.28]}
        color={color}
      />
      <Block position={[0, 1.15, 0]} size={[0.69, 0.085, 0.6]} color={color} />
      <Block position={[0, 1.2, 0]} size={[0.7, 0.04, 0.61]} color="#fffdf6" />
      <Block
        position={[0, 1.27, -0.08]}
        size={[0.26, 0.11, 0.22]}
        color="#b89966"
      />
      <Block
        position={[0, 1.34, -0.08]}
        size={[0.29, 0.035, 0.25]}
        color="#fffdf6"
      />
      <LevelBadge level={level} y={1.52} />
    </group>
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
        ) : !landmark ? (
          <ResidentialBuilding level={property.level} color={color} />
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
