import { createRoot } from "react-dom/client";
import "@fontsource-variable/nunito-sans";
import "@fontsource-variable/lora";
import "@fontsource-variable/lora/wght-italic.css";
import App from "./App";
import "./style.css";
import "./redesign.css";
import "./night.css";
import "./components/hud/RoomLobby.css";
import "./components/hud/CityCard.css";

// Board labels are baked into textures once, including the Vietnamese glyphs.
const alphabet = "Cờ Tỷ Phú Việt Nam · Đà Nẵng 100K";
const fonts = [
  '950 80px "Nunito Sans Variable"',
  'italic 700 48px "Lora Variable"',
];
Promise.allSettled(
  fonts.map((font) => document.fonts.load(font, alphabet)),
).then(() => {
  createRoot(document.getElementById("root")!).render(<App />);
});
