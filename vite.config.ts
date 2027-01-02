import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/*
 * The site has two pages, so Vite builds each one from its own HTML file. base './'
 * keeps every link relative, so the pages work wherever the site is published.
 */
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      input: { home: 'index.html', playground: 'playground/index.html' },
    },
  },
});
