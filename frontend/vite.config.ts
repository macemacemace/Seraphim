/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
            '/api': { target: 'http://localhost:8081', ws: true },
    },
  },
  test: {
    environment: "jsdom",
  },
})
