import { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { BOARD, positionForTile } from "../../data/vietnamBoard";

const gold = "#e8b952";
const tileNames = BOARD.map((tile) => tile.name);
const prices = BOARD.map((tile) => tile.price);
const bands = BOARD.map((tile) => tile.color);

function boardPosition(index: number): [number, number, number] {
  const [x, , z] = positionForTile(index);
  return [(x * 13) / 15, 0.37, (z * 13) / 15];
}

let warmGlowTexture: THREE.CanvasTexture | undefined;
function getWarmGlowTexture() {
  if (!warmGlowTexture) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d")!;
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,248,211,1)");
    gradient.addColorStop(.14, "rgba(255,225,150,.8)");
    gradient.addColorStop(.4, "rgba(255,176,65,.25)");
    gradient.addColorStop(1, "rgba(255,153,30,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    warmGlowTexture = new THREE.CanvasTexture(canvas);
    warmGlowTexture.colorSpace = THREE.SRGBColorSpace;
  }
  return warmGlowTexture;
}

function GoldenGlows({ positions, size = .4 }: { positions: number[]; size?: number }) {
  const coordinates = useMemo(() => new Float32Array(positions), [positions]);
  return <points renderOrder={3}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[coordinates, 3]}/></bufferGeometry>
    <pointsMaterial map={getWarmGlowTexture()} size={size} transparent opacity={.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
  </points>;
}

function WarmPool({position, scale=1}: {position:[number,number,number];scale?:number}) {
  return <mesh position={position} rotation={[-Math.PI/2,0,0]} scale={scale} renderOrder={2}>
    <planeGeometry args={[2.4,2.4]}/>
    <meshBasicMaterial map={getWarmGlowTexture()} transparent opacity={.23} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
  </mesh>;
}

function PerimeterCable() {
  const geometry=useMemo(()=>{
    const points: THREE.Vector3[]=[];
    for(let side=0;side<4;side++) {
      for(let i=0;i<16;i++) {
        const n=-6.14+i*12.28/16;
        const y=.38-Math.sin(i/16*Math.PI)*.045;
        if(side===0) points.push(new THREE.Vector3(n,y,6.14));
        else if(side===1) points.push(new THREE.Vector3(6.14,y,-n));
        else if(side===2) points.push(new THREE.Vector3(-n,y,-6.14));
        else points.push(new THREE.Vector3(-6.14,y,n));
      }
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),128,.014,4,true);
  },[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color="#746a3a" metalness={.35} roughness={.6}/></mesh>;
}

function TreeGarland() {
  const decoration = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const bulbs: number[] = [];
    for(let i=0;i<=72;i++) {
      const t=i/72, angle=t*Math.PI*7, radius=.61-t*.45;
      const point = new THREE.Vector3(Math.cos(angle)*radius,.48+t*1.35,Math.sin(angle)*radius);
      points.push(point);
      if(i%2===0) bulbs.push(point.x,point.y,point.z);
    }
    return {wire:new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),72,.009,4,false), bulbs};
  },[]);
  useEffect(()=>()=>decoration.wire.dispose(),[decoration]);
  return <>
    <mesh geometry={decoration.wire}><meshStandardMaterial color="#ab8a3e" metalness={.45} roughness={.6}/></mesh>
    <GoldenGlows positions={decoration.bulbs} size={.24}/>
  </>;
}

export function ChristmasTree({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <TreeGarland/>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 0.4, 8]} />
        <meshStandardMaterial color="#80634b" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} position={[0, 0.65 + i * 0.45, 0]}>
          <mesh castShadow>
            <coneGeometry args={[0.72 - i * 0.16, 0.95, 9]} />
            <meshStandardMaterial
              color={i === 1 ? "#246c43" : "#185c36"}
              roughness={0.85}
            />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <coneGeometry args={[0.51 - i * 0.11, 0.65, 9]} />
            <meshStandardMaterial color="#f6faf6" roughness={1} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 12 }, (_, i) => {
        const a = i * 2.4,
          y = 0.5 + (i % 4) * 0.32,
          r = 0.52 - (i % 4) * 0.1;
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]}>
            <sphereGeometry args={[0.065, 8, 8]} />
            <meshStandardMaterial
              color={i % 2 ? "#c81d25" : gold}
              metalness={0.5}
              roughness={0.24}
              emissive={i % 2 ? "#e92530" : "#ffc34d"}
              emissiveIntensity={1.6}
            />
          </mesh>
        );
      })}
      <mesh position={[0, 2.12, 0]} rotation={[0, 0, Math.PI / 4]}>
        <octahedronGeometry args={[0.17]} />
        <meshStandardMaterial
          color="#ffe6a0"
          emissive="#ffbd32"
          emissiveIntensity={3}
        />
      </mesh>
    </group>
  );
}

