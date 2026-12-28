import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const configDir = path.dirname(fileURLToPath(import.meta.url));

function oklchToRgbCss(lStr: string, cStr: string, hStr: string, aStr?: string): string {
  let L = parseFloat(lStr);
  if (Number.isNaN(L)) return 'rgb(0, 0, 0)';
  if (lStr.includes('%')) L /= 100;
  const C = parseFloat(cStr) || 0;
  const Hdeg = hStr === 'none' ? 0 : parseFloat(hStr) || 0;
  const H = (Hdeg * Math.PI) / 180;
  const a = C * Math.cos(H);
  const b = C * Math.sin(H);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541775 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  const toSrgb = (x: number) => {
    const clamped = Math.max(0, Math.min(1, x));
    const v =
      clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(v * 255);
  };

  const R = toSrgb(rLin);
  const G = toSrgb(gLin);
  const B = toSrgb(bLin);

  if (aStr !== undefined && aStr !== '') {
    let alpha = parseFloat(aStr);
    if (!Number.isNaN(alpha)) {
      if (aStr.includes('%')) alpha /= 100;
      return `rgba(${R}, ${G}, ${B}, ${Number(Math.max(0, Math.min(1, alpha)).toFixed(4))})`;
    }
  }
  return `rgb(${R}, ${G}, ${B})`;
}

function unwrapTopLevelLayers(css: string): string {
  let out = '';
  let i = 0;
  let depth = 0;
  const unwrappedLayerDepths: number[] = [];
  const len = css.length;

  while (i < len) {
    const ch = css[i];

    // Skip CSS comments cleanly
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      const sliceEnd = end === -1 ? len : end + 2;
      out += css.slice(i, sliceEnd);
      i = sliceEnd;
      continue;
    }

    // Skip quoted strings cleanly
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (css[j] === '\\') {
          j += 2;
          continue;
        }
        if (css[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      out += css.slice(i, j);
      i = j;
      continue;
    }

    if (depth === 0 && css.startsWith('@layer', i) && /[\s{;]/.test(css[i + 6] || '')) {
      let j = i + 6;
      while (j < len && css[j] !== '{' && css[j] !== ';') {
        j++;
      }
      if (css[j] === ';') {
        i = j + 1;
        continue;
      }
      if (css[j] === '{') {
        depth++;
        unwrappedLayerDepths.push(depth);
        i = j + 1;
        continue;
      }
    }

    if (ch === '{') {
      depth++;
      out += ch;
      i++;
      continue;
    }

    if (ch === '}') {
      if (
        unwrappedLayerDepths.length > 0 &&
        unwrappedLayerDepths[unwrappedLayerDepths.length - 1] === depth
      ) {
        unwrappedLayerDepths.pop();
        depth--;
        i++;
        continue;
      }
      depth = Math.max(0, depth - 1);
      out += ch;
      i++;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

function makeCssCompatible(rawCss: string): string {
  const withRgb = rawCss.replace(
    /oklch\(\s*([^\s/)]+)\s+([^\s/)]+)\s+([^\s/)]+)(?:\s*\/\s*([^)]+))?\s*\)/gi,
    (_m, l, c, h, a) => oklchToRgbCss(l, c, h, a)
  );
  return unwrapTopLevelLayers(withRgb);
}

export default defineConfig(({ command }) => {
  if (command === 'build') {
    process.env.NODE_ENV = 'production';
  }
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: null,
        manifest: {
          id: '/',
          name: 'وام‌سنج | محاسبه اقساط وام و سود واقعی',
          short_name: 'وام‌سنج',
          description:
            'محاسبه آنلاین و آفلاین اقساط انواع وام بانکی، قرض‌الحسنه، خواب سپرده و نرخ واقعی پس از هزینه خرید امتیاز.',
          lang: 'fa',
          dir: 'rtl',
          theme_color: '#0f766e',
          background_color: '#f6f8fa',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          categories: ['finance', 'utilities'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cacheId: 'vamsanj-v2',
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          importScripts: ['/sw-cleanup.js'],
          globPatterns: ['**/*.{js,css,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/google*.html', '**/robots.txt', '**/sitemap.xml', '**/sw-cleanup.js'],
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === 'navigate' &&
                !/^\/google.*\.html$/.test(url.pathname) &&
                url.pathname !== '/robots.txt' &&
                url.pathname !== '/sitemap.xml',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'vamsanj-pages-v2',
                networkTimeoutSeconds: 8,
                expiration: {
                  maxEntries: 5,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(configDir, 'dist');
          const srcAssets = path.resolve(configDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Lower Tailwind v4 @layer and oklch() in built CSS so older mobile Safari/Chrome/WebViews render cleanly.
      {
        name: 'compat-css-fallback',
        apply: 'build',
        enforce: 'post',
        generateBundle(_options, bundle) {
          for (const asset of Object.values(bundle)) {
            if (asset.type === 'asset' && asset.fileName.endsWith('.css') && typeof asset.source === 'string') {
              asset.source = makeCssCompatible(asset.source);
            }
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(configDir, '.'),
      },
    },
    build: {
      target: ['es2019', 'chrome75', 'safari13', 'firefox70'],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
