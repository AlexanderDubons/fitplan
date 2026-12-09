import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const SITE_NAME = 'FitPlan'
const SITE_DESCRIPTION =
  'Персональный план тренировок под ваш уровень, цель и инвентарь: тренажёры, свободные веса или смешанная программа. Техника и видео упражнений, дневник тренировок. Работает офлайн на iPhone и iPad.'

/**
 * SEO при сборке: подставляет публичный URL (VITE_SITE_URL) в index.html,
 * генерирует robots.txt и sitemap.xml. Без VITE_SITE_URL теги с URL удаляются.
 */
function seoPlugin(siteUrl: string | undefined, base = '/'): Plugin {
  const site = (siteUrl ?? '').replace(/\/+$/, '')
  // Для GitHub Pages адрес включает подпуть репозитория (если его уже не указали в VITE_SITE_URL)
  const sub = base === '/' ? '' : base.replace(/\/+$/, '')
  const origin = site + (sub && !site.endsWith(sub) ? sub : '')
  return {
    name: 'fitplan-seo',
    apply: 'build',
    transformIndexHtml(html) {
      if (origin) return html.replaceAll('%SITE_URL%', origin)
      // Удаляем строки с тегами, зависящими от домена
      return html
        .split('\n')
        .filter((line) => !line.includes('%SITE_URL%'))
        .join('\n')
    },
    generateBundle() {
      if (!origin) return
      const today = new Date().toISOString().slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${origin}/</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // Базовый путь: '/' для своего домена или '/<repo>/' для GitHub Pages (VITE_BASE_PATH)
  const base = (env.VITE_BASE_PATH ?? '/').replace(/\/?$/, '/')
  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      seoPlugin(env.VITE_SITE_URL, base),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'icons/*.png'],
        manifest: {
          name: 'FitPlan — план тренировок',
          short_name: SITE_NAME,
          description: SITE_DESCRIPTION,
          lang: 'ru',
          dir: 'ltr',
          start_url: base,
          scope: base,
          display: 'standalone',
          orientation: 'any',
          background_color: '#0b1120',
          theme_color: '#0b1120',
          categories: ['fitness', 'health', 'lifestyle'],
          icons: [
            { src: `${base}icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
            { src: `${base}icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
            { src: `${base}icons/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // og-image, robots и sitemap не нужны офлайн
          globIgnores: ['og-image.png', 'robots.txt', 'sitemap.xml'],
          navigateFallback: `${base}index.html`,
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
        },
        devOptions: {
          enabled: false,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      target: 'es2020',
      sourcemap: false,
    },
  }
})
