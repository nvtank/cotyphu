import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  CircleHelp,
  Coins,
  Ellipsis,
  Dices,
  Gift,
  House,
  MapPin,
  Plus,
  RotateCcw,
  Snowflake,
  Sparkles,
  TreePine,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BOARD, BUILDING_NAMES, formatMoney } from "./data/vietnamBoard";
import {
  chooseBotAction,
  rentFor,
  useGameStore,
  type CharacterId,
  type GameAction,
  type GameState,
} from "./store/gameStore";
import { GameScene } from "./components/scene/GameScene";
import { ChibiModel } from "./components/scene/ChibiCharacters";
import { Fireworks3D } from "./components/scene/Fireworks3D";
import { RoomLobby } from "./components/hud/RoomLobby";
import { Welcome } from "./components/hud/Welcome";
import { inviteCode, useOnlineRoom } from "./utils/useOnlineRoom";
import { Chat } from "./components/hud/Chat";
import {
  characterColors,
  characterIcons,
  characterNames,
  PlayerCard,
} from "./components/hud/Players";
import { diceDistribution } from "./utils/fairDice";
import { playSound, setHolidayAudio } from "./utils/holidayAudio";

const characters = Object.keys(characterNames) as CharacterId[];
const reactions = [
  ["😄", "Vui vẻ"],
  ["🥶", "Đóng băng"],
  ["🎁", "Tặng quà"],
  ["😠", "Tức giận"],
  ["👏", "Vỗ tay"],
];
type Panel = "setup" | "log" | "help" | "online" | "welcome" | null;

function Modal({
  title,
  subtitle,
  children,
  close,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  close: () => void;
}) {
  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [close]);
  return (
    <motion.div
      className="modal-shade"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={close}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12 }}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          className="plain-icon modal-close"
          onClick={close}
          aria-label="Đóng"
        >
          <X size={21} />
        </button>
        <h2>{title}</h2>
        {subtitle && <p className="modal-subtitle">{subtitle}</p>}
        {children}
      </motion.section>
    </motion.div>
  );
}

