import { attachDistributedRooms, attachSharedRooms } from "./distributedRooms";
import { BlobRoomStorage } from "./blobRoomStorage";
import type { Server, IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { randomBytes, randomUUID } from "node:crypto";
import { WebSocket, WebSocketServer } from "ws";
import {
  createGameStore,
  type CharacterId,
  type GameState,
} from "../src/store/gameStore";

type Accessory =
  | "none"
  | "bell"
  | "hat"
  | "gift"
  | "star"
  | "wreath"
  | "scarf"
  | "glasses"
  | "crown";
type Game = ReturnType<typeof createGameStore>;
interface RoomPlayer {
  id: string;
  name: string;
  character: CharacterId;
  accessory: Accessory;
  ready: boolean;
  connected: boolean;
  socket: WebSocket | null;
  resumeToken: string;
}
interface Room {
  code: string;
  hostId: string;
  players: RoomPlayer[];
  phase: "lobby" | "game";
  game?: Game;
  unsubscribe?: () => void;
  timer?: ReturnType<typeof setTimeout>;
  expires?: ReturnType<typeof setTimeout>;
  pendingStep?: () => void;
  paused: boolean;
}
interface Client {
  room?: Room;
  player?: RoomPlayer;
  windowStarted: number;
  requests: number;
  chatWindow: number;
  chatCount: number;
  alive: boolean;
}
interface Message {
  type?: unknown;
  name?: unknown;
  code?: unknown;
  resumeToken?: unknown;
  character?: unknown;
  accessory?: unknown;
  ready?: unknown;
  id?: unknown;
  target?: unknown;
  emoji?: unknown;
  text?: unknown;
  audio?: unknown;
}
const characters: CharacterId[] = ["santa", "penguin", "bear", "reindeer"];
const accessories: Accessory[] = [
  "none",
  "bell",
  "hat",
  "gift",
  "star",
  "wreath",
  "scarf",
  "glasses",
  "crown",
];
const MAX_AUDIO_BYTES = 1024 * 1024;
const ROOM_TTL = 10 * 60 * 1000;
const MAX_BUFFERED_BYTES = 4 * 1024 * 1024;
const cleanName = (name: unknown) =>
  typeof name === "string"
    ? name
        .trim()
        .replace(/[\u0000-\u001f]/g, "")
        .slice(0, 30)
    : "";

/** Attach a single authoritative, in-memory room service to a Vite/HTTP server. */
export function attachRooms(server: Server): void {
  const redisUrl =
    process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const redisToken =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (redisUrl && redisToken) {
    attachDistributedRooms(server, redisUrl, redisToken);
    return;
  }
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    attachSharedRooms(server, new BlobRoomStorage());
    return;
  }
  const rooms = new Map<string, Room>();
  const clients = new Map<WebSocket, Client>();
  const websocketServer = new WebSocketServer({
    noServer: true,
    maxPayload: Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 8192,
    perMessageDeflate: false,
  });

  const send = (socket: WebSocket | null, payload: unknown) => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    if (socket.bufferedAmount > MAX_BUFFERED_BYTES) {
      socket.close(1013, "Kết nối chậm, vui lòng kết nối lại");
      return;
    }
    socket.send(JSON.stringify(payload));
  };
  const error = (socket: WebSocket, message: string) =>
    send(socket, { type: "error", message });
  const broadcast = (room: Room, payload: unknown) => {
    room.players.forEach((player) => send(player.socket, payload));
  };
  const publicRoom = (room: Room) => ({
    code: room.code,
    hostId: room.hostId,
    players: room.players.map(
      ({ socket: _socket, resumeToken: _resumeToken, ...player }) => player,
    ),
    phase: room.phase,
    paused: room.paused,
  });
  const roomUpdate = (room: Room) => {
    const snapshot = publicRoom(room);
    room.players.forEach((player) =>
      send(player.socket, {
        type: "room",
        room: snapshot,
        selfId: player.id,
        resumeToken: player.resumeToken,
      }),
    );
  };
  const gameUpdate = (room: Room) => {
    if (!room.game) return;
    broadcast(room, {
      type: "game",
      game: room.game.getState(),
      paused: room.paused,
    });
  };
  const disposeRoom = (room: Room) => {
    clearTimeout(room.timer);
    clearTimeout(room.expires);
    room.unsubscribe?.();
    rooms.delete(room.code);
  };
  const schedule = (room: Room, callback: () => void, delay: number) => {
    clearTimeout(room.timer);
    room.pendingStep = callback;
    if (room.paused) return;
    room.timer = setTimeout(() => {
      room.timer = undefined;
      room.pendingStep = undefined;
      if (!rooms.has(room.code) || room.paused) return;
      callback();
    }, delay);
  };
  const animateMovement = (room: Room) => {
    const game = room.game;
    if (!game) return;
    const state = game.getState();
    if (state.phase !== "rolling" && state.phase !== "moving") return;
    state.advanceStep();
    if (game.getState().phase === "moving") {
      schedule(room, () => animateMovement(room), 390);
    }
  };
  const startAnimation = (room: Room) => {
    schedule(room, () => animateMovement(room), 1600);
  };
  const updatePause = (room: Room) => {
    if (room.phase !== "game") return;
    const paused = room.players.some((player) => !player.connected);
    if (paused === room.paused) return;
    room.paused = paused;
    if (paused) {
      clearTimeout(room.timer);
      room.timer = undefined;
    } else if (room.pendingStep) {
      schedule(room, room.pendingStep, 400);
    }
    roomUpdate(room);
    gameUpdate(room);
  };
  const occupied = (room: Room, character: CharacterId, playerId?: string) =>
    room.players.some(
      (player) => player.id !== playerId && player.character === character,
    );
  const bind = (
    socket: WebSocket,
    client: Client,
    room: Room,
    player: RoomPlayer,
  ) => {
    clearTimeout(room.expires);
    room.expires = undefined;
    player.socket = socket;
    player.connected = true;
    client.room = room;
    client.player = player;
    roomUpdate(room);
    gameUpdate(room);
    updatePause(room);
  };

  websocketServer.on("connection", (socket) => {
    const client: Client = {
      windowStarted: Date.now(),
      requests: 0,
      chatWindow: Date.now(),
      chatCount: 0,
      alive: true,
    };
    clients.set(socket, client);
    socket.on("pong", () => {
      client.alive = true;
    });
    socket.on("error", () => {
      /* close handles room membership cleanup */
    });
    socket.on("message", (raw, binary) => {
      if (binary) {
        error(socket, "Định dạng tin nhắn không hợp lệ.");
        return;
      }
      const now = Date.now();
      if (now - client.windowStarted >= 1000) {
        client.windowStarted = now;
        client.requests = 0;
      }
      if (++client.requests > 30) {
        error(socket, "Bạn thao tác quá nhanh.");
        return;
      }
      let message: Message;
      try {
        const parsed: unknown = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
          throw new Error("invalid");
        message = parsed as Message;
      } catch {
        error(socket, "Tin nhắn không hợp lệ.");
        return;
      }
      const room = client.room;
      const player = client.player;

      if (message.type === "create") {
        if (room) {
          error(socket, "Bạn đã ở trong một phòng.");
          return;
        }
        const name = cleanName(message.name);
        if (!name) {
          error(socket, "Hãy nhập tên của bạn.");
          return;
        }
        if (rooms.size >= 200) {
          error(socket, "Máy chủ đã đủ phòng, vui lòng thử lại sau.");
          return;
        }
        let code: string;
        do {
          code = randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
        } while (rooms.has(code));
        const host: RoomPlayer = {
          id: randomUUID(),
          name,
          character: "santa",
          accessory: "none",
          ready: false,
          connected: true,
          socket,
          resumeToken: randomUUID(),
        };
        const created: Room = {
          code,
          hostId: host.id,
          players: [host],
          phase: "lobby",
          paused: false,
        };
        rooms.set(code, created);
        bind(socket, client, created, host);
        return;
      }
      if (message.type === "join") {
        if (room) {
          error(socket, "Bạn đã ở trong một phòng.");
          return;
        }
        const code =
          typeof message.code === "string"
            ? message.code.trim().toUpperCase()
            : "";
        const joined = rooms.get(code);
        if (!joined) {
          error(socket, "Không tìm thấy phòng. Kiểm tra lại mã mời.");
          return;
        }
        if (typeof message.resumeToken === "string") {
          const previous = joined.players.find(
            (member) =>
              member.resumeToken === message.resumeToken && !member.connected,
          );
          if (previous) {
            bind(socket, client, joined, previous);
            return;
          }
        }
        if (joined.phase !== "lobby") {
          error(
            socket,
            "Ván chơi đã bắt đầu. Hãy kết nối lại bằng phiên trước.",
          );
          return;
        }
        if (joined.players.length >= 4) {
          error(socket, "Phòng đã đủ 4 người.");
          return;
        }
        const name = cleanName(message.name);
        if (!name) {
          error(socket, "Hãy nhập tên của bạn.");
          return;
        }
        const character = characters.find(
          (choice) => !occupied(joined, choice),
        );
        if (!character) {
          error(socket, "Phòng đã đủ nhân vật.");
          return;
        }
        const member: RoomPlayer = {
          id: randomUUID(),
          name,
          character,
          accessory: "none",
          ready: false,
          connected: true,
          socket,
          resumeToken: randomUUID(),
        };
        joined.players.push(member);
        bind(socket, client, joined, member);
        return;
      }
      if (!room || !player) {
        error(socket, "Hãy tạo hoặc tham gia phòng trước.");
        return;
      }
      if (message.type === "profile") {
        if (room.phase !== "lobby") {
          error(socket, "Ván chơi đã bắt đầu.");
          return;
        }
        const name =
          message.name === undefined ? player.name : cleanName(message.name);
        if (!name) {
          error(socket, "Tên người chơi không hợp lệ.");
          return;
        }
        if (
          message.character !== undefined &&
          !characters.includes(message.character as CharacterId)
        ) {
          error(socket, "Nhân vật không hợp lệ.");
          return;
        }
        const character = (message.character ??
          player.character) as CharacterId;
        if (occupied(room, character, player.id)) {
          error(socket, "Nhân vật này đã có người chọn.");
          return;
        }
        if (
          message.accessory !== undefined &&
          !accessories.includes(message.accessory as Accessory)
        ) {
          error(socket, "Phụ kiện không hợp lệ.");
          return;
        }
        player.name = name;
        player.character = character;
        player.accessory = (message.accessory ?? player.accessory) as Accessory;
        player.ready = false;
        roomUpdate(room);
        return;
      }
      if (message.type === "ready") {
        if (room.phase !== "lobby" || typeof message.ready !== "boolean") {
          error(socket, "Không thể thay đổi trạng thái sẵn sàng.");
          return;
        }
        player.ready = message.ready;
        roomUpdate(room);
        return;
      }
      if (message.type === "start") {
        if (room.hostId !== player.id) {
          error(socket, "Chỉ chủ phòng có thể bắt đầu.");
          return;
        }
        if (room.phase !== "lobby") {
          error(socket, "Ván chơi đã bắt đầu.");
          return;
        }
        if (
          room.players.length !== 4 ||
          !room.players.every((member) => member.ready && member.connected)
        ) {
          error(socket, "Cần đủ 4 người và tất cả đều sẵn sàng.");
          return;
        }
        const game = createGameStore();
        game.getState().startGame("local", 4, room.players[0].character);
        game.setState({
          players: game.getState().players.map((participant, index) => ({
            ...participant,
            name: room.players[index].name,
            character: room.players[index].character,
            accessory: room.players[index].accessory,
          })),
        });
        room.game = game;
        room.phase = "game";
        room.unsubscribe = game.subscribe(() => gameUpdate(room));
        roomUpdate(room);
        gameUpdate(room);
        return;
      }
      if (message.type === "chat") {
        if (now - client.chatWindow >= 10000) {
          client.chatWindow = now;
          client.chatCount = 0;
        }
        if (++client.chatCount > 8) {
          error(socket, "Vui lòng chờ một chút trước khi nhắn tiếp.");
          return;
        }
        const text =
          typeof message.text === "string"
            ? message.text.trim().slice(0, 1000)
            : undefined;
        let audio: string | undefined;
        if (message.audio !== undefined) {
          if (
            typeof message.audio !== "string" ||
            message.audio.length > Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 128 ||
            !/^data:audio\/(?:webm|ogg|mp4|mpeg|wav)(?:;codecs=[a-zA-Z0-9.,-]+)?;base64,[A-Za-z0-9+/]*={0,2}$/.test(
              message.audio,
            )
          ) {
            error(socket, "Đoạn ghi âm không hợp lệ hoặc lớn hơn 1 MB.");
            return;
          }
          const encoded = message.audio.slice(message.audio.indexOf(",") + 1);
          if (
            !encoded ||
            Buffer.byteLength(encoded, "base64") > MAX_AUDIO_BYTES
          ) {
            error(socket, "Đoạn ghi âm lớn hơn 1 MB.");
            return;
          }
          audio = message.audio;
        }
        if (!text && !audio) return;
        broadcast(room, {
          type: "chat",
          message: {
            author: player.name,
            authorId: player.id,
            text,
            audio,
            timestamp: now,
          },
        });
        return;
      }
      const game = room.game;
      if (!game) {
        error(socket, "Ván chơi chưa bắt đầu.");
        return;
      }
      if (message.type === "reaction") {
        if (
          typeof message.emoji !== "string" ||
          !["😂", "🥶", "🎁", "😡", "👏", "❤️", "🎄", "😄"].includes(
            message.emoji,
          )
        )
          return;
        const playerIndex = room.players.indexOf(player);
        game.setState({
          expression: { playerId: playerIndex, emoji: message.emoji, key: now },
        });
        return;
      }
      if (room.paused) {
        error(socket, "Đang chờ người chơi kết nối lại.");
        return;
      }
      const state: GameState = game.getState();
      if (room.players[state.activePlayer]?.id !== player.id) {
        error(socket, "Chưa đến lượt của bạn.");
        return;
      }
      if (message.type === "roll") {
        if (state.phase !== "overview") {
          error(socket, "Chưa thể tung xúc xắc lúc này.");
          return;
        }
        state.rollDice();
        startAnimation(room);
        return;
      }
      if (message.type === "action") {
        if (
          typeof message.id !== "string" ||
          !state.actions.some(
            (action) =>
              action.id === message.id && action.target === message.target,
          )
        ) {
          error(socket, "Hành động không hợp lệ.");
          return;
        }
        state.chooseAction(
          message.id,
          typeof message.target === "number" ? message.target : undefined,
        );
        if (game.getState().phase === "moving")
          schedule(room, () => animateMovement(room), 390);
        return;
      }
      error(socket, "Lệnh không hợp lệ.");
    });
    socket.on("close", () => {
      clients.delete(socket);
      const room = client.room;
      const player = client.player;
      if (!room || !player || player.socket !== socket) return;
      player.connected = false;
      player.socket = null;
      if (room.phase === "lobby") {
        room.players = room.players.filter((member) => member !== player);
        if (room.hostId === player.id) room.hostId = room.players[0]?.id ?? "";
        room.players.forEach((member) => {
          member.ready = false;
        });
      }
      roomUpdate(room);
      updatePause(room);
      if (!room.players.some((member) => member.connected)) {
        room.expires = setTimeout(() => disposeRoom(room), ROOM_TTL);
      }
    });
  });

  const onUpgrade = (
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer,
  ) => {
    if (!["/rooms", "/api/rooms"].includes(request.url?.split("?")[0] ?? ""))
      return;
    websocketServer.handleUpgrade(request, socket, head, (connection) => {
      websocketServer.emit("connection", connection, request);
    });
  };
  server.on("upgrade", onUpgrade);
  const heartbeat = setInterval(() => {
    clients.forEach((client, socket) => {
      if (!client.alive) {
        socket.terminate();
        return;
      }
      client.alive = false;
      socket.ping();
    });
  }, 30000);
  heartbeat.unref();
  server.once("close", () => {
    clearInterval(heartbeat);
    server.off("upgrade", onUpgrade);
    rooms.forEach(disposeRoom);
    clients.forEach((_client, socket) => socket.terminate());
    websocketServer.close();
  });
}
