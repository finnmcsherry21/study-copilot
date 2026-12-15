import { defineConfig } from 'vite'

export default defineConfig({
  base: '/study-copilot/',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    // math.js stays available for numeric checks. The page entry does not
    // import it, so it is not part of the first paint.
    chunkSizeWarningLimit: 800,
  },
})
