import { useId } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CharacterId } from "../../store/gameStore";

export function CharacterPortrait({ character }: { character: CharacterId }) {
  const uid = useId().replace(/:/g, "");
  const ref = (name: string) => `url(#${uid}-${name})`;
  const santa = character === "santa";
  const penguin = character === "penguin";
  const bear = character === "bear";
  return (
    <svg
      className="character-portrait"
      viewBox="0 0 100 112"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${uid}-face`} cx="37%" cy="28%">
          <stop
            stopColor={
              santa
                ? "#ffe1bf"
                : bear
                  ? "#fffefa"
                  : penguin
                    ? "#526d82"
                    : "#dfae75"
            }
          />
          <stop
            offset="1"
            stopColor={
              santa
                ? "#e5a075"
                : bear
                  ? "#c9dce4"
                  : penguin
                    ? "#172c45"
                    : "#a66a42"
            }
          />
        </radialGradient>
        <linearGradient id={`${uid}-red`} x2=".8" y2="1">
          <stop stopColor="#fa6472" />
          <stop offset=".5" stopColor="#d72e43" />
          <stop offset="1" stopColor="#a81733" />
        </linearGradient>
        <linearGradient id={`${uid}-green`} x2=".8" y2="1">
          <stop stopColor="#45aa83" />
          <stop offset="1" stopColor="#116047" />
        </linearGradient>
        <linearGradient id={`${uid}-white`} x2=".8" y2="1">
          <stop stopColor="#fffefa" />
          <stop offset="1" stopColor="#cfdee8" />
        </linearGradient>
        <radialGradient id={`${uid}-blush`}>
          <stop stopColor="#f58f99" stopOpacity=".8" />
          <stop offset="1" stopColor="#f58f99" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="106" rx="33" ry="4" fill="#172d4018" />
      {character === "reindeer" && (
        <g
          fill="none"
          stroke="#805333"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M32 35 24 21 22 5M25 21 14 14 13 7M24 15 31 9M68 35 76 21 78 5M75 21 86 14 87 7M76 15 69 9" />
        </g>
      )}
      {bear && (
        <g>
          <circle cx="23" cy="36" r="12" fill={ref("white")} />
          <circle cx="77" cy="36" r="12" fill={ref("white")} />
          <circle cx="23" cy="36" r="6" fill="#d5c0c0" />
          <circle cx="77" cy="36" r="6" fill="#d5c0c0" />
        </g>
      )}
      {character === "reindeer" && (
        <g fill="#b77c4c" stroke="#8c5835" strokeWidth="1">
          <path d="M29 40Q4 23 12 49L28 55Z" />
          <path d="M71 40Q96 23 88 49L72 55Z" />
        </g>
      )}
      <ellipse
        cx="50"
        cy="89"
        rx="28"
        ry="20"
        fill={santa ? ref("red") : bear ? ref("green") : ref("face")}
      />
      <ellipse
        cx="50"
        cy="57"
        rx={penguin ? 33 : 35}
        ry={penguin ? 38 : 32}
        fill={ref("face")}
      />
      {penguin && (
        <>
          <path
            d="M50 41C34 22 18 48 24 71Q26 83 50 85Q74 83 76 71C82 48 66 22 50 41Z"
            fill={ref("white")}
          />
          <ellipse cx="50" cy="92" rx="18" ry="13" fill="#f6f2e7" />
          <path
            d="M19 80Q6 101 20 99L29 83M81 80Q94 101 80 99L71 83"
            fill="#233e54"
          />
        </>
      )}
      {santa && (
        <>
          <path
            d="M17 58Q11 88 32 92Q50 114 68 92Q89 88 83 58L73 65Q64 84 50 77Q36 84 27 65Z"
            fill={ref("white")}
          />
          <path
            d="M48 65Q34 54 25 69Q29 80 49 71Q71 80 75 69Q65 54 52 65Z"
            fill="#fffdf9"
          />
          <ellipse cx="50" cy="65" rx="9" ry="7" fill="#efaf8e" />
        </>
      )}
      {(bear || character === "reindeer") && (
        <>
          <ellipse
            cx="50"
            cy="70"
            rx="18"
            ry="13"
            fill={bear ? "#eff3ee" : "#f2d1a4"}
          />
          <path
            d="M44 77Q50 82 56 77"
            fill="none"
            stroke="#655453"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          {bear ? (
            <path
              d="M42 66Q50 62 58 66Q58 73 50 74Q42 73 42 66"
              fill="#253745"
            />
          ) : (
            <>
              <ellipse cx="50" cy="67" rx="11" ry="9" fill={ref("red")} />
              <ellipse cx="47" cy="64" rx="3" ry="2" fill="#ffd5d0" />
            </>
          )}
        </>
      )}
      <g>
        {[35, 65].map((x) => (
          <g key={x}>
            <ellipse
              cx={x}
              cy={santa ? 54 : 56}
              rx="4.1"
              ry="5.8"
              fill="#172b3a"
            />
            <ellipse
              cx={x - 1.1}
              cy={santa ? 52 : 54}
              rx="1.4"
              ry="1.7"
              fill="#ffffff"
            />
            <ellipse
              cx={x + 1.1}
              cy={santa ? 56 : 58}
              rx=".7"
              ry=".8"
              fill="#a3bdce"
            />
          </g>
        ))}
      </g>
      {penguin && (
        <>
          <path d="M42 68Q50 63 58 68L50 76Z" fill="#f2b33d" />
          <path d="m46 68 7-1-3 4Z" fill="#ffe3a2" />
        </>
      )}
      <ellipse cx="26" cy="66" rx="9" ry="6" fill={ref("blush")} />
      <ellipse cx="74" cy="66" rx="9" ry="6" fill={ref("blush")} />
      {(santa || penguin) && (
        <g>
          <path
            d={santa ? "M22 31Q39-6 69 10L84 35Z" : "M29 27Q43 3 65 16L75 32Z"}
            fill={ref("red")}
          />
          <path
            d={
              santa
                ? "M59 10Q81 3 85 25L76 25Q75 17 65 20Z"
                : "M58 16Q78 9 80 31L71 30Q70 23 63 24Z"
            }
            fill={ref("red")}
          />
          <ellipse
            cx={santa ? 83 : 78}
            cy={santa ? 28 : 33}
            rx="8"
            ry="8"
            fill={ref("white")}
          />
          <path
            d={santa ? "M21 30Q50 22 78 31" : "M29 28Q50 22 72 31"}
            fill="none"
            stroke="#fffdf6"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={santa ? "M23 28Q50 22 76 29" : "M31 26Q50 22 70 29"}
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            opacity=".7"
          />
        </g>
      )}
      {!santa && (
        <>
          <path
            d="M25 84Q50 95 76 83L77 94Q50 106 24 94Z"
            fill={bear ? ref("red") : ref("green")}
          />
          <path
            d="m59 96 12-2 5 17-14 1Z"
            fill={bear ? ref("red") : ref("green")}
          />
          <path
            d="M32 88 30 96M48 91 47 99M65 89 67 96M63 103 73 100"
            stroke="#ffedc1"
            strokeWidth="3"
            opacity=".8"
          />
        </>
      )}
      {bear && (
        <g fill="none" stroke="#e8f5e6" strokeWidth="1.4">
          <path d="M49 100V109M45 102 53 107M45 107 53 102" />
        </g>
      )}
      {santa && (
        <>
          <path
            d="M25 96Q50 103 75 96"
            fill="none"
            stroke="#57333c"
            strokeWidth="7"
          />
          <rect x="44" y="96" width="13" height="10" rx="2" fill="#edc15c" />
          <rect x="47" y="98" width="7" height="6" rx="1" fill="#7a543e" />
        </>
      )}
      {character === "reindeer" && (
        <>
          <circle cx="24" cy="27" r="4" fill="#f4cc64" />
          <circle cx="76" cy="27" r="4" fill="#f4cc64" />
          <path d="M21 27H27M73 27H79" stroke="#a67436" />
        </>
      )}
    </svg>
  );
}

export function PlayerCoins({
  cash,
  bankrupt,
}: {
  cash: number;
  bankrupt: boolean;
}) {
  const uid = `coins${useId().replace(/:/g, "")}`;
  const count = bankrupt || cash <= 0 ? 0 : Math.min(30, Math.ceil(cash / 100));
  const stacks = [
    Math.ceil(count / 3),
    Math.floor((count + 1) / 3),
    Math.floor(count / 3),
  ];
  return (
    <div
      className="player-coin-art"
      aria-hidden="true"
      data-empty={count === 0}
    >
      <svg viewBox="0 0 132 108" overflow="visible" focusable="false">
        <defs>
          <linearGradient id={`${uid}-edge`}>
            <stop stopColor="#9b580a" />
            <stop offset=".18" stopColor="#d68d17" />
            <stop offset=".4" stopColor="#ffe27a" />
            <stop offset=".65" stopColor="#e8a222" />
            <stop offset="1" stopColor="#9f5a08" />
          </linearGradient>
          <linearGradient id={`${uid}-top`} x1="0" y1="0" x2=".7" y2="1">
            <stop stopColor="#fff7b0" />
            <stop offset=".38" stopColor="#ffe472" />
            <stop offset=".7" stopColor="#f6bf36" />
            <stop offset="1" stopColor="#dc9215" />
          </linearGradient>
          <radialGradient id={`${uid}-shadow`}>
            <stop stopColor="#99520e" stopOpacity=".24" />
            <stop offset="1" stopColor="#99520e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <motion.ellipse
          cx="66"
          cy="98"
          rx="65"
          ry="10"
          fill={`url(#${uid}-shadow)`}
          animate={{ opacity: count ? 1 : 0 }}
        />
        {stacks.map((height, column) => (
          <g
            key={column}
            transform={`translate(${[31, 96, 64][column]} ${[92, 91, 98][column]})`}
          >
            <AnimatePresence>
              {Array.from({ length: height }, (_, level) => (
                <motion.g
                  key={level}
                  initial={{ y: -level * 5.5 - 16, opacity: 0, scale: 0.9 }}
                  animate={{ y: -level * 5.5, opacity: 1, scale: 1 }}
                  exit={{ y: -level * 5.5 - 14, opacity: 0, scale: 0.85 }}
                  transition={{
                    type: "spring",
                    stiffness: 280,
                    damping: 23,
                    delay: level * 0.012,
                  }}
                >
                  <path
                    d="M-20 0V5C-20 16 20 16 20 5V0Z"
                    fill={`url(#${uid}-edge)`}
                    stroke="#ac6d10"
                    strokeWidth=".6"
                  />
                  {[-15, -10, -5, 0, 5, 10, 15].map((x) => (
                    <path
                      key={x}
                      d={`M${x} 5v5`}
                      stroke="#fff1a0"
                      strokeWidth=".8"
                      opacity=".55"
                    />
                  ))}
                  <ellipse
                    rx="20"
                    ry="8"
                    fill={`url(#${uid}-top)`}
                    stroke="#fff2a4"
                    strokeWidth="1"
                  />
                  <ellipse
                    rx="16.8"
                    ry="6.2"
                    fill="none"
                    stroke="#c38b25"
                    strokeWidth=".7"
                    opacity=".7"
                  />
                  <path
                    d="m0-5 2.1 3.2 5 .5-3.6 2.2 1 3.3L0 2.4-4.5 4.2l1-3.3L-7.1-1.3l5-.5Z"
                    fill="#d39a28"
                    stroke="#fff1a6"
                    strokeWidth=".55"
                  />
                  <path
                    d="M-16-2Q-11-6-4-6"
                    stroke="#fffbd3"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    fill="none"
                    opacity=".9"
                  />
                </motion.g>
              ))}
            </AnimatePresence>
          </g>
        ))}
      </svg>
    </div>
  );
}
