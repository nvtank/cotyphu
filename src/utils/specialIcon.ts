function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  points: readonly [number, number][],
  fill: string,
  stroke?: string,
  lineWidth = 0,
): void {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
  fill: string,
  stroke?: string,
  lineWidth = 0,
): void {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 0,
): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/** Bold gold arrow for "start" (sits on dark background). */
function drawStartArrow(ctx: CanvasRenderingContext2D): void {
  // Lower beveled shadow half
  drawPolygon(
    ctx,
    [
      [16, 58],
      [82, 58],
      [82, 26],
      [148, 80],
      [82, 134],
      [82, 102],
      [16, 102],
      [30, 80],
    ],
    "#e8a61e",
    "#fff4be",
    5,
  );

  // Bright gold upper facet for crisp 3D glint on dark tiles
  drawPolygon(
    ctx,
    [
      [19, 60],
      [84, 60],
      [84, 30],
      [144, 80],
      [33, 80],
    ],
    "#ffe066",
  );

  // Specular streak across shaft & tip
  drawPolygon(
    ctx,
    [
      [36, 67],
      [94, 67],
      [94, 48],
      [126, 75],
      [32, 75],
    ],
    "#fff6c4",
  );

  // Festive gold sparkles
  drawStar(ctx, 40, 32, 4, 15, 5, "#fff5b8");
  drawStar(ctx, 128, 126, 4, 12, 4, "#ffe066");
}

/** Crystalline ice castle for "jail" (sits on dark background). */
function drawIceCastle(ctx: CanvasRenderingContext2D): void {
  // Snowy ice ground mound base
  roundedRectPath(ctx, 14, 132, 132, 16, 8);
  ctx.fillStyle = "#e8fbff";
  ctx.fill();

  // Connecting curtain wall
  ctx.fillStyle = "#9fe7ff";
  ctx.fillRect(42, 86, 76, 48);
  ctx.fillStyle = "#6cccf2";
  ctx.fillRect(80, 86, 38, 48);

  // Left & right flanking towers
  const sideTowers: readonly [number, number][] = [
    [22, 62],
    [106, 62],
  ];
  for (const [tx, ty] of sideTowers) {
    ctx.fillStyle = "#dcf9ff";
    ctx.fillRect(tx, ty, 32, 72);
    ctx.fillStyle = "#7ad5f7";
    ctx.fillRect(tx + 16, ty, 16, 72);

    // Pointed crystalline ice spire
    drawPolygon(
      ctx,
      [
        [tx - 4, ty + 2],
        [tx + 16, ty - 34],
        [tx + 36, ty + 2],
      ],
      "#eefcff",
    );
    drawPolygon(
      ctx,
      [
        [tx + 16, ty - 34],
        [tx + 36, ty + 2],
        [tx + 16, ty + 2],
      ],
      "#69c8f0",
    );

    // Tall frosty window slit
    roundedRectPath(ctx, tx + 11, ty + 18, 10, 22, 5);
    ctx.fillStyle = "#154d73";
    ctx.fill();
  }

  // Tall central keep & grand spire
  ctx.fillStyle = "#eefcff";
  ctx.fillRect(54, 48, 52, 86);
  ctx.fillStyle = "#89dcfb";
  ctx.fillRect(80, 48, 26, 86);

  drawPolygon(
    ctx,
    [
      [48, 50],
      [80, 12],
      [112, 50],
    ],
    "#ffffff",
  );
  drawPolygon(
    ctx,
    [
      [80, 12],
      [112, 50],
      [80, 50],
    ],
    "#74cff5",
  );

  // Upper central crystal diamond window
  drawPolygon(
    ctx,
    [
      [80, 58],
      [90, 72],
      [80, 86],
      [70, 72],
    ],
    "#154d73",
  );

  // Arched ice prison gate with frosty bars
  ctx.beginPath();
  ctx.moveTo(64, 134);
  ctx.lineTo(64, 110);
  ctx.arc(80, 110, 16, Math.PI, 0);
  ctx.lineTo(96, 134);
  ctx.closePath();
  ctx.fillStyle = "#103c5c";
  ctx.fill();

  ctx.strokeStyle = "#bdf2ff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(74, 96);
  ctx.lineTo(74, 134);
  ctx.moveTo(86, 96);
  ctx.lineTo(86, 134);
  ctx.stroke();

  // Bright frost sparkle near top spire
  drawStar(ctx, 118, 22, 4, 11, 4, "#ffffff");
}

