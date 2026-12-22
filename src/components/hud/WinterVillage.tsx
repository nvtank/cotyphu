import { memo } from "react";
import { useId } from "react";

/** Original layered winter illustration. All artwork is local procedural geometry. */
export const WinterVillage = memo(function WinterVillage() {
  const prefix = `winter${useId().replace(/:/g, "")}`;
  const id = (name: string) => `${prefix}-${name}`;
  const paint = (name: string) => `url(#${id(name)})`;
  const stars = Array.from({ length: 96 }, (_, index) => ({
    x: (index * 283 + 31) % 1440,
    y: (index * 113 + 17) % 450,
    r: index % 11 === 0 ? 1.8 : index % 3 === 0 ? 1 : 0.65,
    opacity: 0.2 + (index % 5) * 0.11,
  }));
  const distantPines = Array.from({ length: 57 }, (_, index) => ({
    x: index * 29 - 40,
    y: 538 + Math.sin(index * 0.66) * 19,
    scale: 0.4 + (index % 5) * 0.075,
  }));
  const village = [
    { x: 85, y: 515, scale: 0.76, flip: 1 },
    { x: 195, y: 516, scale: 0.56, flip: -1 },
    { x: 278, y: 531, scale: 0.78, flip: 1 },
    { x: 389, y: 515, scale: 0.59, flip: -1 },
    { x: 950, y: 518, scale: 0.66, flip: 1 },
    { x: 1065, y: 533, scale: 0.84, flip: -1 },
    { x: 1208, y: 510, scale: 0.64, flip: 1 },
    { x: 1325, y: 526, scale: 0.8, flip: -1 },
  ];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      <defs>
        <linearGradient id={id("sky")} x1="0" y1="0" x2="0.14" y2="1">
          <stop stopColor="#07182c" />
          <stop offset=".45" stopColor="#12334a" />
          <stop offset=".8" stopColor="#3c667b" />
          <stop offset="1" stopColor="#90b4c2" />
        </linearGradient>
        <radialGradient id={id("horizon")} cx="50%" cy="58%" rx="65%" ry="48%">
          <stop stopColor="#a1c3c5" stopOpacity=".28" />
          <stop offset=".6" stopColor="#5d9baf" stopOpacity=".07" />
          <stop offset="1" stopColor="#07182c" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("moonhalo")}>
          <stop stopColor="#ffedb8" stopOpacity=".18" />
          <stop offset=".3" stopColor="#f3d69a" stopOpacity=".08" />
          <stop offset="1" stopColor="#ffedb8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("moon")} cx="35%" cy="30%">
          <stop stopColor="#fff9d8" />
          <stop offset=".75" stopColor="#f7e9bc" />
          <stop offset="1" stopColor="#dccd9e" />
        </radialGradient>
        <linearGradient id={id("mountain")} x2="0" y2="1">
          <stop stopColor="#47718a" />
          <stop offset="1" stopColor="#33556d" />
        </linearGradient>
        <linearGradient id={id("snow")} x2=".2" y2="1">
          <stop stopColor="#aac8d4" />
          <stop offset=".48" stopColor="#759db7" />
          <stop offset="1" stopColor="#3c698c" />
        </linearGradient>
        <linearGradient id={id("frontsnow")} x2=".3" y2="1">
          <stop stopColor="#8cbed0" />
          <stop offset=".6" stopColor="#557f9f" />
          <stop offset="1" stopColor="#345370" />
        </linearGradient>
        <linearGradient id={id("pine")} x1="0" y1="0" x2="1" y2=".4">
          <stop stopColor="#0b2f38" />
          <stop offset="1" stopColor="#08232e" />
        </linearGradient>
        <radialGradient id={id("lamplight")}>
          <stop stopColor="#ffdb82" stopOpacity=".55" />
          <stop offset=".25" stopColor="#ffd689" stopOpacity=".15" />
          <stop offset="1" stopColor="#ffc86e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("edgefade")}>
          <stop stopColor="#061728" stopOpacity=".55" />
          <stop offset=".17" stopColor="#061728" stopOpacity="0" />
          <stop offset=".83" stopColor="#061728" stopOpacity="0" />
          <stop offset="1" stopColor="#061728" stopOpacity=".6" />
        </linearGradient>
        <symbol id={id("pine-tree")} viewBox="-40 0 80 150" overflow="visible">
          <path d="M-4 117H4V151H-4Z" fill="#17363d" />
          <path
            d="M0 0 22 45 12 42 31 80 20 76 40 120Q0 137-40 120L-20 76-31 80-12 42-22 45Z"
            fill={paint("pine")}
          />
          <path
            d="M0 1 13 30 2 27-12 31ZM-17 48-11 37Q0 44 12 37L20 54Q0 61-17 48ZM-28 85-20 72Q0 83 21 72L29 90Q2 100-28 85ZM-36 118-29 106Q0 119 30 106L37 122Q0 135-36 118Z"
            fill="#abc7ce"
            opacity=".86"
          />
          <path
            d="M0 3 5 20 13 30 2 27ZM0 48 20 54Q10 61 0 59ZM0 89 29 90Q13 99 0 98ZM0 124 37 122Q14 134 0 132Z"
            fill="#e1edf0"
            opacity=".45"
          />
        </symbol>
        <symbol id={id("cabin")} viewBox="0 0 120 100" overflow="visible">
          <ellipse
            cx="61"
            cy="95"
            rx="72"
            ry="8"
            fill="#21465c"
            opacity=".25"
          />
          <path d="M10 44 58 7 110 43V94H10Z" fill="#5b5b60" />
          <path d="M58 9 110 43V94H60Z" fill="#424b56" />
          <path
            d="M12 57H108M12 68H108M12 79H108M12 89H108"
            stroke="#9b8b77"
            opacity=".23"
            strokeWidth="2"
          />
          <path d="M78 3H88V28H78Z" fill="#536275" />
          <path d="M76 3Q82 0 91 3V8H76Z" fill="#bfd4df" />
          <path d="M0 44 58 0 120 44 114 52 58 15 6 52Z" fill="#c2d8e3" />
          <path d="M0 44 58 0 120 44 112 45 58 10 8 47Z" fill="#e4eced" />
          <path
            d="M12 48 58 17 110 48"
            fill="none"
            stroke="#e2be7c"
            strokeWidth="1.6"
            opacity=".85"
          />
          <rect x="26" y="57" width="20" height="24" rx="2" fill="#f4c779" />
          <rect x="75" y="56" width="18" height="21" rx="2" fill="#f4c779" />
          <path
            d="M36 57V81M26 69H46M84 56V77M75 67H93"
            stroke="#806b56"
            strokeWidth="2"
          />
          <path d="M52 64H67V95H52Z" fill="#364752" />
          <path d="M55 67H64V83H55Z" fill="#d9a75f" />
          <path
            d="M20 83H49M69 79H99"
            stroke="#d7e4e7"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M6 94Q57 90 115 94"
            stroke="#c0d6e0"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </symbol>
      </defs>
      <path fill={paint("sky")} d="M0 0H1440V900H0Z" />
      <path fill={paint("horizon")} d="M0 0H1440V900H0Z" />
      {stars.map((star, index) => (
        <circle
          key={index}
          cx={star.x}
          cy={star.y}
          r={star.r}
          fill="#dae9e5"
          opacity={star.opacity}
        />
      ))}
      <g transform="translate(-62,51)">
        <circle cx="225" cy="171" r="150" fill={paint("moonhalo")} />
        <circle cx="225" cy="171" r="34" fill={paint("moon")} />
        <path
          d="M207 151Q197 169 210 187"
          fill="none"
          stroke="#fffcdf"
          strokeWidth="2"
          opacity=".45"
        />
        <circle cx="235" cy="158" r="5" fill="#b6aa89" opacity=".12" />
        <circle cx="215" cy="183" r="8" fill="#b6aa89" opacity=".1" />
      </g>
      <path
        d="M0 439 114 329 181 378 292 273 411 402 519 330 653 443 808 326 931 424 1059 286 1179 385 1322 301 1440 406V650H0Z"
        fill="#45677f"
        opacity=".65"
      />
      <path
        d="M0 486 142 384 230 435 361 346 490 467 647 366 780 466 918 374 1042 455 1187 346 1301 438 1440 359V647H0Z"
        fill={paint("mountain")}
      />
      <path
        d="m89 422 53-38 43 25-30-5-12-10-17 17Zm223-43 49-33 48 45-34-17-15-17-20 16Zm282 30 53-43 43 32-27-8-15-13-22 21Zm283 1 41-36 48 32-30-11-18-10-12 13Zm270-26 40-38 47 38-31-15-16-12-14 16Zm239 2 54-27v22l-26-8Z"
        fill="#9ab9c9"
        opacity=".48"
      />
      <path
        d="M0 525Q124 458 255 502T514 492Q659 455 818 505T1090 491Q1274 450 1440 500V674H0Z"
        fill="#426c7c"
        opacity=".65"
      />
      <g opacity=".7">
        {distantPines.map((tree, index) => (
          <use
            key={index}
            href={`#${id("pine-tree")}`}
            x={tree.x}
            y={tree.y - tree.scale * 150}
            width={tree.scale * 80}
            height={tree.scale * 150}
          />
        ))}
      </g>
      <path
        d="M0 561Q199 525 384 550T734 555Q934 515 1111 550T1440 531V900H0Z"
        fill={paint("snow")}
      />
      {village.map((house, index) => (
        <g
          key={index}
          transform={`translate(${house.x} ${house.y}) scale(${house.flip * house.scale} ${house.scale})`}
        >
          <ellipse
            cx="60"
            cy="93"
            rx="87"
            ry="24"
            fill={paint("lamplight")}
            opacity=".5"
          />
          <use href={`#${id("cabin")}`} width="120" height="100" />
          <ellipse
            cx="35"
            cy="69"
            rx="25"
            ry="29"
            fill={paint("lamplight")}
            opacity=".45"
          />
        </g>
      ))}
      <g opacity=".8">
        <use
          href={`#${id("pine-tree")}`}
          x="420"
          y="473"
          width="39"
          height="74"
        />
        <use
          href={`#${id("pine-tree")}`}
          x="884"
          y="472"
          width="43"
          height="81"
        />
        <use
          href={`#${id("pine-tree")}`}
          x="1137"
          y="484"
          width="39"
          height="74"
        />
        <use
          href={`#${id("pine-tree")}`}
          x="151"
          y="475"
          width="48"
          height="90"
        />
      </g>
      <path
        d="M0 625Q240 571 444 605T807 607Q1130 566 1440 615V900H0Z"
        fill="#a9c6d4"
        opacity=".48"
      />
      <path
        d="M0 682Q187 630 405 668T816 661Q1147 610 1440 678V900H0Z"
        fill={paint("frontsnow")}
      />
      <path
        d="M0 682Q187 630 405 668T816 661Q1147 610 1440 678"
        fill="none"
        stroke="#d4e4e9"
        strokeWidth="2"
        opacity=".36"
      />
      <path
        d="M1440 760Q1127 701 899 758T390 756Q143 722 0 777V900H1440Z"
        fill="#4c7997"
        opacity=".5"
      />
      <path
        d="M0 841Q223 776 441 818T862 811Q1188 748 1440 818V900H0Z"
        fill="#3f6484"
        opacity=".4"
      />
      <g opacity=".9">
        <use
          href={`#${id("pine-tree")}`}
          x="-94"
          y="230"
          width="195"
          height="366"
        />
        <use
          href={`#${id("pine-tree")}`}
          x="-40"
          y="419"
          width="146"
          height="274"
        />
        <use
          href={`#${id("pine-tree")}`}
          x="1351"
          y="238"
          width="189"
          height="355"
        />
        <use
          href={`#${id("pine-tree")}`}
          x="1371"
          y="456"
          width="144"
          height="270"
        />
      </g>
      <g fill="#e5b86c">
        {[
          [29, 331],
          [5, 379],
          [44, 405],
          [12, 450],
          [65, 479],
          [21, 539],
          [72, 580],
          [1416, 332],
          [1394, 390],
          [1430, 434],
          [1382, 476],
          [1421, 526],
          [1409, 602],
        ].map(([x, y], index) => (
          <g key={index}>
            <circle
              cx={x}
              cy={y}
              r="18"
              fill={paint("lamplight")}
              opacity=".75"
            />
            <circle
              cx={x}
              cy={y}
              r={index % 3 === 0 ? 3 : 2}
              fill={index % 4 === 0 ? "#d67066" : "#f4d38d"}
            />
          </g>
        ))}
      </g>
      <path fill={paint("edgefade")} d="M0 0H1440V900H0Z" />
      <g fill="#e3eff1" opacity=".35">
        {Array.from({ length: 39 }, (_, index) => (
          <circle
            key={index}
            cx={(index * 317 + 81) % 1440}
            cy={(index * 173 + 121) % 900}
            r={index % 5 === 0 ? 2.1 : 1}
          />
        ))}
      </g>
    </svg>
  );
});
