import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react-swc';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import type { RuntimeCaching } from 'workbox-build';

const daysToSeconds = (days: number): number => days * 24 * 60 * 60;

const createCacheFirstRuntimeCache = (
  cache: Omit<RuntimeCaching, 'handler'>,
): RuntimeCaching => ({
  ...cache,
  handler: 'CacheFirst',
  options: {
    ...cache.options,
    expiration: {
      purgeOnQuotaError: true,
      ...cache.options.expiration,
      matchOptions: {
        ignoreVary: true,
        ...cache.options.expiration?.matchOptions,
      },
    },
    cacheableResponse: {
      statuses: [0, 200],
      ...cache.options.cacheableResponse,
    },
    matchOptions: {
      ignoreVary: true,
      ...cache.options.matchOptions,
    },
  },
});

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.PORT || process.env.PORT) || 3000;
  const serverTarget = env.VITE_SERVER_URL_DEFAULT || process.env.VITE_SERVER_URL_DEFAULT;

  return {
  base: command === 'serve' ? env.VITE_SUBPATH || '/' : './',
  build: {
    outDir: 'build',
    target: 'es2022',
  },
  server: {
    port,
    proxy: serverTarget
      ? {
          '/api': {
            target: serverTarget,
            changeOrigin: true,
            ws: true,
          },
          '/login.html': {
            target: serverTarget,
            changeOrigin: true,
          },
        }
      : undefined,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  plugins: [
    tailwindcss(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      workbox: {
        globPatterns: [],
        runtimeCaching: [
          createCacheFirstRuntimeCache({
            urlPattern: ({ url }) =>
              /\/chapter\/[0-9]+\/page\/[0-9]+/g.test(url.pathname),
            options: {
              cacheName: 'image-cache-chapter-pages',
              expiration: {
                maxAgeSeconds: daysToSeconds(1),
                maxEntries: 2500,
              },
            },
          }),
          createCacheFirstRuntimeCache({
            urlPattern: ({ url }) =>
              /\/manga\/[0-9]+\/thumbnail/g.test(url.pathname),
            options: {
              cacheName: 'image-cache-manga-thumbnails',
              expiration: {
                maxAgeSeconds: daysToSeconds(1),
                maxEntries: 5000,
              },
            },
          }),
          createCacheFirstRuntimeCache({
            urlPattern: ({ url }) => url.pathname.includes('/extension/icon/'),
            options: {
              cacheName: 'image-cache-extension-icons',
              expiration: {
                maxAgeSeconds: daysToSeconds(365),
                maxEntries: 300,
              },
            },
          }),
          createCacheFirstRuntimeCache({
            urlPattern: ({ request }) => request.destination === 'image',
            options: {
              cacheName: 'image-cache-other',
              expiration: {
                maxAgeSeconds: daysToSeconds(4),
                maxEntries: 500,
              },
            },
          }),
        ],
      },
    }),
    {
      name: 'inject-base-tag',
      enforce: 'post',
      transformIndexHtml() {
        return { tags: [{ tag: 'base', attrs: { href: '/' } }] };
      },
    },
  ],
};
});
