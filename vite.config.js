import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Base path for GitHub Pages deployment
  base: '/eu-salaries-gross-to-net/',
  build: {
    // Disable source maps in production to prevent 404 errors
    sourcemap: false
  }
})
