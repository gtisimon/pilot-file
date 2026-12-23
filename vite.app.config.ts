// Build for the Android and iOS apps (npm run app:build). Same site without the web app's service worker:
// the files already ship inside the app, and a cached copy would keep showing the old version after an update.
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { outDir: 'dist-app' },
})
