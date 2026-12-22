import { Coins, Flag, House, KeyRound, MapPin, Sparkles } from "lucide-react";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import {
  BUILDING_NAMES,
  formatMoney,
  type Tile,
} from "../../data/vietnamBoard";
import { rentFor, type GameState } from "../../store/gameStore";
import { drawCityArtwork } from "../../utils/cityArtwork";

export function CityCard({
  tile,
  game,
  compact = false,
}: {
  tile: Tile;
  game: GameState;
  compact?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) drawCityArtwork(ctx, tile);
  }, [tile]);

  const owned = game.properties[tile.id];
  const active = game.players[game.activePlayer];
  const property = owned ?? { ownerId: active.id, level: 0 };
  const owner = game.players.find((person) => person.id === owned?.ownerId);
  // A newly acquired resort participates in the owner's resort count immediately.
  const afterBuy = owned
    ? game
    : { ...game, properties: { ...game.properties, [tile.id]: property } };
  const rent = rentFor(tile.id, property, afterBuy);
  const category =
    tile.type === "resort"
      ? "Khu nghỉ dưỡng"
      : owned
        ? BUILDING_NAMES[property.level]
        : "Đất thành phố";
  const perk =
    owned && (owned.frozenUntil ?? 0) > game.turnNumber
      ? "Đang đóng băng tiền thuê"
      : owned?.festival
        ? "Lễ hội nhân đôi tiền thuê"
        : tile.perk;
  return (
    <div
      className={`city-card ${compact ? "city-compact" : ""}`}
      style={{ "--band": tile.color } as CSSProperties}
    >
      <div className="city-art">
        <canvas ref={canvas} width={512} height={192} aria-hidden="true" />
        <div className="city-id">
          <MapPin size={13} /> Ô {tile.id.toString().padStart(2, "0")}
        </div>
      </div>
      <div className="city-body">
        <div className="city-kind">{category}</div>
        <h3>{tile.name}</h3>
        <dl>
          <div>
            <dt>
              <Coins />
              Giá đất
            </dt>
            <dd>{formatMoney(tile.price)}</dd>
          </div>
          <div>
            <dt>
              <KeyRound />
              {owned ? "Tiền thuê" : "Thuê dự kiến"}
            </dt>
            <dd>{formatMoney(rent)}</dd>
          </div>
        </dl>
        {owner ? (
          <div className="city-owner">
            <Flag size={14} color={owner.color} fill={owner.color} />{" "}
            <span>{owner.name}</span>
          </div>
        ) : !compact ? (
          <div className="city-owner">
            <House size={14} /> Chưa có chủ
          </div>
        ) : (
          active.cash < tile.price && (
            <div className="city-owner">Không đủ tiền mua đất</div>
          )
        )}
        {perk && (
          <div className="city-perk">
            <Sparkles size={14} />
            {perk}
          </div>
        )}
      </div>
    </div>
  );
}
