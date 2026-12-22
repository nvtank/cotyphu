import { create, type StateCreator } from "zustand";
import { createStore } from "zustand/vanilla";
import { BOARD, BUILDING_NAMES } from "../data/vietnamBoard.js";
import { rollFairDice, fairDie, type DiceLogEntry } from "../utils/fairDice.js";
export type CharacterId = "santa" | "penguin" | "bear" | "reindeer";
export type Phase =
  | "lobby"
  | "overview"
  | "rolling"
  | "moving"
  | "action"
  | "festival"
  | "storm"
  | "finished";
export interface Player {
  id: number;
  name: string;
  character: CharacterId;
  color: string;
  cash: number;
  position: number;
  isBot: boolean;
  bankrupt: boolean;
  frozenTurns: number;
  freeUpgrade: number;
  taxShield: boolean;
  express: boolean;
  accessory?:
    | "none"
    | "bell"
    | "hat"
    | "gift"
    | "star"
    | "wreath"
    | "scarf"
    | "glasses"
    | "crown";
}
export interface Property {
  ownerId: number;
  level: number;
  frozenUntil?: number;
  festival?: boolean;
}
export interface GameAction {
  id: string;
  label: string;
  target?: number;
}
export interface GameState {
  players: Player[];
  activePlayer: number;
  phase: Phase;
  properties: Record<number, Property>;
  dice: [number, number];
  rollId: number;
  fairLog: DiceLogEntry[];
  fund: number;
  round: number;
  message: string;
  winner: number | null;
  storm: boolean;
  stepsRemaining: number;
  doubles: number;
  actions: GameAction[];
  upgradedThisTurn: number;
  turnNumber: number;
  stormUntil: number;
  expression: { playerId: number; emoji: string; key: number } | null;
  startGame: (
    mode: "solo" | "local",
    count: number,
    character: CharacterId,
    displayNames?: string[],
  ) => void;
  rollDice: () => void;
  advanceStep: () => void;
  resolveLanding: () => void;
  chooseAction: (action: string, target?: number) => void;
  resetGame: () => void;
  react: (emoji: string) => void;
}
const characters: CharacterId[] = ["santa", "penguin", "bear", "reindeer"];
const names = ["Ông Già Noel", "Chim Cánh Cụt", "Gấu Bắc Cực", "Tuần Lộc"];
const colors = ["#d64045", "#3185bd", "#31865a", "#b68443"];
const initial = {
  players: [] as Player[],
  activePlayer: 0,
  phase: "lobby" as Phase,
  properties: {} as Record<number, Property>,
  dice: [1, 1] as [number, number],
  rollId: 0,
  fairLog: [] as DiceLogEntry[],
  fund: 500,
  round: 1,
  message: "Một hành trình Giáng Sinh khắp Việt Nam",
  winner: null as number | null,
  storm: false,
  stepsRemaining: 0,
  doubles: 0,
  actions: [] as GameAction[],
  expression: null as GameState["expression"],
  upgradedThisTurn: 0,
  turnNumber: 0,
  stormUntil: 0,
};
function upgradeCost(state: GameState, tileId: number): number {
  const player = state.players[state.activePlayer];
  if (player.freeUpgrade > 0) return 0;
  const discount = Object.entries(state.properties).some(
    ([id, candidate]) => Number(id) === 1 && candidate.ownerId === player.id,
  )
    ? 0.9
    : 1;
  return Math.round(BOARD[tileId].price * 0.5 * discount);
}
export function rentFor(
  tileId: number,
  property: Property,
  state: GameState,
): number {
  if ((property.frozenUntil ?? 0) > state.turnNumber) return 0;
  const tile = BOARD[tileId];
  const base =
    tile.type === "resort"
      ? 80 *
        Object.entries(state.properties).filter(
          ([id, candidate]) =>
            candidate.ownerId === property.ownerId &&
            BOARD[Number(id)].type === "resort",
        ).length
      : Math.round(tile.price * [0.22, 0.45, 0.85, 1.3, 2][property.level]);
  return Math.round(
    base *
      (property.festival ? 2 : 1) *
      (tileId === 9 && state.storm ? 1.2 : 1),
  );
}
export const gameStateCreator: StateCreator<GameState> = (set, get) => {
  const complete = (message: string) => {
    const state = get();
    const alive = state.players.filter((candidate) => !candidate.bankrupt);
    const winner = alive.find((player) => {
      const owned = Object.entries(state.properties)
        .filter(([, candidate]) => candidate.ownerId === player.id)
        .map(([id]) => BOARD[Number(id)]);
      const groups = [
        ...new Set(
          BOARD.filter((tile) => tile.type === "property").map(
            (tile) => tile.group,
          ),
        ),
      ];
      const monopolies = groups.filter((group) =>
        BOARD.filter((tile) => tile.group === group).every(
          (tile) => state.properties[tile.id]?.ownerId === player.id,
        ),
      ).length;
      return (
        owned.filter((tile) => tile.type === "resort").length === 4 ||
        monopolies >= 3 ||
        alive.length === 1
      );
    });
    if (winner || alive.length === 0) {
      set({
        phase: "finished",
        winner: winner?.id ?? null,
        message: winner
          ? "Giáng Sinh rực rỡ! Chúng ta đã có người chiến thắng."
          : "Ván chơi đã kết thúc.",
        actions: [],
      });
      return;
    }
    set({
      phase: "action",
      message,
      actions: [
        {
          id: "end",
          label:
            state.dice[0] === state.dice[1] && state.doubles > 0
              ? "Thêm một lượt"
              : "Kết thúc lượt",
        },
      ],
    });
  };
  const pay = (amount: number, toId?: number) => {
    const state = get();
    const active = state.players[state.activePlayer];
    const paid = Math.min(amount, active.cash);
    const players = state.players.map((player) =>
      player.id === active.id
        ? {
            ...player,
            cash: player.cash - paid,
            bankrupt: player.cash < amount,
          }
        : player.id === toId
          ? { ...player, cash: player.cash + paid }
          : player,
    );
    const properties = { ...state.properties };
    if (active.cash < amount)
      for (const [id, candidate] of Object.entries(properties)) {
        if (candidate.ownerId === active.id) {
          if (toId !== undefined)
            properties[Number(id)] = { ...candidate, ownerId: toId };
          else delete properties[Number(id)];
        }
      }
    set({ players, properties });
    return paid;
  };
  const endTurn = () => {
    const state = get();
    const player = state.players[state.activePlayer];
    if (
      !player.bankrupt &&
      state.dice[0] === state.dice[1] &&
      state.doubles > 0 &&
      player.frozenTurns === 0
    ) {
      set({
        phase: "overview",
        actions: [],
        message: `${player.name} đổ đôi, được tung tiếp!`,
        upgradedThisTurn: 0,
      });
      return;
    }
    if (state.players.filter((player) => !player.bankrupt).length <= 1) {
      complete("Ván chơi đã kết thúc.");
      return;
    }
    let next = (state.activePlayer + 1) % state.players.length;
    while (state.players[next].bankrupt)
      next = (next + 1) % state.players.length;
    const round = state.round + (next <= state.activePlayer ? 1 : 0);
    const turnNumber = state.turnNumber + 1;
    set({
      activePlayer: next,
      round,
      turnNumber,
      phase: "overview",
      actions: [],
      doubles: 0,
      upgradedThisTurn: 0,
      storm: turnNumber < state.stormUntil,
      message: `Đến lượt ${state.players[next].name}`,
    });
    const nextPlayer = get().players[next];
    if (nextPlayer.frozenTurns > 0) {
      set({
        phase: "action",
        message: "Đảo Băng Giá · Đổ đôi để thoát hoặc trả 150K",
        actions: [
          ...(nextPlayer.cash >= 150
            ? [{ id: "bail-roll", label: "Thoát đảo · 150K" }]
            : []),
          { id: "jail-roll", label: "Tung xúc xắc để thoát" },
        ],
      });
      return;
    }
    if (nextPlayer.express && nextPlayer.cash >= 100)
      set({
        phase: "action",
        message: "Tuần Lộc Tốc Hành · Bay tới ô bất kỳ với 100K",
        actions: [
          ...BOARD.map((tile) => ({
            id: "fly",
            label: `${tile.name} · 100K`,
            target: tile.id,
          })),
          { id: "decline-flight", label: "Đi bình thường" },
        ],
      });
  };
  return {
    ...initial,
    startGame: (mode, count, character, displayNames) => {
      const selected = [
        character,
        ...characters.filter(
          (candidateCharacter) => candidateCharacter !== character,
        ),
      ].slice(0, Math.max(2, Math.min(4, count)));
      const players = selected.map((character, id) => ({
        id,
        name:
          mode === "solo" && id > 0
            ? names[characters.indexOf(character)]
            : displayNames?.[id]?.trim().slice(0, 24) ||
              (mode === "solo" ? "Bạn" : `Người chơi ${id + 1}`),
        character: character,
        color: colors[id],
        cash: 1500,
        position: 0,
        isBot: mode === "solo" && id > 0,
        bankrupt: false,
        frozenTurns: 0,
        freeUpgrade: 0,
        taxShield: false,
        express: false,
      }));
      set({
        ...initial,
        players,
        phase: "overview",
        message: "Chúc bạn một mùa Giáng Sinh thịnh vượng!",
      });
    },
    resetGame: () => set({ ...initial }),
    react: (emoji) =>
      set({
        expression: {
          playerId: get().players[get().activePlayer]?.id ?? 0,
          emoji,
          key: Date.now(),
        },
      }),
    rollDice: () => {
      const state = get();
      if (state.phase !== "overview") return;
      const dice = rollFairDice();
      const isDouble = dice[0] === dice[1];
      const player = state.players[state.activePlayer];
      const doubles = isDouble ? state.doubles + 1 : 0;
      set({
        dice,
        doubles,
        rollId: state.rollId + 1,
        phase: "rolling",
        stepsRemaining: dice[0] + dice[1],
        fairLog: [
          ...state.fairLog,
          {
            turn: state.fairLog.length + 1,
            playerId: player.id,
            dice,
            timestamp: Date.now(),
          },
        ],
        message: `${player.name} đang tung xúc xắc…`,
      });
    },
    advanceStep: () => {
      const state = get();
      if (state.phase !== "rolling" && state.phase !== "moving") return;
      const player = state.players[state.activePlayer];
      if (state.phase === "rolling" && state.doubles >= 3) {
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, position: 8, frozenTurns: 2 }
              : candidate,
          ),
          stepsRemaining: 0,
          doubles: 0,
        });
        complete("Ba lần đổ đôi liên tiếp! Nghỉ 2 lượt ở Đảo Băng Giá.");
        return;
      }
      if (state.phase === "rolling" && player.frozenTurns > 0) {
        if (state.dice[0] !== state.dice[1]) {
          set({
            players: state.players.map((candidate) =>
              candidate.id === player.id
                ? { ...candidate, frozenTurns: candidate.frozenTurns - 1 }
                : candidate,
            ),
            stepsRemaining: 0,
            doubles: 0,
          });
          complete("Đảo Băng Giá · Chưa đổ đôi, nghỉ lượt này.");
          return;
        }
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, frozenTurns: 0 }
              : candidate,
          ),
        });
      }
      if (state.stepsRemaining <= 0) {
        get().resolveLanding();
        return;
      }
      const position = (player.position + 1) % 32;
      const remaining = state.stepsRemaining - 1;
      set({
        phase: "moving",
        stepsRemaining: remaining,
        players: get().players.map((candidate) =>
          candidate.id === player.id
            ? {
                ...candidate,
                position,
                cash:
                  candidate.cash +
                  (position === 0 ? (remaining === 0 ? 500 : 300) : 0),
                freeUpgrade:
                  candidate.freeUpgrade +
                  (position === 0 && remaining === 0 ? 1 : 0),
              }
            : candidate,
        ),
        message: `${player.name} · ${BOARD[position].name}`,
      });
    },
    resolveLanding: () => {
      const state = get();
      if (
        state.phase !== "moving" &&
        state.phase !== "rolling" &&
        state.phase !== "festival" &&
        state.phase !== "storm"
      )
        return;
      const player = state.players[state.activePlayer];
      const tile = BOARD[player.position];
      const property = state.properties[tile.id];
      if (tile.type === "property" || tile.type === "resort") {
        if (!property) {
          set({
            phase: "action",
            message: `${tile.name} · ${tile.price}K`,
            actions: [
              ...(player.cash >= tile.price
                ? [{ id: "buy", label: `Mua đất · ${tile.price}K` }]
                : []),
              { id: "end", label: "Bỏ qua" },
            ],
          });
          return;
        }
        if (property.ownerId === player.id) {
          const cost = upgradeCost(state, tile.id);
          const canUpgrade =
            tile.type === "property" &&
            property.level < 4 &&
            state.upgradedThisTurn < (tile.id === 29 ? 2 : 1) &&
            player.cash >= cost;
          set({
            phase: "action",
            message: `Chào mừng về ${tile.name}`,
            actions: [
              ...(canUpgrade
                ? [
                    {
                      id: "upgrade",
                      label: `${BUILDING_NAMES[property.level + 1]} · ${cost === 0 ? "Miễn phí" : `${cost}K`}`,
                    },
                  ]
                : []),
              { id: "end", label: "Kết thúc lượt" },
            ],
          });
          return;
        }
        const rent = rentFor(tile.id, property, state);
        const takeoverPrice = Math.ceil(tile.price * 1.5);
        const canTakeOver =
          property.level < 4 &&
          tile.type !== "resort" &&
          player.cash >= takeoverPrice;
        if (canTakeOver) {
          set({
            phase: "action",
            message: `Đất của ${state.players[property.ownerId]?.name ?? "đối thủ"}`,
            actions: [
              {
                id: "pay-rent",
                label: rent ? `Trả tiền thuê · ${rent}K` : "Miễn tiền thuê",
              },
              { id: "takeover", label: `Mua lại · ${takeoverPrice}K` },
            ],
          });
        } else {
          pay(rent, property.ownerId);
          complete(`Tiền thuê ${tile.name} · ${rent}K`);
        }
        return;
      }
      if (tile.type === "jail") {
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, frozenTurns: 2 }
              : candidate,
          ),
          doubles: 0,
        });
        complete("Đảo Băng Giá · Nghỉ 2 lượt hoặc trả 150K để thoát.");
        if (player.cash >= 150)
          set({
            actions: [
              { id: "bail", label: "Thoát đảo · 150K" },
              ...get().actions,
            ],
          });
        return;
      }
      if (tile.type === "tax") {
        if (player.taxShield) {
          set({
            players: state.players.map((candidate) =>
              candidate.id === player.id
                ? { ...candidate, taxShield: false }
                : candidate,
            ),
          });
          complete("Vũng Tàu tặng bạn một lần miễn thuế!");
          return;
        }
        const tax = Math.round(
          Object.entries(state.properties).reduce(
            (total, [id, candidate]) =>
              total +
              (candidate.ownerId === player.id ? BOARD[Number(id)].price : 0),
            0,
          ) * 0.1,
        );
        const paid = pay(tax);
        set({ fund: state.fund + paid });
        complete(`Đóng góp Quỹ Cây Thông · ${paid}K`);
        return;
      }
      if (tile.type === "festival") {
        const targets = Object.entries(state.properties).filter(
          ([, candidate]) => candidate.ownerId === player.id,
        );
        set({
          phase: "festival",
          message: "Lễ Hội Giáng Sinh · Chọn tài sản tăng gấp đôi tiền thuê",
          actions: targets.length
            ? targets.map(([id]) => ({
                id: "festival",
                label: BOARD[Number(id)].name,
                target: Number(id),
              }))
            : [{ id: "end", label: "Kết thúc lượt" }],
        });
        return;
      }
      if (tile.type === "blizzard") {
        const targets = Object.entries(state.properties).filter(
          ([id, candidate]) =>
            candidate.ownerId !== player.id &&
            Number(id) !== 23 &&
            !(Number(id) === 31 && candidate.level === 4),
        );
        set({
          phase: "storm",
          storm: true,
          stormUntil:
            state.turnNumber +
            state.players.filter((candidate) => !candidate.bankrupt).length,
          message: "Bão Tuyết · Chọn một ô đối thủ ngừng thu thuê trong 1 vòng",
          actions: targets.length
            ? targets.map(([id]) => ({
                id: "freeze",
                label: BOARD[Number(id)].name,
                target: Number(id),
              }))
            : [{ id: "end", label: "Kết thúc lượt" }],
        });
        return;
      }
      if (tile.type === "express") {
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, express: true }
              : candidate,
          ),
        });
        complete("Tuần Lộc sẽ đưa bạn tới ô bất kỳ ở lượt tiếp theo với 100K.");
        return;
      }
      if (tile.type === "gift" || tile.type === "chance") {
        const event = fairDie();
        if (event <= 3) {
          const gift = event * 50;
          set({
            players: state.players.map((candidate) =>
              candidate.id === player.id
                ? { ...candidate, cash: candidate.cash + gift }
                : candidate,
            ),
          });
          complete(`Quà Giáng Sinh · Nhận ${gift}K!`);
        } else if (event === 4) {
          const paid = pay(100);
          set({ fund: state.fund + paid });
          complete("Góp 100K mua quà cho các em nhỏ.");
        } else if (event === 5) {
          set({
            players: state.players.map((candidate) =>
              candidate.id === player.id
                ? { ...candidate, freeUpgrade: candidate.freeUpgrade + 1 }
                : candidate,
            ),
          });
          complete("Bạn nhận một lần nâng cấp miễn phí!");
        } else {
          set({
            players: state.players.map((candidate) =>
              candidate.id === player.id
                ? { ...candidate, cash: candidate.cash + state.fund }
                : candidate,
            ),
            fund: 0,
          });
          complete(
            `Điều ước thành sự thật · Nhận Quỹ Cây Thông ${state.fund}K!`,
          );
        }
        return;
      }
      complete(
        tile.id === 0
          ? "Dừng đúng Bắt Đầu · Nhận 500K và một lần nâng cấp miễn phí!"
          : "Giáng Sinh an lành!",
      );
    },
    chooseAction: (action, target) => {
      const state = get();
      if (!state.actions.some((a) => a.id === action && a.target === target))
        return;
      const player = state.players[state.activePlayer];
      const tile = BOARD[player.position];
      if (action === "end") {
        endTurn();
        return;
      }
      if (action === "buy") {
        if (state.properties[tile.id] || player.cash < tile.price) return;
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? {
                  ...candidate,
                  cash: candidate.cash - tile.price,
                  taxShield: candidate.taxShield || tile.id === 3,
                }
              : candidate,
          ),
          properties: {
            ...state.properties,
            [tile.id]: { ownerId: player.id, level: 0 },
          },
        });
        complete(`Đã sở hữu ${tile.name}!`);
        if (get().phase !== "finished") {
          set({ phase: "moving" });
          get().resolveLanding();
          set({ message: `Đã sở hữu ${tile.name}!` });
        }
        return;
      }
      if (action === "upgrade") {
        const property = state.properties[tile.id];
        if (!property || property.ownerId !== player.id || property.level >= 4)
          return;
        const cost = upgradeCost(state, tile.id);
        if (player.cash < cost) return;
        const level = property.level + 1;
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? {
                  ...candidate,
                  cash:
                    candidate.cash -
                    cost +
                    (tile.id === 15 && level === 4 ? 100 : 0),
                  freeUpgrade: Math.max(0, candidate.freeUpgrade - 1),
                }
              : candidate,
          ),
          properties: {
            ...state.properties,
            [tile.id]: { ...property, level },
          },
          upgradedThisTurn: state.upgradedThisTurn + 1,
          phase: "moving",
        });
        get().resolveLanding();
        return;
      }
      if (action === "pay-rent") {
        const property = state.properties[tile.id];
        if (!property || property.ownerId === player.id) return;
        const rent = rentFor(tile.id, property, state);
        pay(rent, property.ownerId);
        complete(`Tiền thuê ${tile.name} · ${rent}K`);
        return;
      }
      if (action === "takeover") {
        const property = state.properties[tile.id];
        const price = Math.ceil(tile.price * 1.5);
        if (!property || player.cash < price) return;
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, cash: candidate.cash - price }
              : candidate.id === property.ownerId
                ? { ...candidate, cash: candidate.cash + price }
                : candidate,
          ),
          properties: {
            ...state.properties,
            [tile.id]: { ...property, ownerId: player.id },
          },
        });
        complete(`Mua lại thành công ${tile.name}`);
        if (get().phase !== "finished") {
          set({ phase: "moving" });
          get().resolveLanding();
          set({ message: `Mua lại thành công ${tile.name}` });
        }
        return;
      }
      if (action === "jail-roll") {
        set({ phase: "overview", actions: [] });
        return;
      }
      if (action === "bail-roll") {
        if (player.cash < 150) return;
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, cash: candidate.cash - 150, frozenTurns: 0 }
              : candidate,
          ),
          phase: "overview",
          actions: [],
          message: "Đã thoát đảo · Mời tung xúc xắc",
        });
        return;
      }
      if (action === "bail") {
        if (player.cash < 150) return;
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, cash: candidate.cash - 150, frozenTurns: 0 }
              : candidate,
          ),
        });
        complete("Đã rời Đảo Băng Giá.");
        return;
      }
      if (action === "decline-flight") {
        set({
          phase: "overview",
          actions: [],
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? { ...candidate, express: false }
              : candidate,
          ),
        });
        return;
      }
      if (action === "fly" && target !== undefined) {
        if (player.cash < 100) return;
        set({
          players: state.players.map((candidate) =>
            candidate.id === player.id
              ? {
                  ...candidate,
                  cash: candidate.cash - 100 + (target === 0 ? 500 : 0),
                  position: target,
                  express: false,
                  freeUpgrade: candidate.freeUpgrade + (target === 0 ? 1 : 0),
                }
              : candidate,
          ),
          phase: "moving",
          stepsRemaining: 0,
        });
        get().resolveLanding();
        return;
      }
      if (
        (action === "festival" || action === "freeze") &&
        target !== undefined
      ) {
        const property = state.properties[target];
        if (!property) return;
        set({
          properties: {
            ...state.properties,
            [target]:
              action === "festival"
                ? { ...property, festival: true }
                : {
                    ...property,
                    frozenUntil:
                      state.turnNumber +
                      state.players.filter((candidate) => !candidate.bankrupt)
                        .length,
                  },
          },
        });
        complete(
          action === "festival"
            ? `${BOARD[target].name} · Tiền thuê nhân đôi!`
            : `${BOARD[target].name} đóng băng một vòng.`,
        );
      }
    },
  };
};

