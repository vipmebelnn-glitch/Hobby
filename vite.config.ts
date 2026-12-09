import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
    watch: {
      ignored: ['**/res/**'],
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
