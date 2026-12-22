import { createServer } from "node:http";
import { attachRooms } from "../server/rooms.js";

const server = createServer((_request, response) => {
  response.writeHead(426, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ message: "WebSocket upgrade required" }));
});
attachRooms(server);
export default server;
