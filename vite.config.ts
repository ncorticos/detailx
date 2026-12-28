import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({ plugins: [react()], base: './', build: { rollupOptions: { input: ['index.html', 'app/index.html', 'v/index.html', 'contas/index.html', 'opiniao/index.html'] } }, test: { environment: 'node' } })
