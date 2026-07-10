import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Listen on all network interfaces, not just localhost — needed to
    // reach the dev server from another device (phone) or through a tunnel
    // (VS Code port forwarding, devtunnels, ngrok, etc).
    host: true,
    // Vite blocks requests with an unrecognized Host header by default
    // (DNS-rebinding protection). ".devtunnels.ms" allows any VS Code dev
    // tunnel subdomain. Add your own tunnel/LAN hostname here if you use a
    // different service.
    allowedHosts: [".devtunnels.ms"],
  },
});