/** Decorated Christmas tree for "festival" (sits on dark background). */
function drawFestivalTree(ctx: CanvasRenderingContext2D): void {
  // Warm trunk
  roundedRectPath(ctx, 67, 122, 26, 26, 5);
  ctx.fillStyle = "#c47b40";
  ctx.fill();
  ctx.fillStyle = "#e09a5c";
  ctx.fillRect(71, 124, 9, 22);

  // Three lush tiered pine silhouettes with bright snow-frosted edge
  const tiers: readonly { topY: number; baseY: number; halfW: number }[] = [
    { topY: 74, baseY: 128, halfW: 60 },
    { topY: 48, baseY: 98, halfW: 48 },
    { topY: 26, baseY: 70, halfW: 36 },
  ];

  for (const tier of tiers) {
    drawPolygon(
      ctx,
      [
        [80, tier.topY],
        [80 + tier.halfW, tier.baseY],
        [80 - tier.halfW, tier.baseY],
      ],
      "#24b364",
      "#e9fff2",
      4,
    );
    // Shaded right half for crisp depth
    drawPolygon(
      ctx,
      [
        [80, tier.topY + 4],
        [80 + tier.halfW - 4, tier.baseY - 2],
        [80, tier.baseY - 2],
      ],
      "#188f4d",
    );
  }

  // Sweeping gold garlands
  ctx.strokeStyle = "#ffe066";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(54, 62);
  ctx.quadraticCurveTo(80, 74, 106, 62);
  ctx.moveTo(40, 92);
  ctx.quadraticCurveTo(80, 108, 120, 92);
  ctx.stroke();

  // Chunky bright ornaments legible at 25px
  drawCircle(ctx, 66, 58, 8, "#ff4757", "#fff2f4", 2);
  drawCircle(ctx, 94, 64, 7.5, "#70e4ff", "#ffffff", 2);
  drawCircle(ctx, 56, 90, 8.5, "#ffe066", "#fff9db", 2);
  drawCircle(ctx, 84, 86, 8.5, "#ff4757", "#fff2f4", 2);
  drawCircle(ctx, 106, 94, 8, "#ffe066", "#fff9db", 2);
  drawCircle(ctx, 44, 118, 8.5, "#70e4ff", "#ffffff", 2);
  drawCircle(ctx, 74, 116, 9, "#ff4757", "#fff2f4", 2);
  drawCircle(ctx, 112, 118, 8.5, "#ffe066", "#fff9db", 2);

  // Glowing 5-point gold topper star
  drawStar(ctx, 80, 24, 5, 20, 9, "#ffe261", "#fff9d6", 3);
}

