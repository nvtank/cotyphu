import geography from "../data/vietnamGeography.json";

// Natural Earth 1:10m Admin 0, Rivers and Populated Places (public domain).
// The local paths store longitude,latitude in degrees, simplified to texture resolution.
// https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/
// Stretch the north-south axis to counter the overview camera's foreshortening.
const xScale = 42.5;
const yScale = 63.4;
const centerLongitude = 106.55;
const centerLatitude = 15.15;

function project(longitude: number, latitude: number) {
  return [
    (longitude - centerLongitude) * xScale,
    (centerLatitude - latitude) * yScale,
  ] as const;
}

function projectPath(data: string) {
  const path = new Path2D();
  const [x, y] = project(0, 0);
  path.addPath(new Path2D(data), new DOMMatrix([xScale, 0, 0, -yScale, x, y]));
  return path;
}

export function drawVietnamMap(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(512, 512);
  ctx.rotate(-Math.PI / 4);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const mainland = projectPath(geography.mainland);
  const vietnam = projectPath(geography.vietnam);
  const rivers = projectPath(geography.rivers);

  const ocean = ctx.createRadialGradient(160, 0, 0, 170, 50, 625);
  ocean.addColorStop(0, "#0b94b0");
  ocean.addColorStop(0.55, "#08678d");
  ocean.addColorStop(1, "#063957");
  ctx.fillStyle = ocean;
  ctx.fillRect(-725, -725, 1450, 1450);

  function stroke(path: Path2D, width: number, color: string) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }

  // Shallow coastal shelves and a narrow line of surf.
  stroke(mainland, 83, "#2dcdb333");
  stroke(mainland, 48, "#2cc9b44a");
  stroke(mainland, 23, "#73ebce70");
  stroke(mainland, 8, "#c9f3cfb0");

  const inland = ctx.createLinearGradient(-480, -300, 0, 310);
  inland.addColorStop(0, "#194d46");
  inland.addColorStop(0.5, "#2c7457");
  inland.addColorStop(1, "#1e5947");
  ctx.fillStyle = inland;
  ctx.fill(mainland);
  ctx.save();
  ctx.clip(mainland);
  for (let i = 0; i < 14; i++) {
    const y = -850 + 110 * i;
    ctx.beginPath();
    ctx.moveTo(-730, y);
    ctx.bezierCurveTo(-280, y - 200, -350, y + 210, -90, y + 60);
    ctx.quadraticCurveTo(75, y - 70, 400, y + 100);
    ctx.lineTo(400, y + 170);
    ctx.bezierCurveTo(-50, y - 15, -130, y + 350, -730, y + 60);
    ctx.fillStyle = i % 2 ? "#0a41402b" : "#87ae6317";
    ctx.fill();
  }
  stroke(rivers, 2.8, "#73c4b075");
  ctx.restore();

  // Raised land, inlaid gold border and a bright cream coast.
  ctx.save();
  ctx.shadowColor = "#001c2b9e";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#245833";
  ctx.fill(vietnam);
  ctx.restore();
  stroke(vietnam, 8, "#0b574f");
  stroke(vietnam, 5.2, "#ffe197");
  const land = ctx.createLinearGradient(0, -505, 20, 415);
  land.addColorStop(0, "#66af5b");
  land.addColorStop(0.17, "#98d16a");
  land.addColorStop(0.32, "#7ac363");
  land.addColorStop(0.6, "#53b06a");
  land.addColorStop(0.85, "#a9d664");
  land.addColorStop(1, "#f2d875");
  ctx.fillStyle = land;
  ctx.fill(vietnam);

  ctx.save();
  ctx.clip(vietnam);
  // Relief and rivers stay inside the coastline even on the narrow central strip.
  stroke(vietnam, 18, "#e5f3892e");
  stroke(vietnam, 8, "#ffe68d4f");
  for (let i = 0; i < 10; i++) {
    const y = i * 98 - 536;
    ctx.beginPath();
    ctx.moveTo(-230, y);
    ctx.bezierCurveTo(-115, y - 157, 15, y + 142, 145, y + 3);
    ctx.lineTo(145, y + 64);
    ctx.bezierCurveTo(0, y + 220, -50, y - 74, -230, y + 54);
    ctx.fillStyle = "#14664f26";
    ctx.fill();
  }
  stroke(rivers, 3.4, "#4da89a");
  stroke(rivers, 1.6, "#aef0c9");
  ctx.restore();
  stroke(vietnam, 1.65, "#fff4ae");

  function mountain(x: number, y: number, radius: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius);
    ctx.fillStyle = "#175d49";
    ctx.fill(new Path2D("M-1 .52 0 -1 1 .52Z"));
    ctx.fillStyle = "#84af54";
    ctx.fill(new Path2D("M-1 .52 0 -1 .12 .23Z"));
    ctx.fillStyle = "#fdf4cc";
    ctx.fill(new Path2D("M-.39 -.4 0 -1 .37 -.43 .04 -.59 -.15 -.4Z"));
    ctx.restore();
  }

  // Keep the main mountain chains west of the coastal plain.
  for (const [lon, lat, r] of [
    [103.01, 22.18, 12],
    [103.28, 22.03, 15],
    [103.72, 22.31, 19],
    [104.03, 22.05, 13],
    [104.76, 22.35, 11],
    [105.03, 22.62, 13],
    [105.42, 22.46, 10],
    [107.72, 14.76, 11],
    [107.94, 14.52, 14],
    [108.25, 14.25, 10],
    [108.1, 12.74, 12],
    [108.39, 12.53, 10],
    [101, 19.9, 20],
    [101.5, 19.57, 14],
    [101.98, 19.7, 18],
    [103, 18.3, 13],
    [103.34, 18.15, 16],
    [97.3, 14.7, 16],
    [97.72, 14.5, 20],
    [98.2, 14.44, 13],
    [110, 19.4, 12],
    [109.69, 19.23, 16],
  ]) {
    const [x, y] = project(lon, lat);
    mountain(x, y, r);
  }

  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    color = "#fff9d8",
    italic = false,
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1.36);
    ctx.font = italic
      ? `italic 700 ${size}px "Lora Variable",serif`
      : `950 ${size}px "Nunito Sans Variable",sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "#053345ba";
    ctx.lineWidth = 4;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function destination(
    lon: number,
    lat: number,
    name: string,
    labelX: number,
    labelY: number,
    capital = false,
  ) {
    const [x, y] = project(lon, lat);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(labelX, labelY);
    ctx.strokeStyle = "#ffe9a4";
    ctx.lineWidth = 1.9;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, capital ? 11 : 7, 0, Math.PI * 2);
    ctx.fillStyle = capital ? "#d03930" : "#ffb431";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fff4cb";
    ctx.stroke();
    if (capital) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "#fff294";
      ctx.fill(new Path2D("M0-8 2-2 8-2 3 1 5 7 0 3-5 7-3 1-8-2-2-2Z"));
      ctx.restore();
    }
    label(name, labelX, labelY, capital ? 29 : 23);
  }
  destination(105.848, 21.035, "Hà Nội", 119, -433, true);
  destination(107.58, 16.47, "Huế", -64, -116);
  destination(108.25, 16.06, "Đà Nẵng", -50, -34);
  destination(109.17, 12.25, "Nha Trang", 207, 154);
  destination(106.703, 10.762, "TP. HCM", 130, 287);
  destination(105.77, 10.05, "Cần Thơ", -133, 354);
  label("Phú Quốc", -205, 295, 19);

  // Island markers are enlarged at game scale. Their centers are geographic.
  function islets(points: number[][]) {
    for (const [lon, lat] of points) {
      const [x, y] = project(lon, lat);
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 6, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = "#65e1cf8c";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3.3, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffe697";
      ctx.fill();
    }
  }
  islets([
    [111.2, 15.78],
    [111.76, 16.05],
    [111.6, 16.53],
    [112.73, 16.66],
    [112.33, 16.83],
    [112.34, 16.93],
  ]);
  islets([
    [115.37, 10.24],
    [114.38, 9.69],
    [114.03, 10.02],
    [114.47, 10.37],
    [115.82, 10.73],
    [114.28, 11.05],
    [115.02, 11.11],
  ]);
  label("Hoàng Sa", 254, -166, 28);
  label("Trường Sa", 282, 210, 28);
  label("Biển Đông", 343, 20, 41, "#e8f7ec", true);

  function boat(x: number, y: number, size: number, direction: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(direction * size, size);
    ctx.strokeStyle = "#b3d4b24f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-32, 12);
    ctx.quadraticCurveTo(0, 20, 36, 12);
    ctx.moveTo(-23, 21);
    ctx.quadraticCurveTo(3, 25, 25, 20);
    ctx.stroke();
    ctx.fillStyle = "#dcb96b";
    ctx.fill(new Path2D("M -24 2 Q 0 22 25 2 Z"));
    ctx.strokeStyle = "#f3d491";
    ctx.beginPath();
    ctx.moveTo(1, 3);
    ctx.lineTo(1, -42);
    ctx.stroke();
    ctx.fillStyle = "#f6e5b6";
    ctx.fill(new Path2D("M -2 -40 Q -30 -28 -23 -4 L -2 -4 Z"));
    ctx.fillStyle = "#ddc080";
    ctx.fill(new Path2D("M 5 -34 L 21 -6 L 5 -6 Z"));
    ctx.restore();
  }
  boat(285, -305, 0.86, 1);
  boat(456, 140, 0.84, -1);
  boat(-253, 393, 0.65, 1);

  // Soft cloud banks and delicate sea hatching finish the travel-poster print.
  [
    [-29, -568, 0.78],
    [-390, -213, 0.76],
    [163, 393, 0.69],
    [452, -138, 0.64],
  ].forEach(([x, y, scale]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#dcebd629";
    ctx.fill(
      new Path2D(
        "M -44 10 Q -59 -6 -40 -13 Q -38 -35 -16 -31 Q 0 -52 21 -32 Q 41 -35 43 -14 Q 65 -4 48 10 Z",
      ),
    );
    ctx.strokeStyle = "#f1e2b54a";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-49, 20);
    ctx.quadraticCurveTo(0, 26, 51, 20);
    ctx.stroke();
    ctx.restore();
  });
  ctx.strokeStyle = "#a6d6bf30";
  ctx.lineWidth = 1.2;
  [
    [130, -390],
    [349, -245],
    [367, 330],
    [-104, 465],
    [-421, 179],
    [120, 305],
    [418, -55],
    [-22, -350],
  ].forEach(([x, y]) => {
    for (let line = 0; line < 3; line++) {
      ctx.beginPath();
      ctx.moveTo(x - 17, y + line * 7);
      ctx.quadraticCurveTo(x, y + line * 7 + 4, x + 17, y + line * 7);
      ctx.stroke();
    }
  });

  // An engraved double keyline follows the board's diamond after the view rotation.
  const diamond = (radius: number) => {
    ctx.beginPath();
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius, 0);
    ctx.closePath();
  };
  ctx.strokeStyle = "#d7bc735e";
  ctx.lineWidth = 2;
  diamond(699);
  ctx.stroke();
  ctx.strokeStyle = "#d7bc732c";
  ctx.lineWidth = 1;
  diamond(685);
  ctx.stroke();
  for (let corner = 0; corner < 4; corner++) {
    ctx.save();
    ctx.rotate((corner * Math.PI) / 2);
    ctx.translate(0, -664);
    ctx.strokeStyle = "#e6ce8d";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-21, 20);
    ctx.quadraticCurveTo(-7, 16, 0, -15);
    ctx.quadraticCurveTo(7, 16, 21, 20);
    ctx.stroke();
    ctx.fillStyle = "#e6ce8d";
    ctx.fill(new Path2D("M 0 -25 L 4 -16 L 0 -8 L -4 -16 Z"));
    ctx.beginPath();
    ctx.arc(-28, 27, 2, 0, Math.PI * 2);
    ctx.arc(28, 27, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
