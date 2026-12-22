export type TileType =
  | "start"
  | "property"
  | "resort"
  | "gift"
  | "chance"
  | "jail"
  | "festival"
  | "express"
  | "blizzard"
  | "tax";
export interface Tile {
  id: number;
  name: string;
  type: TileType;
  price: number;
  group: string;
  color: string;
  perk?: string;
}
const city = (
  id: number,
  name: string,
  price: number,
  group: string,
  color: string,
  perk?: string,
): Tile => ({ id, name, price, type: "property", group, color, perk });
const special = (
  id: number,
  name: string,
  type: TileType,
  price = 0,
): Tile => ({
  id,
  name,
  type,
  price,
  group: type,
  color: type === "resort" ? "#d4a94b" : "#809a92",
});
export const BOARD: Tile[] = [
  special(0, "Bắt Đầu", "start"),
  city(1, "Cần Thơ", 100, "mekong", "#54bcb0", "Giảm 10% phí xây"),
  city(2, "Mũi Né", 120, "mekong", "#54bcb0"),
  city(3, "Vũng Tàu", 140, "mekong", "#54bcb0", "Miễn 1 lần thuế"),
  special(4, "Đảo Phú Quốc", "resort", 200),
  special(5, "Hộp Quà Bí Ẩn", "gift"),
  city(6, "Quy Nhơn", 160, "coast", "#ebac6a"),
  city(7, "Nha Trang", 180, "coast", "#ebac6a"),
  special(8, "Đảo Băng Giá", "jail"),
  city(9, "Đà Lạt", 200, "heritage", "#c187ba", "+20% thuê khi bão tuyết"),
  city(10, "Hội An", 220, "heritage", "#c187ba"),
  city(11, "Huế", 240, "heritage", "#c187ba"),
  special(12, "Bà Nà Hills", "resort", 240),
  special(13, "Vòng Quay Cơ Hội", "chance"),
  city(14, "Quảng Bình", 260, "central", "#69a9db"),
  city(15, "Đà Nẵng", 290, "central", "#69a9db", "Landmark thưởng 100K"),
  special(16, "Lễ Hội Giáng Sinh", "festival"),
  city(17, "Ninh Bình", 300, "north", "#e8bd54"),
  city(18, "Hải Phòng", 320, "north", "#e8bd54"),
  special(19, "Vịnh Hạ Long", "resort", 280),
  special(20, "Hộp Quà Bí Ẩn", "gift"),
  city(21, "Mộc Châu", 340, "highland", "#82b68b"),
  city(22, "Hà Giang", 360, "highland", "#82b68b"),
  city(23, "Sa Pa", 380, "highland", "#82b68b", "Miễn nhiễm đóng băng"),
  special(24, "Tuần Lộc Tốc Hành", "express"),
  special(25, "Đảo Côn Đảo", "resort", 300),
  special(26, "Vòng Quay Cơ Hội", "chance"),
  special(27, "Bão Tuyết Bất Ngờ", "blizzard"),
  special(28, "Thuế Quà Giáng Sinh", "tax"),
  city(29, "TP. Thủ Đức", 420, "metro", "#de7378", "Nâng 2 cấp mỗi lượt"),
  city(30, "TP. Hồ Chí Minh", 460, "metro", "#de7378", "Landmark 81"),
  city(
    31,
    "Thủ Đô Hà Nội",
    500,
    "capital",
    "#c5a153",
    "Landmark có khiên bảo vệ",
  ),
];
export const board = BOARD;
export const vietnamBoard = BOARD;
export function positionForTile(index: number): [number, number, number] {
  const i = ((index % 32) + 32) % 32;
  const side = Math.floor(i / 8);
  const t = i % 8;
  const r = 6;
  const step = 1.5;
  if (side === 0) return [r, 0, r - t * step];
  if (side === 1) return [r - t * step, 0, -r];
  if (side === 2) return [-r, 0, -r + t * step];
  return [-r + t * step, 0, r];
}
export const tilePosition = positionForTile;
export const formatMoney = (value: number) =>
  `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(value)}K`;

export const getTilePosition = positionForTile;
