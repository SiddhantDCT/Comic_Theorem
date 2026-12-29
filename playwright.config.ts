import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 90000,
  expect: { timeout: 15000 },
  use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH }, baseURL: 'http://127.0.0.1:3053' },
})
