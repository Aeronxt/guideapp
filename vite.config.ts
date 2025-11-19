import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { resolve } from 'path';

export default defineConfig({
  root: resolve(__dirname, 'spa'),
  publicDir: resolve(__dirname, 'public'),
  plugins: [react()],
  resolve: {
    alias: {
      '@/components': resolve(__dirname, 'app/components'),
      '@': resolve(__dirname, '.'),
      'next/navigation': resolve(__dirname, 'spa/shims/next-navigation.ts'),
      'next/link': resolve(__dirname, 'spa/shims/next-link.tsx'),
      'next/image': resolve(__dirname, 'spa/shims/next-image.tsx'),
    },
  },
  css: {
    postcss: resolve(__dirname, 'postcss.config.js'),
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
    // Vite automatically handles SPA routing by serving index.html for all routes
    // This allows direct navigation to routes like /dashboard
  },
  preview: {
    port: 4173,
    // Preview server also needs to handle SPA routing
  },
  build: {
    outDir: resolve(__dirname, 'dist-spa'),
    emptyOutDir: true,
    // Ensure proper SPA routing in build
    rollupOptions: {
      // This ensures all routes are handled correctly
    },
  },
});
