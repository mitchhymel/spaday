import { defineConfig } from 'vite';
// One plain script with relative paths, so the build runs from any folder, a sandboxed frame or an app shell.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2500, modulePreload: false, rolldownOptions: { output: { format: 'iife', entryFileNames: 'assets/spaday.js', assetFileNames: 'assets/spaday[extname]' } } },
  plugins: [{ name: 'plain-tags', enforce: 'post', transformIndexHtml: { order: 'post', handler: html => html.replace('type="module" crossorigin', 'defer').replace('rel="stylesheet" crossorigin', 'rel="stylesheet"') } }],
});