export function Gift({
  position,
  color = "#c81d25",
  scale = 1,
}: {
  position: [number, number, number];
  color?: string;
  scale?: number;
}) {
  return (
    <group position={position} scale={scale} rotation={[0, 0.2, 0]}>
      <RoundedBox
        args={[0.5, 0.42, 0.5]}
        radius={0.035}
        position={[0, 0.21, 0]}
        castShadow
      >
        <meshStandardMaterial color={color} roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.09, 0.45, 0.51]} />
        <meshStandardMaterial color={gold} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.51, 0.45, 0.09]} />
        <meshStandardMaterial color={gold} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          position={[s * 0.085, 0.46, 0]}
          rotation={[0, Math.PI / 2, s * 0.5]}
        >
          <torusGeometry args={[0.09, 0.025, 5, 12]} />
          <meshStandardMaterial color={gold} />
        </mesh>
      ))}
    </group>
  );
}

function Snowman({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.34, 0]} castShadow>
        <sphereGeometry args={[0.35, 16, 12]} />
        <meshStandardMaterial color="#fffef5" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <sphereGeometry args={[0.25, 16, 12]} />
        <meshStandardMaterial color="#fffef5" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.235, 0.26, 0.1, 16]} />
        <meshStandardMaterial color="#c81d25" />
      </mesh>
      <mesh position={[0.14, 0.48, 0.2]} rotation={[0, 0, 0.2]}>
        <boxGeometry args={[0.12, 0.3, 0.055]} />
        <meshStandardMaterial color="#c81d25" />
      </mesh>
      {[-1, 1].map((n) => (
        <mesh key={n} position={[n * 0.08, 0.83, 0.225]}>
          <sphereGeometry args={[0.027, 8, 8]} />
          <meshStandardMaterial color="#1c332f" />
        </mesh>
      ))}
      <mesh position={[0, 0.76, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.04, 0.19, 8]} />
        <meshStandardMaterial color="#e59343" />
      </mesh>
      <mesh position={[0, 1.015, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.045, 12]} />
        <meshStandardMaterial color="#1e473c" />
      </mesh>
      <mesh position={[0, 1.11, 0]}>
        <cylinderGeometry args={[0.145, 0.16, 0.19, 12]} />
        <meshStandardMaterial color="#1e473c" />
      </mesh>
    </group>
  );
}

function CandyCane({
  position,
  rotation = 0,
}: {
  position: [number, number, number];
  rotation?: number;
}) {
  const geometry = useMemo(() => {
    const points: THREE.Vector3[] = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.72, 0),
    ];
    for (let i = 0; i <= 12; i++) {
      const angle = Math.PI - (i * Math.PI) / 12;
      points.push(
        new THREE.Vector3(
          0.15 + Math.cos(angle) * 0.15,
          0.72 + Math.sin(angle) * 0.15,
          0,
        ),
      );
    }
    return new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      32,
      0.045,
      7,
      false,
    );
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial color="#fffaf0" roughness={0.5} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0, 0.1 + i * 0.14, 0]} rotation={[0, 0, 0.15]}>
          <cylinderGeometry args={[0.048, 0.048, 0.06, 8]} />
          <meshStandardMaterial color="#c82d37" />
        </mesh>
      ))}
      <mesh position={[0.145, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.15, 0.047, 7, 12, Math.PI / 3]} />
        <meshStandardMaterial color="#c82d37" />
      </mesh>
    </group>
  );
}

