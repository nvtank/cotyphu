import { useState } from "react";
import {
  Check,
  CheckCheck,
  Copy,
  Crown,
  Link,
  LoaderCircle,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { LobbyDecor } from "./LobbyDecor";
import { ChibiModel } from "../scene/ChibiCharacters";
import { characterColors, characterIcons, characterNames } from "./Players";
import type { CharacterId } from "../../store/gameStore";
import "./RoomLobby.css";

export interface OnlineRoom {
  code: string;
  hostId: string;
  players: {
    id: string;
    name: string;
    character: CharacterId;
    accessory: string;
    ready: boolean;
    connected?: boolean;
  }[];
  phase: "lobby" | "game";
  paused?: boolean;
}
interface RoomLobbyProps {
  room: OnlineRoom | null;
  selfId: string | null;
  send: (message: Record<string, unknown>) => void;
  inviteCode: string;
}
const accessories = [
  ["none", "Không phụ kiện"],
  ["bell", "🔔 Chuông vàng"],
  ["hat", "🎅 Mũ Noel"],
  ["gift", "🎁 Hộp quà"],
  ["star", "⭐ Ngôi sao"],
  ["wreath", "🎄 Vòng nguyệt quế"],
  ["scarf", "🧣 Khăn choàng"],
  ["glasses", "👓 Kính lễ hội"],
  ["crown", "👑 Vương miện"],
];
const characters = Object.keys(characterNames) as CharacterId[];

export function RoomLobby({ room, selfId, send, inviteCode }: RoomLobbyProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(inviteCode);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const self = room?.players.find((player) => player.id === selfId);
  const isHost = !!room && room.hostId === selfId;
  const canStart =
    room?.players.length === 4 &&
    room.players.every((player) => player.ready && player.connected !== false);

  async function copyInvite() {
    if (!room) return;
    const url = new URL(window.location.href);
    url.searchParams.set("room", room.code);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  }

  if (!room)
    return (
      <section className="room-lobby">
        <LobbyDecor />
        <div className="room-intro-icon">
          <Users size={30} />
          <Sparkles size={16} />
        </div>
        <h3>Giáng Sinh vui hơn khi có bạn</h3>
        <p>Tạo phòng riêng, gửi lời mời và cùng nhau khám phá Việt Nam.</p>
        <label className="room-field">
          Tên của bạn
          <input
            maxLength={24}
            autoComplete="nickname"
            value={name}
            placeholder="Nhập tên để cùng chơi"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button
          className="room-primary"
          disabled={!name.trim()}
          onClick={() => send({ type: "create", name: name.trim() })}
        >
          <Plus size={18} />
          Tạo phòng 4 người
        </button>
        <div className="room-divider">
          <span>hoặc tham gia cùng bạn bè</span>
        </div>
        <form
          className="room-join"
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim() && code.trim())
              send({
                type: "join",
                name: name.trim(),
                code: code.trim().toUpperCase(),
              });
          }}
        >
          <input
            aria-label="Mã phòng"
            placeholder="MÃ PHÒNG"
            value={code}
            maxLength={12}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
          />
          <button type="submit" disabled={!name.trim() || !code.trim()}>
            <Link size={17} />
            Vào phòng
          </button>
        </form>
      </section>
    );

  return (
    <section className="room-lobby">
      <div className="room-heading">
        <div>
          <span className="room-eyebrow">PHÒNG BẠN BÈ</span>
          <h3>{room.code}</h3>
        </div>
        <button className="room-copy" onClick={copyInvite}>
          {copied ? <CheckCheck size={17} /> : <Copy size={17} />}{" "}
          {copied ? "Đã sao chép" : "Mời bạn bè"}
        </button>
      </div>
      {copyError && (
        <div className="room-copy-fallback">
          Sao chép liên kết để mời bạn
          <input
            readOnly
            aria-label="Liên kết mời"
            value={`${window.location.origin}${window.location.pathname}?room=${room.code}`}
            onFocus={(event) => event.target.select()}
          />
        </div>
      )}
      <LobbyDecor />
      <div className="room-seats">
        {Array.from({ length: 4 }, (_, index) => {
          const player = room.players[index];
          return player ? (
            <article
              key={player.id}
              className={`room-seat ${player.id === selfId ? "room-seat-self" : ""} ${player.ready ? "room-seat-ready" : ""}`}
            >
              <span
                className="room-seat-avatar"
                style={{ background: characterColors[player.character] }}
              >
                {characterIcons[player.character]}
              </span>
              <div className="room-seat-name">
                <strong>
                  {player.name}
                  {player.id === selfId && <small> (bạn)</small>}
                </strong>
                <span>
                  {player.id === room.hostId && <Crown size={12} />}{" "}
                  {player.id === room.hostId
                    ? "Chủ phòng"
                    : characterNames[player.character]}
                </span>
              </div>
              {player.ready ? (
                <span className="room-ready-mark" title="Đã sẵn sàng">
                  <Check size={16} />
                </span>
              ) : (
                <span className="room-waiting-dot" title="Đang chọn nhân vật" />
              )}
            </article>
          ) : (
            <article
              className="room-seat room-seat-empty"
              key={`empty-${index}`}
            >
              <span className="room-seat-avatar">
                <Plus size={19} />
              </span>
              <div>
                <strong>Chờ bạn tham gia</strong>
                <span>Gửi liên kết mời để cùng chơi</span>
              </div>
            </article>
          );
        })}
      </div>
      {self && (
        <div className="room-customize">
          <div
            className="room-model"
            style={{ background: characterColors[self.character] }}
          >
            <Canvas
              camera={{ position: [2.5, 1.5, 3.2], fov: 36 }}
              fallback={
                <div className="room-model-fallback">
                  {characterIcons[self.character]}
                </div>
              }
            >
              <ambientLight intensity={2} />
              <directionalLight position={[2, 5, 2]} intensity={3} />
              <ChibiModel kind={self.character} accessory={self.accessory} />
              <OrbitControls
                target={[0, 0.65, 0]}
                autoRotate
                autoRotateSpeed={1.6}
                enableZoom={false}
                enablePan={false}
              />
            </Canvas>
            <span>
              {accessories.find(([id]) => id === self.accessory)?.[1] ||
                characterNames[self.character]}
            </span>
          </div>
          <div className="room-customize-fields">
            <label className="room-field">
              Tên hiển thị
              <input
                key={self.id}
                maxLength={24}
                defaultValue={self.name}
                onBlur={(event) => {
                  const next = event.target.value.trim();
                  if (next && next !== self.name)
                    send({ type: "profile", name: next });
                  else event.target.value = self.name;
                }}
              />
            </label>
            <div className="room-character-label">Chọn nhân vật</div>
            <div className="room-characters">
              {characters.map((character) => (
                <button
                  key={character}
                  aria-label={characterNames[character]}
                  title={characterNames[character]}
                  aria-pressed={self.character === character}
                  disabled={room.players.some(
                    (player) =>
                      player.id !== selfId && player.character === character,
                  )}
                  className={self.character === character ? "selected" : ""}
                  onClick={() => send({ type: "profile", character })}
                >
                  {characterIcons[character]}
                </button>
              ))}
            </div>
            <label className="room-field">
              Phụ kiện
              <select
                value={self.accessory}
                onChange={(event) =>
                  send({ type: "profile", accessory: event.target.value })
                }
              >
                {accessories.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}
      <div className="room-status">
        <span className="room-status-dot" />
        {room.players.filter((player) => player.ready).length}/4 người đã sẵn
        sàng
      </div>
      <div className="room-actions">
        <button
          className={self?.ready ? "room-secondary" : "room-primary"}
          disabled={!self || room.phase !== "lobby"}
          onClick={() => send({ type: "ready", ready: !self?.ready })}
        >
          <Check size={18} />
          {self?.ready ? "Hủy sẵn sàng" : "Tôi đã sẵn sàng"}
        </button>
        {isHost && (
          <button
            className="room-primary"
            disabled={!canStart || room.phase !== "lobby"}
            onClick={() => send({ type: "start" })}
          >
            <Sparkles size={18} />
            Bắt đầu ván chơi
          </button>
        )}
      </div>
      <p className="room-bottom-note">
        {isHost ? (
          "Đủ 4 người sẵn sàng, chủ phòng có thể bắt đầu."
        ) : (
          <>
            <LoaderCircle size={13} />
            Chủ phòng sẽ bắt đầu khi cả 4 người đã sẵn sàng.
          </>
        )}
      </p>
    </section>
  );
}
