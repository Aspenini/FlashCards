import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:43129';
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    actionTimeout: 6000,
  },
  webServer: {
    command: process.env.TEST_DEV
      ? 'bun run dev --host 127.0.0.1 --port 43129 --strictPort'
      : 'bun run preview --host 127.0.0.1 --port 43129 --strictPort',
    url: baseURL,
  },
});
