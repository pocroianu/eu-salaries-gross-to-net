import { defineConfig } from 'vite'

const cspMetaPlugin = {
  name: 'inject-csp-meta',
  apply: 'build',
  transformIndexHtml() {
    return [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content:
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self';",
        },
        injectTo: 'head',
      },
    ];
  },
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [cspMetaPlugin],
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  // Base path for GitHub Pages deployment
  base: '/eu-salaries-gross-to-net/',
  build: {
    // Disable source maps in production to prevent 404 errors
    sourcemap: false
  }
})
