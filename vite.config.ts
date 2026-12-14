import { defineConfig, type Plugin } from 'vite'

function notebookEntry(): Plugin {
  return {
    name: 'notebook-entry',
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return [
          {
            tag: 'script',
            attrs: { type: 'module', src: '/src/notebook/boot.ts' },
            injectTo: 'body',
          },
        ]
      },
    },
  }
}

export default defineConfig({
  base: '/study-copilot/',
  plugins: [notebookEntry()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  build: {
    // math.js is the on-device checker, so it ships in the first load and is
    // already parsed when a stroke ends. Splitting it off would spend the
    // 300 ms budget on a download.
    chunkSizeWarningLimit: 800,
  },
})
