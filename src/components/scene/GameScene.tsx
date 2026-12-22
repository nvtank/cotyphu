import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Suspense, type ReactNode } from "react";
import { positionForTile } from "../../data/vietnamBoard";
import type { GameState } from "../../store/gameStore";
import { Board3D } from "./Board3D";
import { Buildings3D, CashStacks } from "./Buildings3D";
import { ChibiCharacters } from "./ChibiCharacters";
import { SnowParticles } from "./SnowParticles";
import { Dice3D } from "./Dice3D";
import { CameraRig } from "./CameraRig";

export function GameScene({
  game,
  onSelect,
  selected,
  resetKey,
  reducedMotion,
  effects,
}: {
  game: GameState;
  onSelect: (id: number) => void;
  selected: number | null;
  resetKey: number;
  reducedMotion: boolean;
  effects?: ReactNode;
}) {
  const active = game.players[game.activePlayer];
  const focus = positionForTile(active?.position ?? 0);
  const phase = game.phase === "finished" ? "festival" : game.phase;
  return (
    <Canvas
      camera={{ position: [14, 15, 14], fov: 43, near: 0.1, far: 80 }}
      dpr={[1, 1.45]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      aria-label="Bàn cờ 3D Giáng Sinh Việt Nam"
      fallback={
        <div className="canvas-fallback">
          Trình duyệt này cần WebGL để hiển thị bàn cờ.
        </div>
      }
    >
      <ambientLight intensity={1.1} color="#e7f6ff" />
      <hemisphereLight color="#f4fbff" groundColor="#5a897c" intensity={1.3} />
      <directionalLight
        position={[3, 14, 7]}
        color="#fff2d9"
        intensity={2.25}
      />
      <directionalLight
        position={[-10, 8, -5]}
        color="#c2e9ff"
        intensity={0.95}
      />
      <Suspense fallback={null}>
        <CameraRig
          phase={phase}
          focus={focus}
          resetKey={resetKey}
          reducedMotion={reducedMotion}
        />
        <Board3D
          fund={game.fund}
          onSelect={onSelect}
          selected={
            selected ??
            (phase === "moving" || phase === "action" ? active?.position : null)
          }
          festive={phase === "festival"}
        />
        <ContactShadows
          position={[0, -0.69, 0]}
          opacity={0.39}
          scale={22}
          blur={2.7}
          far={2.4}
          resolution={256}
          frames={1}
          color="#376478"
        />
        <Buildings3D players={game.players} properties={game.properties} />
        <CashStacks players={game.players} />
        <ChibiCharacters
          players={game.players}
          activePlayer={game.activePlayer}
          moving={phase === "moving" && !reducedMotion}
          reaction={game.expression}
        />
        <Dice3D
          dice={game.dice}
          rollId={game.rollId}
          rolling={phase === "rolling" && !reducedMotion}
        />
        {!reducedMotion && <SnowParticles storm={game.storm} />}
        {effects}
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.75}
            luminanceSmoothing={0.55}
            intensity={0.65}
          />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
