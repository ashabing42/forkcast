/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { handleApi } from './worker/api.ts'

/**
 * On a computer (`bun run dev`), answer /api/... the same way the Cloudflare Worker does online.
 * To try real recipes locally, put SPOONACULAR_API_KEY=... in a file called .env.local (git ignores it).
 * It has no VITE_ prefix on purpose, so it is never put into the web page.
 */
function localApi(): Plugin {
  return {
    name: 'forkcast-local-api',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '')
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        const response = await handleApi(new Request(new URL(req.url, 'http://localhost')), {
          SPOONACULAR_API_KEY: env.SPOONACULAR_API_KEY,
        })
        if (!response) return next()
        res.statusCode = response.status
        response.headers.forEach((value, key) => res.setHeader(key, value))
        res.end(await response.text())
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
