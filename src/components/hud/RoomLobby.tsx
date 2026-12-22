import { FairyLights } from "./FairyLights";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Crown,
  Copy,
  Link,
  Plus,
  Snowflake,
  Users,
  Play,
  ChevronDown,
  Pencil,
  Rotate3D,
} from "lucide-react";
import { WinterVillage } from "./WinterVillage";
import { LobbyStage } from "../scene/LobbyStage";
import { characterNames, CharacterPortrait } from "./Players";
import type { CharacterId } from "../../store/gameStore";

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
  close: () => void;
  status: string;
  children: ReactNode;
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
const colors = ["#e54050", "#299adc", "#15a77b", "#e29232"];

export function RoomLobby({
  room,
  selfId,
  send,
  inviteCode,
  status,
  close,
  children,
}: RoomLobbyProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(inviteCode);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const self = room?.players.find((player) => player.id === selfId);
  const isHost = !!room && room.hostId === selfId;
  const ready =
    room?.players.filter((p) => p.ready && p.connected !== false).length ?? 0;
  const inGame = room?.phase === "game";
  const canStart = ready === 4 && !inGame;
  const available = characters.filter(
    (id) => !room?.players.some((p) => p.character === id),
  );
  const seats = characters.map((id, index) => {
    const player = room?.players[index];
    return {
      player,
      character:
        player?.character ??
        available[index - (room?.players.length ?? 0)] ??
        id,
      accessory: player?.accessory ?? "none",
      self: player?.id === selfId,
      color: colors[index],
    };
  });

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [close]);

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

  return (
    <main
      className={`room-lobby ${room ? "joined" : "entry"}`}
      aria-label="Sảnh chờ Giáng Sinh"
    >
      <WinterVillage />
      <FairyLights />
      <div className="lobby-content">
        <div className="lobby-tools">
          <button className="lobby-back" onClick={close}>
            <ArrowLeft size={18} /> Bàn cờ
          </button>
          {room && (
            <div className="lobby-invite">
              <span>
                Mã phòng <b>{room.code}</b>
              </span>
              <button onClick={copyInvite}>
                {copied ? <CheckCheck size={16} /> : <Copy size={16} />}{" "}
                {copied ? "Đã sao chép" : "Mời bạn bè"}
              </button>
            </div>
          )}
        </div>
        {copyError && (
          <input
            readOnly
            className="copy-fallback"
            aria-label="Liên kết mời"
            value={window.location.href}
            onFocus={(e) => e.target.select()}
          />
        )}
        {status && (
          <p className="lobby-status" role="status">
            {status}
          </p>
        )}
        <div className="lobby-main">
          <section className="lobby-stage">
            <div className="lobby-title">
              <p>
                <Snowflake size={15} /> Cờ Tỷ Phú Việt Nam{" "}
                <Snowflake size={15} />
              </p>
              <h1>
                {inGame ? "Phòng" : "Sảnh chờ"} <em>Giáng Sinh</em>
              </h1>
              {inGame ? (
                <div className="lobby-ready">Ván chơi đang diễn ra</div>
              ) : room ? (
                <div className="lobby-ready" aria-live="polite">
                  <Users size={17} /> {ready}/4 người đã sẵn sàng
                  <div aria-hidden="true">
                    {seats.map(({ player }, i) => (
                      <i
                        key={i}
                        className={
                          player?.ready && player.connected !== false
                            ? "ready"
                            : ""
                        }
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="lobby-ready">
                  <Rotate3D size={18} /> Kéo để xoay nhân vật
                </div>
              )}
            </div>
            <div className="lobby-models">
              <LobbyStage seats={seats} />
              <div className="lobby-captions">
                {seats.map(
                  ({ player, character, self: mine, color }, index) => (
                    <div
                      key={index}
                      className={`lobby-label ${mine ? "mine" : ""}`}
                      style={{ "--seat": color } as CSSProperties}
                    >
                      {player ? (
                        <>
                          <b>
                            {room?.hostId === player.id && (
                              <Crown aria-label="Chủ phòng" size={16} />
                            )}
                            <span>{player.name}</span>
                            {mine && <small>Bạn</small>}
                          </b>
                          <p
                            className={
                              player.ready && player.connected !== false
                                ? "ready"
                                : ""
                            }
                          >
                            {player.connected === false ? (
                              "Mất kết nối"
                            ) : player.ready ? (
                              <>
                                <Check size={14} /> Sẵn sàng
                              </>
                            ) : (
                              "Đang chọn"
                            )}
                          </p>
                        </>
                      ) : (
                        <>
                          <b>{characterNames[character]}</b>
                          {room && <p>Chờ người chơi</p>}
                        </>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
            {self && room && !inGame && (
              <div className="lobby-config">
                <div className="lobby-profile">
                  <label>
                    Tên hiển thị
                    <div className="lobby-field">
                      <input
                        key={self.id}
                        maxLength={24}
                        defaultValue={self.name}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.currentTarget.blur();
                        }}
                        onBlur={(event) => {
                          const next = event.target.value.trim();
                          if (next && next !== self.name)
                            send({ type: "profile", name: next });
                          else event.target.value = self.name;
                        }}
                      />
                      <Pencil size={15} />
                    </div>
                  </label>
                  <div className="lobby-picker">
                    Nhân vật
                    <div>
                      {characters.map((character) => (
                        <button
                          key={character}
                          aria-label={characterNames[character]}
                          title={characterNames[character]}
                          aria-pressed={self.character === character}
                          onClick={() => {
                            if (character !== self.character)
                              send({ type: "profile", character });
                          }}
                        >
                          <CharacterPortrait character={character} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <label>
                    Phụ kiện
                    <div className="lobby-field">
                      <select
                        value={self.accessory}
                        onChange={(e) =>
                          send({ type: "profile", accessory: e.target.value })
                        }
                      >
                        {accessories.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={16} />
                    </div>
                  </label>
                </div>
                <div className="lobby-actions">
                  <button
                    className={self.ready ? "lobby-back" : "lobby-primary"}
                    onClick={() => send({ type: "ready", ready: !self.ready })}
                  >
                    <Check size={18} />{" "}
                    {self.ready ? "Hủy sẵn sàng" : "Tôi đã sẵn sàng"}
                  </button>
                  {isHost && (
                    <button
                      className="lobby-primary"
                      disabled={!canStart}
                      onClick={() => send({ type: "start" })}
                    >
                      <Play size={16} fill="currentColor" /> Bắt đầu ván chơi
                    </button>
                  )}
                  {!isHost && (
                    <span>Chủ phòng bắt đầu khi đủ 4 người sẵn sàng.</span>
                  )}
                </div>
              </div>
            )}
          </section>
          {room ? (
            children
          ) : (
            <section className="lobby-entry">
              <h2>
                <Users size={22} /> Chơi cùng bạn bè
              </h2>
              <label>
                Tên của bạn
                <input
                  maxLength={24}
                  autoComplete="nickname"
                  value={name}
                  placeholder="Nhập tên hiển thị"
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <button
                className="lobby-primary"
                disabled={!name.trim()}
                onClick={() => send({ type: "create", name: name.trim() })}
              >
                <Plus size={18} /> Tạo phòng 4 người
              </button>
              <div className="lobby-or">hoặc</div>
              <form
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
                  placeholder="Mã phòng"
                  value={code}
                  maxLength={12}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
                <button disabled={!name.trim() || !code.trim()}>
                  <Link size={16} /> Vào phòng
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
