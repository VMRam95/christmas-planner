import { defineConfig } from '@playwright/test'

// Against `pnpm build && pnpm start` on 127.0.0.1:9000 (see README, «App instalable y avisos»).
// Full Chromium in headless mode: the lighter headless shell always denies notifications.
export default defineConfig({
  testDir: './tests',
  testMatch: 'pwa.spec.ts',
  timeout: 60000,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:9000', browserName: 'chromium', channel: 'chromium', headless: true, screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  outputDir: 'artifacts/redesign-6111/playwright-pwa',
  reporter: [['list'], ['json', { outputFile: 'artifacts/redesign-6111/pwa-results.json' }]],
})