function Setup({
  start,
}: {
  start: (
    mode: "solo" | "local",
    count: number,
    character: CharacterId,
    names: string[],
  ) => void;
}) {
  const [mode, setMode] = useState<"solo" | "local">("solo");
  const [count, setCount] = useState(4);
  const [character, setCharacter] = useState<CharacterId>("santa");
  const [names, setNames] = useState(["", "", "", ""]);
  const lineup = [character, ...characters.filter((id) => id !== character)];
  return (
    <div className="setup">
      <div
        className="preview"
        style={{ background: characterColors[character] }}
      >
        <Canvas
          camera={{ position: [2.5, 1.5, 3.2], fov: 36 }}
          fallback={
            <div className="preview-fallback">{characterIcons[character]}</div>
          }
        >
          <ambientLight intensity={2} />
          <directionalLight position={[2, 5, 2]} intensity={3} />
          <ChibiModel key={character} kind={character} />
          <OrbitControls
            target={[0, 0.65, 0]}
            autoRotate
            autoRotateSpeed={2}
            enableZoom={false}
            enablePan={false}
          />
        </Canvas>
        <span>{characterNames[character]}</span>
      </div>
      <div className="character-picker">
        {characters.map((id) => (
          <button
            aria-label={characterNames[id]}
            aria-pressed={id === character}
            className={id === character ? "chosen" : ""}
            key={id}
            onClick={() => setCharacter(id)}
          >
            {characterIcons[id]}
          </button>
        ))}
      </div>
      <div className="setup-row">
        <strong>Chế độ</strong>
        <div className="segmented">
          <button
            className={mode === "solo" ? "chosen" : ""}
            onClick={() => setMode("solo")}
          >
            Chơi với bot
          </button>
          <button
            className={mode === "local" ? "chosen" : ""}
            onClick={() => setMode("local")}
          >
            Chơi chung máy
          </button>
        </div>
      </div>
      <div className="setup-row">
        <strong>Số người chơi</strong>
        <div className="segmented">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              className={n === count ? "chosen" : ""}
              onClick={() => setCount(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="setup-names">
        {lineup.slice(0, mode === "solo" ? 1 : count).map((id, index) => (
          <label key={index}>
            <span aria-hidden="true">{characterIcons[id]}</span>
            <div>
              <strong>
                {mode === "solo" ? "Tên của bạn" : `Người chơi ${index + 1}`}
              </strong>
              <input
                aria-label={
                  mode === "solo"
                    ? "Tên của bạn"
                    : `Tên người chơi ${index + 1}`
                }
                value={names[index]}
                placeholder={
                  mode === "solo" ? "Bạn" : `Người chơi ${index + 1}`
                }
                maxLength={24}
                onChange={(event) =>
                  setNames((current) =>
                    current.map((name, item) =>
                      item === index ? event.target.value : name,
                    ),
                  )
                }
              />
            </div>
          </label>
        ))}
      </div>
      <button
        className="primary setup-start"
        onClick={() => start(mode, count, character, names)}
      >
        <Dices size={20} /> Bắt đầu ván mới
      </button>
    </div>
  );
}

function FairLog({ game }: { game: GameState }) {
  const { fairLog: log, players } = game;
  const counts = diceDistribution(log);
  const max = Math.max(1, ...counts);
  return (
    <div className="fair-log">
      <div className="histogram" aria-label="Phân phối mặt xúc xắc">
        {counts.map((count, i) => (
          <div key={i}>
            <strong>{count}</strong>
            <i style={{ height: `${Math.max(4, (count / max) * 52)}px` }} />
            <span>{i + 1}</span>
          </div>
        ))}
      </div>
      <p>
        {log.length} lượt · {log.length * 2} mặt đã ghi
      </p>
      {log.length === 0 && <p>Chưa có lượt tung trong ván này.</p>}
      <ol>
        {[...log].reverse().map((entry) => (
          <li key={entry.turn}>
            <span>
              #{entry.turn}{" "}
              {players.find((player) => player.id === entry.playerId)?.name}
            </span>
            <b>
              {entry.dice.join(" + ")} = {entry.dice[0] + entry.dice[1]}
            </b>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function App() {
  const localGame = useGameStore();
  const [onlineEnabled, setOnlineEnabled] = useState(!!inviteCode);
  const online = useOnlineRoom(onlineEnabled);
  const onlineGame = online.room?.phase === "game" && !!online.game;
  const game = onlineGame ? online.game! : localGame;
  const reducedMotion = !!useReducedMotion();
  const [panel, setPanel] = useState<Panel>(inviteCode ? "online" : null);
  const [sound, setSound] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuArea = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    function dismiss(event: PointerEvent | KeyboardEvent) {
      if (
        event instanceof KeyboardEvent
          ? event.key === "Escape"
          : !menuArea.current?.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    window.addEventListener("pointerdown", dismiss);
    window.addEventListener("keydown", dismiss);
    return () => {
      window.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("keydown", dismiss);
    };
  }, [menuOpen]);
  const [selected, setSelected] = useState<number | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [gameKey, setGameKey] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const previousProperties = useRef(game.properties);
  useEffect(() => {
    const before = previousProperties.current;
    previousProperties.current = game.properties;
    if (!onlineGame) return;
    const built = Object.entries(game.properties).some(([id, value]) => {
      const old = before[Number(id)];
      return !old || old.level < value.level;
    });
    if (built) {
      setBurstKey((key) => key + 1);
      playSound("buy");
    }
  }, [game.properties, onlineGame]);
  const player = game.players[game.activePlayer];
  const localSeat =
    online.room?.players.findIndex((seat) => seat.id === online.selfId) ?? -1;
  const canPlay = onlineGame
    ? online.connected && !online.paused && localSeat === game.activePlayer
    : !player?.isBot;
  const onlineName = online.room?.players.find(
    (seat) => seat.id === online.selfId,
  )?.name;
  const stageBusy = game.phase === "rolling" || game.phase === "moving";
  const showHeading = game.phase === "overview" || game.phase === "lobby";

  const tile = BOARD[player?.position ?? 0];
  const selection = selected === null ? undefined : BOARD[selected];
  const property = selection ? game.properties[selection.id] : undefined;
  const winner = game.players.find((person) => person.id === game.winner);
  const assetCount = (id: number) =>
    Object.values(game.properties).filter((value) => value.ownerId === id)
      .length;

  useEffect(() => {
    if (!useGameStore.getState().players.length)
      useGameStore.getState().startGame("solo", 4, "santa");
  }, []);
  useEffect(() => {
    if (onlineGame) {
      setPanel("welcome");
      setSelected(null);
      setGameKey((key) => key + 1);
      setResetKey((key) => key + 1);
    }
  }, [onlineGame]);
  useEffect(() => {
    if (onlineGame || panel || !player) return;
    let timer: number | undefined;
    if (game.phase === "rolling") {
      playSound("dice");
      timer = window.setTimeout(game.advanceStep, reducedMotion ? 200 : 1660);
    } else if (game.phase === "moving") {
      playSound("hop");
      timer = window.setTimeout(game.advanceStep, reducedMotion ? 72 : 330);
    } else if (player.isBot && game.phase === "overview") {
      timer = window.setTimeout(game.rollDice, 830);
    } else if (
      player.isBot &&
      (game.phase === "action" ||
        game.phase === "storm" ||
        game.phase === "festival")
    ) {
      timer = window.setTimeout(() => {
        const action = chooseBotAction(useGameStore.getState());
        if (action) act(action);
      }, 1030);
    }
    return () => window.clearTimeout(timer);
  }, [
    game.phase,
    game.stepsRemaining,
    game.rollId,
    game.actions,
    player?.id,
    player?.isBot,
    panel,
    reducedMotion,
    onlineGame,
  ]);
  useEffect(() => {
    if (game.phase === "festival" || game.phase === "finished")
      playSound("festival");
  }, [game.phase]);

  useEffect(() => {
    if (!onlineGame) return;
    if (game.phase === "rolling") playSound("dice");
    if (game.phase === "moving") playSound("hop");
  }, [onlineGame, game.phase, game.stepsRemaining]);

  function act(action: GameAction) {
    if (onlineGame) {
      online.send({ type: "action", id: action.id, target: action.target });
      return;
    }
    if (["buy", "upgrade", "takeover"].includes(action.id)) {
      playSound("buy");
      setBurstKey((key) => key + 1);
    }
    game.chooseAction(action.id, action.target);
  }
  function roll() {
    setSelected(null);
    if (onlineGame) online.send({ type: "roll" });
    else localGame.rollDice();
  }
  function start(
    mode: "solo" | "local",
    count: number,
    character: CharacterId,
    names: string[],
  ) {
    localGame.startGame(mode, count, character, names);
    setPanel("welcome");
    setSelected(null);
    setGameKey((key) => key + 1);
    setResetKey((key) => key + 1);
  }
  function openMenuPanel(next: Panel) {
    setMenuOpen(false);
    setPanel(next);
  }

  function toggleSound() {
    setHolidayAudio(!sound);
    setSound(!sound);
  }

  const isAction = ["action", "festival", "storm"].includes(game.phase);
  const tally = game.dice[0] + game.dice[1];
  const label =
    game.phase === "rolling"
      ? "ĐANG TUNG…"
      : game.phase === "moving"
        ? `${tally} ĐIỂM`
        : player?.isBot
          ? "LƯỢT CỦA BOT"
          : !canPlay
            ? "CHỜ ĐẾN LƯỢT"
            : "TUNG XÚC XẮC";
  const showRoll = !isAction && game.phase !== "finished";
  const turnName =
    localSeat === game.activePlayer || player?.name === "Bạn"
      ? "Bạn"
      : (player?.name ?? "Bạn");
  const turnCaption =
    game.phase === "rolling"
      ? "Đang tung xúc xắc"
      : game.phase === "moving"
        ? tile.name
        : `Lượt của ${turnName === "Bạn" ? "bạn" : turnName}`;
  return (
    <div className="app">
      <main className="arena" aria-label="Ván chơi cờ tỷ phú">
        <div className="sky-glow" />
        <div className="scene-host">
          <GameScene
            game={game}
            onSelect={setSelected}
            selected={selected}
            resetKey={resetKey}
            reducedMotion={reducedMotion}
            effects={
              !reducedMotion && (
                <Fireworks3D
                  active={
                    game.phase === "festival" || game.phase === "finished"
                  }
                  burstKey={burstKey}
                />
              )
            }
          />
        </div>
        <div
          className={
            showHeading ? "arena-heading" : "arena-heading during-turn"
          }
        >
          <span className="hero-mark" aria-hidden="true">
            <Snowflake size={16} strokeWidth={1.6} />
          </span>
          <h1>
            Giáng Sinh <em>Tỷ Phú</em>
          </h1>
          <p className="stage-topline">
            <MapPin size={13} /> 32 địa điểm Việt Nam <span />{" "}
            {onlineGame
              ? "Phòng online"
              : localGame.players.some((person) => person.isBot)
                ? "Chơi với bot"
                : "Chơi chung máy"}
          </p>
        </div>
        {onlineGame && (!online.connected || online.paused || online.error) && (
          <div className="online-status" role="status">
            {online.error ||
              (!online.connected
                ? "Đang kết nối lại…"
                : "Ván đang tạm dừng để chờ người chơi kết nối lại.")}
          </div>
        )}
        {game.players.map((person, index) => (
          <PlayerCard
            player={person}
            key={`${gameKey}-${person.id}`}
            index={index}
            current={game.activePlayer === index}
            amount={assetCount(person.id)}
          />
        ))}
        <div className="game-menu" ref={menuArea}>
          <button
            className="menu-trigger"
            aria-label="Tùy chọn"
            aria-expanded={menuOpen}
            aria-controls="game-menu-options"
            title="Tùy chọn"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <Ellipsis size={25} />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                id="game-menu-options"
                className="game-menu-options"
                aria-label="Tùy chọn ván chơi"
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -5 }}
              >
                <div className="menu-summary">
                  <span>
                    <Users size={14} /> {game.players.length} người · Vòng{" "}
                    {game.round}
                  </span>
                  <span>
                    <TreePine size={15} /> Quỹ{" "}
                    <strong>{formatMoney(game.fund)}</strong>
                  </span>
                </div>
                <button
                  onClick={() => {
                    setOnlineEnabled(true);
                    setPanel("online");
                    setMenuOpen(false);
                  }}
                >
                  <Users size={17} /> Sảnh online
                </button>
                {!onlineGame && (
                  <button onClick={() => openMenuPanel("setup")}>
                    <Plus size={17} /> Ván mới
                  </button>
                )}
                <button onClick={() => openMenuPanel("help")}>
                  <CircleHelp size={17} /> Cách chơi
                </button>
                <button
                  onClick={() => openMenuPanel("log")}
                  aria-label="Lịch sử Xúc Xắc"
                >
                  <BookOpen size={17} /> Lịch sử xúc xắc
                </button>
                <button
                  onClick={() => {
                    setResetKey((key) => key + 1);
                    setMenuOpen(false);
                  }}
                >
                  <RotateCcw size={17} /> Reset góc nhìn
                </button>
                <button onClick={toggleSound}>
                  {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}{" "}
                  {sound ? "Tắt âm thanh" : "Bật âm thanh"}
                </button>
                <div className="menu-reactions" aria-label="Biểu cảm">
                  {reactions.map(([emoji, name]) => (
                    <button
                      key={emoji}
                      title={name}
                      aria-label={name}
                      onClick={() => {
                        if (onlineGame)
                          online.send({ type: "reaction", emoji });
                        else localGame.react(emoji);
                        setMenuOpen(false);
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </div>
        <Chat
          key={gameKey}
          author={
            onlineName ?? (player?.isBot ? "Bạn" : (player?.name ?? "Bạn"))
          }
          onlineMessages={online.room ? online.messages : undefined}
          sendOnline={online.room ? online.send : undefined}
        />
        <AnimatePresence>
          {selection && (
            <motion.aside
              className="tile-inspector"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
            >
              <button
                className="plain-icon"
                aria-label="Đóng thông tin ô"
                onClick={() => setSelected(null)}
              >
                <X size={17} />
              </button>
              <small>
                <MapPin size={13} /> Ô {selection.id}
              </small>
              <strong>{selection.name}</strong>
              {!!selection.price && (
                <span>
                  <Coins size={15} /> {formatMoney(selection.price)}
                  {property &&
                    ` · thuê ${formatMoney(rentFor(selection.id, property, game))}`}
                </span>
              )}
              {property && (
                <span>
                  <House size={14} />{" "}
                  {game.players.find((p) => p.id === property.ownerId)?.name} ·
                  {selection.type === "resort"
                    ? "Khu nghỉ dưỡng"
                    : BUILDING_NAMES[property.level]}
                </span>
              )}
              {selection.perk && <p>{selection.perk}</p>}
            </motion.aside>
          )}
        </AnimatePresence>
        <section
          className="turn-controls"
          aria-label="Điều khiển lượt"
          aria-live="polite"
        >
          <AnimatePresence mode="wait">
            {showRoll && (
              <motion.div
                key="roll"
                className="roll-controls"
                initial={{ opacity: 0, y: 9 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 5 }}
              >
                <div className="turn-badge">
                  <span style={{ background: player?.color }} /> {turnCaption}
                </div>
                {stageBusy && (
                  <div className="turn-progress" aria-label="Tiến độ di chuyển">
                    {game.phase === "moving" ? (
                      <>
                        <strong>
                          {game.dice[0]} + {game.dice[1]} = {tally}
                        </strong>
                        <div className="step-track" aria-hidden="true">
                          {Array.from({ length: tally }, (_, index) => (
                            <i
                              key={index}
                              className={
                                index < tally - game.stepsRemaining
                                  ? "done"
                                  : undefined
                              }
                            />
                          ))}
                        </div>
                        <span>Còn {game.stepsRemaining} ô</span>
                      </>
                    ) : (
                      <span>Hai viên xúc xắc đang lăn</span>
                    )}
                  </div>
                )}
                <motion.button
                  whileTap={{ scale: 0.94 }}
                  className="primary roll-button"
                  onClick={roll}
                  disabled={stageBusy || game.phase !== "overview" || !canPlay}
                >
                  <Dices size={24} />
                  {label}
                </motion.button>
              </motion.div>
            )}
            {isAction && (
              <motion.div
                key="action"
                className="action-card"
                initial={{ opacity: 0, y: 18, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10 }}
              >
                <div className="action-title">
                  <span>
                    {tile.type === "gift" ? (
                      <motion.div
                        initial={{ scale: 0.25, rotate: -24 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 360,
                          damping: 12,
                        }}
                      >
                        <Gift size={20} />
                      </motion.div>
                    ) : tile.type === "chance" ? (
                      <motion.div
                        initial={{ rotate: -250 }}
                        animate={{ rotate: 0 }}
                        transition={{ duration: 0.72, ease: "easeOut" }}
                      >
                        <Sparkles size={20} />
                      </motion.div>
                    ) : game.phase === "storm" ? (
                      <Snowflake size={20} />
                    ) : game.phase === "festival" ? (
                      <Sparkles size={20} />
                    ) : (
                      <MapPin size={20} />
                    )}
                  </span>
                  <div>
                    <strong>{tile.name}</strong>
                    <small>{game.message}</small>
                  </div>
                </div>
                {canPlay && (
                  <div className="action-buttons">
                    {game.actions.map((action, index) => (
                      <button
                        key={`${action.id}-${action.target}`}
                        className={index === 0 ? "action-main" : ""}
                        onClick={() => act(action)}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
            {game.phase === "finished" && (
              <motion.div
                key="winner"
                className="action-card winner"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Trophy />
                <strong>{winner?.name} chiến thắng!</strong>
                <button
                  className="primary"
                  onClick={() =>
                    onlineGame
                      ? window.location.assign(window.location.pathname)
                      : setPanel("setup")
                  }
                >
                  Chơi lại
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
        <div className="field-tip">
          <RotateCcw size={13} /> Kéo để xoay bàn cờ
        </div>
      </main>

      <AnimatePresence>
        {panel === "online" && (
          <Modal title="Sảnh chờ Giáng Sinh" close={() => setPanel(null)}>
            {(!online.connected || online.error) && (
              <p className="connection-note" role="status">
                {online.error || "Đang kết nối máy chủ phòng…"}
              </p>
            )}
            <RoomLobby
              room={online.room}
              selfId={online.selfId}
              send={online.send}
              inviteCode={inviteCode}
            />
          </Modal>
        )}
        {panel === "welcome" && (
          <Modal title="Giáng Sinh an lành!" close={() => setPanel(null)}>
            <Welcome onContinue={() => setPanel(null)} />
          </Modal>
        )}
        {panel === "setup" && (
          <Modal
            title="Bắt đầu ván mới"
            subtitle="Chọn nhân vật và những người cùng chơi."
            close={() => setPanel(null)}
          >
            <Setup start={start} />
          </Modal>
        )}
        {panel === "log" && (
          <Modal
            title="Lịch sử Xúc Xắc"
            subtitle="Hai viên được lấy mẫu độc lập bằng bộ sinh số ngẫu nhiên của trình duyệt."
            close={() => setPanel(null)}
          >
            <FairLog game={game} />
          </Modal>
        )}
        {panel === "help" && (
          <Modal
            title="Cách chơi"
            subtitle="Tung xúc xắc và khám phá 32 ô cờ Việt Nam."
            close={() => setPanel(null)}
          >
            <div className="rules">
              <p>
                <Dices />
                <span>
                  <b>Tung và di chuyển.</b> Đổ đôi được thêm lượt. Ba lần đổ đôi
                  liên tiếp sẽ đưa bạn tới Đảo Băng Giá.
                </span>
              </p>
              <p>
                <House />
                <span>
                  <b>Mua đất và xây dựng.</b> Dừng ở ô trống để mua đất hoặc đến
                  ô của mình để xây. Khách trả tiền thuê khi ghé thăm.
                </span>
              </p>
              <p>
                <Gift />
                <span>
                  <b>Đón lễ hội.</b> Mở hộp quà, quay cơ hội và tích tiền vào
                  Quỹ Cây Thông. Hãy để ý các ô bão tuyết và tốc hành.
                </span>
              </p>
              <p>
                <Trophy />
                <span>
                  <b>Về đích.</b> Sở hữu 4 khu nghỉ dưỡng, trọn 3 cụm màu hoặc
                  trở thành người cuối cùng chưa phá sản.
                </span>
              </p>
              <button
                className="primary setup-start"
                onClick={() => setPanel(null)}
              >
                Về bàn cờ <ArrowUpRight size={18} />
              </button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}