export const useGameStore = create<GameState>(gameStateCreator);
export const createGameStore = () => createStore<GameState>(gameStateCreator);

/** Bot decisions use visible board state and never influence dice outcomes. */
export function chooseBotAction(state: GameState): GameAction | undefined {
  const player = state.players[state.activePlayer];
  const actions = state.actions;
  if (!player || !actions.length) return undefined;
  const named = (id: string) => actions.find((action) => action.id === id);
  if (named("jail-roll"))
    return player.cash > 650
      ? (named("bail-roll") ?? named("jail-roll"))
      : named("jail-roll");
  const festival = actions.filter((action) => action.id === "festival");
  if (festival.length)
    return festival.sort(
      (left, right) =>
        rentFor(right.target!, state.properties[right.target!], state) -
        rentFor(left.target!, state.properties[left.target!], state),
    )[0];
  const freeze = actions.filter((action) => action.id === "freeze");
  if (freeze.length)
    return freeze.sort(
      (left, right) =>
        rentFor(right.target!, state.properties[right.target!], state) -
        rentFor(left.target!, state.properties[left.target!], state),
    )[0];
  // Express travel to Start trades 100K for the published 500K landing reward.
  if (named("fly"))
    return actions.find((action) => action.id === "fly" && action.target === 0);
  const tile = BOARD[player.position];
  const ownedResorts = Object.entries(state.properties).filter(
    ([id, property]) =>
      property.ownerId === player.id && BOARD[Number(id)].type === "resort",
  ).length;
  if (
    named("buy") &&
    (player.cash - tile.price >= 160 ||
      (tile.type === "resort" && ownedResorts >= 2))
  )
    return named("buy");
  if (
    named("upgrade") &&
    (player.freeUpgrade > 0 || player.cash - upgradeCost(state, tile.id) > 400)
  )
    return named("upgrade");
  if (named("takeover") && player.cash - tile.price * 1.5 > 800)
    return named("takeover");
  return (
    named("end") ??
    named("pay-rent") ??
    named("decline-flight") ??
    actions[actions.length - 1]
  );
}
