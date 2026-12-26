import { inspectAudio } from './scripts/audio.ts'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig(async () => ({
  define: { __BGM__: JSON.stringify((await inspectAudio()).manifest) },
  base: './',
  plugins: [react()],
  test: { include: ['tests/**/*.test.ts'] },
}))
