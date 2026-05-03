import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  build: {
    target: 'esnext',
    minify: 'esbuild',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks: {
          // Core React runtime — loaded on every page
          'react-vendor': ['react', 'react-dom', 'react-redux', '@reduxjs/toolkit'],
          // Routing — loaded on every page
          'router-utils': ['react-router-dom'],
          // Animation library — split for better long-term caching
          'framer-motion': ['framer-motion'],
          // Icon library — large, rarely changes
          'lucide-react': ['lucide-react'],
          // Heavy PDF/image processing — only needed by tool pages
          'pdf-lib-vendor': ['pdf-lib'],
          'pdfjs-vendor': ['pdfjs-dist'],
          'jszip-vendor': ['jszip'],
        },
        // Stable, hash-based file names for long-term caching
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      }
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', '@reduxjs/toolkit'],
  }
})