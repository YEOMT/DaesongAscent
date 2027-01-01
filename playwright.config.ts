import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  timeout: 60_000,
  use: { baseURL: 'http://127.0.0.1:12573', trace: 'retain-on-failure', locale: 'ko-KR' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    {
      name: 'webkit',
      use: { browserName: 'webkit' },
      testMatch: [
        '**/visual093.spec.ts',
        '**/wallBrowser094.spec.ts',
        '**/visual094.spec.ts',
        '**/hud081.spec.ts',
        '**/rework5.spec.ts',
        '**/learning08.spec.ts',
        '**/concurrent08.spec.ts',
        '**/device.spec.ts',
        '**/touch.spec.ts',
        '**/ascent.spec.ts',
        '**/storage.spec.ts',
        '**/course.spec.ts',
        '**/growth.spec.ts',
        '**/visitors.spec.ts',
      ],
    },
  ],
  globalSetup: './tests/servers.ts',
})
