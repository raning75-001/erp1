import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // /api 로 시작하는 요청은 파이썬 서버(8000)로 넘긴다.
    // 같은 주소에서 요청하는 것처럼 보이므로 CORS 설정이 필요 없다.
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
