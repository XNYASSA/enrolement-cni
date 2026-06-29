import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), basicSsl()],   // basicSsl active le HTTPS de dev
  server: {
    host: true,                     // accessible sur le réseau local
    proxy: {
      '/api': 'http://localhost:3000', // les appels /api sont relayés vers le backend
    },
  },
});
