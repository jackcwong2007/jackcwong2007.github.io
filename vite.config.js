import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

const SLIDESHOW_DIR = path.resolve(import.meta.dirname, 'public/slideshow')
const VIRTUAL_ID = 'virtual:slideshow'
const RESOLVED_ID = '\0' + VIRTUAL_ID
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg)$/i

// Exposes the image filenames in public/slideshow/ as `virtual:slideshow`,
// sorted by name. Drop images into that folder; prefix with 01-, 02- to order them.
function slideshowPlugin() {
  const listImages = () =>
    fs.existsSync(SLIDESHOW_DIR)
      ? fs
          .readdirSync(SLIDESHOW_DIR)
          .filter((f) => IMAGE_EXT.test(f))
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      : []

  return {
    name: 'slideshow-images',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
    },
    load(id) {
      if (id === RESOLVED_ID) {
        return `export default ${JSON.stringify(listImages())}`
      }
    },
    configureServer(server) {
      server.watcher.add(SLIDESHOW_DIR)
      const reload = (file) => {
        if (path.dirname(file) !== SLIDESHOW_DIR) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload)
      server.watcher.on('unlink', reload)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), slideshowPlugin()],
  base: "/",
})
