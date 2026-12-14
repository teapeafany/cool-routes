import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // GitHub Pages serves from https://teapeafany.github.io/cool-routes/
  base: command === 'build' ? '/cool-routes/' : '/',
  server: { port: 5173, open: true },
}));
