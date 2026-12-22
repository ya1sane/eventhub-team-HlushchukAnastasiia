import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Конфігурація збирача фронтенду.
 *
 * strictPort: true — якщо 5173 зайнятий, Vite впаде з помилкою,
 * а не мовчки візьме 5174. Це навмисно: інакше половина команди
 * працює на одному порту, половина на іншому, і CORS-налаштування
 * бекенду перестають збігатися.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // фронтенд і API на одному сайті: cookie належить сторінці
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3000",
        rewrite: (path) => path.replace(/^\/api/, ""),
        cookiePathRewrite: { "/auth": "/api/auth" },
      },
    },
  },
});
