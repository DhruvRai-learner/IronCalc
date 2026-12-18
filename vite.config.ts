import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const service = pathToFileURL(resolve('server/food-lookup.mjs')).href
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwind(),
    {
      name: 'ironcalc-local-food-lookup',
      async configureServer(server) {
        server.middlewares.use((await import(service)).handler)
      },
      async configurePreviewServer(server) {
        server.middlewares.use((await import(service)).handler)
      },
    },
  ],
  build: { manifest: true },
})
