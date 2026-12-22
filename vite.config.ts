import { Server } from "node:http";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { attachRooms } from "./server/rooms";

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: "christmas-rooms",
      configureServer(server) {
        if (server.httpServer instanceof Server) attachRooms(server.httpServer);
      },
    },
  ],
});
