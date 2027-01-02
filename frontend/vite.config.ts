import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fillPage } from './src/seo/fillPage/fillPage.ts'
import { pages } from './src/seo/pages/pages.ts'
import { sitemap } from './src/seo/sitemap/sitemap.ts'
import { contentRules } from './src/utils/contentRules/contentRules.ts'

// Only in the real build, because the dev server needs scripts of its own
const addContentRules = ({ VITE_API_URL, VITE_GA_ID }: Record<string, string>): Plugin => ({
  name: 'add-content-rules',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentRules(VITE_API_URL, Boolean(VITE_GA_ID)) },
      injectTo: 'head-prepend',
    },
  ],
})

// Gives every public page a file with its own title and words, because most robots don't run JavaScript.
// Also writes the two files that tell search engines what there is to find.
const addPagesForRobots = ({ VITE_VERCEL_PROJECT_PRODUCTION_URL: site }: Record<string, string>): Plugin => ({
  name: 'add-pages-for-robots',
  apply: 'build',
  enforce: 'post',
  generateBundle(_, bundle) {
    const frontPage = bundle['index.html']
    if (frontPage?.type !== 'asset') throw new Error('index.html is not built yet')

    const write = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
    for (const page of pages.filter(({ path }) => path !== '/')) {
      write(`${page.path.slice(1)}.html`, fillPage(String(frontPage.source), page, site))
    }
    write('sitemap.xml', sitemap(site, pages.map(({ path }) => path)))
    write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: https://${site}/sitemap.xml\n`)
  },
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.')
  return { plugins: [react(), tailwindcss(), addContentRules(env), addPagesForRobots(env)] }
})
