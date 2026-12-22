/** Original illustrated map, painted once into the board's 1024 px center texture. */
export function drawVietnamMap(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.rect(0, 0, 1024, 1024);
  ctx.clip();

  const ocean = ctx.createLinearGradient(0, 0, 1024, 1024);
  ocean.addColorStop(0, "#196b62");
  ocean.addColorStop(0.44, "#157c78");
  ocean.addColorStop(1, "#093f4e");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.translate(512, 512);
  ctx.rotate(-Math.PI / 4);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const light = ctx.createRadialGradient(130, -120, 10, 50, 0, 680);
  light.addColorStop(0, "#52b1a32b");
  light.addColorStop(0.6, "#409e9014");
  light.addColorStop(1, "#002d4600");
  ctx.fillStyle = light;
  ctx.fillRect(-725, -725, 1450, 1450);

  // Fine, deterministic pigment flecks keep the illustration independent of game RNG.
  let seed = 181218;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let index = 0; index < 1700; index++) {
    ctx.fillStyle = index % 3 === 0 ? "#e2edd90b" : "#062f3c0d";
    ctx.beginPath();
    ctx.arc(
      random() * 1450 - 725,
      random() * 1450 - 725,
      random() * 1.6 + 0.4,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }

  const mainland = new Path2D(
    "M -725 -650 L -180 -650 C -195 -520 -245 -465 -246 -405 C -279 -383 -278 -372 -306 -364 L -336 -320 L -308 -290 L -282 -258 L -252 -244 L -243 -209 L -211 -191 L -182 -162 L -175 -110 L -165 -46 L -149 5 L -119 52 L -99 111 L -81 164 L -73 212 L -87 243 L -105 278 L -151 292 L -185 315 L -171 340 L -205 397 C -266 380 -276 342 -329 320 C -385 291 -419 241 -435 198 C -490 139 -546 100 -725 134 Z",
  );
  ctx.fillStyle = "#265e46";
  ctx.fill(mainland);
  ctx.save();
  ctx.clip(mainland);
  const inland = ctx.createLinearGradient(-490, -400, -180, 280);
  inland.addColorStop(0, "#4d8b58");
  inland.addColorStop(0.6, "#377c52");
  inland.addColorStop(1, "#205b48");
  ctx.fillStyle = inland;
  ctx.fillRect(-725, -725, 850, 1450);
  for (let ridge = 0; ridge < 6; ridge++) {
    ctx.beginPath();
    ctx.moveTo(-640, -460 + ridge * 120);
    ctx.bezierCurveTo(
      -410,
      -570 + ridge * 140,
      -445,
      -125 + ridge * 100,
      -145,
      -105 + ridge * 90,
    );
    ctx.lineTo(-100, 660);
    ctx.lineTo(-740, 660);
    ctx.fillStyle = [
      "#4e8c5b",
      "#408357",
      "#37764e",
      "#2f714f",
      "#3b8055",
      "#28694d",
    ][ridge];
    ctx.fill();
  }
  ctx.restore();

  const vietnam = new Path2D(
    "M -246 -405 C -223 -422 -194 -424 -170 -415 L -141 -384 L -92 -368 L -55 -335 C -61 -313 -85 -309 -92 -292 L -80 -260 C -86 -244 -88 -230 -83 -220 L -44 -170 L -26 -105 C -21 -77 1 -54 12 -30 L 35 40 C 42 62 33 77 35 96 L 60 150 C 72 176 60 199 51 213 L 17 260 L -20 284 L -51 316 L -97 345 L -127 380 C -145 402 -180 414 -205 397 C -206 380 -190 369 -190 360 L -171 340 L -185 315 L -151 292 L -105 278 L -87 243 L -73 212 L -81 164 L -99 111 L -119 52 L -149 5 L -165 -46 L -175 -110 L -182 -162 L -211 -191 L -243 -209 L -252 -244 L -282 -258 L -308 -290 L -336 -320 L -319 -351 L -276 -363 L -268 -390 Z",
  );
  ctx.strokeStyle = "#58c8b152";
  ctx.lineWidth = 28;
  ctx.stroke(vietnam);
  ctx.strokeStyle = "#7ad5ba60";
  ctx.lineWidth = 13;
  ctx.stroke(vietnam);
  ctx.shadowColor = "#062e36";
  ctx.shadowBlur = 20;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 12;
  const land = ctx.createLinearGradient(-280, -370, 30, 340);
  land.addColorStop(0, "#8fc77c");
  land.addColorStop(0.4, "#59a56a");
  land.addColorStop(0.76, "#80b973");
  land.addColorStop(1, "#b5d78f");
  ctx.fillStyle = land;
  ctx.fill(vietnam);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = ctx.shadowOffsetY = 0;

  ctx.save();
  ctx.clip(vietnam);
  for (let ridge = 0; ridge < 7; ridge++) {
    ctx.beginPath();
    ctx.moveTo(-355, -355 + ridge * 120);
    ctx.bezierCurveTo(
      -260,
      -465 + ridge * 120,
      -155,
      -210 + ridge * 90,
      85,
      -195 + ridge * 120,
    );
    ctx.lineTo(110, -142 + ridge * 120);
    ctx.bezierCurveTo(
      -150,
      -160 + ridge * 100,
      -255,
      -365 + ridge * 120,
      -365,
      -285 + ridge * 120,
    );
    ctx.closePath();
    ctx.fillStyle = ridge % 2 === 0 ? "#326e4547" : "#d5e8a42e";
    ctx.fill();
  }
  ctx.strokeStyle = "#d6e1a545";
  ctx.lineWidth = 1.4;
  for (let contour = 0; contour < 12; contour++) {
    ctx.beginPath();
    ctx.ellipse(
      -220 + contour * 7,
      -315 + contour * 67,
      82,
      28,
      0.6,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  // Red River and the fan of distributaries through the Mekong delta.
  ctx.strokeStyle = "#96d6b7";
  ctx.lineWidth = 3;
  ctx.stroke(
    new Path2D("M -283 -365 Q -240 -320 -177 -307 Q -137 -291 -100 -258"),
  );
  ctx.lineWidth = 2.5;
  ctx.stroke(
    new Path2D(
      "M -165 276 Q -151 317 -131 343 L -152 388 M -151 317 Q -113 329 -112 365 M -165 301 Q -182 339 -179 382 M -147 332 L -130 379",
    ),
  );
  ctx.restore();
  ctx.strokeStyle = "#e1d493";
  ctx.lineWidth = 2.2;
  ctx.stroke(vietnam);

  function mountain(x: number, y: number, size: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-size, size * 0.52);
    ctx.quadraticCurveTo(-size * 0.4, -size * 0.12, 0, -size);
    ctx.quadraticCurveTo(size * 0.22, -size * 0.3, size, size * 0.52);
    ctx.closePath();
    ctx.fillStyle = "#255e44";
    ctx.fill();
    ctx.fillStyle = "#77aa6c";
    ctx.fill(
      new Path2D(
        `M 0 ${-size} L ${size} ${size * 0.52} L ${size * 0.05} ${size * 0.14} Z`,
      ),
    );
    ctx.fillStyle = "#e0ead0";
    ctx.fill(
      new Path2D(
        `M 0 ${-size} L ${size * 0.26} ${-size * 0.32} L ${size * 0.04} ${-size * 0.45} L ${-size * 0.16} ${-size * 0.27} Z`,
      ),
    );
    ctx.restore();
  }
  [
    [-275, -326, 19],
    [-251, -349, 22],
    [-224, -359, 18],
    [-208, -334, 15],
    [-171, -207, 15],
    [-145, -178, 17],
    [-121, -91, 15],
    [-76, 69, 15],
    [-55, 139, 17],
    [-405, -245, 23],
    [-385, -216, 19],
    [-376, -70, 22],
    [-321, 80, 23],
  ].forEach(([x, y, size]) => mountain(x, y, size));

  function pine(x: number, y: number, size: number) {
    ctx.strokeStyle = "#f0d98e";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + size);
    ctx.stroke();
    ctx.fillStyle = "#245e43";
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.55, y + size * 0.6);
    ctx.lineTo(x - size * 0.55, y + size * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d9e7bb";
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.18, y - size * 0.4);
    ctx.lineTo(x - size * 0.2, y - size * 0.32);
    ctx.fill();
  }
  [
    [-284, -303],
    [-258, -286],
    [-217, -286],
    [-189, -223],
    [-159, -139],
    [-120, -28],
    [-84, 111],
    [-34, 201],
    [-67, 249],
    [-367, -171],
    [-352, -146],
    [-332, 44],
    [-316, 211],
  ].forEach(([x, y], index) => pine(x, y, 11 + (index % 3) * 2));

  ctx.save();
  ctx.strokeStyle = "#ffdb87";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 10]);
  ctx.stroke(
    new Path2D(
      "M -188 -310 C -175 -255 -114 -206 -113 -132 S -72 -28 -49 44 S 22 191 -37 242 S -90 290 -151 349",
    ),
  );
  ctx.restore();

  function label(
    text: string,
    x: number,
    y: number,
    size: number,
    color = "#f0e4b9",
    italic = false,
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 1.24);
    ctx.font = `${italic ? "italic " : ""}${italic ? 700 : 800} ${size}px ${italic ? '"Lora Variable"' : '"Nunito Sans Variable"'}, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#104a48";
    ctx.shadowBlur = 5;
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  function destination(
    x: number,
    y: number,
    name: string,
    labelX: number,
    labelY: number,
  ) {
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 18);
    glow.addColorStop(0, "#fff1b5c4");
    glow.addColorStop(1, "#ffcf5000");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 18, y - 18, 36, 36);
    ctx.strokeStyle = "#f9df97";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ffe8a0";
    ctx.beginPath();
    ctx.arc(x, y, 3.3, 0, Math.PI * 2);
    ctx.fill();
    label(name, labelX, labelY, 18);
  }
  destination(-188, -310, "Hà Nội", -128, -337);
  destination(-113, -132, "Huế", -175, -131);
  destination(-76, -44, "Đà Nẵng", -191, -45);
  destination(-4, 193, "Đà Lạt", 96, 218);
  destination(-93, 297, "Sài Gòn", -218, 286);
  destination(-151, 349, "Cần Thơ", -274, 358);

  // Pearl-like island groups sit within the same illustrated sea as the mainland.
  function islandGroup(x: number, y: number, count: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = "#77cdb05e";
    ctx.lineWidth = 1.3;
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 55, 38, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let index = 0; index < count; index++) {
      const angle = index * 2.399;
      const radius = 8 + Math.sqrt(index) * 11;
      const islandX = Math.cos(angle) * radius;
      const islandY = Math.sin(angle) * radius * 0.65;
      ctx.fillStyle = "#64b89b5e";
      ctx.beginPath();
      ctx.ellipse(islandX, islandY, 9, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e4d399";
      ctx.beginPath();
      ctx.ellipse(islandX, islandY, 4.5, 2.3, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  islandGroup(205, -128, 7);
  islandGroup(248, 187, 10);
  islandGroup(-248, 282, 3);
  label("Hoàng Sa", 235, -200, 28);
  label("Trường Sa", 278, 258, 28);
  label("Biển Đông", 306, -12, 39, "#c0dfca", true);
  label("Phú Quốc", -331, 280, 16, "#dbd7a6");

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
  boat(240, -315, 0.85, 1);
  boat(405, 106, 0.7, -1);
  boat(-291, 419, 0.6, 1);

  // Soft cloud banks and delicate sea hatching finish the travel-poster print.
  [
    [-31, -460, 1],
    [-399, -42, 0.7],
    [88, 394, 0.8],
    [392, -138, 0.55],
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
