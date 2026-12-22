import { useEffect, useRef, useState } from "react";
import type { OnlineRoom } from "../components/hud/RoomLobby";
import type { GameState } from "../store/gameStore";
import type { ChatMessage } from "../components/hud/Chat";

type RoomEvent =
  | { type: "room"; room: OnlineRoom; selfId: string; resumeToken: string }
  | { type: "game"; game: GameState; paused?: boolean }
  | { type: "chat"; message: ChatMessage }
  | { type: "error"; message: string };

const roomUrl = new URL(window.location.href);
export const inviteCode = (roomUrl.searchParams.get("room") ?? "")
  .trim()
  .toUpperCase()
  .slice(0, 12);

export function useOnlineRoom(active: boolean) {
  const [room, setRoom] = useState<OnlineRoom | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const socket = useRef<WebSocket | null>(null);
  const current = useRef<{ code: string; token: string } | null>(null);

  useEffect(() => {
    if (!active) return;
    let timer: number | undefined;
    let stopped = false;
    let failures = 0;
    function connect() {
      const base = new URL(
        import.meta.env.PROD ? "/api/rooms" : "/rooms",
        window.location.href,
      );
      base.protocol = base.protocol === "https:" ? "wss:" : "ws:";
      const connection = new WebSocket(base);
      socket.current = connection;
      connection.onopen = () => {
        failures = 0;
        setConnected(true);
        setError("");
        const saved =
          current.current ??
          (inviteCode && sessionStorage.getItem(`noel-room:${inviteCode}`)
            ? {
                code: inviteCode,
                token: sessionStorage.getItem(`noel-room:${inviteCode}`)!,
              }
            : null);
        if (saved)
          connection.send(
            JSON.stringify({
              type: "join",
              code: saved.code,
              resumeToken: saved.token,
            }),
          );
      };
      connection.onmessage = (event) => {
        let data: RoomEvent;
        try {
          data = JSON.parse(event.data) as RoomEvent;
        } catch {
          return;
        }
        if (data.type === "room") {
          current.current = { code: data.room.code, token: data.resumeToken };
          sessionStorage.setItem(
            `noel-room:${data.room.code}`,
            data.resumeToken,
          );
          const url = new URL(window.location.href);
          url.searchParams.set("room", data.room.code);
          window.history.replaceState(null, "", url);
          setRoom(data.room);
          setSelfId(data.selfId);
          setPaused(!!data.room.paused);
          setError("");
        }
        if (data.type === "game") {
          setGame(data.game);
          setPaused(!!data.paused);
        }
        if (data.type === "chat")
          setMessages((items) => [...items.slice(-49), data.message]);
        if (data.type === "error") setError(data.message);
      };
      connection.onclose = () => {
        if (stopped) return;
        setConnected(false);
        setError("Đang kết nối lại với máy chủ phòng…");
        timer = window.setTimeout(
          connect,
          Math.min(8500, 800 * 2 ** failures++),
        );
      };
    }
    connect();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      socket.current?.close();
    };
  }, [active]);

  function send(message: Record<string, unknown>) {
    if (socket.current?.readyState !== WebSocket.OPEN) {
      setError("Kết nối phòng chưa sẵn sàng. Vui lòng thử lại sau.");
      return;
    }
    setError("");
    socket.current.send(JSON.stringify(message));
  }

  return { room, selfId, game, connected, paused, error, messages, send };
}
