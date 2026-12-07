import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the built site works from any folder or static host (and from file-free hosting like GitHub Pages).
export default defineConfig({
  plugins: [react()],
  base: './',
  // Inline fonts and other assets so the build can become one self-contained HTML file (scripts/inline.mjs).
  build: { assetsInlineLimit: 10_000_000 },
  server: { port: 5180, strictPort: true },
  preview: { port: 5181, strictPort: true },
});
