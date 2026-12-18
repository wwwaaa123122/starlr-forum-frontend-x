import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5174,
    proxy: {
      // 开发时代理到本地 Worker（部署时由同一 Worker 同时承载 API 与静态资源）
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: true },
      '/oauth': { target: 'http://127.0.0.1:8787', changeOrigin: true },
      '/.well-known': { target: 'http://127.0.0.1:8787', changeOrigin: true },
    },
  },
  build: {
    sourcemap: false,
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks(id) {
          const match = /[\\/]node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)[\\/]/.exec(id);
          if (!match) return undefined;
          const pkg = match[1];
          if (
            pkg === 'react' ||
            pkg === 'react-dom' ||
            pkg === 'scheduler' ||
            pkg === 'react-router' ||
            pkg === 'react-router-dom' ||
            pkg.startsWith('@tanstack/react-query') ||
            pkg.startsWith('@tanstack/query-core')
          ) {
            return 'vendor-react';
          }
          if (
            /^(react-markdown|remark-|rehype-|unified$|unist-util-|hast-util-|mdast-util-|micromark|lowlight$|highlight\.js$|vfile|devlop$|bail$|trough$|zwitch$|decode-named-character-reference$|character-entities|property-information$|space-separated-tokens$|comma-separated-tokens$|html-url-attributes$|stringify-entities$|ccount$|markdown-table$|longest-streak$|trim-lines$|estree-util-|style-to-|inline-style-parser$|@ungap\/structured-clone$)/.test(
              pkg,
            )
          ) {
            return 'vendor-markdown';
          }
          if (pkg === 'lucide-react' || pkg === 'sonner') {
            return 'vendor-ui';
          }
          return undefined;
        },
      },
    },
  },
});