/** Bold antlered reindeer head for "express" (sits on dark background). */
function drawExpressReindeer(ctx: CanvasRenderingContext2D): void {
  // Large bold cream-gold antlers sweeping wide
  ctx.strokeStyle = "#ffdf9e";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const dir of [-1, 1] as const) {
    ctx.beginPath();
    // Main antler beam
    ctx.moveTo(80 + dir * 20, 62);
    ctx.quadraticCurveTo(80 + dir * 48, 48, 80 + dir * 56, 16);
    // Upper inner tine
    ctx.moveTo(80 + dir * 40, 42);
    ctx.lineTo(80 + dir * 32, 20);
    // Outer side tine
    ctx.moveTo(80 + dir * 47, 36);
    ctx.lineTo(80 + dir * 66, 36);
    ctx.stroke();
  }

  // Perky ears
  for (const dir of [-1, 1] as const) {
    ctx.save();
    ctx.translate(80 + dir * 44, 74);
    ctx.rotate(dir * 0.35);
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#de9552";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe5c2";
    ctx.fill();
    ctx.restore();
  }

  // Festive red collar & gold jingle bell at neck
  roundedRectPath(ctx, 48, 128, 64, 16, 8);
  ctx.fillStyle = "#e63946";
  ctx.fill();
  drawCircle(ctx, 80, 142, 10, "#ffe066", "#b8760e", 2.5);

  // Warm bright caramel reindeer head
  ctx.beginPath();
  ctx.ellipse(80, 92, 38, 40, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#de9552";
  ctx.fill();

  // Forehead highlight
  ctx.beginPath();
  ctx.ellipse(76, 74, 22, 16, -0.15, 0, Math.PI * 2);
  ctx.fillStyle = "#f0ae6e";
  ctx.fill();

  // Light cream muzzle
  ctx.beginPath();
  ctx.ellipse(80, 110, 30, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffebd1";
  ctx.fill();

  // Cheerful dark eyes with bright catchlights
  for (const dir of [-1, 1] as const) {
    drawCircle(ctx, 80 + dir * 18, 84, 7, "#1a2a2e");
    drawCircle(ctx, 80 + dir * 18 - 2, 81.5, 2.5, "#ffffff");
  }

  // Iconic glowing red nose
  drawCircle(ctx, 80, 104, 14, "#ff3344", "#fff0f2", 2.5);
  drawCircle(ctx, 75, 99, 4.5, "#ffb3ba");
}

/** Red gift box with gold ribbon & bow for "gift" (sits on cream background). */
function drawGiftBox(ctx: CanvasRenderingContext2D): void {
  const outline = "#7a1220";

  // Gold ribbon bow loops on top
  for (const dir of [-1, 1] as const) {
    ctx.save();
    ctx.translate(80 + dir * 24, 30);
    ctx.rotate(dir * 0.42);
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f5be2e";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#995f08";
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#c47d0e";
    ctx.fill();
    ctx.restore();
  }

  // Main red gift box body
  roundedRectPath(ctx, 26, 66, 108, 78, 10);
  ctx.fillStyle = "#d42638";
  ctx.fill();
  // Shaded right face
  ctx.fillStyle = "#ab1b2b";
  ctx.fillRect(88, 68, 44, 74);
  roundedRectPath(ctx, 26, 66, 108, 78, 10);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Horizontal gold ribbon band on box
  ctx.fillStyle = "#f5be2e";
  ctx.fillRect(28, 96, 104, 20);
  ctx.fillStyle = "#ffe57a";
  ctx.fillRect(28, 99, 104, 6);
  ctx.strokeStyle = "#995f08";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(28, 96, 104, 20);

  // Overhanging red gift lid
  roundedRectPath(ctx, 18, 44, 124, 28, 8);
  ctx.fillStyle = "#eb3446";
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Vertical gold ribbon spanning lid & body
  ctx.fillStyle = "#f5be2e";
  ctx.fillRect(68, 45, 24, 98);
  ctx.fillStyle = "#ffe57a";
  ctx.fillRect(73, 45, 7, 98);
  ctx.strokeStyle = "#995f08";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(68, 45, 24, 98);

  // Center bow knot
  drawCircle(ctx, 80, 42, 12, "#ffd64d", "#995f08", 4.5);
}

/** Bold segmented fortune wheel for "chance" (sits on cream background). */
function drawFortuneWheel(ctx: CanvasRenderingContext2D): void {
  const cx = 80;
  const cy = 88;
  const outerR = 60;
  const innerR = 50;

  // Outer dark teal rim shadow + gold bezel
  drawCircle(ctx, cx, cy, outerR, "#f0b629", "#173e43", 6);

  // 8 bold festive wheel slices
  const sliceColors = [
    "#d93243",
    "#ffd452",
    "#1b8a5a",
    "#1f7ea8",
    "#d93243",
    "#ffd452",
    "#1b8a5a",
    "#1f7ea8",
  ];

  const sliceAngle = (Math.PI * 2) / sliceColors.length;
  for (let i = 0; i < sliceColors.length; i++) {
    const startA = i * sliceAngle - Math.PI / 2;
    const endA = startA + sliceAngle;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, innerR, startA, endA);
    ctx.closePath();
    ctx.fillStyle = sliceColors[i];
    ctx.fill();
    ctx.strokeStyle = "#173e43";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Rim pegs around gold bezel
  for (let i = 0; i < 8; i++) {
    const a = i * sliceAngle - Math.PI / 2;
    const px = cx + Math.cos(a) * (outerR - 4.5);
    const py = cy + Math.sin(a) * (outerR - 4.5);
    drawCircle(ctx, px, py, 3.8, "#fff7d6", "#173e43", 1.5);
  }

  // Bold center hub
  drawCircle(ctx, cx, cy, 16, "#173e43");
  drawCircle(ctx, cx, cy, 9.5, "#ffe066");

  // Prominent crimson pointer triangle at top
  drawPolygon(
    ctx,
    [
      [62, 12],
      [98, 12],
      [80, 42],
    ],
    "#e02f40",
    "#173e43",
    5,
  );
  drawCircle(ctx, 80, 21, 4.5, "#ffe066");
}

/** Crisp 6-pointed cyan snowflake for "blizzard" (sits on cream background). */
function drawCyanSnowflake(ctx: CanvasRenderingContext2D): void {
  const cx = 80;
  const cy = 80;

  const traceArms = () => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);

      // Main ray
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + cos * 64, cy + sin * 64);

      // Bold single V-chevron branch on each arm for 25px legibility
      const bx = cx + cos * 38;
      const by = cy + sin * 38;
      for (const side of [-1, 1] as const) {
        const ba = a + side * 0.82;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ba) * 23, by + Math.sin(ba) * 23);
      }
    }
  };

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Deep cerulean contour pass for crisp edge on cream background
  traceArms();
  ctx.strokeStyle = "#095e85";
  ctx.lineWidth = 17;
  ctx.stroke();

  // Rich bright cyan body pass
  traceArms();
  ctx.strokeStyle = "#18aee0";
  ctx.lineWidth = 10;
  ctx.stroke();

  // Frosted inner glint pass
  traceArms();
  ctx.strokeStyle = "#a8efff";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Six crisp tip crystals
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    drawCircle(
      ctx,
      cx + Math.cos(a) * 64,
      cy + Math.sin(a) * 64,
      6.5,
      "#43c8f5",
      "#095e85",
      3,
    );
  }

  // Hexagonal icy jewel core
  const hex: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    hex.push([cx + Math.cos(a) * 20, cy + Math.sin(a) * 20]);
  }
  drawPolygon(ctx, hex, "#18aee0", "#095e85", 4.5);
  drawStar(ctx, cx, cy, 6, 11, 5.5, "#dcf8ff");
}

