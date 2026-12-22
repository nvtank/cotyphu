import type { CSSProperties } from "react";
import "./LobbyDecor.css";

interface OrnamentSpec {
  x: number;
  y: number;
  size: "sm" | "md";
  tone: "bright" | "warm" | "amber";
  delay: number;
}

interface TreeSpec {
  id: string;
  layer: "back" | "mid" | "front";
  x: number;
  y: number;
  w: number;
  h: number;
  star?: boolean;
  ornaments?: OrnamentSpec[];
}

interface SkyStarSpec {
  id: string;
  x: number;
  y: number;
  size: number;
  delay: number;
  sparkle?: boolean;
}

interface GarlandLightSpec {
  id: string;
  x: number;
  y: number;
  delay: number;
}

interface FlakeSpec {
  id: string;
  x: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

const TREES: readonly TreeSpec[] = [
  // Distant pine ridge
  { id: "b1", layer: "back", x: 3, y: 10, w: 24, h: 36 },
  { id: "b2", layer: "back", x: 16, y: 11, w: 28, h: 42 },
  { id: "b3", layer: "back", x: 31, y: 11, w: 26, h: 38 },
  { id: "b4", layer: "back", x: 49, y: 12, w: 30, h: 44 },
  { id: "b5", layer: "back", x: 68, y: 11, w: 27, h: 40 },
  { id: "b6", layer: "back", x: 87, y: 10, w: 26, h: 39 },
  { id: "b7", layer: "back", x: 97, y: 10, w: 22, h: 34 },

  // Mid-ground pines
  { id: "m1", layer: "mid", x: 13, y: 8, w: 28, h: 44 },
  { id: "m2", layer: "mid", x: 28, y: 9, w: 31, h: 48 },
  { id: "m3", layer: "mid", x: 52, y: 8, w: 29, h: 45 },
  { id: "m4", layer: "mid", x: 72, y: 9, w: 32, h: 49 },
  { id: "m5", layer: "mid", x: 91, y: 8, w: 27, h: 42 },

  // Foreground holiday pines with warm gold ornaments
  {
    id: "f1",
    layer: "front",
    x: 8,
    y: 5,
    w: 33,
    h: 49,
    star: true,
    ornaments: [
      { x: 43, y: 38, size: "sm", tone: "bright", delay: 0.2 },
      { x: 60, y: 58, size: "md", tone: "warm", delay: 1.1 },
      { x: 35, y: 74, size: "sm", tone: "amber", delay: 2.0 },
    ],
  },
  {
    id: "f2",
    layer: "front",
    x: 22,
    y: 6,
    w: 28,
    h: 43,
    ornaments: [
      { x: 54, y: 44, size: "sm", tone: "warm", delay: 0.7 },
      { x: 38, y: 69, size: "md", tone: "bright", delay: 1.8 },
    ],
  },
  {
    id: "f3",
    layer: "front",
    x: 40,
    y: 5,
    w: 37,
    h: 53,
    star: true,
    ornaments: [
      { x: 55, y: 33, size: "sm", tone: "bright", delay: 0.4 },
      { x: 37, y: 52, size: "md", tone: "warm", delay: 1.4 },
      { x: 63, y: 65, size: "md", tone: "bright", delay: 2.3 },
      { x: 45, y: 78, size: "sm", tone: "amber", delay: 0.9 },
    ],
  },
  {
    id: "f4",
    layer: "front",
    x: 61,
    y: 6,
    w: 31,
    h: 47,
    ornaments: [
      { x: 44, y: 40, size: "sm", tone: "bright", delay: 1.2 },
      { x: 60, y: 60, size: "md", tone: "amber", delay: 0.3 },
      { x: 36, y: 75, size: "sm", tone: "warm", delay: 2.1 },
    ],
  },
  {
    id: "f5",
    layer: "front",
    x: 81,
    y: 5,
    w: 35,
    h: 51,
    star: true,
    ornaments: [
      { x: 45, y: 35, size: "sm", tone: "warm", delay: 0.6 },
      { x: 61, y: 54, size: "md", tone: "bright", delay: 1.7 },
      { x: 36, y: 68, size: "sm", tone: "amber", delay: 2.5 },
      { x: 56, y: 79, size: "sm", tone: "warm", delay: 1.0 },
    ],
  },
  {
    id: "f6",
    layer: "front",
    x: 94,
    y: 6,
    w: 27,
    h: 42,
    ornaments: [
      { x: 46, y: 48, size: "sm", tone: "bright", delay: 1.5 },
      { x: 58, y: 71, size: "sm", tone: "warm", delay: 0.5 },
    ],
  },
];

const SKY_STARS: readonly SkyStarSpec[] = [
  { id: "s1", x: 14, y: 22, size: 3, delay: 0.1 },
  { id: "s2", x: 28, y: 24, size: 6, delay: 0.9, sparkle: true },
  { id: "s3", x: 35, y: 18, size: 2.5, delay: 1.7 },
  { id: "s4", x: 52, y: 20, size: 6.5, delay: 0.4, sparkle: true },
  { id: "s5", x: 67, y: 23, size: 3, delay: 2.2 },
  { id: "s6", x: 74, y: 17, size: 5.5, delay: 1.2, sparkle: true },
  { id: "s7", x: 88, y: 22, size: 3, delay: 0.6 },
];

const GARLAND_LIGHTS: readonly GarlandLightSpec[] = [
  { id: "g1", x: 5, y: 4, delay: 0.0 },
  { id: "g2", x: 13, y: 7, delay: 0.4 },
  { id: "g3", x: 21, y: 8, delay: 0.8 },
  { id: "g4", x: 30, y: 6, delay: 1.2 },
  { id: "g5", x: 40, y: 2, delay: 1.6 },
  { id: "g6", x: 50, y: 6, delay: 2.0 },
  { id: "g7", x: 60, y: 8, delay: 0.3 },
  { id: "g8", x: 70, y: 6, delay: 0.9 },
  { id: "g9", x: 80, y: 2, delay: 1.5 },
  { id: "g10", x: 90, y: 7, delay: 2.1 },
  { id: "g11", x: 96, y: 5, delay: 0.7 },
];

const FLAKES: readonly FlakeSpec[] = [
  {
    id: "n1",
    x: 6,
    size: 2.5,
    duration: 5.8,
    delay: -1.1,
    drift: 8,
    opacity: 0.78,
  },
  {
    id: "n2",
    x: 15,
    size: 2,
    duration: 7.2,
    delay: -3.4,
    drift: -6,
    opacity: 0.6,
  },
  {
    id: "n3",
    x: 24,
    size: 3,
    duration: 6.1,
    delay: -2.0,
    drift: 9,
    opacity: 0.85,
  },
  {
    id: "n4",
    x: 33,
    size: 2,
    duration: 8.0,
    delay: -4.8,
    drift: -5,
    opacity: 0.55,
  },
  {
    id: "n5",
    x: 44,
    size: 2.5,
    duration: 6.4,
    delay: -0.6,
    drift: 7,
    opacity: 0.8,
  },
  {
    id: "n6",
    x: 55,
    size: 3,
    duration: 5.9,
    delay: -3.2,
    drift: -8,
    opacity: 0.82,
  },
  {
    id: "n7",
    x: 66,
    size: 2,
    duration: 7.6,
    delay: -5.1,
    drift: 6,
    opacity: 0.58,
  },
  {
    id: "n8",
    x: 76,
    size: 2.5,
    duration: 6.3,
    delay: -1.7,
    drift: -7,
    opacity: 0.76,
  },
  {
    id: "n9",
    x: 85,
    size: 3,
    duration: 5.6,
    delay: -2.8,
    drift: 8,
    opacity: 0.84,
  },
  {
    id: "n10",
    x: 93,
    size: 2,
    duration: 7.0,
    delay: -4.0,
    drift: -6,
    opacity: 0.62,
  },
];

export function LobbyDecor() {
  return (
    <div className="lobby-decor" aria-hidden="true">
      <div className="lobby-decor-glow" />

      <div className="lobby-decor-sky">
        {SKY_STARS.map((star) => (
          <span
            key={star.id}
            className={
              star.sparkle
                ? "lobby-decor-sky-star lobby-decor-sky-star--sparkle"
                : "lobby-decor-sky-star"
            }
            style={
              {
                "--x": `${star.x}%`,
                "--y": `${star.y}%`,
                "--size": `${star.size}px`,
                "--delay": `${star.delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="lobby-decor-garland">
        <span className="lobby-decor-garland-arc lobby-decor-garland-arc--left" />
        <span className="lobby-decor-garland-arc lobby-decor-garland-arc--mid" />
        <span className="lobby-decor-garland-arc lobby-decor-garland-arc--right" />
        {GARLAND_LIGHTS.map((light) => (
          <span
            key={light.id}
            className="lobby-decor-bulb"
            style={
              {
                "--x": `${light.x}%`,
                "--y": `${light.y}px`,
                "--delay": `${light.delay}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div className="lobby-decor-forest">
        {TREES.map((tree) => (
          <div
            key={tree.id}
            className={`lobby-decor-tree lobby-decor-tree--${tree.layer}`}
            style={
              {
                "--x": `${tree.x}%`,
                "--y": `${tree.y}px`,
                "--w": `${tree.w}px`,
                "--h": `${tree.h}px`,
              } as CSSProperties
            }
          >
            <span className="lobby-decor-trunk" />
            <span className="lobby-decor-tier lobby-decor-tier--bot" />
            <span className="lobby-decor-tier lobby-decor-tier--mid" />
            <span className="lobby-decor-tier lobby-decor-tier--top" />
            {tree.star && <span className="lobby-decor-topper" />}
            {tree.ornaments?.map((ornament, index) => (
              <span
                key={index}
                className={`lobby-decor-ornament lobby-decor-ornament--${ornament.size} lobby-decor-ornament--${ornament.tone}`}
                style={
                  {
                    "--ox": `${ornament.x}%`,
                    "--oy": `${ornament.y}%`,
                    "--delay": `${ornament.delay}s`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        ))}
      </div>

      <div className="lobby-decor-snowdrifts">
        <span className="lobby-decor-drift lobby-decor-drift--back" />
        <span className="lobby-decor-drift lobby-decor-drift--mid" />
        <span className="lobby-decor-drift lobby-decor-drift--front" />
      </div>

      <div className="lobby-decor-snowfall">
        {FLAKES.map((flake) => (
          <span
            key={flake.id}
            className="lobby-decor-flake"
            style={
              {
                "--x": `${flake.x}%`,
                "--size": `${flake.size}px`,
                "--dur": `${flake.duration}s`,
                "--delay": `${flake.delay}s`,
                "--drift": `${flake.drift}px`,
                "--alpha": flake.opacity,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
