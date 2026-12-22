import { memo, useId, type CSSProperties } from "react";

type BulbTone = "gold" | "red" | "white" | "green";

interface Scallop {
  x0: number;
  cx: number;
  x2: number;
  sagY: number;
}

interface BulbPlacement {
  id: string;
  x: number;
  y: number;
  tilt: number;
  tone: BulbTone;
  delay: number;
  duration: number;
}

const VIEW_WIDTH = 2880;
const VIEW_HEIGHT = 38;
const SCALLOP_WIDTH = 160;
const SCALLOP_COUNT = VIEW_WIDTH / SCALLOP_WIDTH;
const ANCHOR_Y = 1.5;
const BULB_T_VALUES = [0.16, 0.39, 0.61, 0.84] as const;
const TONE_CYCLE: readonly BulbTone[] = [
  "gold",
  "red",
  "white",
  "green",
  "gold",
  "green",
  "white",
  "red",
];

const SCALLOPS: readonly Scallop[] = Array.from(
  { length: SCALLOP_COUNT },
  (_, i) => {
    const x0 = i * SCALLOP_WIDTH;
    return {
      x0,
      cx: x0 + SCALLOP_WIDTH / 2,
      x2: x0 + SCALLOP_WIDTH,
      sagY: i % 2 === 0 ? 31 : 33.5,
    };
  },
);

const MAIN_WIRE_D = SCALLOPS.reduce(
  (path, s, i) =>
    `${i === 0 ? `M ${s.x0} ${ANCHOR_Y}` : path} Q ${s.cx} ${s.sagY} ${s.x2} ${ANCHOR_Y}`,
  "",
);

const COMPANION_WIRE_D = SCALLOPS.reduce(
  (path, s, i) =>
    `${i === 0 ? `M ${s.x0} ${ANCHOR_Y}` : path} Q ${s.cx} ${s.sagY - 4.5} ${s.x2} ${ANCHOR_Y}`,
  "",
);

const BULBS: readonly BulbPlacement[] = SCALLOPS.flatMap((s, scallopIdx) =>
  BULB_T_VALUES.map((t, slotIdx) => {
    const inv = 1 - t;
    const x = inv * inv * s.x0 + 2 * inv * t * s.cx + t * t * s.x2;
    const y = inv * inv * ANCHOR_Y + 2 * inv * t * s.sagY + t * t * ANCHOR_Y;
    const dx = SCALLOP_WIDTH;
    const dy = 2 * (1 - 2 * t) * (s.sagY - ANCHOR_Y);
    const slopeDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const idx = scallopIdx * BULB_T_VALUES.length + slotIdx;

    return {
      id: `b-${scallopIdx}-${slotIdx}`,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      tilt: Math.round(slopeDeg * 0.45 * 10) / 10,
      tone: TONE_CYCLE[idx % TONE_CYCLE.length],
      delay: Math.round(((idx * 0.47) % 3.2) * 100) / 100,
      duration: Math.round((2.8 + (idx % 4) * 0.45) * 100) / 100,
    };
  }),
);

const ANCHORS: readonly number[] = Array.from(
  { length: SCALLOP_COUNT + 1 },
  (_, i) => i * SCALLOP_WIDTH,
);

const BULB_STROKE: Record<BulbTone, string> = {
  gold: "rgba(181, 126, 28, 0.55)",
  white: "rgba(196, 165, 92, 0.48)",
  red: "rgba(138, 24, 28, 0.55)",
  green: "rgba(20, 88, 52, 0.55)",
};

const BULB_CORE: Record<BulbTone, string> = {
  gold: "#fffdf2",
  white: "#ffffff",
  red: "#ffeae4",
  green: "#e8fff2",
};

