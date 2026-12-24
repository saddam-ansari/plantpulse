import { defineConfig } from '@playwright/test'
import process from 'node:process'

const baseURL = process.env.PLANTPULSE_TEST_ORIGIN || 'http://localhost:5173'
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(baseURL))
  throw new Error('Choose a local test server')

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 60000,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
    screenshot: 'only-on-failure',
  },
})
