import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@shared': fileURLToPath(new URL('../supabase/functions/_shared', import.meta.url)) } },
  publicDir: false,
  build: { ssr: true, emptyOutDir: true },
})