export const FairyLights = memo(function FairyLights() {
  const uid = `fl-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const haloId = (tone: BulbTone) => `${uid}-halo-${tone}`;
  const glassId = (tone: BulbTone) => `${uid}-glass-${tone}`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      preserveAspectRatio="xMidYMin slice"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: VIEW_HEIGHT,
        display: "block",
        overflow: "hidden",
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      <defs>
        <style>{`
          .${uid}-halo {
            animation: ${uid}-pulse var(--fl-dur, 3.2s) ease-in-out var(--fl-del, 0s) infinite;
          }
          .${uid}-filament {
            animation: ${uid}-shimmer var(--fl-dur, 3.2s) ease-in-out var(--fl-del, 0s) infinite;
          }
          @keyframes ${uid}-pulse {
            0%, 100% { opacity: 0.62; }
            50% { opacity: 1; }
          }
          @keyframes ${uid}-shimmer {
            0%, 100% { opacity: 0.72; }
            50% { opacity: 1; }
          }
          @media (prefers-reduced-motion: reduce) {
            .${uid}-halo, .${uid}-filament {
              animation: none;
              opacity: 0.85;
            }
          }
        `}</style>

        {/* Warm outer halos */}
        <radialGradient id={haloId("gold")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffea9c" stopOpacity="0.82" />
          <stop offset="42%" stopColor="#f3c556" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#e8ae32" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={haloId("white")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fffdf2" stopOpacity="0.84" />
          <stop offset="45%" stopColor="#fae3a8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#f0cc78" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={haloId("red")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff9b8c" stopOpacity="0.72" />
          <stop offset="44%" stopColor="#e34842" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#c42828" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={haloId("green")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#9ef5c1" stopOpacity="0.68" />
          <stop offset="44%" stopColor="#38b36d" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#1e8049" stopOpacity="0" />
        </radialGradient>

        {/* Luminous glass bulb fills */}
        <radialGradient id={glassId("gold")} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fffef4" />
          <stop offset="38%" stopColor="#fae084" />
          <stop offset="78%" stopColor="#e6ad3a" />
          <stop offset="100%" stopColor="#b57a1a" />
        </radialGradient>
        <radialGradient id={glassId("white")} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="44%" stopColor="#fff7df" />
          <stop offset="82%" stopColor="#edd69b" />
          <stop offset="100%" stopColor="#c9a85d" />
        </radialGradient>
        <radialGradient id={glassId("red")} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fff0ea" />
          <stop offset="32%" stopColor="#f25d56" />
          <stop offset="74%" stopColor="#cf2d30" />
          <stop offset="100%" stopColor="#8c181d" />
        </radialGradient>
        <radialGradient id={glassId("green")} cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ebfff3" />
          <stop offset="34%" stopColor="#52c97f" />
          <stop offset="74%" stopColor="#268f52" />
          <stop offset="100%" stopColor="#145933" />
        </radialGradient>
      </defs>

      {/* Subtle companion pine wire */}
      <path
        d={COMPANION_WIRE_D}
        fill="none"
        stroke="#2c694b"
        strokeOpacity="0.34"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Primary scalloped pine-green wire with subtle depth */}
      <path
        d={MAIN_WIRE_D}
        fill="none"
        stroke="#153828"
        strokeOpacity="0.55"
        strokeWidth="2.1"
        strokeLinecap="round"
        transform="translate(0, 0.5)"
      />
      <path
        d={MAIN_WIRE_D}
        fill="none"
        stroke="#276045"
        strokeOpacity="0.92"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
      <path
        d={MAIN_WIRE_D}
        fill="none"
        stroke="#468b67"
        strokeOpacity="0.45"
        strokeWidth="0.6"
        strokeLinecap="round"
        transform="translate(0, -0.35)"
      />

      {/* Tiny evergreen sprig accents at swag anchor pins */}
      {ANCHORS.map((ax, i) => (
        <g
          key={`anchor-${i}`}
          transform={`translate(${ax}, ${ANCHOR_Y})`}
          strokeLinecap="round"
        >
          <path
            d="M -5 2.4 L 0 0 L 5 2.4"
            fill="none"
            stroke="#1d4d37"
            strokeWidth="1.15"
            strokeOpacity="0.72"
          />
          <path
            d="M -3.2 4.2 L 0 0.4 L 3.2 4.2"
            fill="none"
            stroke="#317253"
            strokeWidth="0.95"
            strokeOpacity="0.68"
          />
          <circle cx="0" cy="0.6" r="1.35" fill="#d2ad57" fillOpacity="0.85" />
        </g>
      ))}

      {/* Warm glowing scalloped Christmas bulbs */}
      {BULBS.map((bulb) => (
        <g
          key={bulb.id}
          transform={`translate(${bulb.x}, ${bulb.y}) rotate(${bulb.tilt})`}
          style={
            {
              "--fl-del": `${bulb.delay}s`,
              "--fl-dur": `${bulb.duration}s`,
            } as CSSProperties
          }
        >
          {/* Soft warm radial glow */}
          <circle
            className={`${uid}-halo`}
            cx="0"
            cy="7.2"
            r="11.2"
            fill={`url(#${haloId(bulb.tone)})`}
          />

          {/* Miniature pine-green & brass socket cap */}
          <rect
            x="-1.7"
            y="-0.6"
            width="3.4"
            height="2.7"
            rx="0.7"
            fill="#1e4b36"
          />
          <rect
            x="-1.9"
            y="1.7"
            width="3.8"
            height="1"
            rx="0.4"
            fill="#b48f42"
            fillOpacity="0.9"
          />

          {/* Classic glowing Christmas bulb glass */}
          <path
            d="M 0 2.4 C 2.7 2.8 3.3 5.8 2.4 8.2 C 1.8 9.9 0.8 10.8 0 10.8 C -0.8 10.8 -1.8 9.9 -2.4 8.2 C -3.3 5.8 -2.7 2.8 0 2.4 Z"
            fill={`url(#${glassId(bulb.tone)})`}
            stroke={BULB_STROKE[bulb.tone]}
            strokeWidth="0.45"
          />

          {/* Inner incandescent filament spark */}
          <ellipse
            className={`${uid}-filament`}
            cx="0"
            cy="6.3"
            rx="1.05"
            ry="1.7"
            fill={BULB_CORE[bulb.tone]}
            fillOpacity="0.88"
          />

          {/* Crisp glass specular highlight */}
          <ellipse
            cx="-1.05"
            cy="5.1"
            rx="0.55"
            ry="1.15"
            transform="rotate(-14 -1.05 5.1)"
            fill="#ffffff"
            fillOpacity="0.78"
          />
        </g>
      ))}
    </svg>
  );
});
