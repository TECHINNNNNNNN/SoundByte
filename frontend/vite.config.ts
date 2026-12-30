import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { contentRules } from './src/utils/contentRules/contentRules.ts'

// Only in the real build, because the dev server needs scripts of its own
const addContentRules = (apiUrl: string): Plugin => ({
  name: 'add-content-rules',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentRules(apiUrl) },
      injectTo: 'head-prepend',
    },
  ],
})

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), addContentRules(loadEnv(mode, '.').VITE_API_URL)],
}))
