import type { Tile } from "../data/vietnamBoard";
const ink = "#173e43";
const cream = "#fff0c6";
const vermilion = "#d75943";
const teal = "#298d91";
function polygon(
  ctx: CanvasRenderingContext2D,
  points: number[][],
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], index) =>
    index ? ctx.lineTo(x, y) : ctx.moveTo(x, y),
  );
  ctx.closePath();
  ctx.fill();
}
function circle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
function water(ctx: CanvasRenderingContext2D, top = 133) {
  ctx.fillStyle = teal;
  ctx.fillRect(0, top, 512, 192 - top);
  ctx.strokeStyle = "#a7d9bd";
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const x = (i * 103) % 490;
    const y = top + 10 + ((i * 17) % Math.max(12, 182 - top));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 23 + (i % 3) * 9, y);
    ctx.stroke();
  }
}
function mountain(
  ctx: CanvasRenderingContext2D,
  x: number,
  base: number,
  width: number,
  height: number,
  color: string,
  snow = false,
) {
  polygon(
    ctx,
    [
      [x - width / 2, base],
      [x - width * 0.27, base - height * 0.55],
      [x - width * 0.09, base - height * 0.67],
      [x + width * 0.05, base - height],
      [x + width * 0.2, base - height * 0.77],
      [x + width * 0.5, base],
    ],
    color,
  );
  if (snow)
    polygon(
      ctx,
      [
        [x - width * 0.09, base - height * 0.67],
        [x + width * 0.05, base - height],
        [x + width * 0.2, base - height * 0.77],
        [x + width * 0.27, base - height * 0.64],
        [x + width * 0.08, base - height * 0.77],
        [x, base - height * 0.7],
      ],
      cream,
    );
}
function palm(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  polygon(
    ctx,
    [
      [-5, 0],
      [3, -79],
      [11, -82],
      [7, 0],
    ],
    "#806348",
  );
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.translate(6, -80);
    ctx.rotate((i - 2.5) * 0.55);
    polygon(
      ctx,
      [
        [0, 0],
        [-37, -24],
        [-60, -13],
        [-27, -11],
      ],
      ink,
    );
    ctx.restore();
  }
  ctx.restore();
}
function pine(ctx: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#805d44";
  ctx.fillRect(-4, -25, 8, 28);
  polygon(
    ctx,
    [
      [-31, -15],
      [0, -84],
      [31, -15],
    ],
    ink,
  );
  polygon(
    ctx,
    [
      [-23, -40],
      [0, -94],
      [23, -40],
    ],
    "#2e6660",
  );
  ctx.restore();
}
function boat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  sails = true,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  polygon(
    ctx,
    [
      [-53, 0],
      [52, 0],
      [34, 16],
      [-31, 16],
    ],
    ink,
  );
  ctx.fillStyle = cream;
  ctx.fillRect(-43, -3, 85, 4);
  if (sails) {
    ctx.fillStyle = ink;
    ctx.fillRect(-2, -80, 4, 80);
    polygon(
      ctx,
      [
        [4, -78],
        [41, -15],
        [4, -15],
      ],
      "#edc068",
    );
    polygon(
      ctx,
      [
        [-7, -65],
        [-39, -15],
        [-7, -15],
      ],
      "#e28353",
    );
    ctx.strokeStyle = "#b76641";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(6, -25 - i * 12);
      ctx.lineTo(35 - i * 7, -25 - i * 12);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = vermilion;
    ctx.fillRect(-20, -23, 47, 21);
    polygon(
      ctx,
      [
        [-28, -23],
        [2, -41],
        [35, -23],
      ],
      cream,
    );
  }
  ctx.restore();
}
function temple(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  tiers = 2,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#d9ae66";
  ctx.fillRect(-45, -37, 90, 37);
  for (let i = 0; i < tiers; i++) {
    const w = 58 - i * 11,
      top = -43 - i * 29;
    ctx.fillStyle = "#e1bc7b";
    ctx.fillRect(-w * 0.62, top - 14, w * 1.24, 24);
    polygon(
      ctx,
      [
        [-w - 7, top + 5],
        [-w + 1, top - 7],
        [-w * 0.5, top - 11],
        [0, top - 31],
        [w * 0.5, top - 11],
        [w - 1, top - 7],
        [w + 7, top + 5],
      ],
      vermilion,
    );
    ctx.fillStyle = "#f3dba4";
    ctx.fillRect(-w - 5, top + 4, w * 2 + 10, 4);
  }
  ctx.fillStyle = ink;
  ctx.fillRect(-9, -30, 18, 30);
  ctx.fillRect(-34, -26, 10, 15);
  ctx.fillRect(24, -26, 10, 15);
  ctx.fillStyle = cream;
  ctx.fillRect(-55, 0, 110, 7);
  ctx.restore();
}
function lantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 14, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.fillRect(x - 2, y + 1, 4, 31);
  ctx.fillStyle = ink;
  ctx.fillRect(x - 8, y - 5, 16, 4);
  ctx.fillRect(x - 7, y + 35, 14, 4);
  ctx.fillStyle = "#ebc56e";
  ctx.fillRect(x - 1, y + 39, 2, 14);
}
function terrace(ctx: CanvasRenderingContext2D, colors: string[]) {
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(-20, 122 + i * 14);
    ctx.bezierCurveTo(130, 35 + i * 21, 180, 178 + i * 9, 330, 98 + i * 17);
    ctx.bezierCurveTo(425, 50 + i * 20, 470, 85 + i * 15, 532, 99 + i * 20);
    ctx.lineTo(532, 200);
    ctx.lineTo(-20, 200);
    ctx.fill();
    ctx.strokeStyle = "#f0d797";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
function tower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  width: number,
) {
  polygon(
    ctx,
    [
      [x - width / 2, y],
      [x - width / 2, y - height * 0.7],
      [x - width * 0.23, y - height * 0.7],
      [x - width * 0.23, y - height * 0.92],
      [x, y - height],
      [x + width * 0.25, y - height * 0.88],
      [x + width * 0.25, y - height * 0.61],
      [x + width / 2, y - height * 0.61],
      [x + width / 2, y],
    ],
    ink,
  );
  ctx.fillStyle = "#6bb0a3";
  ctx.fillRect(x + 2, y - height * 0.82, width * 0.18, height * 0.8);
  ctx.fillStyle = "#f6d27c";
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 3; col++)
      ctx.fillRect(
        x - width * 0.35 + col * width * 0.24,
        y - 14 - row * height * 0.075,
        3,
        4,
      );
}
/** Original miniature travel illustrations in a 512 × 192 canvas region. */
export function drawCityArtwork(
  ctx: CanvasRenderingContext2D,
  tile: Tile,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 512, 192);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 0, 0, 192);
  sky.addColorStop(0, tile.color);
  sky.addColorStop(0.62, "#f5dba7");
  sky.addColorStop(1, "#fff0c9");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 192);
  circle(ctx, 395, 47, 29, "#fff1c2");
  ctx.fillStyle = "#fff4d4";
  ctx.globalAlpha = 0.6;
  ctx.fillRect(27, 39, 74, 4);
  ctx.fillRect(50, 47, 105, 3);
  ctx.fillRect(260, 28, 65, 3);
  ctx.globalAlpha = 1;
  switch (tile.id) {
    case 1:
      water(ctx, 116);
      polygon(
        ctx,
        [
          [0, 119],
          [95, 101],
          [182, 119],
        ],
        "#5c8d6e",
      );
      palm(ctx, 60, 135, 0.95);
      palm(ctx, 467, 126, 0.8);
      boat(ctx, 215, 153, 1.2, false);
      boat(ctx, 382, 133, 0.6, false);
      break;
    case 2:
      polygon(
        ctx,
        [
          [0, 131],
          [107, 70],
          [260, 136],
          [421, 89],
          [512, 131],
          [512, 192],
          [0, 192],
        ],
        "#e4a65d",
      );
      polygon(
        ctx,
        [
          [0, 174],
          [150, 98],
          [306, 169],
          [512, 113],
          [512, 192],
          [0, 192],
        ],
        "#f3cc88",
      );
      water(ctx, 168);
      boat(ctx, 372, 163, 0.6);
      palm(ctx, 62, 164, 0.8);
      break;
    case 3:
      water(ctx, 127);
      polygon(
        ctx,
        [
          [0, 192],
          [60, 117],
          [138, 86],
          [234, 192],
        ],
        "#4b7867",
      );
      ctx.fillStyle = cream;
      ctx.fillRect(105, 55, 24, 76);
      ctx.fillStyle = vermilion;
      ctx.fillRect(100, 47, 34, 16);
      polygon(
        ctx,
        [
          [96, 47],
          [117, 25],
          [138, 47],
        ],
        ink,
      );
      boat(ctx, 355, 157, 0.8);
      palm(ctx, 470, 159, 0.8);
      break;
    case 4:
    case 25:
      water(ctx, 112);
      polygon(
        ctx,
        [
          [0, 192],
          [75, 141],
          [160, 133],
          [275, 158],
          [399, 137],
          [512, 158],
          [512, 192],
        ],
        "#eed69a",
      );
      mountain(ctx, 420, 121, 185, 70, "#6b9e79");
      palm(ctx, 75, 159, 1.15);
      palm(ctx, 439, 177, 0.8);
      temple(ctx, 251, 171, 0.67, 1);
      boat(ctx, 349, 133, 0.4);
      break;
    case 6:
      water(ctx, 126);
      mountain(ctx, 65, 154, 216, 106, "#548773");
      polygon(
        ctx,
        [
          [0, 192],
          [90, 154],
          [232, 170],
          [379, 151],
          [512, 178],
          [512, 192],
        ],
        "#eed6a5",
      );
      temple(ctx, 279, 164, 0.9, 2);
      palm(ctx, 453, 175, 0.9);
      break;
    case 7:
      water(ctx, 116);
      mountain(ctx, 410, 126, 210, 73, "#70a087");
      polygon(
        ctx,
        [
          [0, 192],
          [0, 154],
          [246, 146],
          [330, 192],
        ],
        "#dca967",
      );
      ctx.fillStyle = "#b95b43";
      ctx.fillRect(100, 74, 51, 95);
      ctx.fillRect(157, 100, 35, 69);
      polygon(
        ctx,
        [
          [92, 79],
          [125, 22],
          [159, 79],
        ],
        "#a94a39",
      );
      polygon(
        ctx,
        [
          [151, 103],
          [174, 55],
          [199, 103],
        ],
        "#c27349",
      );
      ctx.fillStyle = ink;
      ctx.fillRect(118, 131, 16, 38);
      boat(ctx, 370, 158, 0.6);
      break;
    case 9:
      mountain(ctx, 130, 148, 300, 96, "#78938a");
      mountain(ctx, 415, 153, 280, 81, "#5e8e7b");
      polygon(
        ctx,
        [
          [0, 192],
          [0, 157],
          [180, 130],
          [365, 151],
          [512, 128],
          [512, 192],
        ],
        "#6c926b",
      );
      temple(ctx, 267, 164, 0.85, 1);
      pine(ctx, 71, 181, 1.6);
      pine(ctx, 444, 174, 1.4);
      pine(ctx, 476, 181, 0.9);
      break;
    case 10:
      water(ctx, 147);
      ctx.fillStyle = "#e4b44f";
      ctx.fillRect(0, 83, 512, 63);
      for (let x = 0; x < 512; x += 65) {
        polygon(
          ctx,
          [
            [x - 10, 86],
            [x + 31, 58],
            [x + 73, 86],
          ],
          "#775a43",
        );
        ctx.fillStyle = ink;
        ctx.fillRect(x + 21, 108, 17, 39);
      }
      temple(ctx, 255, 158, 1.15, 1);
      lantern(ctx, 55, 18, vermilion);
      lantern(ctx, 133, 38, "#ee9e43");
      lantern(ctx, 382, 29, vermilion);
      lantern(ctx, 462, 12, "#ee9e43");
      break;
    case 11:
      water(ctx, 163);
      ctx.fillStyle = "#ae7955";
      ctx.fillRect(26, 127, 460, 39);
      temple(ctx, 256, 151, 1.3, 2);
      ctx.fillStyle = ink;
      ctx.fillRect(247, 133, 18, 31);
      ctx.fillStyle = "#c79a64";
      ctx.fillRect(66, 105, 84, 22);
      ctx.fillRect(362, 105, 84, 22);
      polygon(
        ctx,
        [
          [54, 106],
          [108, 82],
          [161, 106],
        ],
        vermilion,
      );
      polygon(
        ctx,
        [
          [351, 106],
          [403, 82],
          [459, 106],
        ],
        vermilion,
      );
      break;
    case 12:
      mountain(ctx, 95, 178, 260, 120, "#6c9c82");
      mountain(ctx, 405, 181, 300, 138, "#397d72");
      ctx.strokeStyle = "#f5cc72";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(25, 98);
      ctx.quadraticCurveTo(256, 178, 490, 84);
      ctx.stroke();
      ctx.strokeStyle = cream;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(25, 79);
      ctx.quadraticCurveTo(256, 159, 490, 65);
      ctx.stroke();
      for (const x of [151, 354]) {
        ctx.fillStyle = "#cfbea0";
        ctx.beginPath();
        ctx.ellipse(x, 161, 29, 49, -0.2, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.roundRect(x - 28 + i * 15, 97 - (i % 2) * 9, 12, 69, 6);
          ctx.fill();
        }
      }
      break;
    case 14:
      ctx.fillStyle = "#376f61";
      ctx.fillRect(0, 0, 512, 192);
      polygon(
        ctx,
        [
          [97, 192],
          [103, 68],
          [156, 24],
          [324, 17],
          [397, 63],
          [432, 192],
        ],
        "#88b18b",
      );
      polygon(
        ctx,
        [
          [151, 192],
          [160, 73],
          [200, 45],
          [298, 43],
          [349, 80],
          [370, 192],
        ],
        "#e9db9e",
      );
      polygon(
        ctx,
        [
          [230, 192],
          [239, 104],
          [277, 75],
          [315, 104],
          [325, 192],
        ],
        "#c8ca98",
      );
      polygon(
        ctx,
        [
          [170, 192],
          [246, 110],
          [287, 117],
          [335, 192],
        ],
        teal,
      );
      boat(ctx, 260, 168, 0.5, false);
      break;
    case 15:
      water(ctx, 133);
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = i % 2 ? "#7d9e9a" : "#a3b3a3";
        ctx.fillRect(i * 66, 90 - (i % 3) * 15, 35, 45 + (i % 3) * 15);
      }
      ctx.strokeStyle = "#f2bd58";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(-10, 138);
      ctx.lineTo(522, 138);
      ctx.stroke();
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(23, 133);
      ctx.bezierCurveTo(100, 0, 147, 185, 232, 79);
      ctx.bezierCurveTo(275, 35, 330, 140, 389, 92);
      ctx.lineTo(428, 70);
      ctx.stroke();
      polygon(
        ctx,
        [
          [410, 74],
          [443, 51],
          [478, 62],
          [467, 79],
          [432, 90],
        ],
        "#f5c965",
      );
      circle(ctx, 454, 64, 4, ink);
      polygon(
        ctx,
        [
          [435, 52],
          [440, 30],
          [451, 49],
          [458, 34],
          [464, 58],
        ],
        "#e9ab48",
      );
      break;
    case 17:
    case 19:
      water(ctx, 115);
      for (let i = 0; i < 5; i++)
        mountain(
          ctx,
          i * 125 - 15,
          145 - (i % 2) * 12,
          100 + (i % 2) * 24,
          83 + (i % 3) * 21,
          i % 2 ? "#3c786c" : "#659784",
        );
      boat(ctx, 267, 164, tile.id === 19 ? 1 : 0.65);
      if (tile.id === 17) temple(ctx, 424, 150, 0.53, 2);
      break;
    case 18:
      water(ctx, 146);
      ctx.fillStyle = "#d9ae6c";
      ctx.fillRect(93, 102, 269, 49);
      polygon(
        ctx,
        [
          [76, 103],
          [146, 55],
          [220, 103],
        ],
        vermilion,
      );
      polygon(
        ctx,
        [
          [228, 103],
          [295, 55],
          [377, 103],
        ],
        vermilion,
      );
      temple(ctx, 227, 147, 0.8, 1);
      boat(ctx, 418, 165, 0.7, false);
      break;
    case 21:
    case 22:
    case 23:
      mountain(ctx, 83, 142, 260, 121, "#4e7b78", tile.id === 23);
      mountain(ctx, 369, 139, 330, 139, "#38676c", tile.id === 23);
      terrace(
        ctx,
        tile.id === 21
          ? ["#65955f", "#93b770", "#c2cf83"]
          : ["#c2ac57", "#83a078", "#e5c778"],
      );
      if (tile.id === 21) {
        pine(ctx, 444, 159, 1.1);
        for (let i = 0; i < 19; i++)
          circle(ctx, (i * 77) % 505, 156 + (i % 4) * 10, 3, cream);
      } else temple(ctx, 409, 151, 0.42, 1);
      break;
    case 29:
    case 30:
      water(ctx, 161);
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 ? "#6e9992" : "#9cb1a2";
        ctx.fillRect(i * 58, 100 - (i % 3) * 17, 36, 61 + (i % 3) * 17);
      }
      tower(
        ctx,
        tile.id === 30 ? 294 : 352,
        162,
        tile.id === 30 ? 151 : 113,
        tile.id === 30 ? 67 : 53,
      );
      tower(ctx, 167, 161, 93, 51);
      ctx.strokeStyle = "#f1c66d";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 161);
      ctx.quadraticCurveTo(230, 109, 512, 161);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 64, 161);
        ctx.lineTo(230, 130);
        ctx.stroke();
      }
      break;
    case 31:
      mountain(ctx, 70, 118, 250, 57, "#8da58a");
      mountain(ctx, 440, 122, 280, 62, "#6d9984");
      water(ctx, 114);
      ctx.fillStyle = "#d6c88c";
      ctx.beginPath();
      ctx.ellipse(262, 170, 99, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e3ca8e";
      ctx.fillRect(227, 111, 70, 55);
      ctx.fillRect(234, 78, 56, 35);
      polygon(
        ctx,
        [
          [220, 116],
          [239, 98],
          [283, 98],
          [304, 116],
        ],
        "#71644b",
      );
      polygon(
        ctx,
        [
          [227, 81],
          [261, 56],
          [297, 81],
        ],
        "#71644b",
      );
      ctx.fillStyle = ink;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.roundRect(235 + i * 20, 133, 13, 31, [7, 7, 0, 0]);
        ctx.fill();
      }
      ctx.fillRect(252, 88, 15, 16);
      polygon(
        ctx,
        [
          [0, 192],
          [0, 110],
          [40, 138],
          [72, 192],
        ],
        ink,
      );
      break;
    default:
      mountain(ctx, 145, 167, 340, 117, "#578b77");
      water(ctx, 146);
      boat(ctx, 356, 166, 0.9);
  }
  ctx.restore();
}
