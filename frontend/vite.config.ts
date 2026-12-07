import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function superAppCatalogPlugin(): Plugin {
  return {
    name: 'habesha-superapp-catalog',
    configureServer(server) {
      server.middlewares.use('/superapp/catalog', async (request, response) => {
        if (request.method !== 'GET') {
          response.statusCode = 405
          response.setHeader('Allow', 'GET')
          response.end()
          return
        }

        try {
          const incoming = new URL(request.url ?? '/', 'http://localhost')
          const catalogUrl = new URL('http://127.0.0.1:8000/api/products.php')
          for (const key of ['query', 'category']) {
            const value = incoming.searchParams.get(key)?.trim()
            if (value) catalogUrl.searchParams.set(key, value)
          }
          const catalogResponse = await fetch(catalogUrl, { headers: { Accept: 'application/json' } })
          const body = await catalogResponse.text()
          response.statusCode = catalogResponse.status
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.setHeader('Cache-Control', 'no-store')
          response.end(body)
        } catch {
          response.statusCode = 503
          response.setHeader('Content-Type', 'application/json; charset=utf-8')
          response.end(JSON.stringify({ success: false, message: 'The live store catalog is unavailable.' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), superAppCatalogPlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
})
