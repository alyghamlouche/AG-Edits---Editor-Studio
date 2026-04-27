import { defineConfig } from '@tanstack/start/config'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  server: {
    preset: 'vercel',
  },
  routers: {
    client: {
      vite: {
        plugins: [
          tailwindcss(),
          viteTsConfigPaths({ projects: ['./tsconfig.json'] }),
        ],
      },
    },
    ssr: {
      vite: {
        plugins: [
          viteTsConfigPaths({ projects: ['./tsconfig.json'] }),
        ],
      },
    },
  },
  vite: {
    plugins: [
      tailwindcss(),
      viteTsConfigPaths({ projects: ['./tsconfig.json'] }),
    ],
  },
})
