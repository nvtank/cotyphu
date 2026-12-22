import { motion, AnimatePresence } from "framer-motion";
import { Coins, House, Snowflake } from "lucide-react";
import { useEffect, useState, useRef, type CSSProperties } from "react";
import { formatMoney } from "../../data/vietnamBoard";
import type { CharacterId, Player } from "../../store/gameStore";
import { CharacterPortrait, PlayerCoins } from "./PlayerArt";
import "./PlayerAccents.css";
export { CharacterPortrait } from "./PlayerArt";

export const characterNames: Record<CharacterId, string> = {
  santa: "Ông Già Noel",
  penguin: "Chim Cánh Cụt",
  bear: "Gấu Bắc Cực",
  reindeer: "Tuần Lộc Rudolph",
};
export const characterIcons: Record<CharacterId, string> = {
  santa: "🎅",
  penguin: "🐧",
  bear: "🐻‍❄️",
  reindeer: "🦌",
};
export const characterColors: Record<CharacterId, string> = {
  santa: "#fae3dc",
  penguin: "#e1eff9",
  bear: "#e4f0e7",
  reindeer: "#f7edd7",
};
export function PlayerCard({
  player,
  index,
  current,
  amount,
}: {
  player: Player;
  index: number;
  current: boolean;
  amount: number;
}) {
  const oldCash = useRef(player.cash);
  const [change, setChange] = useState<{ value: number; key: number } | null>(
    null,
  );
  useEffect(() => {
    const difference = player.cash - oldCash.current;
    oldCash.current = player.cash;
    if (!difference) return;
    setChange({ value: difference, key: Date.now() });
    const timeout = window.setTimeout(() => setChange(null), 1050);
    return () => window.clearTimeout(timeout);
  }, [player.cash]);
  return (
    <article
      className={`player-card player-${index} ${current ? "player-current" : ""} ${player.bankrupt ? "player-out" : ""}`}
      style={
        {
          "--player-color": player.color,
          "--avatar-color": characterColors[player.character],
        } as CSSProperties
      }
    >
      <div className="player-top">
        <span className="avatar">
          <CharacterPortrait character={player.character} />
        </span>
        <div className="player-identity">
          <strong title={player.name}>
            {player.name === "Bạn"
              ? characterNames[player.character]
              : player.name}
          </strong>
          <small>
            <span />
            {player.bankrupt
              ? "Phá sản"
              : player.isBot
                ? "BOT"
                : player.name === "Bạn"
                  ? "BẠN"
                  : characterNames[player.character]}
          </small>
        </div>
        {current && (
          <span
            className="player-turn"
            title="Đang tới lượt"
            aria-label="Đang tới lượt"
          />
        )}
      </div>
      <div className="player-stats">
        <span className="cash">
          <Coins size={15} /> {formatMoney(player.cash)}
        </span>
        <span className="assets">
          <House size={14} /> {amount}
        </span>
        {player.frozenTurns > 0 && (
          <Snowflake size={15} className="frozen" aria-label="Đóng băng" />
        )}
      </div>
      <PlayerCoins cash={player.cash} bankrupt={player.bankrupt} />
      <AnimatePresence>
        {change && (
          <motion.span
            key={change.key}
            className={change.value > 0 ? "cash-fly positive" : "cash-fly"}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: -15 }}
            exit={{ opacity: 0, y: -34 }}
          >
            {change.value > 0 ? "+" : "−"}
            {formatMoney(Math.abs(change.value))}
          </motion.span>
        )}
      </AnimatePresence>
    </article>
  );
}
