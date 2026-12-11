import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    // During `npm run dev`, send AI requests to the Node server (`npm start`).
    proxy: { '/api': 'http://localhost:3000' },
  },
});
