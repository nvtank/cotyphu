import type { IncomingMessage, Server } from "node:http";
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
type GameSnapshot = {
  [
    Key in keyof GameState as GameState[Key] extends Function ? never : Key
  ]: GameState[Key];
};
interface Seat {
  id: string;
  name: string;
  character: CharacterId;
  accessory: Accessory;
  ready: boolean;
  connected: boolean;
  resumeToken: string;
  connectionId: string;
  lastSeen: number;
}
interface ChatEvent {
  id: string;
  author: string;
  authorId: string;
  timestamp: number;
  text?: string;
  audioKey?: string;
}
export interface SharedRoom {
  code: string;
  hostId: string;
  revision: number;
  players: Seat[];
  phase: "lobby" | "game";
  paused: boolean;
  game?: GameSnapshot;
  nextStepAt?: number;
  events: ChatEvent[];
}
interface Session {
  socket: WebSocket;
  connectionId: string;
  code?: string;
  playerId?: string;
  token?: string;
  lastRevision: number;
  lastPresence: number;
  events: Set<string>;
  alive: boolean;
  queue: Promise<void>;
  rateStart: number;
  rateCount: number;
  chatStart: number;
  chatCount: number;
}
type Command = Record<string, unknown>;
const CHARACTERS: CharacterId[] = ["santa", "penguin", "bear", "reindeer"];
const ACCESSORIES: Accessory[] = [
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
const ROOM_TTL = 86400;
const MAX_AUDIO_BYTES = 1024 * 1024;
const PREFIX = "noel-monopoly:v1:";
const snapshot = (state: GameState): GameSnapshot =>
  JSON.parse(JSON.stringify(state));
const nameOf = (value: unknown) =>
  typeof value === "string"
    ? value
        .trim()
        .replace(/[\u0000-\u001f]/g, "")
        .slice(0, 30)
    : "";
const requireCondition = (condition: unknown, message: string): void => {
  if (!condition) throw new Error(message);
};

export interface RoomStorage {
  create(room: SharedRoom): Promise<boolean>;
  update(code: string, mutate: (room: SharedRoom) => void): Promise<SharedRoom>;
  readAudio(key: string): Promise<string | null>;
  writeAudio(key: string, audio: string): Promise<void>;
}

class RedisRest implements RoomStorage {
  constructor(
    private url: string,
    private token: string,
  ) {}
  async command<Result>(...command: (string | number)[]): Promise<Result> {
    const response = await fetch(this.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      throw new Error("Máy chủ lưu trữ đang bận. Vui lòng thử lại.");
    const payload = (await response.json()) as {
      result?: Result;
      error?: string;
    };
    if (payload.error)
      throw new Error("Không thể cập nhật phòng chơi. Vui lòng thử lại.");
    return payload.result as Result;
  }
  async create(room: SharedRoom): Promise<boolean> {
    return Boolean(
      await this.command<string | null>(
        "SET",
        `${PREFIX}room:${room.code}`,
        JSON.stringify(room),
        "EX",
        ROOM_TTL,
        "NX",
      ),
    );
  }
  async readAudio(key: string): Promise<string | null> {
    return this.command<string | null>("GET", key);
  }
  async writeAudio(key: string, audio: string): Promise<void> {
    await this.command("SET", key, audio, "EX", 120);
  }

  async read(code: string): Promise<{ raw: string; room: SharedRoom }> {
    const raw = await this.command<string | null>(
      "GET",
      `${PREFIX}room:${code}`,
    );
    if (!raw) throw new Error("Không tìm thấy phòng. Kiểm tra lại mã mời.");
    return { raw, room: JSON.parse(raw) as SharedRoom };
  }
  async update(
    code: string,
    mutate: (room: SharedRoom) => void,
  ): Promise<SharedRoom> {
    for (let attempt = 0; attempt < 8; attempt++) {
      const { raw, room } = await this.read(code);
      mutate(room);
      if (JSON.stringify(room) === raw) return room;
      room.revision++;
      const accepted = await this.command<number>(
        "EVAL",
        "if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',ARGV[3]);return 1 else return 0 end",
        1,
        `${PREFIX}room:${code}`,
        raw,
        JSON.stringify(room),
        ROOM_TTL,
      );
      if (accepted === 1) return room;
    }
    throw new Error("Phòng đang cập nhật. Vui lòng thử lại thao tác.");
  }
}

/** Optional shared-state transport. All state changes commit through Redis CAS. */
export function attachDistributedRooms(
  server: Server,
  url: string,
  token: string,
): void {
  attachSharedRooms(server, new RedisRest(url, token));
}

export function attachSharedRooms(server: Server, storage: RoomStorage): void {
  const sessions = new Map<WebSocket, Session>();
  const websocketServer = new WebSocketServer({
    noServer: true,
    perMessageDeflate: false,
    maxPayload: Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 8192,
  });
  let polling = false;
  let closed = false;
  const send = (session: Session, message: unknown) => {
    if (session.socket.readyState !== WebSocket.OPEN) return;
    if (session.socket.bufferedAmount > 4 * 1024 * 1024) {
      session.socket.close(1013, "Kết nối chậm");
      return;
    }
    session.socket.send(JSON.stringify(message));
  };
  const report = (session: Session, error: unknown) =>
    send(session, {
      type: "error",
      message:
        error instanceof Error
          ? error.message
          : "Mất kết nối máy chủ. Vui lòng thử lại.",
    });
  const publicRoom = (room: SharedRoom) => ({
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    paused: room.paused,
    players: room.players.map(
      ({
        resumeToken: _token,
        connectionId: _connection,
        lastSeen: _lastSeen,
        ...seat
      }) => seat,
    ),
  });
  const deliver = async (session: Session, room: SharedRoom) => {
    const seat = room.players.find((player) => player.id === session.playerId);
    if (
      !seat ||
      seat.resumeToken !== session.token ||
      seat.connectionId !== session.connectionId
    )
      return;
    if (room.revision > session.lastRevision) {
      session.lastRevision = room.revision;
      send(session, {
        type: "room",
        room: publicRoom(room),
        selfId: seat.id,
        resumeToken: seat.resumeToken,
      });
      if (room.game)
        send(session, { type: "game", game: room.game, paused: room.paused });
    }
    for (const event of room.events) {
      if (session.events.has(event.id)) continue;
      session.events.add(event.id);
      const audio = event.audioKey
        ? await storage.readAudio(event.audioKey)
        : undefined;
      const { audioKey: _key, ...message } = event;
      send(session, {
        type: "chat",
        message: { ...message, ...(audio ? { audio } : {}) },
      });
    }
    if (session.events.size > 100)
      session.events = new Set(room.events.map((event) => event.id));
  };
  const pushLocal = async (room: SharedRoom) => {
    await Promise.all(
      [...sessions.values()]
        .filter((session) => session.code === room.code)
        .map((session) => deliver(session, room)),
    );
  };
  const requireSeat = (room: SharedRoom, session: Session) => {
    const seat = room.players.find(
      (player) =>
        player.id === session.playerId &&
        player.resumeToken === session.token &&
        player.connectionId === session.connectionId,
    );
    if (!seat) throw new Error("Phiên chơi đã thay đổi. Hãy kết nối lại.");
    return seat;
  };
  const reconcile = (room: SharedRoom, now: number) => {
    room.players.forEach((player) => {
      if (now - player.lastSeen > 45000) player.connected = false;
    });
    if (room.phase === "lobby") {
      room.players = room.players.filter(
        (player) => player.connected || now - player.lastSeen < 45000,
      );
      if (
        !room.players.some(
          (player) => player.id === room.hostId && player.connected,
        )
      )
        room.hostId =
          room.players.find((player) => player.connected)?.id ?? room.hostId;
      return;
    }
    const paused = room.players.some((player) => !player.connected);
    if (room.paused && !paused && room.nextStepAt) room.nextStepAt = now + 400;
    room.paused = paused;
    if (!paused && room.game && room.nextStepAt && room.nextStepAt <= now) {
      const game = createGameStore();
      game.setState(room.game);
      if (
        game.getState().phase === "rolling" ||
        game.getState().phase === "moving"
      )
        game.getState().advanceStep();
      room.game = snapshot(game.getState());
      room.nextStepAt = room.game.phase === "moving" ? now + 390 : undefined;
    }
  };
  const execute = async (session: Session, message: Command) => {
    const now = Date.now();
    if (now - session.rateStart > 1000) {
      session.rateStart = now;
      session.rateCount = 0;
    }
    requireCondition(++session.rateCount <= 30, "Bạn thao tác quá nhanh.");
    if (message.type === "create") {
      requireCondition(!session.code, "Bạn đã ở trong một phòng.");
      const name = nameOf(message.name);
      requireCondition(name, "Hãy nhập tên của bạn.");
      const id = randomUUID();
      const resumeToken = randomUUID();
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
        const room: SharedRoom = {
          code,
          hostId: id,
          revision: 1,
          phase: "lobby",
          paused: false,
          events: [],
          players: [
            {
              id,
              name,
              resumeToken,
              character: "santa",
              accessory: "none",
              ready: false,
              connected: true,
              lastSeen: now,
              connectionId: session.connectionId,
            },
          ],
        };
        const result = await storage.create(room);
        if (!result) continue;
        Object.assign(session, {
          code,
          playerId: id,
          token: resumeToken,
          lastPresence: now,
        });
        await deliver(session, room);
        return;
      }
      throw new Error("Chưa thể tạo phòng. Vui lòng thử lại.");
    }
    if (message.type === "join") {
      requireCondition(!session.code, "Bạn đã ở trong một phòng.");
      const code =
        typeof message.code === "string"
          ? message.code.trim().toUpperCase()
          : "";
      requireCondition(/^[A-F0-9]{6}$/.test(code), "Mã phòng không hợp lệ.");
      const newId = randomUUID();
      const newToken = randomUUID();
      let joinedId = "";
      let joinedToken = "";
      const room = await storage.update(code, (room) => {
        reconcile(room, now);
        const previous =
          typeof message.resumeToken === "string"
            ? room.players.find(
                (player) => player.resumeToken === message.resumeToken,
              )
            : undefined;
        if (previous) {
          previous.connected = true;
          previous.lastSeen = now;
          previous.connectionId = session.connectionId;
          joinedId = previous.id;
          joinedToken = previous.resumeToken;
          reconcile(room, now);
          return;
        }
        requireCondition(
          room.phase === "lobby",
          "Ván chơi đã bắt đầu. Hãy dùng phiên kết nối trước.",
        );
        requireCondition(room.players.length < 4, "Phòng đã đủ 4 người.");
        const name = nameOf(message.name);
        requireCondition(name, "Hãy nhập tên của bạn.");
        const character = CHARACTERS.find(
          (character) =>
            !room.players.some((player) => player.character === character),
        );
        requireCondition(character, "Phòng đã đủ nhân vật.");
        room.players.push({
          id: newId,
          name,
          character: character!,
          accessory: "none",
          ready: false,
          connected: true,
          resumeToken: newToken,
          lastSeen: now,
          connectionId: session.connectionId,
        });
        joinedId = newId;
        joinedToken = newToken;
      });
      Object.assign(session, {
        code,
        playerId: joinedId,
        token: joinedToken,
        lastPresence: now,
      });
      await pushLocal(room);
      return;
    }
    requireCondition(session.code, "Hãy tạo hoặc tham gia phòng trước.");
    let audioKey: string | undefined;
    if (message.type === "chat") {
      if (now - session.chatStart >= 10000) {
        session.chatStart = now;
        session.chatCount = 0;
      }
      requireCondition(
        ++session.chatCount <= 8,
        "Vui lòng chờ trước khi gửi tin nhắn tiếp.",
      );
      if (message.audio !== undefined) {
        requireCondition(
          typeof message.audio === "string" &&
            message.audio.length <=
              Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 128 &&
            /^data:audio\/(?:webm|ogg|mp4|mpeg|wav)(?:;codecs=[a-zA-Z0-9.,-]+)?;base64,[A-Za-z0-9+/]*={0,2}$/.test(
              message.audio,
            ),
          "Đoạn ghi âm không hợp lệ hoặc lớn hơn 1 MB.",
        );
        const audio = message.audio as string;
        requireCondition(
          Buffer.byteLength(audio.slice(audio.indexOf(",") + 1), "base64") <=
            MAX_AUDIO_BYTES,
          "Đoạn ghi âm lớn hơn 1 MB.",
        );
        audioKey = `${PREFIX}audio:${randomUUID()}`;
        await storage.writeAudio(audioKey, audio);
      }
    }
    const room = await storage.update(session.code!, (room) => {
      const seat = requireSeat(room, session);
      seat.lastSeen = now;
      seat.connected = true;
      reconcile(room, now);
      if (message.type === "profile") {
        requireCondition(room.phase === "lobby", "Ván chơi đã bắt đầu.");
        const name =
          message.name === undefined ? seat.name : nameOf(message.name);
        const character = (message.character ?? seat.character) as CharacterId;
        const accessory = (message.accessory ?? seat.accessory) as Accessory;
        requireCondition(
          name &&
            CHARACTERS.includes(character) &&
            ACCESSORIES.includes(accessory),
          "Tên, nhân vật hoặc phụ kiện không hợp lệ.",
        );
        requireCondition(
          !room.players.some(
            (player) => player.id !== seat.id && player.character === character,
          ),
          "Nhân vật này đã có người chọn.",
        );
        Object.assign(seat, { name, character, accessory, ready: false });
        return;
      }
      if (message.type === "ready") {
        requireCondition(
          room.phase === "lobby" && typeof message.ready === "boolean",
          "Không thể đổi trạng thái sẵn sàng.",
        );
        seat.ready = message.ready as boolean;
        return;
      }
      if (message.type === "start") {
        requireCondition(
          room.hostId === seat.id,
          "Chỉ chủ phòng được bắt đầu.",
        );
        requireCondition(room.phase === "lobby", "Ván chơi đã bắt đầu.");
        requireCondition(
          room.players.length === 4 &&
            room.players.every((player) => player.ready && player.connected),
          "Cần đủ 4 người và tất cả đều sẵn sàng.",
        );
        const game = createGameStore();
        game.getState().startGame("local", 4, room.players[0].character);
        game.setState({
          players: game.getState().players.map((player, index) => ({
            ...player,
            name: room.players[index].name,
            character: room.players[index].character,
            accessory: room.players[index].accessory,
          })),
        });
        room.phase = "game";
        room.game = snapshot(game.getState());
        return;
      }
      if (message.type === "chat") {
        const text =
          typeof message.text === "string"
            ? message.text.trim().slice(0, 1000)
            : undefined;
        if (!text && !audioKey) return;
        room.events.push({
          id: randomUUID(),
          author: seat.name,
          authorId: seat.id,
          text,
          audioKey,
          timestamp: now,
        });
        room.events = room.events.slice(-20);
        return;
      }
      requireCondition(room.game, "Ván chơi chưa bắt đầu.");
      const game = createGameStore();
      game.setState(room.game!);
      if (message.type === "reaction") {
        requireCondition(
          typeof message.emoji === "string" &&
            ["😂", "🥶", "🎁", "😡", "👏", "❤️", "🎄", "😄"].includes(
              message.emoji,
            ),
          "Biểu cảm không hợp lệ.",
        );
        game.setState({
          expression: {
            playerId: room.players.indexOf(seat),
            emoji: message.emoji as string,
            key: now,
          },
        });
      } else {
        requireCondition(!room.paused, "Đang chờ người chơi kết nối lại.");
        const state = game.getState();
        requireCondition(
          room.players[state.activePlayer]?.id === seat.id,
          "Chưa đến lượt của bạn.",
        );
        if (message.type === "roll") {
          requireCondition(
            state.phase === "overview",
            "Chưa thể tung xúc xắc lúc này.",
          );
          state.rollDice();
          room.nextStepAt = now + 1600;
        } else if (message.type === "action") {
          requireCondition(
            typeof message.id === "string" &&
              state.actions.some(
                (action) =>
                  action.id === message.id && action.target === message.target,
              ),
            "Hành động không hợp lệ.",
          );
          state.chooseAction(
            message.id as string,
            typeof message.target === "number" ? message.target : undefined,
          );
          if (game.getState().phase === "moving") room.nextStepAt = now + 390;
        } else throw new Error("Lệnh không hợp lệ.");
      }
      room.game = snapshot(game.getState());
    });
    session.lastPresence = now;
    await pushLocal(room);
  };

  websocketServer.on("connection", (socket) => {
    const now = Date.now();
    const session: Session = {
      socket,
      connectionId: randomUUID(),
      lastRevision: -1,
      lastPresence: now,
      events: new Set(),
      alive: true,
      queue: Promise.resolve(),
      rateStart: now,
      rateCount: 0,
      chatStart: now,
      chatCount: 0,
    };
    sessions.set(socket, session);
    socket.on("pong", () => {
      session.alive = true;
    });
    socket.on("error", () => {});
    socket.on("message", (raw, binary) => {
      session.queue = session.queue
        .then(async () => {
          requireCondition(!binary, "Tin nhắn không hợp lệ.");
          let message: unknown;
          try {
            message = JSON.parse(raw.toString());
          } catch {
            throw new Error("Tin nhắn không hợp lệ.");
          }
          requireCondition(
            message && typeof message === "object" && !Array.isArray(message),
            "Tin nhắn không hợp lệ.",
          );
          await execute(session, message as Command);
        })
        .catch((error) => report(session, error));
    });
    socket.on("close", () => {
      sessions.delete(socket);
      if (!session.code) return;
      void session.queue
        .then(() =>
          storage.update(session.code!, (room) => {
            const seat = room.players.find(
              (player) =>
                player.id === session.playerId &&
                player.connectionId === session.connectionId,
            );
            if (!seat) return;
            seat.connected = false;
            seat.ready = false;
            seat.lastSeen = Date.now();
            reconcile(room, Date.now());
          }),
        )
        .then(pushLocal)
        .catch(() => {});
    });
  });
  const poll = setInterval(() => {
    if (polling || closed || !sessions.size) return;
    polling = true;
    const codes = [
      ...new Set(
        [...sessions.values()]
          .map((session) => session.code)
          .filter((code): code is string => Boolean(code)),
      ),
    ];
    void Promise.all(
      codes.map(async (code) => {
        try {
          const now = Date.now();
          const local = [...sessions.values()].filter(
            (session) => session.code === code,
          );
          const room = await storage.update(code, (room) => {
            local.forEach((session) => {
              if (now - session.lastPresence < 10000) return;
              const seat = room.players.find(
                (player) =>
                  player.id === session.playerId &&
                  player.connectionId === session.connectionId,
              );
              if (seat) {
                seat.lastSeen = now;
                seat.connected = true;
              }
            });
            reconcile(room, now);
          });
          local.forEach((session) => {
            if (now - session.lastPresence >= 10000) session.lastPresence = now;
          });
          await pushLocal(room);
        } catch (error) {
          [...sessions.values()]
            .filter((session) => session.code === code)
            .forEach((session) => report(session, error));
        }
      }),
    ).finally(() => {
      polling = false;
    });
  }, 400);
  poll.unref();
  const heartbeat = setInterval(() => {
    sessions.forEach((session) => {
      if (!session.alive) {
        session.socket.terminate();
        return;
      }
      session.alive = false;
      session.socket.ping();
    });
  }, 30000);
  heartbeat.unref();
  const onUpgrade = (
    request: IncomingMessage,
    socket: Duplex,
    head: Buffer,
  ) => {
    if (!["/rooms", "/api/rooms"].includes(request.url?.split("?")[0] ?? ""))
      return;
    websocketServer.handleUpgrade(request, socket, head, (connection) =>
      websocketServer.emit("connection", connection, request),
    );
  };
  server.on("upgrade", onUpgrade);
  server.once("close", () => {
    closed = true;
    clearInterval(poll);
    clearInterval(heartbeat);
    server.off("upgrade", onUpgrade);
    sessions.forEach((session) => session.socket.terminate());
    websocketServer.close();
  });
}
