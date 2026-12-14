// import { defineConfig } from 'vite'
// import tailwindcss from '@tailwindcss/vite'
// import react, { reactCompilerPreset } from '@vitejs/plugin-react'
// import babel from '@rolldown/plugin-babel'
// import { fileURLToPath, URL } from 'node:url'

// export default defineConfig({
//   server: {
//     host: true,
//     port: 5173,
//     proxy: {
//       '/api': {
//         target: process.env.VITE_PROXY_TARGET || 'http://localhost:5001',
//         changeOrigin: true,
//       },
//     },
//   },
//   resolve: {
//     alias: {
//       '@': fileURLToPath(new URL('./src', import.meta.url)),
//     },
//   },
//   plugins: [
//     tailwindcss(),
//     react(),
//     babel({ presets: [reactCompilerPreset()] }),
//   ],
// })




import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  base: '/Smart-Hospital-Management-System/',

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
})