/** Gold coin bag with stacked coins for "tax" (sits on cream background). */
function drawGoldCoinBag(ctx: CanvasRenderingContext2D): void {
  const outline = "#6b4108";

  // Ruffled bag top crown
  drawPolygon(
    ctx,
    [
      [48, 20],
      [63, 28],
      [74, 16],
      [86, 28],
      [100, 20],
      [90, 50],
      [58, 50],
    ],
    "#f2bd34",
    outline,
    5,
  );

  // Plump rounded golden sack body
  ctx.beginPath();
  ctx.moveTo(56, 52);
  ctx.bezierCurveTo(22, 68, 16, 128, 44, 140);
  ctx.lineTo(104, 140);
  ctx.bezierCurveTo(132, 128, 126, 68, 92, 52);
  ctx.closePath();
  ctx.fillStyle = "#e8aa20";
  ctx.fill();

  // Warm upper-left sheen on sack
  ctx.beginPath();
  ctx.ellipse(54, 88, 16, 28, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd966";
  ctx.fill();

  // Crisp sack contour
  ctx.beginPath();
  ctx.moveTo(56, 52);
  ctx.bezierCurveTo(22, 68, 16, 128, 44, 140);
  ctx.lineTo(104, 140);
  ctx.bezierCurveTo(132, 128, 126, 68, 92, 52);
  ctx.closePath();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Festive crimson ribbon tie around the bag neck
  roundedRectPath(ctx, 50, 46, 48, 13, 6);
  ctx.fillStyle = "#d62839";
  ctx.fill();
  ctx.strokeStyle = "#7a1220";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Emblematic gold coin medallion on the sack front (pictorial, no text)
  drawCircle(ctx, 71, 102, 22, "#ffd859", outline, 4.5);
  drawCircle(ctx, 71, 102, 14, "#e6a319", "#9c620a", 2.5);
  drawStar(ctx, 71, 102, 4, 10, 4, "#fff4bd");

  // Gleaming stack of 3 gold coins beside the bag
  const coinYs = [134, 121, 108];
  for (const cy of coinYs) {
    // Coin rim side thickness
    ctx.beginPath();
    ctx.ellipse(119, cy + 5, 22, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#c47e10";
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Bright coin top face
    ctx.beginPath();
    ctx.ellipse(119, cy, 22, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe066";
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
}

export function drawSpecialIcon(
  ctx: CanvasRenderingContext2D,
  type: string,
): void {
  ctx.save();
  try {
    switch (type) {
      case "start":
        drawStartArrow(ctx);
        break;
      case "jail":
        drawIceCastle(ctx);
        break;
      case "festival":
        drawFestivalTree(ctx);
        break;
      case "express":
        drawExpressReindeer(ctx);
        break;
      case "gift":
        drawGiftBox(ctx);
        break;
      case "chance":
        drawFortuneWheel(ctx);
        break;
      case "blizzard":
        drawCyanSnowflake(ctx);
        break;
      case "tax":
        drawGoldCoinBag(ctx);
        break;
      default:
        break;
    }
  } finally {
    ctx.restore();
  }
}
