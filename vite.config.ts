import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths, so the build works from a subfolder (GitHub Pages, itch.io).
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 4317, strictPort: true },
  preview: { port: 4318, strictPort: true },
})
