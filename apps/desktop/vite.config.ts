import { defineConfig } from 'vite';

// Electron 메인 프로세스만 묶는다. 화면은 apps/web의 빌드 결과를 쓴다.
export default defineConfig({
  build: {
    ssr: 'src/main.ts',
    outDir: 'dist',
    target: 'node22',
    rollupOptions: {
      external: ['electron'],
      output: { entryFileNames: 'main.js' },
    },
  },
});
