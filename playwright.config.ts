import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://127.0.0.1:3107', browserName: 'chromium', launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {} },
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:3107',
    env: { PORT: '3107', F76_DB_PATH: ':memory:' },
    reuseExistingServer: false,
    timeout: 30000
  }
});
