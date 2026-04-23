import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Local dev proxy: forwards /api requests to the backend
    // In Docker this is handled by Nginx; this is for `npm run dev` only
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react:   ['react', 'react-dom', 'react-router-dom'],
          charts:  ['chart.js', 'react-chartjs-2'],
          ui:      ['lucide-react', 'react-hot-toast', 'clsx'],
        },
      },
    },
  },
})
