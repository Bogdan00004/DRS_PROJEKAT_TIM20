import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // port mora da odgovara CLIENT_URL u .env (CORS na Engine-u)
  server: { port: 5173, strictPort: true },
});