function SnowFence({
  position,
  rotation = 0,
}: {
  position: [number, number, number];
  rotation?: number;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <GoldenGlows positions={[-.6,.38,.05,-.3,.34,.05,0,.32,.05,.3,.34,.05,.6,.38,.05]} size={.2}/>
      {[-0.64, 0, 0.64].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.085, 0.4, 0.085]} />
            <meshStandardMaterial color="#87684b" />
          </mesh>
          <mesh position={[0, 0.425, 0]}>
            <sphereGeometry args={[0.075, 7, 5]} />
            <meshStandardMaterial color="#f8faf3" />
          </mesh>
        </group>
      ))}
      {[0.13, 0.3].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.4, 0.065, 0.055]} />
            <meshStandardMaterial color="#a18159" />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <boxGeometry args={[1.4, 0.025, 0.065]} />
            <meshStandardMaterial color="#f8faf3" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function tileTexture(index: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const tile = BOARD[index];
  const corner = index % 8 === 0;
  const special = tile.type !== "property" && tile.type !== "resort";
  const accents: Record<string, string> = {
    start: "#216443",
    jail: "#477f9a",
    festival: "#a62e38",
    express: "#b18437",
    gift: "#a73543",
    chance: "#a47b2d",
    blizzard: "#518699",
    tax: "#aa524d",
  };
  const accent = accents[tile.type] || bands[index];
  ctx.fillStyle = corner ? accent : special ? "#f4f0e5" : "#fffef8";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = corner ? "#ead794" : "#d9decd";
  ctx.lineWidth = 4;
  ctx.strokeRect(15, 15, 482, 482);
  if (!corner) {
    ctx.fillStyle = accent;
    ctx.fillRect(14, 14, 484, 74);
    ctx.fillStyle = "#ffffff65";
    ctx.fillRect(14, 83, 484, 5);
  }
  if (corner) {
    ctx.translate(256, 256);
    ctx.rotate(Math.PI / 4);
    ctx.scale(0.79, 0.79);
    ctx.translate(-256, -256);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (special) {
    ctx.fillStyle = corner ? "#fff1bd" : accent;
    ctx.font = `bold ${corner ? 140 : 86}px Georgia`;
    ctx.fillText(
      {
        start: "↗",
        jail: "❄",
        festival: "✦",
        express: "➶",
        gift: "✧",
        chance: "?",
        blizzard: "❆",
        tax: "₫",
        resort: "♦",
        property: "⌂",
      }[tile.type],
      256,
      corner ? 157 : 159,
    );
    if (corner) {
      ctx.strokeStyle = "#ffffff45";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(256, 157, 97, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const words = tileNames[index].split(" ");
  let lines: string[] = [];
  let line = "";
  ctx.font = `bold ${special ? 57 : 66}px Arial`;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > 450 && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  ctx.fillStyle = corner ? "#fff8de" : "#173e30";
  const center = special ? 307 : 231;
  lines.forEach((text, i) =>
    ctx.fillText(text, 256, center + (i - (lines.length - 1) / 2) * 70),
  );
  ctx.font = "bold 48px Arial";
  ctx.fillStyle = corner ? "#f7dda0" : special ? accent : "#456847";
  const captions: Record<string, string> = {
    start: "+ 300K",
    jail: "MẤT 2 LƯỢT",
    festival: "NHÂN ĐÔI THUÊ",
    express: "BAY TỚI MỌI Ô",
    gift: "MỞ MAY MẮN",
    chance: "THỬ VẬN MAY",
    blizzard: "TUYẾT RƠI",
    tax: "QUỸ CÂY THÔNG",
  };
  const caption = prices[index] ? `${prices[index]}K` : captions[tile.type];
  while (ctx.measureText(caption).width > 440) {
    const size = parseInt(ctx.font.match(/(\d+)px/)![1]) - 2;
    ctx.font = `bold ${size}px Arial`;
  }
  ctx.fillText(caption, 256, 419);
  if (!special) {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(256, 346, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function BoardTile({
  index,
  onSelect,
  selected,
}: {
  index: number;
  onSelect?: (index: number) => void;
  selected?: boolean;
}) {
  const texture = useMemo(() => tileTexture(index), [index]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <group
      position={boardPosition(index)}
      // Tile texture bottoms point outward. Corner artwork turns another 45° on the canvas.
      rotation={[0, ((Math.floor(index / 8) + 1) * Math.PI) / 2, 0]}
    >
      <RoundedBox
        args={[1.24, 0.12, 1.24]}
        radius={0.045}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(index);
        }}
      >
        <meshStandardMaterial
          color={selected ? "#e8c771" : "#f8faf8"}
          roughness={0.78}
        />
      </RoundedBox>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.075, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(index);
        }}
      >
        <planeGeometry args={[1.2, 1.2]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  );
}

export function Board3D({
  fund,
  onSelect,
  selected,
  festive,
}: {
  fund: number;
  onSelect?: (index: number) => void;
  selected?: number | null;
  festive?: boolean;
}) {
  const centerTexture = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d")!;
    const gradient = ctx.createRadialGradient(512, 420, 30, 512, 512, 720);
    gradient.addColorStop(0, "#194c34");
    gradient.addColorStop(1, "#092a20");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = "#b9a96c";
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 30, 964, 964);
    ctx.strokeRect(40, 40, 944, 944);
    ctx.textAlign = "center";
    ctx.fillStyle = "#e1c882";
    ctx.font = "24px Arial";
    ctx.letterSpacing = "7px";
    ctx.fillText("MÙA LỄ HỘI", 512, 242);
    ctx.font = "bold 108px Georgia";
    ctx.letterSpacing = "0px";
    ctx.fillStyle = "#fff4cf";
    ctx.fillText("CỜ TỶ PHÚ", 512, 386);
    ctx.font = "italic 53px Georgia";
    ctx.fillStyle = "#e6c77d";
    ctx.fillText("Giáng Sinh Việt Nam", 512, 466);
    ctx.font = "20px Arial";
    ctx.fillStyle = "#c1cdb5";
    ctx.letterSpacing = "4px";
    ctx.fillText("GIEO MAY MẮN · XÂY ƯỚC MƠ", 512, 529);
    ctx.save();
    ctx.translate(512, 512);
    ctx.strokeStyle = "#d0b06980";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 364, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 375, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(0, -377);
      ctx.fillStyle = i % 3 === 0 ? "#d9bd73" : "#5c8765";
      ctx.beginPath();
      ctx.ellipse(-10, -11, 4, 15, -0.55, 0, Math.PI * 2);
      ctx.ellipse(10, -11, 4, 15, 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.fillStyle = "#dabd6f";
    ctx.font = "34px Georgia";
    ctx.fillText("✦", 512, 595);
    ctx.font = "bold 28px Arial";
    ctx.letterSpacing = "2px";
    ctx.fillText("QUỸ CÂY THÔNG", 512, 860);
    ctx.font = "38px Georgia";
    ctx.fillText(`${fund.toLocaleString("vi-VN")}K`, 512, 913);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [fund]);
  useEffect(() => () => centerTexture.dispose(), [centerTexture]);
  return (
    <group
      scale={[15 / 13, 1, 15 / 13]}
      position={[0, -0.22, 0]}
      userData={{ selected, festive }}
    >
      <RoundedBox
        args={[12.6, 0.28, 12.6]}
        position={[0, -0.15, 0]}
        radius={0.11}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color="#ecf3ed" roughness={0.8} />
      </RoundedBox>
      <RoundedBox
        args={[12.23, 0.48, 12.23]}
        position={[0, 0.03, 0]}
        radius={0.16}
        castShadow
      >
        <meshStandardMaterial color="#164d34" roughness={0.62} />
      </RoundedBox>
      <RoundedBox
        args={[12.3, 0.055, 12.3]}
        position={[0, 0.21, 0]}
        radius={0.02}
      >
        <meshStandardMaterial color={gold} metalness={0.58} roughness={0.3} />
      </RoundedBox>
      <RoundedBox
        args={[12.14, 0.1, 12.14]}
        position={[0, 0.26, 0]}
        radius={0.04}
        receiveShadow
      >
        <meshStandardMaterial color="#f4f5e9" />
      </RoundedBox>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.355, 0]}
        receiveShadow
      >
        <planeGeometry args={[9.06, 9.06]} />
        <meshBasicMaterial map={centerTexture} />
      </mesh>
      {Array.from({ length: 32 }, (_, i) => (
        <BoardTile
          key={i}
          index={i}
          onSelect={onSelect}
          selected={selected === i}
        />
      ))}
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((z) => (
          <group key={`${x}${z}`} position={[x * 6.2, 0.07, z * 6.2]}>
            <ChristmasTree scale={1.12} />
            <Gift position={[x * 0.65, 0, z * 0.17]} scale={0.8} />
            <Gift
              position={[x * 0.3, 0, z * 0.67]}
              scale={0.56}
              color="#e2bd66"
            />
          </group>
        )),
      )}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 6.7, 0, 0]}>
          <ChristmasTree scale={0.63} />
          <ChristmasTree position={[s * 0.25, 0, 1.15]} scale={0.4} />
          <Gift position={[0, 0, -0.7]} scale={0.7} />
        </group>
      ))}
      <CandyCane position={[-5.9, 0.1, 5.95]} rotation={0.4} />
      <CandyCane position={[5.95, 0.1, -5.9]} rotation={-0.5} />
      <SnowFence position={[-6.27, 0.04, -2.5]} rotation={Math.PI / 2} />
      <SnowFence position={[-6.27, 0.04, -0.95]} rotation={Math.PI / 2} />
      <SnowFence position={[1.2, 0.04, -6.27]} />
      <SnowFence position={[2.75, 0.04, -6.27]} />
      <Snowman position={[-6.35, 0.17, 3.8]} />
      <Snowman position={[3.6, 0.17, -6.4]} />
      <mesh position={[-2.15, 0.365, -2.15]} receiveShadow>
        <cylinderGeometry args={[0.82, 0.88, 0.06, 40]} />
        <meshStandardMaterial
          color="#be9a45"
          metalness={0.35}
          roughness={0.65}
        />
      </mesh>
      <mesh position={[-2.15, 0.405, -2.15]} receiveShadow>
        <cylinderGeometry args={[0.76, 0.8, 0.035, 40]} />
        <meshStandardMaterial color="#f7f4dc" roughness={0.9} />
      </mesh>
      <ChristmasTree position={[-2.15, 0.42, -2.15]} scale={1.03} />
      <Gift position={[-2.85, 0.35, -2.15]} scale={0.7} />
      <Gift position={[-1.5, 0.35, -2.15]} color="#e2bd66" scale={0.56} />
      <PerimeterCable/>
      <pointLight position={[-2.15,1.7,-2.15]} color="#ffc677" intensity={2.5} distance={5} decay={2}/>
      <WarmPool position={[-2.15,.43,-2.15]} scale={1.2}/>
      {[-1,1].flatMap(x=>[-1,1].map(z=><WarmPool key={`pool-${x}-${z}`} position={[x*6.2,.08,z*6.2]} scale={1.35}/>))}
      <GoldenGlows size={.3} positions={Array.from({length:64},(_,i)=>{
        const side=Math.floor(i/16), n=(i%16-7.5)*.75;
        return side%2===0?[n,.4,side===0?6.14:-6.14]:[side===1?6.14:-6.14,.4,n];
      }).flat()}/>
      {Array.from({ length: 64 }, (_, i) => {
        const side = Math.floor(i / 16),
          n = ((i % 16) - 7.5) * .75;
        return (
          <mesh
            key={i}
            position={
              side % 2 === 0
                ? [n, .4, side === 0 ? 6.14 : -6.14]
                : [side === 1 ? 6.14 : -6.14, .4, n]
            }
          >
            <sphereGeometry args={[0.045, 6, 6]} />
            <meshStandardMaterial
              color={
                i % 3 === 0 ? "#f4cc68" : i % 3 === 1 ? "#dd554b" : "#d9f4df"
              }
              emissive={i % 3 === 0 ? "#ffd168" : i % 3 === 1 ? "#f94b44" : "#b8f8c4"}
              emissiveIntensity={2.5}
            />
          </mesh>
        );
      })}
    </group>
  );
}
