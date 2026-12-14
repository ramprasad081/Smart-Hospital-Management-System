import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ command }) => {
  const repoName =
    process.env.GITHUB_REPOSITORY?.split('/')[1] || 'Smart-Hospital-Management-System'
  const base =
    process.env.VITE_BASE_PATH ||
    (command === 'build' && process.env.GITHUB_ACTIONS === 'true' ? `/${repoName}/` : '/')

  return {
    base,
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: process.env.VITE_PROXY_TARGET || 'http://localhost:5001',
          changeOrigin: true,
        },
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    plugins: [
      tailwindcss(),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
    ],
  }
})
