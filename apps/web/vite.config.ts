import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Electron이 빌드 결과를 파일로 열 수 있게 상대 경로를 쓴다.
  base: './',
  plugins: [react()],
});
