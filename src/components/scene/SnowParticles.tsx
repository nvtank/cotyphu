import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, CanvasTexture, Points } from "three";

function flakeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 32;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(16, 16, 1, 16, 16, 16);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.4, "#ffffffd9");
  gradient.addColorStop(1, "#ffffff00");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 32, 32);
  return new CanvasTexture(canvas);
}

function Flurries({
  count,
  size,
  speed,
  storm,
  opacity,
}: {
  count: number;
  size: number;
  speed: number;
  storm: boolean;
  opacity: number;
}) {
  const points = useRef<Points>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const random = (n: number) =>
          Math.abs(Math.sin((i + 1) * n) * 41251.133) % 1;
        return {
          x: (random(96.27) - 0.5) * 32,
          y: random(45.93) * 16,
          z: (random(73.8) - 0.5) * 32,
          offset: random(17),
          speed: 0.55 + random(53) * 0.8,
        };
      }),
    [count],
  );
  const texture = useMemo(flakeTexture, []);
  const geometry = useMemo(
    () =>
      new BufferGeometry().setAttribute(
        "position",
        new BufferAttribute(new Float32Array(count * 3), 3),
      ),
    [count],
  );
  useEffect(
    () => () => {
      texture.dispose();
      geometry.dispose();
    },
    [texture, geometry],
  );
  useFrame(({ clock }, delta) => {
    const attribute = geometry.getAttribute("position");
    const time = clock.elapsedTime;
    for (let i = 0; i < particles.length; i++) {
      const flake = particles[i];
      flake.y -=
        Math.min(delta, 0.05) * flake.speed * speed * (storm ? 3.1 : 1);
      if (flake.y < -3) flake.y += 18;
      attribute.setXYZ(
        i,
        flake.x +
          Math.sin(time * 0.52 + flake.offset * 12) * (storm ? 2 : 0.55),
        flake.y,
        flake.z + Math.cos(time * 0.37 + flake.offset * 8) * 0.55,
      );
    }
    attribute.needsUpdate = true;
  });
  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        map={texture}
        size={size}
        transparent
        depthWrite={false}
        opacity={opacity}
        toneMapped={false}
      />
    </points>
  );
}

export function SnowParticles({ storm = false }: { storm?: boolean }) {
  return (
    <>
      <Flurries
        count={storm ? 530 : 260}
        size={0.13}
        speed={0.7}
        storm={storm}
        opacity={0.8}
      />
      <Flurries
        count={storm ? 150 : 75}
        size={0.3}
        speed={0.55}
        storm={storm}
        opacity={0.49}
      />
    </>
  );
}
